"use client";

import { Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ImportOptions as ImportOptionsType } from "@/types";

interface ImportOptionsProps {
  options: ImportOptionsType;
  onOptionsChange: (options: Partial<ImportOptionsType>) => void;
  disabled?: boolean;
}

export function ImportOptions({
  options,
  onOptionsChange,
  disabled = false,
}: ImportOptionsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">导入选项</CardTitle>
        <CardDescription>配置数据导入的行为</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 跳过空行 */}
        <div className="flex items-center space-x-3">
          <Checkbox
            id="skipEmptyRows"
            checked={options.skipEmptyRows}
            onCheckedChange={(checked) =>
              onOptionsChange({ skipEmptyRows: !!checked })
            }
            disabled={disabled}
          />
          <div className="space-y-0.5">
            <Label htmlFor="skipEmptyRows" className="text-sm font-medium">
              跳过空行
            </Label>
            <p className="text-xs text-muted-foreground">
              自动跳过 Excel 中的空白行
            </p>
          </div>
        </div>

        {/* 跳过错误行 */}
        <div className="flex items-center space-x-3">
          <Checkbox
            id="skipErrorRows"
            checked={options.skipErrorRows}
            onCheckedChange={(checked) =>
              onOptionsChange({ skipErrorRows: !!checked })
            }
            disabled={disabled}
          />
          <div className="space-y-0.5">
            <Label htmlFor="skipErrorRows" className="text-sm font-medium">
              跳过错误行
            </Label>
            <p className="text-xs text-muted-foreground">
              遇到验证失败的行时继续导入其他行
            </p>
          </div>
        </div>

        {/* 冲突更新 */}
        <div className="flex items-center space-x-3">
          <Checkbox
            id="updateOnConflict"
            checked={options.updateOnConflict}
            onCheckedChange={(checked) =>
              onOptionsChange({ updateOnConflict: !!checked })
            }
            disabled={disabled}
          />
          <div className="space-y-0.5">
            <Label htmlFor="updateOnConflict" className="text-sm font-medium">
              遇到重复时跳过
            </Label>
            <p className="text-xs text-muted-foreground">
              如果数据库中已存在相同记录，则跳过该行
            </p>
          </div>
        </div>

        {/* 批量大小 */}
        <div className="space-y-2">
          <Label htmlFor="batchSize" className="text-sm font-medium">
            批量大小
          </Label>
          <div className="flex items-center gap-3">
            <Input
              id="batchSize"
              type="number"
              value={options.batchSize}
              onChange={(e) =>
                onOptionsChange({ batchSize: parseInt(e.target.value, 10) || 100 })
              }
              min={1}
              max={1000}
              className="w-24"
              disabled={disabled}
            />
            <span className="text-sm text-muted-foreground">条/批</span>
          </div>
          <p className="text-xs text-muted-foreground">
            每批处理的数据行数，较大的值可能提高性能但增加内存使用
          </p>
        </div>

        {/* 提示信息 */}
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">导入说明</p>
            <ul className="mt-1 list-inside list-disc text-xs">
              <li>导入操作会将数据写入数据库，请确认映射配置正确</li>
              <li>建议先在测试环境验证，再导入生产数据</li>
              <li>大量数据导入可能需要较长时间</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ImportOptions;
