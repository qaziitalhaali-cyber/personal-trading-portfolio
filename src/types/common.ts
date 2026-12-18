export type ActionResult<T = void> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StorageUsageSummary {
  usedBytes: number;
  quotaBytes: number;
  usedPercent: number;
  remainingBytes: number;
  fileCount: number;
}

export type CustomFieldsMap = Record<string, string | number | boolean | null>;
