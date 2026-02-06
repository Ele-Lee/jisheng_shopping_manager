"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSpreadsheet, X, AlertCircle, Loader2 } from "lucide-react";
import { cn, formatFileSize, isExcelFile, isFileSizeValid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { UploadResponse } from "@/types";

interface FileUploaderProps {
  onUploadSuccess: (result: UploadResponse) => void;
  onUploadError?: (error: string) => void;
  maxSizeMB?: number;
  className?: string;
}

export function FileUploader({
  onUploadSuccess,
  onUploadError,
  maxSizeMB = 100,
  className,
}: FileUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      setError(null);
      setIsUploading(true);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          const errorMessage = data.error?.message || "上传失败，请重试";
          setError(errorMessage);
          onUploadError?.(errorMessage);
          return;
        }

        onUploadSuccess(data as UploadResponse);
      } catch (err) {
        const errorMessage = "网络错误，请检查连接后重试";
        setError(errorMessage);
        onUploadError?.(errorMessage);
      } finally {
        setIsUploading(false);
      }
    },
    [onUploadSuccess, onUploadError]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      // 验证文件类型
      if (!isExcelFile(file)) {
        setError("不支持的文件格式，请上传 Excel 文件 (.xlsx, .xls)");
        return;
      }

      // 验证文件大小
      if (!isFileSizeValid(file, maxSizeMB)) {
        setError(`文件大小超过限制 (${maxSizeMB}MB)`);
        return;
      }

      setSelectedFile(file);
      setError(null);
      
      // 自动上传
      handleUpload(file);
    },
    [handleUpload, maxSizeMB]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
    },
    maxFiles: 1,
    disabled: isUploading,
  });

  const clearFile = () => {
    setSelectedFile(null);
    setError(null);
  };

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardContent className="p-0">
        {/* 已选择文件 */}
        {selectedFile && !error && (
          <div className="flex items-center gap-4 border-b bg-muted/30 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
              <FileSpreadsheet className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{selectedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
            {!isUploading && (
              <Button variant="ghost" size="icon" onClick={clearFile}>
                <X className="h-4 w-4" />
              </Button>
            )}
            {isUploading && (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            )}
          </div>
        )}

        {/* 拖放区域 */}
        <div
          {...getRootProps()}
          className={cn(
            "flex flex-col items-center justify-center p-8 transition-colors cursor-pointer",
            isDragActive && "bg-primary/5",
            isUploading && "pointer-events-none opacity-50"
          )}
        >
          <input {...getInputProps()} />

          <div
            className={cn(
              "flex h-16 w-16 items-center justify-center rounded-full mb-4 transition-colors",
              isDragActive ? "bg-primary/20" : "bg-muted"
            )}
          >
            {isUploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            ) : (
              <Upload
                className={cn(
                  "h-8 w-8",
                  isDragActive ? "text-primary" : "text-muted-foreground"
                )}
              />
            )}
          </div>

          {isUploading ? (
            <p className="text-center text-muted-foreground">
              正在上传并解析文件...
            </p>
          ) : isDragActive ? (
            <p className="text-center text-primary font-medium">
              释放文件开始上传
            </p>
          ) : (
            <>
              <p className="text-center font-medium mb-1">
                拖放 Excel 文件到此处，或点击选择文件
              </p>
              <p className="text-center text-sm text-muted-foreground">
                支持 .xlsx, .xls 格式，最大 {maxSizeMB}MB
              </p>
            </>
          )}
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="flex items-center gap-2 border-t bg-destructive/10 p-4 text-destructive">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={clearFile}
            >
              重试
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
