"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  Loader2,
  Clock,
  Database,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import type { ImportTaskDetail, ImportStatus } from "@/types";
import { formatDate } from "@/lib/utils";

interface HistoryDetailProps {
  taskId: number;
  onBack?: () => void;
}

export function HistoryDetail({ taskId, onBack }: HistoryDetailProps) {
  const [task, setTask] = useState<ImportTaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTaskDetail();
  }, [taskId]);

  const loadTaskDetail = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/history/${taskId}`);
      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message || "获取任务详情失败");
        return;
      }

      setTask(data.data);
    } catch (err) {
      setError("网络错误，请检查连接");
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: ImportStatus) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-green-100 text-green-700">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            完成
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="mr-1 h-3 w-3" />
            失败
          </Badge>
        );
      case "processing":
        return (
          <Badge variant="secondary">
            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            处理中
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline">
            <Clock className="mr-1 h-3 w-3" />
            等待中
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // 导出错误为 CSV
  const exportErrorsToCSV = () => {
    if (!task?.errors || task.errors.length === 0) return;

    const headers = ["行号", "列名", "错误类型", "错误信息", "原始值"];
    const rows = task.errors.map((error) => [
      error.rowNumber,
      error.columnName || "",
      error.errorType,
      error.errorMessage,
      error.rawValue || "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `import_errors_${taskId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <XCircle className="h-12 w-12 text-destructive" />
          <p className="mt-4 text-destructive">{error}</p>
          <Button variant="outline" onClick={onBack} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回列表
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!task) {
    return null;
  }

  const isSuccess = task.status === "completed" && task.errorCount === 0;
  const isPartialSuccess = task.status === "completed" && task.errorCount > 0;

  return (
    <div className="space-y-6">
      {/* 返回按钮 */}
      <Button variant="outline" onClick={onBack}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        返回列表
      </Button>

      {/* 任务概览 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {task.fileName}
              </CardTitle>
              <CardDescription>任务 ID: {task.id}</CardDescription>
            </div>
            {getStatusBadge(task.status)}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-lg border p-3 text-center">
              <div className="text-2xl font-bold">{task.totalRows}</div>
              <div className="text-sm text-muted-foreground">总行数</div>
            </div>
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
              <div className="text-2xl font-bold text-green-600">
                {task.successCount}
              </div>
              <div className="text-sm text-green-700">成功</div>
            </div>
            <div
              className={`rounded-lg border p-3 text-center ${
                task.errorCount > 0
                  ? "border-red-200 bg-red-50"
                  : "border-muted"
              }`}
            >
              <div
                className={`text-2xl font-bold ${
                  task.errorCount > 0 ? "text-red-600" : "text-muted-foreground"
                }`}
              >
                {task.errorCount}
              </div>
              <div
                className={`text-sm ${
                  task.errorCount > 0 ? "text-red-700" : "text-muted-foreground"
                }`}
              >
                失败
              </div>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <div className="text-2xl font-bold">
                {task.totalRows > 0
                  ? Math.round((task.successCount / task.totalRows) * 100)
                  : 0}
                %
              </div>
              <div className="text-sm text-muted-foreground">成功率</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 任务详情 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">任务详情</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">目标表</dt>
              <dd className="font-medium flex items-center gap-1">
                <Database className="h-4 w-4" />
                {task.targetTable}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">创建时间</dt>
              <dd className="font-medium">
                {formatDate(new Date(task.createdAt))}
              </dd>
            </div>
            {task.startedAt && (
              <div>
                <dt className="text-muted-foreground">开始时间</dt>
                <dd className="font-medium">
                  {formatDate(new Date(task.startedAt))}
                </dd>
              </div>
            )}
            {task.completedAt && (
              <div>
                <dt className="text-muted-foreground">完成时间</dt>
                <dd className="font-medium">
                  {formatDate(new Date(task.completedAt))}
                </dd>
              </div>
            )}
            {task.startedAt && task.completedAt && (
              <div>
                <dt className="text-muted-foreground">耗时</dt>
                <dd className="font-medium">
                  {Math.round(
                    (new Date(task.completedAt).getTime() -
                      new Date(task.startedAt).getTime()) /
                      1000
                  )}
                  秒
                </dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      {/* 错误列表 */}
      {task.errors && task.errors.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                错误详情
              </CardTitle>
              <CardDescription>
                共 {task.errorCount} 条错误
                {task.errorPagination && task.errorPagination.total > 100 && (
                  <span>（显示前 100 条）</span>
                )}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportErrorsToCSV}>
              <Download className="mr-2 h-4 w-4" />
              导出 CSV
            </Button>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">行号</TableHead>
                    <TableHead className="w-32">列名</TableHead>
                    <TableHead className="w-32">错误类型</TableHead>
                    <TableHead>错误信息</TableHead>
                    <TableHead className="w-40">原始值</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {task.errors.map((error, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">
                        {error.rowNumber}
                      </TableCell>
                      <TableCell>{error.columnName || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{error.errorType}</Badge>
                      </TableCell>
                      <TableCell>{error.errorMessage}</TableCell>
                      <TableCell className="max-w-[160px] truncate">
                        {error.rawValue || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default HistoryDetail;
