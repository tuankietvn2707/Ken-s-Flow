import path from "path";

/**
 * Sanitize fileId / path tokens to prevent directory traversal outside /tmp/chunk_uploads (ISS-02).
 */
export function sanitizeChunkFileId(rawFileId: unknown): string {
  const cleaned = String(rawFileId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.slice(0, 120);
}

/**
 * Resolve and verify that a file path is strictly inside /tmp (ISS-02).
 */
export function resolveSafeTempFilePath(rawFilePath: unknown): string | null {
  if (!rawFilePath || typeof rawFilePath !== "string") return null;
  const resolved = path.resolve(rawFilePath);
  const allowedTmpRoot = path.resolve("/tmp");
  if (!resolved.startsWith(allowedTmpRoot + path.sep)) {
    return null;
  }
  return resolved;
}
