import { FirebaseError } from "firebase/app";

function isOfflineLikeMessage(msg: string): boolean {
  const m = msg.toLowerCase();
  return m.includes("offline");
}

/** Maps Firestore/Auth-style errors to a short Thai hint for the UI. */
export function formatFirestoreError(e: unknown): string {
  if (e instanceof FirebaseError) {
    if (
      e.code === "unavailable" ||
      isOfflineLikeMessage(e.message)
    ) {
      return "เชื่อมต่อ Firestore ไม่ได้ (ออฟไลน์หรือถูกบล็อก) — ตรวจเน็ต/ปิด VPN ลองใหม่ และใน Firebase Console ให้สร้าง Firestore Database แล้ว deploy rules; ถ้ายังไม่ได้ ลองเครือข่ายอื่น (บางที่บล็อก WebSocket)";
    }
    if (e.code === "permission-denied") {
      return "ไม่มีสิทธิ์อ่านข้อมูล — ตรวจ Firestore Rules และว่าเข้าสู่ระบบแล้ว";
    }
    return `${e.code}: ${e.message}`;
  }
  if (e instanceof Error && isOfflineLikeMessage(e.message)) {
    return "เชื่อมต่อ Firestore ไม่ได้ (ออฟไลน์หรือถูกบล็อก) — ตรวจเน็ต/ปิด VPN ลองใหม่ และใน Firebase Console ให้สร้าง Firestore Database แล้ว deploy rules; ถ้ายังไม่ได้ ลองเครือข่ายอื่น (บางที่บล็อก WebSocket)";
  }
  return e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
}
