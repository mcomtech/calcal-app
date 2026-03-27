/** Parse JSON API bodies; Vercel may return plain text (e.g. 413) which breaks res.json(). */
export async function parseApiJsonResponse(
  res: Response,
): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    const isPayloadTooLarge =
      res.status === 413 ||
      /request entity too large|payload too large/i.test(text);
    const hint = isPayloadTooLarge
      ? "รูปใหญ่เกินขีดจำกัดของเซิร์ฟเวอร์ — ลองถ่ายใหม่หรือเลือกรูปที่เล็กลง"
      : text.replace(/\s+/g, " ").slice(0, 180);
    throw new Error(hint || "เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON");
  }
}
