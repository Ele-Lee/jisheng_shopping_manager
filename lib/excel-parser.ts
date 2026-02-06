import * as XLSX from "xlsx";
import type { SheetInfo } from "@/types";

/**
 * Excel 解析工具
 * 基于 SheetJS (xlsx) 库实现
 */

export interface ParsedExcel {
  fileName: string;
  sheets: SheetInfo[];
  workbook: XLSX.WorkBook;
}

export interface SheetData {
  columns: string[];
  rows: Record<string, unknown>[];
  totalRows: number;
}

/**
 * 从 Buffer 解析 Excel 文件
 * @param buffer - 文件二进制数据
 * @param fileName - 文件名
 * @returns 解析后的 Excel 信息
 */
export function parseExcelFromBuffer(
  buffer: Buffer,
  fileName: string
): ParsedExcel {
  // 读取 workbook
  const workbook = XLSX.read(buffer, {
    type: "buffer",
    cellDates: true,
    cellNF: true,
    cellStyles: false,
  });

  // 获取所有 sheet 信息
  const sheets: SheetInfo[] = workbook.SheetNames.map((name, index) => {
    const sheet = workbook.Sheets[name];
    const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");
    const rowCount = Math.max(0, range.e.r); // 不包含表头

    return {
      index,
      name,
      rowCount,
    };
  });

  return {
    fileName,
    sheets,
    workbook,
  };
}

/**
 * 获取指定 Sheet 的数据
 * @param workbook - XLSX WorkBook 对象
 * @param sheetIndex - Sheet 索引
 * @param limit - 返回的最大行数（用于预览）
 * @returns Sheet 数据
 */
export function getSheetData(
  workbook: XLSX.WorkBook,
  sheetIndex: number = 0,
  limit: number = 100
): SheetData {
  const sheetName = workbook.SheetNames[sheetIndex];
  if (!sheetName) {
    throw new Error(`Sheet at index ${sheetIndex} not found`);
  }

  const sheet = workbook.Sheets[sheetName];
  
  // 转换为 JSON，第一行作为表头
  const jsonData = XLSX.utils.sheet_to_json(sheet, {
    header: 1, // 使用数组格式获取原始数据
    defval: "",
    raw: false, // 将值转换为字符串
  }) as unknown[][];

  if (jsonData.length === 0) {
    return {
      columns: [],
      rows: [],
      totalRows: 0,
    };
  }

  // 第一行作为列名
  const headerRow = jsonData[0] as unknown[];
  const columns = headerRow.map((cell, index) => {
    const value = cell?.toString().trim();
    return value || `Column_${index + 1}`;
  });

  // 数据行
  const dataRows = jsonData.slice(1);
  const totalRows = dataRows.length;

  // 转换为对象格式，限制返回行数
  const rows = dataRows.slice(0, limit).map((row, rowIndex) => {
    const rowData: Record<string, unknown> = {
      __rowIndex: rowIndex + 2, // Excel 行号（从1开始，+1表头）
    };

    columns.forEach((col, colIndex) => {
      const value = (row as unknown[])[colIndex];
      rowData[col] = value ?? "";
    });

    return rowData;
  });

  return {
    columns,
    rows,
    totalRows,
  };
}

/**
 * 从 ArrayBuffer 解析 Excel（用于客户端预览）
 * @param arrayBuffer - 文件 ArrayBuffer
 * @returns XLSX WorkBook
 */
export function parseExcelFromArrayBuffer(
  arrayBuffer: ArrayBuffer
): XLSX.WorkBook {
  return XLSX.read(arrayBuffer, {
    type: "array",
    cellDates: true,
    cellNF: true,
  });
}

/**
 * 获取 Sheet 的原始数据（用于导入）
 * @param workbook - XLSX WorkBook
 * @param sheetIndex - Sheet 索引
 * @returns 所有行的数据
 */
export function getAllSheetData(
  workbook: XLSX.WorkBook,
  sheetIndex: number = 0
): SheetData {
  return getSheetData(workbook, sheetIndex, Number.MAX_SAFE_INTEGER);
}

/**
 * 验证文件是否为有效的 Excel 文件
 * @param fileName - 文件名
 * @returns 是否为 Excel 文件
 */
export function isValidExcelFile(fileName: string): boolean {
  const validExtensions = [".xlsx", ".xls", ".xlsm", ".xlsb"];
  const ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
  return validExtensions.includes(ext);
}

/**
 * 格式化单元格值
 * @param value - 原始值
 * @param targetType - 目标类型
 * @returns 格式化后的值
 */
export function formatCellValue(
  value: unknown,
  targetType: "string" | "number" | "boolean" | "date"
): unknown {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  switch (targetType) {
    case "string":
      return String(value).trim();

    case "number":
      const num = Number(value);
      return isNaN(num) ? null : num;

    case "boolean":
      if (typeof value === "boolean") return value;
      const strValue = String(value).toLowerCase().trim();
      if (["true", "1", "yes", "是"].includes(strValue)) return true;
      if (["false", "0", "no", "否"].includes(strValue)) return false;
      return null;

    case "date":
      if (value instanceof Date) return value;
      const date = new Date(value as string);
      return isNaN(date.getTime()) ? null : date;

    default:
      return value;
  }
}
