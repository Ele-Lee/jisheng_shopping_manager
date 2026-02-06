"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowRight, Check, AlertCircle, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { ColumnMapping, TargetTable, FieldInfo, DataType, TransformType } from "@/types";
import { getImportableFields, getRequiredFields } from "@/services/schema.service";

interface ColumnMapperProps {
  sourceColumns: string[];
  targetTable: TargetTable;
  mappings: ColumnMapping[];
  onMappingsChange: (mappings: ColumnMapping[]) => void;
  disabled?: boolean;
}

const DATA_TYPES: { value: DataType; label: string }[] = [
  { value: "string", label: "文本" },
  { value: "number", label: "数字" },
  { value: "boolean", label: "布尔值" },
  { value: "date", label: "日期" },
];

const TRANSFORM_TYPES: { value: TransformType; label: string }[] = [
  { value: "none", label: "无" },
  { value: "trim", label: "去除空格" },
  { value: "uppercase", label: "转大写" },
  { value: "lowercase", label: "转小写" },
];

export function ColumnMapper({
  sourceColumns,
  targetTable,
  mappings,
  onMappingsChange,
  disabled = false,
}: ColumnMapperProps) {
  const [targetFields, setTargetFields] = useState<FieldInfo[]>([]);
  const [requiredFields, setRequiredFields] = useState<FieldInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 获取目标表字段
  useEffect(() => {
    setIsLoading(true);
    try {
      const fields = getImportableFields(targetTable);
      const required = getRequiredFields(targetTable);
      setTargetFields(fields);
      setRequiredFields(required);
    } catch (error) {
      console.error("Failed to get table schema:", error);
    } finally {
      setIsLoading(false);
    }
  }, [targetTable]);

  // 自动映射（基于列名相似度）
  const autoMap = useCallback(() => {
    const newMappings: ColumnMapping[] = [];

    for (const sourceCol of sourceColumns) {
      const sourceColLower = sourceCol.toLowerCase().replace(/[_\s-]/g, "");
      
      // 查找匹配的目标字段
      const matchedField = targetFields.find((field) => {
        const fieldNameLower = field.name.toLowerCase().replace(/[_\s-]/g, "");
        return fieldNameLower === sourceColLower || 
               fieldNameLower.includes(sourceColLower) || 
               sourceColLower.includes(fieldNameLower);
      });

      if (matchedField) {
        newMappings.push({
          sourceColumn: sourceCol,
          targetField: matchedField.name,
          dataType: mapFieldTypeToDataType(matchedField.type),
          required: !matchedField.nullable && matchedField.defaultValue === undefined,
          defaultValue: matchedField.defaultValue,
          transform: "trim",
        });
      }
    }

    onMappingsChange(newMappings);
  }, [sourceColumns, targetFields, onMappingsChange]);

  // 添加映射
  const addMapping = () => {
    const unmappedSource = sourceColumns.find(
      (col) => !mappings.some((m) => m.sourceColumn === col)
    );
    const unmappedTarget = targetFields.find(
      (field) => !mappings.some((m) => m.targetField === field.name)
    );

    if (unmappedSource && unmappedTarget) {
      onMappingsChange([
        ...mappings,
        {
          sourceColumn: unmappedSource,
          targetField: unmappedTarget.name,
          dataType: mapFieldTypeToDataType(unmappedTarget.type),
          required: !unmappedTarget.nullable && unmappedTarget.defaultValue === undefined,
          defaultValue: unmappedTarget.defaultValue,
          transform: "trim",
        },
      ]);
    }
  };

  // 删除映射
  const removeMapping = (index: number) => {
    onMappingsChange(mappings.filter((_, i) => i !== index));
  };

  // 更新映射
  const updateMapping = (index: number, updates: Partial<ColumnMapping>) => {
    const newMappings = [...mappings];
    newMappings[index] = { ...newMappings[index], ...updates };

    // 如果更改了目标字段，更新数据类型和必填状态
    if (updates.targetField) {
      const field = targetFields.find((f) => f.name === updates.targetField);
      if (field) {
        newMappings[index].dataType = mapFieldTypeToDataType(field.type);
        newMappings[index].required = !field.nullable && field.defaultValue === undefined;
        newMappings[index].defaultValue = field.defaultValue;
      }
    }

    onMappingsChange(newMappings);
  };

  // 检查必填字段是否都已映射
  const getMissingRequiredFields = () => {
    return requiredFields.filter(
      (field) => !mappings.some((m) => m.targetField === field.name)
    );
  };

  const missingRequired = getMissingRequiredFields();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">列映射配置</CardTitle>
            <CardDescription>
              将 Excel 列映射到数据库字段
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={autoMap}
            disabled={disabled}
          >
            自动映射
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* 必填字段警告 */}
        {missingRequired.length > 0 && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">以下必填字段尚未映射：</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {missingRequired.map((field) => (
                  <Badge key={field.name} variant="outline" className="border-amber-300 text-amber-700">
                    {field.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 映射列表 */}
        <div className="space-y-3">
          {mappings.map((mapping, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3"
            >
              {/* 源列 */}
              <div className="flex-1">
                <Select
                  value={mapping.sourceColumn}
                  onValueChange={(value) =>
                    updateMapping(index, { sourceColumn: value })
                  }
                  disabled={disabled}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="选择 Excel 列" />
                  </SelectTrigger>
                  <SelectContent>
                    {sourceColumns.map((col) => (
                      <SelectItem key={col} value={col}>
                        {col}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />

              {/* 目标字段 */}
              <div className="flex-1">
                <Select
                  value={mapping.targetField}
                  onValueChange={(value) =>
                    updateMapping(index, { targetField: value })
                  }
                  disabled={disabled}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="选择数据库字段" />
                  </SelectTrigger>
                  <SelectContent>
                    {targetFields.map((field) => (
                      <SelectItem key={field.name} value={field.name}>
                        <span className="flex items-center gap-2">
                          {field.name}
                          {!field.nullable && field.defaultValue === undefined && (
                            <Badge variant="destructive" className="h-4 px-1 text-[10px]">
                              必填
                            </Badge>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 数据类型 */}
              <div className="w-24">
                <Select
                  value={mapping.dataType}
                  onValueChange={(value: DataType) =>
                    updateMapping(index, { dataType: value })
                  }
                  disabled={disabled}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DATA_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 转换 */}
              <div className="w-28">
                <Select
                  value={mapping.transform}
                  onValueChange={(value: TransformType) =>
                    updateMapping(index, { transform: value })
                  }
                  disabled={disabled}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRANSFORM_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 必填 */}
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`required-${index}`}
                  checked={mapping.required}
                  onCheckedChange={(checked) =>
                    updateMapping(index, { required: !!checked })
                  }
                  disabled={disabled}
                />
                <Label htmlFor={`required-${index}`} className="text-sm">
                  必填
                </Label>
              </div>

              {/* 删除按钮 */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeMapping(index)}
                disabled={disabled}
                className="shrink-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {/* 添加映射按钮 */}
          <Button
            variant="outline"
            className="w-full"
            onClick={addMapping}
            disabled={disabled || mappings.length >= Math.min(sourceColumns.length, targetFields.length)}
          >
            <Plus className="mr-2 h-4 w-4" />
            添加映射
          </Button>
        </div>

        {/* 映射统计 */}
        <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
          <span>
            已映射 {mappings.length} 个字段
          </span>
          {missingRequired.length === 0 && mappings.length > 0 && (
            <span className="flex items-center gap-1 text-green-600">
              <Check className="h-4 w-4" />
              所有必填字段已映射
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// 辅助函数：将数据库字段类型转换为数据类型
function mapFieldTypeToDataType(fieldType: string): DataType {
  switch (fieldType) {
    case "integer":
    case "bigint":
    case "float":
    case "decimal":
      return "number";
    case "boolean":
      return "boolean";
    case "date":
    case "datetime":
    case "timestamp":
      return "date";
    default:
      return "string";
  }
}

export default ColumnMapper;
