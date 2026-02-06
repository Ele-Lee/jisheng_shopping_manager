import { NextRequest, NextResponse } from "next/server";
import { getCachedWorkbook, readStoredFile, findFileById } from "@/lib/file-storage";
import { parseExcelFromBuffer, getSheetData } from "@/lib/excel-parser";
import type { ParsedExcel } from "@/lib/excel-parser";
import { ImportService } from "@/services/import.service";
import { isValidTable } from "@/services/schema.service";
import type {
  ApiResponse,
  ImportRequest,
  ImportTaskResponse,
  TargetTable,
  ColumnMapping,
  FieldValidation,
  ImportOptions,
} from "@/types";

/**
 * POST /api/import
 * 执行 Excel 数据导入
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ImportTaskResponse>>> {
  try {
    const body = await request.json();
    const {
      fileId,
      sheetIndex,
      targetTable,
      mappings,
      validations,
      options,
    } = body as ImportRequest;

    // 验证参数
    if (!fileId) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "MISSING_FILE_ID", message: "文件 ID 不能为空" },
        },
        { status: 400 }
      );
    }

    if (!isValidTable(targetTable)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "INVALID_TABLE", message: "无效的目标表" },
        },
        { status: 400 }
      );
    }

    if (!mappings || mappings.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NO_MAPPINGS", message: "请配置至少一个列映射" },
        },
        { status: 400 }
      );
    }

    // 尝试从缓存获取工作簿
    let parsedExcel: ParsedExcel | null = null;
    const cached = getCachedWorkbook(fileId);
    
    if (cached) {
      parsedExcel = cached.workbook as ParsedExcel;
    } else {
      // 从文件系统读取
      const buffer = await readStoredFile(fileId);
      if (!buffer) {
        return NextResponse.json(
          {
            success: false,
            error: { code: "FILE_NOT_FOUND", message: "找不到已上传的文件" },
          },
          { status: 404 }
        );
      }
      parsedExcel = parseExcelFromBuffer(buffer, `${fileId}.xlsx`);
    }

    if (!parsedExcel) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "FILE_NOT_FOUND", message: "找不到已上传的文件" },
        },
        { status: 404 }
      );
    }

    // 获取所有数据
    const sheetData = getSheetData(parsedExcel.workbook, sheetIndex ?? 0);
    const { rows } = sheetData;

    if (rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "EMPTY_DATA", message: "Excel 文件没有数据" },
        },
        { status: 400 }
      );
    }

    // 获取文件路径
    const fileInfo = await findFileById(fileId);
    const filePath = fileInfo?.filePath || null;

    // 创建导入任务
    const taskId = await ImportService.createTask(
      `${fileId}.xlsx`,
      filePath,
      targetTable as TargetTable,
      rows.length,
      mappings as ColumnMapping[],
      (validations || []) as FieldValidation[]
    );

    // 默认导入选项
    const importOptions: ImportOptions = {
      skipEmptyRows: true,
      skipErrorRows: options?.skipErrorRows ?? false,
      updateOnConflict: options?.updateOnConflict ?? false,
      conflictKey: options?.conflictKey,
      batchSize: options?.batchSize ?? 100,
    };

    // 异步执行导入（不阻塞响应）
    // 在实际生产环境中，这里应该使用队列或后台任务
    ImportService.executeImport(
      taskId,
      rows,
      targetTable as TargetTable,
      mappings as ColumnMapping[],
      (validations || []) as FieldValidation[],
      importOptions
    ).catch((error) => {
      console.error("Import execution error:", error);
    });

    return NextResponse.json({
      success: true,
      data: {
        taskId,
        status: "processing",
        message: "导入任务已开始执行",
      },
    });
  } catch (error) {
    console.error("Import API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "导入失败",
          details: { error: String(error) },
        },
      },
      { status: 500 }
    );
  }
}
