// ============================================================================
// Excel 解析落库服务 - 类型定义
// ============================================================================

// ----------------------------------------------------------------------------
// 基础类型
// ----------------------------------------------------------------------------

export type DataType = "string" | "number" | "boolean" | "date";

export type TransformType = "trim" | "uppercase" | "lowercase" | "none";

export type ImportStatus = "pending" | "processing" | "completed" | "failed";

export type ValidationRuleType =
  | "required"
  | "minLength"
  | "maxLength"
  | "pattern"
  | "min"
  | "max"
  | "enum";

export type ErrorType =
  | "required"
  | "type_mismatch"
  | "format_invalid"
  | "length_exceeded"
  | "reference_invalid"
  | "unique_violation";

export type TargetTable = "departments" | "users" | "products";

// ----------------------------------------------------------------------------
// Excel 解析相关
// ----------------------------------------------------------------------------

export interface SheetInfo {
  index: number;
  name: string;
  rowCount: number;
}

export interface UploadResponse {
  fileId: string;
  fileName: string;
  fileSize: number;
  sheets: SheetInfo[];
}

export interface PreviewResponse {
  fileId: string;
  sheetIndex: number;
  columns: string[];
  rows: Record<string, unknown>[];
  totalRows: number;
  previewRows: number;
}

// ----------------------------------------------------------------------------
// 列映射相关
// ----------------------------------------------------------------------------

export interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
  dataType: DataType;
  required: boolean;
  defaultValue?: unknown;
  transform: TransformType;
}

export interface ValidationRule {
  type: ValidationRuleType;
  value?: unknown;
  message: string;
}

export interface FieldValidation {
  field: string;
  rules: ValidationRule[];
}

// ----------------------------------------------------------------------------
// 数据库表结构相关
// ----------------------------------------------------------------------------

export interface FieldInfo {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue?: unknown;
  maxLength?: number;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  foreignKeyTable?: string;
}

export interface SchemaResponse {
  table: string;
  fields: FieldInfo[];
}

// ----------------------------------------------------------------------------
// 导入配置相关
// ----------------------------------------------------------------------------

export interface ImportOptions {
  skipEmptyRows: boolean;
  skipErrorRows: boolean;
  updateOnConflict: boolean;
  conflictKey?: string;
  batchSize: number;
}

export interface ImportRequest {
  fileId: string;
  sheetIndex: number;
  targetTable: TargetTable;
  mappings: ColumnMapping[];
  validations: FieldValidation[];
  options: ImportOptions;
}

// ----------------------------------------------------------------------------
// 导入任务相关
// ----------------------------------------------------------------------------

export interface ImportTask {
  id: number;
  fileName: string;
  filePath?: string;
  targetTable: string;
  status: ImportStatus;
  totalRows: number;
  successCount: number;
  errorCount: number;
  columnMapping?: Record<string, unknown>;
  validationRules?: Record<string, unknown>;
  errorSummary?: Record<string, unknown>;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface ImportError {
  id: number;
  taskId: number;
  rowNumber: number;
  columnName?: string;
  errorType: ErrorType;
  errorMessage: string;
  rawValue?: string;
  createdAt: Date;
}

export interface ImportTaskResponse {
  taskId: number;
  status: ImportStatus;
  message?: string;
}

export interface ImportTaskDetail extends ImportTask {
  progress: number;
  errors?: ImportError[];
  errorPagination?: Pagination;
}

// ----------------------------------------------------------------------------
// 历史记录相关
// ----------------------------------------------------------------------------

export interface ImportTaskSummary {
  id: number;
  fileName: string;
  targetTable: string;
  status: ImportStatus;
  totalRows: number;
  successCount: number;
  errorCount: number;
  createdAt: Date;
  completedAt?: Date;
}

export interface HistoryResponse {
  items: ImportTaskSummary[];
  pagination: Pagination;
}

// ----------------------------------------------------------------------------
// 通用类型
// ----------------------------------------------------------------------------

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

// ----------------------------------------------------------------------------
// 前端状态相关
// ----------------------------------------------------------------------------

export interface ImportState {
  // 上传状态
  fileId: string | null;
  fileName: string | null;
  sheets: SheetInfo[];
  selectedSheet: number;

  // 预览数据
  columns: string[];
  previewData: Record<string, unknown>[];
  totalRows: number;

  // 映射配置
  targetTable: TargetTable | null;
  mappings: ColumnMapping[];
  validations: FieldValidation[];

  // 导入选项
  options: ImportOptions;

  // 导入状态
  taskId: number | null;
  importStatus: ImportStatus | null;
  progress: number;

  // UI 状态
  step: "upload" | "preview" | "mapping" | "import" | "result";
  isLoading: boolean;
  error: string | null;
}

export interface ImportActions {
  // 文件操作
  setUploadResult: (result: UploadResponse) => void;
  setSelectedSheet: (index: number) => void;
  setPreviewData: (data: PreviewResponse) => void;

  // 映射操作
  setTargetTable: (table: TargetTable) => void;
  setMappings: (mappings: ColumnMapping[]) => void;
  updateMapping: (index: number, mapping: Partial<ColumnMapping>) => void;
  setValidations: (validations: FieldValidation[]) => void;

  // 选项操作
  setOptions: (options: Partial<ImportOptions>) => void;

  // 导入操作
  setTaskId: (taskId: number) => void;
  setImportStatus: (status: ImportStatus) => void;
  setProgress: (progress: number) => void;

  // UI 操作
  setStep: (step: ImportState["step"]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export type ImportStore = ImportState & ImportActions;
