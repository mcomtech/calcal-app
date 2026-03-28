/**
 * Resolves the Vercel Blob read-write token.
 * Default name is BLOB_READ_WRITE_TOKEN; Vercel "Advanced options" may add a prefix
 * so the variable becomes e.g. `MYSTORE_BLOB_READ_WRITE_TOKEN`.
 */
export function resolveBlobReadWriteToken(): string | undefined {
  const direct = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (direct) return direct;

  for (const key of Object.keys(process.env)) {
    if (key === "BLOB_READ_WRITE_TOKEN") continue;
    if (key.endsWith("_BLOB_READ_WRITE_TOKEN")) {
      const v = process.env[key]?.trim();
      if (v) return v;
    }
  }

  return undefined;
}
