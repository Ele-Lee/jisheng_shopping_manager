import type {
  ColumnMapping,
  ValidationRule,
  FieldValidation,
  ErrorType,
  DataType,
} from "@/types";

/**
 * 验证错误详情
 */
export interface ValidationError {
  rowIndex: number;
  rowNumber: number; // Excel 行号（从1开始，包含表头）
  columnName: string;
  value: unknown;
  errorType: ErrorType;
  message: string;
}

/**
 * 验证结果
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  validRowCount: number;
  invalidRowCount: number;
  totalRowCount: number;
}

/**
 * 行验证结果
 */
export interface RowValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  transformedData: Record<string, unknown>;
}

/**
 * 数据验证服务
 * 负责验证 Excel 数据是否符合目标表的要求
 */
export class ValidationService {
  /**
   * 验证单个值
   */
  static validateValue(
    value: unknown,
    mapping: ColumnMapping,
    rules: ValidationRule[],
    rowIndex: number,
    rowNumber: number
  ): ValidationError[] {
    const errors: ValidationError[] = [];
    const columnName = mapping.sourceColumn;

    // 检查必填
    if (mapping.required) {
      if (value === null || value === undefined || value === "") {
        errors.push({
          rowIndex,
          rowNumber,
          columnName,
          value,
          errorType: "required",
          message: `"${mapping.targetField}" 是必填字段`,
        });
        return errors; // 如果必填验证失败，不再继续验证
      }
    } else if (value === null || value === undefined || value === "") {
      // 非必填且为空，跳过验证
      return errors;
    }

    // 类型验证
    const typeError = this.validateType(value, mapping.dataType, rowIndex, rowNumber, columnName);
    if (typeError) {
      errors.push(typeError);
      return errors; // 类型验证失败，不再继续验证
    }

    // 自定义规则验证
    for (const rule of rules) {
      const ruleError = this.validateRule(value, rule, rowIndex, rowNumber, columnName);
      if (ruleError) {
        errors.push(ruleError);
      }
    }

    return errors;
  }

  /**
   * 验证类型
   */
  static validateType(
    value: unknown,
    dataType: DataType,
    rowIndex: number,
    rowNumber: number,
    columnName: string
  ): ValidationError | null {
    const strValue = String(value).trim();

    switch (dataType) {
      case "number": {
        const num = Number(strValue);
        if (isNaN(num)) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "type_mismatch",
            message: `"${columnName}" 必须是数字，但得到 "${strValue}"`,
          };
        }
        break;
      }
      case "boolean": {
        const boolValues = ["true", "false", "1", "0", "yes", "no", "是", "否"];
        if (!boolValues.includes(strValue.toLowerCase())) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "type_mismatch",
            message: `"${columnName}" 必须是布尔值，但得到 "${strValue}"`,
          };
        }
        break;
      }
      case "date": {
        const date = new Date(strValue);
        if (isNaN(date.getTime())) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "type_mismatch",
            message: `"${columnName}" 必须是有效日期，但得到 "${strValue}"`,
          };
        }
        break;
      }
      // string 类型不需要特殊验证
    }

    return null;
  }

  /**
   * 验证自定义规则
   */
  static validateRule(
    value: unknown,
    rule: ValidationRule,
    rowIndex: number,
    rowNumber: number,
    columnName: string
  ): ValidationError | null {
    const strValue = String(value);

    switch (rule.type) {
      case "minLength": {
        const minLen = Number(rule.value);
        if (strValue.length < minLen) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "format_invalid",
            message: rule.message || `"${columnName}" 长度不能小于 ${minLen}`,
          };
        }
        break;
      }
      case "maxLength": {
        const maxLen = Number(rule.value);
        if (strValue.length > maxLen) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "length_exceeded",
            message: rule.message || `"${columnName}" 长度不能超过 ${maxLen}`,
          };
        }
        break;
      }
      case "pattern": {
        const pattern = new RegExp(String(rule.value));
        if (!pattern.test(strValue)) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "format_invalid",
            message: rule.message || `"${columnName}" 格式不正确`,
          };
        }
        break;
      }
      case "min": {
        const minVal = Number(rule.value);
        const numVal = Number(value);
        if (!isNaN(numVal) && numVal < minVal) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "format_invalid",
            message: rule.message || `"${columnName}" 不能小于 ${minVal}`,
          };
        }
        break;
      }
      case "max": {
        const maxVal = Number(rule.value);
        const numVal = Number(value);
        if (!isNaN(numVal) && numVal > maxVal) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "format_invalid",
            message: rule.message || `"${columnName}" 不能大于 ${maxVal}`,
          };
        }
        break;
      }
      case "enum": {
        const allowedValues = Array.isArray(rule.value) ? rule.value : String(rule.value).split(",");
        if (!allowedValues.map(v => String(v).trim()).includes(strValue)) {
          return {
            rowIndex,
            rowNumber,
            columnName,
            value,
            errorType: "format_invalid",
            message: rule.message || `"${columnName}" 必须是以下值之一: ${allowedValues.join(", ")}`,
          };
        }
        break;
      }
    }

    return null;
  }

  /**
   * 转换值
   */
  static transformValue(value: unknown, mapping: ColumnMapping): unknown {
    if (value === null || value === undefined || value === "") {
      return mapping.defaultValue ?? null;
    }

    let result = String(value);

    // 应用转换
    switch (mapping.transform) {
      case "trim":
        result = result.trim();
        break;
      case "uppercase":
        result = result.toUpperCase();
        break;
      case "lowercase":
        result = result.toLowerCase();
        break;
    }

    // 类型转换
    switch (mapping.dataType) {
      case "number":
        return Number(result);
      case "boolean": {
        const lower = result.toLowerCase();
        return lower === "true" || lower === "1" || lower === "yes" || lower === "是";
      }
      case "date":
        return new Date(result);
      default:
        return result;
    }
  }

  /**
   * 验证单行数据
   */
  static validateRow(
    row: Record<string, unknown>,
    mappings: ColumnMapping[],
    validations: FieldValidation[],
    rowIndex: number
  ): RowValidationResult {
    const errors: ValidationError[] = [];
    const transformedData: Record<string, unknown> = {};
    const rowNumber = rowIndex + 2; // +2 因为 Excel 行从1开始，且第1行是表头

    for (const mapping of mappings) {
      const value = row[mapping.sourceColumn];
      
      // 获取该字段的验证规则
      const fieldValidation = validations.find(v => v.field === mapping.targetField);
      const rules = fieldValidation?.rules || [];

      // 验证
      const fieldErrors = this.validateValue(value, mapping, rules, rowIndex, rowNumber);
      errors.push(...fieldErrors);

      // 转换值（即使有错误也转换，以便预览）
      transformedData[mapping.targetField] = this.transformValue(value, mapping);
    }

    return {
      isValid: errors.length === 0,
      errors,
      transformedData,
    };
  }

  /**
   * 验证所有数据
   */
  static validateAll(
    rows: Record<string, unknown>[],
    mappings: ColumnMapping[],
    validations: FieldValidation[]
  ): ValidationResult {
    const allErrors: ValidationError[] = [];
    let validRowCount = 0;
    let invalidRowCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const result = this.validateRow(rows[i], mappings, validations, i);
      if (result.isValid) {
        validRowCount++;
      } else {
        invalidRowCount++;
        allErrors.push(...result.errors);
      }
    }

    return {
      isValid: allErrors.length === 0,
      errors: allErrors,
      validRowCount,
      invalidRowCount,
      totalRowCount: rows.length,
    };
  }

  /**
   * 获取错误摘要（按列分组）
   */
  static getErrorSummary(errors: ValidationError[]): Record<string, number> {
    const summary: Record<string, number> = {};
    for (const error of errors) {
      const key = `${error.columnName}:${error.errorType}`;
      summary[key] = (summary[key] || 0) + 1;
    }
    return summary;
  }

  /**
   * 获取有错误的行索引
   */
  static getErrorRowIndices(errors: ValidationError[]): Set<number> {
    return new Set(errors.map(e => e.rowIndex));
  }
}

export default ValidationService;
