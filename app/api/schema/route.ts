import { NextRequest, NextResponse } from "next/server";
import {
  getTableSchema,
  getSupportedTables,
  isValidTable,
} from "@/services/schema.service";
import type { ApiResponse, SchemaResponse, TargetTable } from "@/types";

/**
 * GET /api/schema
 * 获取目标表结构信息
 *
 * Query params:
 * - table: 表名 (departments | users | products)
 *
 * Response:
 * - 200: SchemaResponse
 * - 400: 参数错误
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<SchemaResponse | { tables: TargetTable[] }>>> {
  try {
    const { searchParams } = new URL(request.url);
    const table = searchParams.get("table");

    // 如果没有指定表名，返回所有支持的表名列表
    if (!table) {
      return NextResponse.json({
        success: true,
        data: { tables: getSupportedTables() },
      });
    }

    // 验证表名
    if (!isValidTable(table)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_TABLE",
            message: `无效的表名: ${table}。支持的表: ${getSupportedTables().join(", ")}`,
          },
        },
        { status: 400 }
      );
    }

    // 获取表结构
    const schema = getTableSchema(table);

    return NextResponse.json({
      success: true,
      data: schema,
    });
  } catch (error) {
    console.error("Schema API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "获取表结构失败",
        },
      },
      { status: 500 }
    );
  }
}
