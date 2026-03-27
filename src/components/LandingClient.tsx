"use client";

import { FirebaseError } from "firebase/app";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAuthClient, googleProvider } from "@/lib/firebase";

function formatAuthError(e: unknown): string {
  if (e instanceof FirebaseError && e.code === "auth/configuration-not-found") {
    return "Firebase Authentication ยังไม่ได้เปิดในโปรเจกต์ หรือ API key ถูกจำกัดเกินไป — ไปที่ Firebase Console → Authentication → เริ่มต้นใช้งาน จากนั้น Sign-in method → เปิด Google และบันทึก (และใน Google Cloud → APIs ให้มี Identity Toolkit API)";
  }
  if (e instanceof FirebaseError) {
    return `${e.code}: ${e.message}`;
  }
  return e instanceof Error ? e.message : "เข้าสู่ระบบไม่สำเร็จ";
}

export default function LandingClient() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(getAuthClient(), (u) => {
      if (u) router.replace("/dashboard");
    });
    return () => unsub();
  }, [router]);

  async function signIn() {
    setErr(null);
    setBusy(true);
    try {
      await signInWithPopup(getAuthClient(), googleProvider);
      router.replace("/dashboard");
    } catch (e) {
      setErr(formatAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          CalCal
        </h1>
        <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
          ติดตามโปรตีนและแคลอรี่ ถ่ายมื้ออาหารแล้วให้ AI ประเมินแมครอสให้ทันที
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void signIn()}
        className="flex min-h-[52px] w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-6 text-base font-semibold text-white shadow-lg transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
      >
        {busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบด้วย Google"}
      </button>
      {err ? (
        <p className="max-w-sm text-center text-sm text-red-600 dark:text-red-400">
          {err}
        </p>
      ) : null}
    </div>
  );
}
