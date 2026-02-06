"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { ImportStatus, ImportTaskDetail } from "@/types";

interface ImportProgressProps {
  taskId: number;
  onComplete?: (task: ImportTaskDetail) => void;
  onError?: (error: string) => void;
}

export function ImportProgress({ taskId, onComplete, onError }: ImportProgressProps) {
  const [task, setTask] = useState<ImportTaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 轮询获取任务状态
  const fetchTaskStatus = useCallback(async () => {
    try {
      const response = await fetch(`/api/import/${taskId}`);
      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message || "获取任务状态失败");
        onError?.(data.error?.message || "获取任务状态失败");
        return false;
      }

      setTask(data.data);
      setIsLoading(false);

      // 检查是否完成
      if (data.data.status === "completed" || data.data.status === "failed") {
        onComplete?.(data.data);
        return false; // 停止轮询
      }

      return true; // 继续轮询
    } catch (err) {
      setError("网络错误，请检查连接");
      setIsLoading(false);
      return false;
    }
  }, [taskId, onComplete, onError]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    const startPolling = async () => {
      const shouldContinue = await fetchTaskStatus();
      if (shouldContinue) {
        intervalId = setInterval(async () => {
          const shouldContinue = await fetchTaskStatus();
          if (!shouldContinue && intervalId) {
            clearInterval(intervalId);
          }
        }, 1000); // 每秒轮询一次
      }
    };

    startPolling();

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [fetchTaskStatus]);

  const getStatusIcon = (status: ImportStatus) => {
    switch (status) {
      case "pending":
        return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;
      case "processing":
        return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "failed":
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: ImportStatus) => {
    switch (status) {
      case "pending":
        return "等待中";
      case "processing":
        return "处理中";
      case "completed":
        return "已完成";
      case "failed":
        return "失败";
      default:
        return status;
    }
  };

  const getStatusVariant = (status: ImportStatus): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "completed":
        return "default";
      case "failed":
        return "destructive";
      case "processing":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">加载中...</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex items-center justify-center py-12">
          <XCircle className="h-8 w-8 text-destructive" />
          <span className="ml-3 text-destructive">{error}</span>
        </CardContent>
      </Card>
    );
  }

  if (!task) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              {getStatusIcon(task.status)}
              导入进度
            </CardTitle>
            <CardDescription>
              任务 ID: {task.id} | 目标表: {task.targetTable}
            </CardDescription>
          </div>
          <Badge variant={getStatusVariant(task.status)}>
            {getStatusLabel(task.status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 进度条 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">导入进度</span>
            <span className="font-medium">{task.progress}%</span>
          </div>
          <Progress value={task.progress} className="h-3" />
        </div>

        {/* 统计信息 */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border p-4 text-center">
            <div className="text-2xl font-bold">{task.totalRows}</div>
            <div className="text-sm text-muted-foreground">总行数</div>
          </div>
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-center">
            <div className="text-2xl font-bold text-green-600">
              {task.successCount}
            </div>
            <div className="text-sm text-green-700">成功</div>
          </div>
          <div
            className={`rounded-lg border p-4 text-center ${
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
        </div>

        {/* 处理时间 */}
        {task.startedAt && (
          <div className="text-sm text-muted-foreground">
            开始时间: {new Date(task.startedAt).toLocaleString()}
            {task.completedAt && (
              <>
                {" | "}
                完成时间: {new Date(task.completedAt).toLocaleString()}
                {" | "}
                耗时: {Math.round((new Date(task.completedAt).getTime() - new Date(task.startedAt).getTime()) / 1000)}秒
              </>
            )}
          </div>
        )}

        {/* 错误提示 */}
        {task.errorCount > 0 && task.errors && task.errors.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="mb-2 flex items-center gap-2 font-medium text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              部分行导入失败
            </div>
            <div className="max-h-40 overflow-auto">
              <ul className="space-y-1 text-sm text-amber-700">
                {task.errors.slice(0, 5).map((error, i) => (
                  <li key={i}>
                    行 {error.rowNumber}: {error.errorMessage}
                  </li>
                ))}
                {task.errors.length > 5 && (
                  <li className="text-amber-600">
                    ... 还有 {task.errorCount - 5} 个错误
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ImportProgress;
