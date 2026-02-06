"use client";

import { FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SheetInfo } from "@/types";

interface SheetSelectorProps {
  sheets: SheetInfo[];
  selectedSheet: number;
  onSelectSheet: (index: number) => void;
  className?: string;
}

export function SheetSelector({
  sheets,
  selectedSheet,
  onSelectSheet,
  className,
}: SheetSelectorProps) {
  if (sheets.length === 0) {
    return null;
  }

  // 如果只有一个 sheet，显示简化版本
  if (sheets.length === 1) {
    const sheet = sheets[0];
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">{sheet.name}</p>
              <p className="text-sm text-muted-foreground">
                {sheet.rowCount.toLocaleString()} 行数据
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 多个 sheet，显示选择器
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">选择工作表</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <Select
          value={String(selectedSheet)}
          onValueChange={(value) => onSelectSheet(Number(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择要导入的工作表" />
          </SelectTrigger>
          <SelectContent>
            {sheets.map((sheet) => (
              <SelectItem key={sheet.index} value={String(sheet.index)}>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                  <span>{sheet.name}</span>
                  <span className="text-muted-foreground">
                    ({sheet.rowCount.toLocaleString()} 行)
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Sheet 列表预览 */}
        <div className="mt-4 grid gap-2">
          {sheets.map((sheet) => (
            <button
              key={sheet.index}
              onClick={() => onSelectSheet(sheet.index)}
              className={cn(
                "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                selectedSheet === sheet.index
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted"
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg",
                  selectedSheet === sheet.index
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    "font-medium truncate",
                    selectedSheet === sheet.index && "text-primary"
                  )}
                >
                  {sheet.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {sheet.rowCount.toLocaleString()} 行数据
                </p>
              </div>
              {selectedSheet === sheet.index && (
                <div className="h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
