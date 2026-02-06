"use client";

import { useState } from "react";
import { Plus, Trash2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import type { ColumnMapping, FieldValidation, ValidationRule, ValidationRuleType } from "@/types";

interface ValidationRulesProps {
  mappings: ColumnMapping[];
  validations: FieldValidation[];
  onValidationsChange: (validations: FieldValidation[]) => void;
  disabled?: boolean;
}

const RULE_TYPES: { value: ValidationRuleType; label: string; description: string }[] = [
  { value: "minLength", label: "最小长度", description: "文本最小字符数" },
  { value: "maxLength", label: "最大长度", description: "文本最大字符数" },
  { value: "pattern", label: "正则表达式", description: "匹配指定的正则表达式" },
  { value: "min", label: "最小值", description: "数字的最小值" },
  { value: "max", label: "最大值", description: "数字的最大值" },
  { value: "enum", label: "枚举值", description: "值必须在指定列表中" },
];

export function ValidationRules({
  mappings,
  validations,
  onValidationsChange,
  disabled = false,
}: ValidationRulesProps) {
  const [selectedField, setSelectedField] = useState<string>("");

  // 获取字段的验证规则
  const getFieldValidation = (field: string): FieldValidation | undefined => {
    return validations.find((v) => v.field === field);
  };

  // 添加规则到字段
  const addRule = (field: string) => {
    const existingValidation = getFieldValidation(field);
    const newRule: ValidationRule = {
      type: "maxLength",
      value: 100,
      message: "",
    };

    if (existingValidation) {
      // 更新现有验证
      onValidationsChange(
        validations.map((v) =>
          v.field === field
            ? { ...v, rules: [...v.rules, newRule] }
            : v
        )
      );
    } else {
      // 添加新验证
      onValidationsChange([
        ...validations,
        { field, rules: [newRule] },
      ]);
    }
  };

  // 更新规则
  const updateRule = (
    field: string,
    ruleIndex: number,
    updates: Partial<ValidationRule>
  ) => {
    onValidationsChange(
      validations.map((v) =>
        v.field === field
          ? {
              ...v,
              rules: v.rules.map((r, i) =>
                i === ruleIndex ? { ...r, ...updates } : r
              ),
            }
          : v
      )
    );
  };

  // 删除规则
  const removeRule = (field: string, ruleIndex: number) => {
    onValidationsChange(
      validations
        .map((v) =>
          v.field === field
            ? { ...v, rules: v.rules.filter((_, i) => i !== ruleIndex) }
            : v
        )
        .filter((v) => v.rules.length > 0)
    );
  };

  // 获取规则类型的输入组件
  const getRuleValueInput = (
    field: string,
    rule: ValidationRule,
    ruleIndex: number
  ) => {
    switch (rule.type) {
      case "minLength":
      case "maxLength":
      case "min":
      case "max":
        return (
          <Input
            type="number"
            value={rule.value as number}
            onChange={(e) =>
              updateRule(field, ruleIndex, { value: Number(e.target.value) })
            }
            className="w-24"
            disabled={disabled}
          />
        );
      case "pattern":
        return (
          <Input
            type="text"
            value={rule.value as string}
            onChange={(e) => updateRule(field, ruleIndex, { value: e.target.value })}
            placeholder="^[a-zA-Z]+$"
            className="w-40"
            disabled={disabled}
          />
        );
      case "enum":
        return (
          <Input
            type="text"
            value={rule.value as string}
            onChange={(e) => updateRule(field, ruleIndex, { value: e.target.value })}
            placeholder="值1,值2,值3"
            className="w-40"
            disabled={disabled}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">数据验证规则</CardTitle>
        <CardDescription>
          为映射的字段添加自定义验证规则（可选）
        </CardDescription>
      </CardHeader>
      <CardContent>
        {mappings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <Info className="mb-2 h-8 w-8" />
            <p>请先配置列映射</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 字段选择器 */}
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Label className="text-sm">选择字段添加验证规则</Label>
                <Select
                  value={selectedField}
                  onValueChange={setSelectedField}
                  disabled={disabled}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="选择要验证的字段" />
                  </SelectTrigger>
                  <SelectContent>
                    {mappings.map((mapping) => (
                      <SelectItem key={mapping.targetField} value={mapping.targetField}>
                        <span className="flex items-center gap-2">
                          {mapping.sourceColumn} → {mapping.targetField}
                          {mapping.required && (
                            <Badge variant="outline" className="text-[10px]">
                              必填
                            </Badge>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                onClick={() => selectedField && addRule(selectedField)}
                disabled={disabled || !selectedField}
              >
                <Plus className="mr-2 h-4 w-4" />
                添加规则
              </Button>
            </div>

            {/* 已配置的验证规则 */}
            {validations.length > 0 && (
              <div className="mt-4 space-y-4">
                <div className="text-sm font-medium text-muted-foreground">
                  已配置的验证规则
                </div>
                {validations.map((fieldValidation) => (
                  <div
                    key={fieldValidation.field}
                    className="rounded-lg border bg-muted/30 p-3"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <Badge variant="secondary">{fieldValidation.field}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {fieldValidation.rules.length} 条规则
                      </span>
                    </div>
                    <div className="space-y-2">
                      {fieldValidation.rules.map((rule, ruleIndex) => (
                        <div
                          key={ruleIndex}
                          className="flex items-center gap-3 rounded border bg-background p-2"
                        >
                          {/* 规则类型 */}
                          <Select
                            value={rule.type}
                            onValueChange={(value: ValidationRuleType) =>
                              updateRule(fieldValidation.field, ruleIndex, {
                                type: value,
                                value: value === "pattern" || value === "enum" ? "" : 0,
                              })
                            }
                            disabled={disabled}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {RULE_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          {/* 规则值 */}
                          {getRuleValueInput(fieldValidation.field, rule, ruleIndex)}

                          {/* 错误消息 */}
                          <Input
                            type="text"
                            value={rule.message}
                            onChange={(e) =>
                              updateRule(fieldValidation.field, ruleIndex, {
                                message: e.target.value,
                              })
                            }
                            placeholder="自定义错误消息（可选）"
                            className="flex-1"
                            disabled={disabled}
                          />

                          {/* 删除按钮 */}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRule(fieldValidation.field, ruleIndex)}
                            disabled={disabled}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 提示 */}
            <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">验证规则说明</p>
                <ul className="mt-1 list-inside list-disc text-xs">
                  <li>必填验证会根据列映射配置自动应用</li>
                  <li>类型验证（数字、日期等）会根据数据类型自动应用</li>
                  <li>此处可添加额外的自定义验证规则</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ValidationRules;
