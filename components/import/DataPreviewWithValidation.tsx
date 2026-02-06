"use client";

import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import type { ColumnMapping, FieldValidation } from "@/types";
import { ValidationService, ValidationError } from "@/services/validation.service";
import { cn } from "@/lib/utils";

interface DataPreviewWithValidationProps {
  data: Record<string, unknown>[];
  columns: string[];
  mappings: ColumnMapping[];
  validations: FieldValidation[];
  totalRows: number;
  isLoading?: boolean;
}

interface CellData {
  value: unknown;
  errors: ValidationError[];
}

export function DataPreviewWithValidation({
  data,
  columns,
  mappings,
  validations,
  totalRows,
  isLoading = false,
}: DataPreviewWithValidationProps) {
  const [showOnlyErrors, setShowOnlyErrors] = useState(false);
  const pageSize = 20;

  // 执行验证
  const validationResult = useMemo(() => {
    if (mappings.length === 0) {
      return null;
    }
    return ValidationService.validateAll(data, mappings, validations);
  }, [data, mappings, validations]);

  // 获取每行的错误
  const rowErrors = useMemo(() => {
    if (!validationResult) return new Map<number, ValidationError[]>();
    
    const errorMap = new Map<number, ValidationError[]>();
    for (const error of validationResult.errors) {
      const existing = errorMap.get(error.rowIndex) || [];
      existing.push(error);
      errorMap.set(error.rowIndex, existing);
    }
    return errorMap;
  }, [validationResult]);

  // 过滤后的数据
  const filteredData = useMemo(() => {
    if (!showOnlyErrors) return data;
    return data.filter((_, index) => rowErrors.has(index));
  }, [data, showOnlyErrors, rowErrors]);

  // 生成映射后的列
  const mappedColumns = useMemo<ColumnDef<Record<string, unknown>>[]>(() => {
    if (mappings.length === 0) {
      // 如果没有映射，显示原始列
      return columns.map((col) => ({
        id: col,
        accessorKey: col,
        header: () => (
          <div className="font-medium">{col}</div>
        ),
        cell: ({ getValue }) => (
          <div className="max-w-[200px] truncate">
            {String(getValue() ?? "")}
          </div>
        ),
      }));
    }

    // 显示映射后的列
    return mappings.map((mapping) => ({
      id: mapping.targetField,
      accessorKey: mapping.sourceColumn,
      header: () => (
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">{mapping.targetField}</span>
          <span className="text-xs text-muted-foreground">
            ← {mapping.sourceColumn}
          </span>
        </div>
      ),
      cell: ({ row, getValue }) => {
        const rowIndex = data.indexOf(row.original);
        const cellErrors = rowErrors.get(rowIndex)?.filter(
          e => e.columnName === mapping.sourceColumn
        ) || [];
        const hasError = cellErrors.length > 0;
        const value = getValue();

        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={cn(
                    "max-w-[200px] truncate rounded px-1.5 py-0.5",
                    hasError && "bg-red-100 text-red-800"
                  )}
                >
                  {String(value ?? "")}
                </div>
              </TooltipTrigger>
              {hasError && (
                <TooltipContent side="top" className="max-w-xs">
                  <div className="space-y-1">
                    {cellErrors.map((error, i) => (
                      <div key={i} className="flex items-start gap-1 text-sm">
                        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-red-500" />
                        <span>{error.message}</span>
                      </div>
                    ))}
                  </div>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        );
      },
    }));
  }, [columns, mappings, data, rowErrors]);

  // 行号列
  const rowNumberColumn: ColumnDef<Record<string, unknown>> = {
    id: "_rowNumber",
    header: () => <div className="w-12 text-center">#</div>,
    cell: ({ row }) => {
      const rowIndex = data.indexOf(row.original);
      const hasError = rowErrors.has(rowIndex);
      return (
        <div
          className={cn(
            "flex w-12 items-center justify-center gap-1",
            hasError && "text-red-600"
          )}
        >
          {hasError && <AlertCircle className="h-3 w-3" />}
          <span>{rowIndex + 2}</span>
        </div>
      );
    },
  };

  const table = useReactTable({
    data: filteredData,
    columns: [rowNumberColumn, ...mappedColumns],
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize,
      },
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[400px] w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">数据预览与验证</CardTitle>
            <CardDescription>
              {mappings.length > 0
                ? "预览映射后的数据并查看验证结果"
                : "预览原始 Excel 数据"}
            </CardDescription>
          </div>
          {validationResult && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowOnlyErrors(!showOnlyErrors)}
              className={showOnlyErrors ? "border-red-300 bg-red-50" : ""}
            >
              {showOnlyErrors ? (
                <>
                  <Eye className="mr-2 h-4 w-4" />
                  显示全部
                </>
              ) : (
                <>
                  <EyeOff className="mr-2 h-4 w-4" />
                  只显示错误
                </>
              )}
            </Button>
          )}
        </div>

        {/* 验证结果摘要 */}
        {validationResult && (
          <div className="mt-4 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-lg border px-3 py-1.5">
              <span className="text-sm text-muted-foreground">总行数</span>
              <Badge variant="secondary">{validationResult.totalRowCount}</Badge>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span className="text-sm text-green-700">通过</span>
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                {validationResult.validRowCount}
              </Badge>
            </div>
            {validationResult.invalidRowCount > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span className="text-sm text-red-700">错误</span>
                <Badge variant="secondary" className="bg-red-100 text-red-700">
                  {validationResult.invalidRowCount}
                </Badge>
              </div>
            )}
            {validationResult.errors.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg border px-3 py-1.5">
                <span className="text-sm text-muted-foreground">错误总数</span>
                <Badge variant="destructive">{validationResult.errors.length}</Badge>
              </div>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {/* 表格 */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="whitespace-nowrap">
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
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => {
                  const rowIndex = data.indexOf(row.original);
                  const hasError = rowErrors.has(rowIndex);
                  return (
                    <TableRow
                      key={row.id}
                      className={cn(hasError && "bg-red-50/50")}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-2">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={table.getAllColumns().length}
                    className="h-24 text-center"
                  >
                    {showOnlyErrors ? "没有错误数据" : "暂无数据"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* 分页 */}
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            显示 {filteredData.length} 行中的{" "}
            {Math.min(
              table.getState().pagination.pageIndex * pageSize + 1,
              filteredData.length
            )}{" "}
            -{" "}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * pageSize,
              filteredData.length
            )}{" "}
            行
            {totalRows > data.length && (
              <span className="ml-2 text-muted-foreground">
                （共 {totalRows} 行，预览前 {data.length} 行）
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-4 w-4" />
              上一页
            </Button>
            <span className="text-sm text-muted-foreground">
              第 {table.getState().pagination.pageIndex + 1} /{" "}
              {table.getPageCount()} 页
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              下一页
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 错误详情（如果有） */}
        {validationResult && validationResult.errors.length > 0 && validationResult.errors.length <= 10 && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
            <div className="mb-2 flex items-center gap-2 font-medium text-red-800">
              <AlertCircle className="h-4 w-4" />
              验证错误详情
            </div>
            <div className="max-h-40 overflow-auto">
              <ul className="space-y-1 text-sm text-red-700">
                {validationResult.errors.slice(0, 10).map((error, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="shrink-0 text-red-500">行 {error.rowNumber}:</span>
                    <span>{error.message}</span>
                  </li>
                ))}
                {validationResult.errors.length > 10 && (
                  <li className="text-red-500">
                    ... 还有 {validationResult.errors.length - 10} 个错误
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

export default DataPreviewWithValidation;
