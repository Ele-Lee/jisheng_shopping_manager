import { PrismaClient, Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import type {
  ColumnMapping,
  FieldValidation,
  ImportOptions,
  TargetTable,
  ImportStatus,
  ErrorType,
} from "@/types";
import {
  ValidationService,
  ValidationError,
  RowValidationResult,
} from "./validation.service";

/**
 * 导入进度回调
 */
export interface ImportProgress {
  taskId: number;
  status: ImportStatus;
  processedRows: number;
  totalRows: number;
  successCount: number;
  errorCount: number;
  progress: number; // 0-100
}

/**
 * 导入结果
 */
export interface ImportResult {
  taskId: number;
  status: ImportStatus;
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: ValidationError[];
  startTime: Date;
  endTime: Date;
  duration: number; // ms
}

/**
 * 导入服务
 * 负责批量导入数据到数据库
 */
export class ImportService {
  /**
   * 创建导入任务
   */
  static async createTask(
    fileName: string,
    filePath: string | null,
    targetTable: TargetTable,
    totalRows: number,
    mappings: ColumnMapping[],
    validations: FieldValidation[]
  ): Promise<number> {
    const task = await prisma.importTask.create({
      data: {
        fileName,
        filePath,
        targetTable,
        status: "pending",
        totalRows,
        successCount: 0,
        errorCount: 0,
        columnMapping: JSON.parse(JSON.stringify(mappings)),
        validationRules: JSON.parse(JSON.stringify(validations)),
      },
    });

    return task.id;
  }

  /**
   * 更新任务状态
   */
  static async updateTaskStatus(
    taskId: number,
    status: ImportStatus,
    updates?: {
      successCount?: number;
      errorCount?: number;
      errorSummary?: Record<string, unknown>;
      startedAt?: Date;
      completedAt?: Date;
    }
  ): Promise<void> {
    const data: Record<string, unknown> = { status };
    if (updates) {
      if (updates.successCount !== undefined) data.successCount = updates.successCount;
      if (updates.errorCount !== undefined) data.errorCount = updates.errorCount;
      if (updates.startedAt !== undefined) data.startedAt = updates.startedAt;
      if (updates.completedAt !== undefined) data.completedAt = updates.completedAt;
      if (updates.errorSummary !== undefined) {
        data.errorSummary = JSON.parse(JSON.stringify(updates.errorSummary));
      }
    }
    await prisma.importTask.update({
      where: { id: taskId },
      data,
    });
  }

  /**
   * 记录导入错误
   */
  static async recordErrors(
    taskId: number,
    errors: ValidationError[]
  ): Promise<void> {
    if (errors.length === 0) return;

    await prisma.importError.createMany({
      data: errors.map((error) => ({
        taskId,
        rowNumber: error.rowNumber,
        columnName: error.columnName,
        errorType: error.errorType,
        errorMessage: error.message,
        rawValue: error.value !== undefined ? String(error.value) : null,
      })),
    });
  }

  /**
   * 获取任务详情
   */
  static async getTaskDetail(taskId: number) {
    return prisma.importTask.findUnique({
      where: { id: taskId },
      include: {
        errors: {
          take: 100, // 限制返回错误数量
          orderBy: { rowNumber: "asc" },
        },
      },
    });
  }

  /**
   * 转换行数据为数据库格式
   */
  static transformRowForDatabase(
    row: Record<string, unknown>,
    mappings: ColumnMapping[]
  ): Record<string, unknown> {
    const transformed: Record<string, unknown> = {};

    for (const mapping of mappings) {
      const value = row[mapping.sourceColumn];
      transformed[mapping.targetField] = ValidationService.transformValue(
        value,
        mapping
      );
    }

    return transformed;
  }

  /**
   * 执行批量导入
   */
  static async executeImport(
    taskId: number,
    rows: Record<string, unknown>[],
    targetTable: TargetTable,
    mappings: ColumnMapping[],
    validations: FieldValidation[],
    options: ImportOptions,
    onProgress?: (progress: ImportProgress) => void
  ): Promise<ImportResult> {
    const startTime = new Date();
    let successCount = 0;
    let errorCount = 0;
    const allErrors: ValidationError[] = [];

    // 更新任务状态为处理中
    await this.updateTaskStatus(taskId, "processing", { startedAt: startTime });

    try {
      // 分批处理
      const batches = this.chunkArray(rows, options.batchSize);
      let processedRows = 0;

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
        const batchResults = await this.processBatch(
          batch,
          mappings,
          validations,
          targetTable,
          options,
          processedRows
        );

        successCount += batchResults.successCount;
        errorCount += batchResults.errorCount;
        allErrors.push(...batchResults.errors);
        processedRows += batch.length;

        // 报告进度
        if (onProgress) {
          onProgress({
            taskId,
            status: "processing",
            processedRows,
            totalRows: rows.length,
            successCount,
            errorCount,
            progress: Math.round((processedRows / rows.length) * 100),
          });
        }
      }

      // 记录错误到数据库
      if (allErrors.length > 0) {
        await this.recordErrors(taskId, allErrors);
      }

      // 更新最终状态
      const endTime = new Date();
      const status: ImportStatus = errorCount > 0 ? "completed" : "completed";
      await this.updateTaskStatus(taskId, status, {
        successCount,
        errorCount,
        completedAt: endTime,
        errorSummary: ValidationService.getErrorSummary(allErrors),
      });

      return {
        taskId,
        status,
        totalRows: rows.length,
        successCount,
        errorCount,
        errors: allErrors,
        startTime,
        endTime,
        duration: endTime.getTime() - startTime.getTime(),
      };
    } catch (error) {
      // 处理导入失败
      const endTime = new Date();
      await this.updateTaskStatus(taskId, "failed", {
        completedAt: endTime,
        errorSummary: { fatalError: String(error) },
      });

      return {
        taskId,
        status: "failed",
        totalRows: rows.length,
        successCount,
        errorCount: rows.length - successCount,
        errors: allErrors,
        startTime,
        endTime,
        duration: endTime.getTime() - startTime.getTime(),
      };
    }
  }

  /**
   * 处理单个批次
   */
  private static async processBatch(
    batch: Record<string, unknown>[],
    mappings: ColumnMapping[],
    validations: FieldValidation[],
    targetTable: TargetTable,
    options: ImportOptions,
    startIndex: number
  ): Promise<{
    successCount: number;
    errorCount: number;
    errors: ValidationError[];
  }> {
    let successCount = 0;
    let errorCount = 0;
    const errors: ValidationError[] = [];
    const validRows: Record<string, unknown>[] = [];

    // 验证并转换每行数据
    for (let i = 0; i < batch.length; i++) {
      const row = batch[i];
      const rowIndex = startIndex + i;
      const result = ValidationService.validateRow(
        row,
        mappings,
        validations,
        rowIndex
      );

      if (result.isValid) {
        validRows.push(result.transformedData);
      } else {
        errors.push(...result.errors);
        if (!options.skipErrorRows) {
          // 如果不跳过错误行，继续收集错误但不插入
        }
        errorCount++;
      }
    }

    // 如果有有效行，批量插入
    if (validRows.length > 0) {
      try {
        await this.bulkInsert(targetTable, validRows, options);
        successCount = validRows.length;
      } catch (error) {
        // 如果批量插入失败，尝试逐行插入
        for (const row of validRows) {
          try {
            await this.insertSingleRow(targetTable, row);
            successCount++;
          } catch (rowError) {
            errorCount++;
            // 记录插入错误
            errors.push({
              rowIndex: startIndex,
              rowNumber: startIndex + 2,
              columnName: "",
              value: null,
              errorType: "unique_violation",
              message: `数据库插入失败: ${String(rowError)}`,
            });
          }
        }
      }
    }

    return { successCount, errorCount, errors };
  }

  /**
   * 批量插入数据
   */
  private static async bulkInsert(
    targetTable: TargetTable,
    rows: Record<string, unknown>[],
    options: ImportOptions
  ): Promise<void> {
    switch (targetTable) {
      case "departments":
        await prisma.department.createMany({
          data: rows as Prisma.DepartmentCreateManyInput[],
          skipDuplicates: options.updateOnConflict,
        });
        break;
      case "users":
        await prisma.user.createMany({
          data: rows as Prisma.UserCreateManyInput[],
          skipDuplicates: options.updateOnConflict,
        });
        break;
      case "products":
        await prisma.product.createMany({
          data: rows as Prisma.ProductCreateManyInput[],
          skipDuplicates: options.updateOnConflict,
        });
        break;
      default:
        throw new Error(`Unsupported table: ${targetTable}`);
    }
  }

  /**
   * 插入单行数据
   */
  private static async insertSingleRow(
    targetTable: TargetTable,
    row: Record<string, unknown>
  ): Promise<void> {
    switch (targetTable) {
      case "departments":
        await prisma.department.create({
          data: row as Prisma.DepartmentCreateInput,
        });
        break;
      case "users":
        await prisma.user.create({
          data: row as Prisma.UserCreateInput,
        });
        break;
      case "products":
        await prisma.product.create({
          data: row as Prisma.ProductCreateInput,
        });
        break;
      default:
        throw new Error(`Unsupported table: ${targetTable}`);
    }
  }

  /**
   * 将数组分割为指定大小的批次
   */
  private static chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

export default ImportService;
