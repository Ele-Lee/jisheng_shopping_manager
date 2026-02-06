"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle, Loader2, Database, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FileUploader } from "@/components/import/FileUploader";
import { SheetSelector } from "@/components/import/SheetSelector";
import { DataPreview } from "@/components/import/DataPreview";
import { ColumnMapper } from "@/components/import/ColumnMapper";
import { ValidationRules } from "@/components/import/ValidationRules";
import { DataPreviewWithValidation } from "@/components/import/DataPreviewWithValidation";
import { ImportOptions } from "@/components/import/ImportOptions";
import { ImportProgress } from "@/components/import/ImportProgress";
import { ImportResult } from "@/components/import/ImportResult";
import { useImportStore } from "@/stores/import.store";
import { getSupportedTables, getRequiredFields } from "@/services/schema.service";
import type { UploadResponse, PreviewResponse, TargetTable, ColumnMapping, ImportTaskDetail } from "@/types";

// 导入步骤
const steps = [
  { id: "upload", title: "上传文件", description: "选择 Excel 文件" },
  { id: "preview", title: "预览数据", description: "确认数据内容" },
  { id: "mapping", title: "配置映射", description: "设置列映射" },
  { id: "import", title: "执行导入", description: "导入到数据库" },
  { id: "result", title: "导入结果", description: "查看结果" },
];

export default function ImportPage() {
  const router = useRouter();
  const {
    fileId,
    fileName,
    sheets,
    selectedSheet,
    columns,
    previewData,
    totalRows,
    targetTable,
    mappings,
    validations,
    options,
    taskId,
    step,
    isLoading,
    error,
    setUploadResult,
    setSelectedSheet,
    setPreviewData,
    setTargetTable,
    setMappings,
    setValidations,
    setOptions,
    setTaskId,
    setStep,
    setLoading,
    setError,
    reset,
  } = useImportStore();

  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportTaskDetail | null>(null);

  // 获取支持的表
  const supportedTables = getSupportedTables();

  // 获取当前步骤索引
  const currentStepIndex = steps.findIndex((s) => s.id === step);

  // 检查映射是否完整
  const isMappingComplete = useCallback(() => {
    if (!targetTable || mappings.length === 0) return false;
    
    // 检查所有必填字段是否都已映射
    const requiredFields = getRequiredFields(targetTable);
    const mappedFields = mappings.map(m => m.targetField);
    
    return requiredFields.every(field => mappedFields.includes(field.name));
  }, [targetTable, mappings]);

  // 上传成功处理
  const handleUploadSuccess = useCallback(
    (result: UploadResponse) => {
      setUploadResult(result);
      // 自动加载第一个 sheet 的预览
      loadPreview(result.fileId, 0);
    },
    [setUploadResult]
  );

  // 加载预览数据
  const loadPreview = async (fId: string, sheetIndex: number) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/preview?fileId=${fId}&sheet=${sheetIndex}&limit=100`
      );
      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message || "获取预览数据失败");
        return;
      }

      setPreviewData(data as PreviewResponse);
    } catch (err) {
      setError("网络错误，请检查连接后重试");
    } finally {
      setLoading(false);
    }
  };

  // 切换 Sheet
  const handleSelectSheet = useCallback(
    (index: number) => {
      setSelectedSheet(index);
      if (fileId) {
        loadPreview(fileId, index);
      }
    },
    [fileId, setSelectedSheet]
  );

  // 选择目标表
  const handleSelectTable = useCallback(
    (table: TargetTable) => {
      setTargetTable(table);
      // 重置映射
      setMappings([]);
      setValidations([]);
    },
    [setTargetTable, setMappings, setValidations]
  );

  // 更新映射
  const handleMappingsChange = useCallback(
    (newMappings: ColumnMapping[]) => {
      setMappings(newMappings);
    },
    [setMappings]
  );

  // 下一步
  const handleNext = () => {
    if (step === "upload" && fileId) {
      setStep("preview");
    } else if (step === "preview") {
      setStep("mapping");
    } else if (step === "mapping") {
      setStep("import");
    }
  };

  // 上一步
  const handleBack = () => {
    if (step === "preview") {
      setStep("upload");
    } else if (step === "mapping") {
      setStep("preview");
    } else if (step === "import") {
      setStep("mapping");
    }
  };

  // 重新开始
  const handleReset = () => {
    reset();
    setImportResult(null);
    setIsImporting(false);
  };

  // 执行导入
  const handleStartImport = async () => {
    if (!fileId || !targetTable || mappings.length === 0) return;

    setIsImporting(true);
    setError(null);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileId,
          sheetIndex: selectedSheet,
          targetTable,
          mappings,
          validations,
          options,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message || "启动导入任务失败");
        setIsImporting(false);
        return;
      }

      setTaskId(data.data.taskId);
    } catch (err) {
      setError("网络错误，请检查连接后重试");
      setIsImporting(false);
    }
  };

  // 导入完成回调
  const handleImportComplete = useCallback((task: ImportTaskDetail) => {
    setImportResult(task);
    setIsImporting(false);
    setStep("result");
  }, [setStep]);

  // 查看历史
  const handleViewHistory = () => {
    router.push("/history");
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">导入 Excel</h1>
          <p className="text-muted-foreground">
            上传 Excel 文件，配置映射，导入数据库
          </p>
        </div>
        {fileId && (
          <Button variant="outline" onClick={handleReset}>
            重新开始
          </Button>
        )}
      </div>

      {/* 步骤指示器 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            {steps.map((s, index) => (
              <div key={s.id} className="flex items-center">
                <div className="flex items-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                      index < currentStepIndex
                        ? "border-primary bg-primary text-primary-foreground"
                        : index === currentStepIndex
                        ? "border-primary text-primary"
                        : "border-muted text-muted-foreground"
                    }`}
                  >
                    {index < currentStepIndex ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <span className="font-medium">{index + 1}</span>
                    )}
                  </div>
                  <div className="ml-3 hidden sm:block">
                    <p
                      className={`text-sm font-medium ${
                        index <= currentStepIndex
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {s.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.description}
                    </p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`mx-4 h-0.5 w-12 sm:w-24 ${
                      index < currentStepIndex ? "bg-primary" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 错误提示 */}
      {error && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="p-4">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* 步骤内容 */}
      {step === "upload" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* 左侧：文件上传 */}
          <div className="space-y-6">
            <FileUploader
              onUploadSuccess={handleUploadSuccess}
              onUploadError={setError}
            />
          </div>

          {/* 右侧：提示 */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <ArrowLeft className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-lg font-medium">请先上传 Excel 文件</p>
                <p className="text-muted-foreground mt-1">
                  在左侧上传文件后，这里将显示数据预览
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {step === "preview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* 左侧：文件信息 / Sheet 选择 */}
          <div className="space-y-6">
            {/* 文件信息 */}
            {fileName && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">已上传文件</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="font-medium truncate">{fileName}</p>
                </CardContent>
              </Card>
            )}

            {/* Sheet 选择器 */}
            {sheets.length > 0 && (
              <SheetSelector
                sheets={sheets}
                selectedSheet={selectedSheet}
                onSelectSheet={handleSelectSheet}
              />
            )}
          </div>

          {/* 右侧：数据预览 */}
          <div className="lg:col-span-2">
            <DataPreview
              columns={columns}
              data={previewData}
              totalRows={totalRows}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}

      {step === "mapping" && (
        <div className="space-y-6">
          {/* 目标表选择 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="h-5 w-5" />
                选择目标数据表
              </CardTitle>
              <CardDescription>
                选择要导入数据的目标数据库表
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Select
                  value={targetTable || ""}
                  onValueChange={(value) => handleSelectTable(value as TargetTable)}
                >
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="请选择目标表" />
                  </SelectTrigger>
                  <SelectContent>
                    {supportedTables.map((table) => (
                      <SelectItem key={table} value={table}>
                        <span className="flex items-center gap-2">
                          <Database className="h-4 w-4" />
                          {table}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {targetTable && (
                  <Badge variant="outline">
                    已选择: {targetTable}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          {targetTable && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* 列映射 */}
              <ColumnMapper
                sourceColumns={columns}
                targetTable={targetTable}
                mappings={mappings}
                onMappingsChange={handleMappingsChange}
              />

              {/* 验证规则 */}
              <ValidationRules
                mappings={mappings}
                validations={validations}
                onValidationsChange={setValidations}
              />
            </div>
          )}

          {/* 带验证的数据预览 */}
          {targetTable && mappings.length > 0 && (
            <DataPreviewWithValidation
              data={previewData}
              columns={columns}
              mappings={mappings}
              validations={validations}
              totalRows={totalRows}
              isLoading={isLoading}
            />
          )}
        </div>
      )}

      {step === "import" && (
        <div className="space-y-6">
          {/* 导入配置摘要 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">导入配置摘要</CardTitle>
              <CardDescription>确认以下配置后开始导入</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-lg border p-3 text-center">
                  <div className="text-2xl font-bold">{totalRows}</div>
                  <div className="text-sm text-muted-foreground">总行数</div>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <div className="text-2xl font-bold">{mappings.length}</div>
                  <div className="text-sm text-muted-foreground">映射字段</div>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <div className="text-xl font-bold">{targetTable}</div>
                  <div className="text-sm text-muted-foreground">目标表</div>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <div className="text-2xl font-bold">{options.batchSize}</div>
                  <div className="text-sm text-muted-foreground">批量大小</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 导入选项 */}
            <ImportOptions
              options={options}
              onOptionsChange={setOptions}
              disabled={isImporting || !!taskId}
            />

            {/* 导入进度或开始按钮 */}
            {taskId ? (
              <ImportProgress
                taskId={taskId}
                onComplete={handleImportComplete}
                onError={setError}
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">开始导入</CardTitle>
                  <CardDescription>
                    确认配置无误后，点击下方按钮开始导入
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center py-8">
                  <Button
                    size="lg"
                    onClick={handleStartImport}
                    disabled={isImporting}
                    className="min-w-[200px]"
                  >
                    {isImporting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        正在启动...
                      </>
                    ) : (
                      <>
                        <Play className="mr-2 h-5 w-5" />
                        开始导入
                      </>
                    )}
                  </Button>
                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    导入过程中请勿关闭页面
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {step === "result" && importResult && (
        <ImportResult
          task={importResult}
          onReset={handleReset}
          onViewHistory={handleViewHistory}
        />
      )}

      {/* 底部操作栏 */}
      {step !== "upload" && step !== "result" && (
        <div className="flex items-center justify-between">
          <Button 
            variant="outline" 
            onClick={handleBack}
            disabled={isImporting || !!taskId}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            上一步
          </Button>

          <div className="flex items-center gap-2">
            {step === "preview" && (
              <Button onClick={handleNext}>
                下一步：配置映射
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
            {step === "mapping" && (
              <Button 
                onClick={handleNext}
                disabled={!isMappingComplete()}
              >
                {!isMappingComplete() && (
                  <span className="mr-2 text-amber-200">⚠</span>
                )}
                下一步：执行导入
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
