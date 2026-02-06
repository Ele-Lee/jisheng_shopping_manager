import { NextRequest, NextResponse } from "next/server";
import { parseExcelFromBuffer } from "@/lib/excel-parser";
import { storeFile, cacheWorkbook } from "@/lib/file-storage";
import type { UploadResponse, ApiError } from "@/types";

// 最大文件大小 (MB)
const MAX_FILE_SIZE_MB = Number(process.env.MAX_FILE_SIZE_MB) || 100;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * POST /api/upload
 * 上传 Excel 文件，解析并返回文件信息和 Sheet 列表
 */
export async function POST(request: NextRequest) {
  try {
    // 获取表单数据
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    // 验证文件存在
    if (!file) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "NO_FILE",
            message: "请选择要上传的文件",
          },
        },
        { status: 400 }
      );
    }

    // 验证文件类型
    const fileName = file.name;
    const validExtensions = [".xlsx", ".xls", ".xlsm", ".xlsb"];
    const ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
    
    if (!validExtensions.includes(ext)) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "INVALID_FILE_TYPE",
            message: "不支持的文件格式，请上传 Excel 文件 (.xlsx, .xls)",
          },
        },
        { status: 400 }
      );
    }

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "FILE_TOO_LARGE",
            message: `文件大小超过限制 (${MAX_FILE_SIZE_MB}MB)`,
          },
        },
        { status: 413 }
      );
    }

    // 读取文件内容
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 存储文件
    const { fileId, filePath } = await storeFile(buffer, fileName);

    // 解析 Excel
    const parsed = parseExcelFromBuffer(buffer, fileName);

    // 缓存 workbook 对象（用于后续预览）
    cacheWorkbook(fileId, parsed.workbook, fileName);

    // 检查是否有有效数据
    if (parsed.sheets.length === 0) {
      return NextResponse.json<{ error: ApiError }>(
        {
          error: {
            code: "EMPTY_FILE",
            message: "文件无有效数据",
          },
        },
        { status: 400 }
      );
    }

    // 返回成功响应
    const response: UploadResponse = {
      fileId,
      fileName,
      fileSize: file.size,
      sheets: parsed.sheets,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Upload error:", error);
    
    return NextResponse.json<{ error: ApiError }>(
      {
        error: {
          code: "UPLOAD_FAILED",
          message: "文件上传失败，请重试",
          details: {
            message: error instanceof Error ? error.message : "Unknown error",
          },
        },
      },
      { status: 500 }
    );
  }
}

