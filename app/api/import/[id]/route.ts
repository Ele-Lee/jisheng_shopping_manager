import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import type { ApiResponse, ImportTaskDetail, ImportStatus } from "@/types";

/**
 * GET /api/import/[id]
 * 获取导入任务状态和详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<ImportTaskDetail>>> {
  try {
    const taskId = parseInt(params.id, 10);

    if (isNaN(taskId)) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "INVALID_ID", message: "无效的任务 ID" },
        },
        { status: 400 }
      );
    }

    // 获取任务详情
    const task = await prisma.importTask.findUnique({
      where: { id: taskId },
      include: {
        errors: {
          take: 50, // 限制返回的错误数量
          orderBy: { rowNumber: "asc" },
        },
      },
    });

    if (!task) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "任务不存在" },
        },
        { status: 404 }
      );
    }

    // 获取错误总数
    const errorTotal = await prisma.importError.count({
      where: { taskId },
    });

    // 计算进度
    const progress =
      task.status === "completed" || task.status === "failed"
        ? 100
        : task.totalRows > 0
        ? Math.round(
            ((task.successCount + task.errorCount) / task.totalRows) * 100
          )
        : 0;

    const taskDetail: ImportTaskDetail = {
      id: task.id,
      fileName: task.fileName,
      filePath: task.filePath ?? undefined,
      targetTable: task.targetTable,
      status: task.status as ImportStatus,
      totalRows: task.totalRows,
      successCount: task.successCount,
      errorCount: task.errorCount,
      columnMapping: task.columnMapping as Record<string, unknown> | undefined,
      validationRules: task.validationRules as Record<string, unknown> | undefined,
      errorSummary: task.errorSummary as Record<string, unknown> | undefined,
      createdAt: task.createdAt,
      startedAt: task.startedAt ?? undefined,
      completedAt: task.completedAt ?? undefined,
      progress,
      errors: task.errors.map((e) => ({
        id: e.id,
        taskId: e.taskId,
        rowNumber: e.rowNumber,
        columnName: e.columnName ?? undefined,
        errorType: e.errorType as "required" | "type_mismatch" | "format_invalid" | "length_exceeded" | "reference_invalid" | "unique_violation",
        errorMessage: e.errorMessage ?? "",
        rawValue: e.rawValue ?? undefined,
        createdAt: e.createdAt,
      })),
      errorPagination: {
        page: 1,
        pageSize: 50,
        total: errorTotal,
        totalPages: Math.ceil(errorTotal / 50),
      },
    };

    return NextResponse.json({
      success: true,
      data: taskDetail,
    });
  } catch (error) {
    console.error("Get task detail error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "获取任务详情失败",
        },
      },
      { status: 500 }
    );
  }
}
