import { writeFile, readFile, unlink, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { generateId } from "./utils";

/**
 * 文件存储工具
 * 管理临时上传的 Excel 文件
 */

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

/**
 * 确保上传目录存在
 */
async function ensureUploadDir(): Promise<void> {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

/**
 * 存储上传的文件
 * @param buffer - 文件二进制数据
 * @param originalName - 原始文件名
 * @returns 文件 ID 和存储路径
 */
export async function storeFile(
  buffer: Buffer,
  originalName: string
): Promise<{ fileId: string; filePath: string }> {
  await ensureUploadDir();

  const fileId = generateId();
  const ext = path.extname(originalName);
  const fileName = `${fileId}${ext}`;
  const filePath = path.join(UPLOAD_DIR, fileName);

  await writeFile(filePath, buffer);

  return { fileId, filePath };
}

/**
 * 读取存储的文件
 * @param fileId - 文件 ID
 * @returns 文件 Buffer 或 null（如果不存在）
 */
export async function readStoredFile(fileId: string): Promise<Buffer | null> {
  const files = await findFileById(fileId);
  if (!files) return null;

  try {
    return await readFile(files.filePath);
  } catch {
    return null;
  }
}

/**
 * 根据文件 ID 查找文件
 * @param fileId - 文件 ID
 * @returns 文件信息或 null
 */
export async function findFileById(
  fileId: string
): Promise<{ filePath: string; fileName: string } | null> {
  await ensureUploadDir();

  // 支持的扩展名
  const extensions = [".xlsx", ".xls", ".xlsm", ".xlsb"];

  for (const ext of extensions) {
    const filePath = path.join(UPLOAD_DIR, `${fileId}${ext}`);
    if (existsSync(filePath)) {
      return {
        filePath,
        fileName: `${fileId}${ext}`,
      };
    }
  }

  return null;
}

/**
 * 删除存储的文件
 * @param fileId - 文件 ID
 * @returns 是否成功删除
 */
export async function deleteFile(fileId: string): Promise<boolean> {
  const file = await findFileById(fileId);
  if (!file) return false;

  try {
    await unlink(file.filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * 获取文件存储路径
 * @param fileId - 文件 ID
 * @param ext - 文件扩展名
 * @returns 文件路径
 */
export function getFilePath(fileId: string, ext: string): string {
  return path.join(UPLOAD_DIR, `${fileId}${ext}`);
}

/**
 * 清理过期文件（可用于定时任务）
 * @param maxAgeMs - 最大文件年龄（毫秒）
 * @returns 删除的文件数量
 */
export async function cleanupOldFiles(
  maxAgeMs: number = 24 * 60 * 60 * 1000 // 默认 24 小时
): Promise<number> {
  // 这里可以实现文件清理逻辑
  // 暂时返回 0，后续可以扩展
  return 0;
}

// 内存缓存（用于临时存储 workbook 对象）
const workbookCache = new Map<
  string,
  {
    workbook: unknown;
    fileName: string;
    createdAt: number;
  }
>();

/**
 * 缓存 workbook 对象
 * @param fileId - 文件 ID
 * @param workbook - XLSX workbook 对象
 * @param fileName - 原始文件名
 */
export function cacheWorkbook(
  fileId: string,
  workbook: unknown,
  fileName: string
): void {
  workbookCache.set(fileId, {
    workbook,
    fileName,
    createdAt: Date.now(),
  });

  // 清理过期缓存（超过 1 小时）
  const oneHour = 60 * 60 * 1000;
  for (const [id, data] of workbookCache.entries()) {
    if (Date.now() - data.createdAt > oneHour) {
      workbookCache.delete(id);
    }
  }
}

/**
 * 获取缓存的 workbook 对象
 * @param fileId - 文件 ID
 * @returns 缓存的数据或 null
 */
export function getCachedWorkbook(
  fileId: string
): { workbook: unknown; fileName: string } | null {
  const cached = workbookCache.get(fileId);
  if (!cached) return null;
  return { workbook: cached.workbook, fileName: cached.fileName };
}

/**
 * 删除缓存的 workbook
 * @param fileId - 文件 ID
 */
export function deleteCachedWorkbook(fileId: string): void {
  workbookCache.delete(fileId);
}
