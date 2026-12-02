import { request } from "./api";

export function archiveExportUrl(id?: string) {
  return id === undefined
    ? "/api/archives/export"
    : `/api/recipes/${encodeURIComponent(id)}/export`;
}

export interface ImportResult {
  imported: number;
}

export function importRecipeArchive(file: File) {
  return request<ImportResult>("/archives/import", {
    method: "POST",
    headers: { "Content-Type": "application/zip" },
    body: file,
  });
}
