import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import type { ApiResponse, HistoryResponse, ImportStatus } from "@/types";

/**
 * GET /api/history
 * 获取导入历史记录列表
 *
 * Query params:
 * - page: 页码（默认 1）
 * - pageSize: 每页数量（默认 20）
 * - status: 状态筛选（可选）
 * - startDate: 开始日期（可选）
 * - endDate: 结束日期（可选）
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<HistoryResponse>>> {
  try {
    const { searchParams } = new URL(request.url);

    // 分页参数
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("pageSize") || "20", 10))
    );

    // 筛选参数
    const status = searchParams.get("status") as ImportStatus | null;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // 构建查询条件
    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
      }
      if (endDate) {
        // 结束日期设置为当天结束
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        (where.createdAt as Record<string, unknown>).lte = end;
      }
    }

    // 查询总数
    const total = await prisma.importTask.count({ where });

    // 查询列表
    const tasks = await prisma.importTask.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        fileName: true,
        targetTable: true,
        status: true,
        totalRows: true,
        successCount: true,
        errorCount: true,
        createdAt: true,
        completedAt: true,
      },
    });

    const response: HistoryResponse = {
      items: tasks.map((task) => ({
        id: task.id,
        fileName: task.fileName,
        targetTable: task.targetTable,
        status: task.status as ImportStatus,
        totalRows: task.totalRows,
        successCount: task.successCount,
        errorCount: task.errorCount,
        createdAt: task.createdAt,
        completedAt: task.completedAt ?? undefined,
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("History API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "获取历史记录失败",
        },
      },
      { status: 500 }
    );
  }
}
