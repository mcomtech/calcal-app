/**
 * Downscale photos before upload so JSON bodies stay under Vercel/server limits
 * (~4.5MB on Hobby) and Gemini requests stay reasonable.
 */
export async function resizeImageForUpload(
  file: File,
  maxLongEdge = 1600,
  jpegQuality = 0.82,
): Promise<{ base64: string; mimeType: string }> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap;
    const longEdge = Math.max(width, height);
    let w = width;
    let h = height;
    if (longEdge > maxLongEdge) {
      const scale = maxLongEdge / longEdge;
      w = Math.round(width * scale);
      h = Math.round(height * scale);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ไม่สามารถเตรียมรูปได้");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", jpegQuality);
    const parts = dataUrl.split(",");
    const base64 = parts[1] ?? "";
    return { base64, mimeType: "image/jpeg" };
  } finally {
    bitmap.close();
  }
}
