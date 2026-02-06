"use client";

import { CheckCircle2, XCircle, AlertTriangle, FileText, Download, RotateCcw } from "lucide-react";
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
import type { ImportTaskDetail, ImportError } from "@/types";

interface ImportResultProps {
  task: ImportTaskDetail;
  onReset?: () => void;
  onViewHistory?: () => void;
}

export function ImportResult({ task, onReset, onViewHistory }: ImportResultProps) {
  const isSuccess = task.status === "completed" && task.errorCount === 0;
  const isPartialSuccess = task.status === "completed" && task.errorCount > 0;
  const isFailed = task.status === "failed";

  // 导出错误为 CSV
  const exportErrorsToCSV = () => {
    if (!task.errors || task.errors.length === 0) return;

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
    link.download = `import_errors_${task.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 结果卡片 */}
      <Card
        className={
          isSuccess
            ? "border-green-200 bg-green-50"
            : isPartialSuccess
            ? "border-amber-200 bg-amber-50"
            : "border-red-200 bg-red-50"
        }
      >
        <CardContent className="flex flex-col items-center justify-center py-12">
          {isSuccess && (
            <>
              <CheckCircle2 className="h-16 w-16 text-green-600" />
              <h2 className="mt-4 text-2xl font-bold text-green-800">
                导入成功
              </h2>
              <p className="mt-2 text-green-700">
                共 {task.successCount} 条数据已成功导入到 {task.targetTable} 表
              </p>
            </>
          )}
          {isPartialSuccess && (
            <>
              <AlertTriangle className="h-16 w-16 text-amber-600" />
              <h2 className="mt-4 text-2xl font-bold text-amber-800">
                部分导入成功
              </h2>
              <p className="mt-2 text-amber-700">
                成功导入 {task.successCount} 条，失败 {task.errorCount} 条
              </p>
            </>
          )}
          {isFailed && (
            <>
              <XCircle className="h-16 w-16 text-red-600" />
              <h2 className="mt-4 text-2xl font-bold text-red-800">
                导入失败
              </h2>
              <p className="mt-2 text-red-700">
                导入过程中发生错误，请检查数据后重试
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* 统计信息 */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="text-3xl font-bold">{task.totalRows}</div>
            <div className="text-sm text-muted-foreground">总行数</div>
          </CardContent>
        </Card>
        <Card className="border-green-200">
          <CardContent className="pt-6 text-center">
            <div className="text-3xl font-bold text-green-600">
              {task.successCount}
            </div>
            <div className="text-sm text-green-700">成功导入</div>
          </CardContent>
        </Card>
        <Card className={task.errorCount > 0 ? "border-red-200" : ""}>
          <CardContent className="pt-6 text-center">
            <div
              className={`text-3xl font-bold ${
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
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="text-3xl font-bold">
              {task.totalRows > 0
                ? Math.round((task.successCount / task.totalRows) * 100)
                : 0}
              %
            </div>
            <div className="text-sm text-muted-foreground">成功率</div>
          </CardContent>
        </Card>
      </div>

      {/* 任务信息 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">任务详情</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">任务 ID</dt>
              <dd className="font-medium">{task.id}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">目标表</dt>
              <dd className="font-medium">{task.targetTable}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">文件名</dt>
              <dd className="font-medium">{task.fileName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">状态</dt>
              <dd>
                <Badge
                  variant={
                    isSuccess
                      ? "default"
                      : isPartialSuccess
                      ? "secondary"
                      : "destructive"
                  }
                >
                  {isSuccess ? "成功" : isPartialSuccess ? "部分成功" : "失败"}
                </Badge>
              </dd>
            </div>
            {task.startedAt && (
              <div>
                <dt className="text-muted-foreground">开始时间</dt>
                <dd className="font-medium">
                  {new Date(task.startedAt).toLocaleString()}
                </dd>
              </div>
            )}
            {task.completedAt && (
              <div>
                <dt className="text-muted-foreground">完成时间</dt>
                <dd className="font-medium">
                  {new Date(task.completedAt).toLocaleString()}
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
              <CardTitle className="text-base">错误详情</CardTitle>
              <CardDescription>
                共 {task.errorCount} 条错误
                {task.errorPagination && task.errorPagination.total > 50 && (
                  <span>（显示前 50 条）</span>
                )}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportErrorsToCSV}>
              <Download className="mr-2 h-4 w-4" />
              导出错误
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

      {/* 操作按钮 */}
      <div className="flex items-center justify-center gap-4">
        <Button variant="outline" onClick={onReset}>
          <RotateCcw className="mr-2 h-4 w-4" />
          重新导入
        </Button>
        <Button onClick={onViewHistory}>
          <FileText className="mr-2 h-4 w-4" />
          查看历史
        </Button>
      </div>
    </div>
  );
}

export default ImportResult;
