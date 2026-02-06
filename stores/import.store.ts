import { create } from "zustand";
import type {
  ImportStore,
  ImportState,
  SheetInfo,
  ColumnMapping,
  FieldValidation,
  ImportOptions,
  TargetTable,
  ImportStatus,
  UploadResponse,
  PreviewResponse,
} from "@/types";

const defaultOptions: ImportOptions = {
  skipEmptyRows: true,
  skipErrorRows: false,
  updateOnConflict: false,
  conflictKey: undefined,
  batchSize: 100,
};

const initialState: ImportState = {
  // 上传状态
  fileId: null,
  fileName: null,
  sheets: [],
  selectedSheet: 0,

  // 预览数据
  columns: [],
  previewData: [],
  totalRows: 0,

  // 映射配置
  targetTable: null,
  mappings: [],
  validations: [],

  // 导入选项
  options: defaultOptions,

  // 导入状态
  taskId: null,
  importStatus: null,
  progress: 0,

  // UI 状态
  step: "upload",
  isLoading: false,
  error: null,
};

export const useImportStore = create<ImportStore>((set, get) => ({
  ...initialState,

  // 文件操作
  setUploadResult: (result: UploadResponse) =>
    set({
      fileId: result.fileId,
      fileName: result.fileName,
      sheets: result.sheets,
      selectedSheet: 0,
      step: "preview",
      error: null,
    }),

  setSelectedSheet: (index: number) =>
    set({
      selectedSheet: index,
    }),

  setPreviewData: (data: PreviewResponse) =>
    set({
      columns: data.columns,
      previewData: data.rows,
      totalRows: data.totalRows,
    }),

  // 映射操作
  setTargetTable: (table: TargetTable) =>
    set({
      targetTable: table,
      // 重置映射
      mappings: [],
      validations: [],
    }),

  setMappings: (mappings: ColumnMapping[]) =>
    set({
      mappings,
    }),

  updateMapping: (index: number, mapping: Partial<ColumnMapping>) =>
    set((state) => ({
      mappings: state.mappings.map((m, i) =>
        i === index ? { ...m, ...mapping } : m
      ),
    })),

  setValidations: (validations: FieldValidation[]) =>
    set({
      validations,
    }),

  // 选项操作
  setOptions: (options: Partial<ImportOptions>) =>
    set((state) => ({
      options: { ...state.options, ...options },
    })),

  // 导入操作
  setTaskId: (taskId: number) =>
    set({
      taskId,
    }),

  setImportStatus: (status: ImportStatus) =>
    set({
      importStatus: status,
    }),

  setProgress: (progress: number) =>
    set({
      progress,
    }),

  // UI 操作
  setStep: (step: ImportState["step"]) =>
    set({
      step,
    }),

  setLoading: (isLoading: boolean) =>
    set({
      isLoading,
    }),

  setError: (error: string | null) =>
    set({
      error,
    }),

  reset: () =>
    set({
      ...initialState,
    }),
}));

// 选择器
export const selectFileInfo = (state: ImportStore) => ({
  fileId: state.fileId,
  fileName: state.fileName,
  sheets: state.sheets,
  selectedSheet: state.selectedSheet,
});

export const selectPreviewData = (state: ImportStore) => ({
  columns: state.columns,
  previewData: state.previewData,
  totalRows: state.totalRows,
});

export const selectMappingConfig = (state: ImportStore) => ({
  targetTable: state.targetTable,
  mappings: state.mappings,
  validations: state.validations,
});

export const selectImportProgress = (state: ImportStore) => ({
  taskId: state.taskId,
  importStatus: state.importStatus,
  progress: state.progress,
});

export const selectUIState = (state: ImportStore) => ({
  step: state.step,
  isLoading: state.isLoading,
  error: state.error,
});
