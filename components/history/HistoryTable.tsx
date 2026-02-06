"use client";

import { useState, useEffect, useCallback } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Loader2, Eye, Calendar, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { ImportTaskSummary, ImportStatus, Pagination } from "@/types";
import { formatDate, formatFileSize } from "@/lib/utils";

interface HistoryTableProps {
  onViewDetail?: (taskId: number) => void;
}

export function HistoryTable({ onViewDetail }: HistoryTableProps) {
  const [data, setData] = useState<ImportTaskSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 筛选条件
  const [statusFilter, setStatusFilter] = useState<ImportStatus | "all">("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // 加载数据
  const loadData = useCallback(async (page: number = 1) => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
      });

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (startDate) {
        params.set("startDate", startDate);
      }
      if (endDate) {
        params.set("endDate", endDate);
      }

      const response = await fetch(`/api/history?${params}`);
      const result = await response.json();

      if (!response.ok) {
        setError(result.error?.message || "获取历史记录失败");
        return;
      }

      setData(result.data.items);
      setPagination(result.data.pagination);
    } catch (err) {
      setError("网络错误，请检查连接");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, startDate, endDate]);

  useEffect(() => {
    loadData(1);
  }, [statusFilter, startDate, endDate]);

  const getStatusBadge = (status: ImportStatus) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-700">完成</Badge>;
      case "failed":
        return <Badge variant="destructive">失败</Badge>;
      case "processing":
        return <Badge variant="secondary">处理中</Badge>;
      case "pending":
        return <Badge variant="outline">等待中</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const columns: ColumnDef<ImportTaskSummary>[] = [
    {
      id: "id",
      accessorKey: "id",
      header: () => <div className="w-16 text-center">ID</div>,
      cell: ({ getValue }) => (
        <div className="w-16 text-center font-mono text-sm">
          {String(getValue())}
        </div>
      ),
    },
    {
      id: "fileName",
      accessorKey: "fileName",
      header: () => <div>文件名</div>,
      cell: ({ getValue }) => (
        <div className="max-w-[200px] truncate font-medium">
          {String(getValue())}
        </div>
      ),
    },
    {
      id: "targetTable",
      accessorKey: "targetTable",
      header: () => <div>目标表</div>,
      cell: ({ getValue }) => (
        <Badge variant="outline">{String(getValue())}</Badge>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: () => <div className="text-center">状态</div>,
      cell: ({ getValue }) => (
        <div className="text-center">
          {getStatusBadge(getValue() as ImportStatus)}
        </div>
      ),
    },
    {
      id: "stats",
      header: () => <div className="text-center">导入统计</div>,
      cell: ({ row }) => {
        const task = row.original;
        return (
          <div className="text-center text-sm">
            <span className="text-green-600">{task.successCount}</span>
            <span className="text-muted-foreground"> / </span>
            <span className={task.errorCount > 0 ? "text-red-600" : ""}>
              {task.errorCount}
            </span>
            <span className="text-muted-foreground"> / {task.totalRows}</span>
          </div>
        );
      },
    },
    {
      id: "createdAt",
      accessorKey: "createdAt",
      header: () => <div>创建时间</div>,
      cell: ({ getValue }) => (
        <div className="text-sm text-muted-foreground">
          {formatDate(new Date(getValue() as string))}
        </div>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-center">操作</div>,
      cell: ({ row }) => (
        <div className="text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewDetail?.(row.original.id)}
          >
            <Eye className="mr-1 h-4 w-4" />
            查看
          </Button>
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: pagination.totalPages,
  });

  const handlePageChange = (newPage: number) => {
    loadData(newPage);
  };

  return (
    <div className="space-y-4">
      {/* 筛选器 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            筛选条件
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <Label className="text-sm">状态</Label>
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as ImportStatus | "all")}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="completed">完成</SelectItem>
                  <SelectItem value="failed">失败</SelectItem>
                  <SelectItem value="processing">处理中</SelectItem>
                  <SelectItem value="pending">等待中</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-40">
              <Label className="text-sm">开始日期</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div className="w-40">
              <Label className="text-sm">结束日期</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setStatusFilter("all");
                setStartDate("");
                setEndDate("");
              }}
            >
              重置
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 数据表格 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">导入历史</CardTitle>
          <CardDescription>
            共 {pagination.total} 条记录
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-12 text-destructive">
              {error}
            </div>
          ) : data.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              暂无导入记录
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <TableHead key={header.id}>
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* 分页 */}
              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  第 {pagination.page} / {pagination.totalPages} 页，
                  共 {pagination.total} 条
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    上一页
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                  >
                    下一页
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default HistoryTable;
