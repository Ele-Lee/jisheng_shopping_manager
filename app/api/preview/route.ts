import { NextRequest, NextResponse } from "next/server";
import { getSheetData, parseExcelFromBuffer } from "@/lib/excel-parser";
import { getCachedWorkbook, readStoredFile, cacheWorkbook } from "@/lib/file-storage";
import type { PreviewResponse, ApiError } from "@/types";
import type { WorkBook } from "xlsx";

/**
 * GET /api/preview
 * 获取已上传 Excel 文件的数据预览
 * 
 * Query params:
 * - fileId: 文件 ID（必填）
 * - sheet: Sheet 索引，默认 0
 * - limit: 预览行数，默认 100，最大 1000
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // 获取参数
    const fileId = searchParams.get("fileId");
    const sheetIndex = parseInt(searchParams.get("sheet") || "0", 10);
    const limit = Math.min(
      parseInt(searchParams.get("limit") || "100", 10),
      1000
    );

    // 验证 fileId
    if (!fileId) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "MISSING_FILE_ID",
            message: "缺少文件 ID",
          },
        },
        { status: 400 }
      );
    }

    // 尝试从缓存获取 workbook
    let workbook: WorkBook;
    let fileName: string;

    const cached = getCachedWorkbook(fileId);
    
    if (cached) {
      workbook = cached.workbook as WorkBook;
      fileName = cached.fileName;
    } else {
      // 从文件系统读取
      const buffer = await readStoredFile(fileId);
      
      if (!buffer) {
        return NextResponse.json<{ error: ApiError }>(
          {
            error: {
              code: "FILE_NOT_FOUND",
              message: "文件不存在或已过期，请重新上传",
            },
          },
          { status: 404 }
        );
      }

      // 重新解析
      const parsed = parseExcelFromBuffer(buffer, `${fileId}.xlsx`);
      workbook = parsed.workbook;
      fileName = parsed.fileName;

      // 重新缓存
      cacheWorkbook(fileId, workbook, fileName);
    }

    // 验证 sheet 索引
    if (sheetIndex < 0 || sheetIndex >= workbook.SheetNames.length) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "INVALID_SHEET_INDEX",
            message: `Sheet 索引无效，有效范围: 0-${workbook.SheetNames.length - 1}`,
          },
        },
        { status: 400 }
      );
    }

    // 获取 sheet 数据
    const sheetData = getSheetData(workbook, sheetIndex, limit);

    // 检查是否有数据
    if (sheetData.columns.length === 0) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "EMPTY_SHEET",
            message: "该 Sheet 无有效数据",
          },
        },
        { status: 400 }
      );
    }

    // 返回预览数据
    const response: PreviewResponse = {
      fileId,
      sheetIndex,
      columns: sheetData.columns,
      rows: sheetData.rows,
      totalRows: sheetData.totalRows,
      previewRows: sheetData.rows.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Preview error:", error);
    
    return NextResponse.json<{ error: ApiError }>(
      {
        error: {
          code: "PREVIEW_FAILED",
          message: "获取预览数据失败",
          details: {
            message: error instanceof Error ? error.message : "Unknown error",
          },
        },
      },
      { status: 500 }
    );
  }
}
