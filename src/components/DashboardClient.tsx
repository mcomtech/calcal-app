"use client";

import Image from "next/image";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dailyAdviceThai } from "@/lib/meal-advice";
import { formatFirestoreError } from "@/lib/firestore-errors";
import { getAuthClient, getDb } from "@/lib/firebase";
import { parseApiJsonResponse } from "@/lib/parse-api-json";
import { resizeImageForUpload } from "@/lib/resize-image";
import { ensureUserProfile } from "@/lib/user-profile";
import type { MealDoc, UserProfile } from "@/types/models";

function startEndOfToday() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export default function DashboardClient() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [meals, setMeals] = useState<(MealDoc & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const auth = getAuthClient();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setMeals([]);
        setLoading(false);
        return;
      }
      try {
        await ensureUserProfile(u);
        const pref = doc(getDb(), "users", u.uid);
        const snap = await getDoc(pref);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      } catch (e) {
        setError(formatFirestoreError(e));
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const { start, end } = startEndOfToday();
    const q = query(
      collection(getDb(), "meals"),
      where("userId", "==", user.uid),
      where("timestamp", ">=", Timestamp.fromDate(start)),
      where("timestamp", "<=", Timestamp.fromDate(end)),
      orderBy("timestamp", "desc"),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: (MealDoc & { id: string })[] = [];
        snap.forEach((d) =>
          list.push({ ...(d.data() as MealDoc), id: d.id }),
        );
        setMeals(list);
      },
      (err) => setError(formatFirestoreError(err)),
    );
    return () => unsub();
  }, [user]);

  const totals = useMemo(() => {
    return meals.reduce(
      (acc, m) => {
        acc.calories += m.calories;
        acc.protein += m.protein;
        acc.carbs += m.carbs;
        acc.fat += m.fat;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [meals]);

  const proteinGoal = profile?.proteinGoal ?? 130;
  const calorieGoal = profile?.dailyCalorieGoal ?? 2500;
  const proteinPct = Math.min(100, (totals.protein / proteinGoal) * 100);
  const caloriePct = Math.min(100, (totals.calories / calorieGoal) * 100);

  const handleFile = useCallback(
    async (file: File | null) => {
      if (!file || !user) return;
      setError(null);
      setUploading(true);
      try {
        let base64: string;
        let mimeType: string;
        try {
          const out = await resizeImageForUpload(file);
          base64 = out.base64;
          mimeType = out.mimeType;
        } catch {
          const raw = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const r = reader.result;
              if (typeof r !== "string") {
                reject(new Error("อ่านไฟล์ไม่สำเร็จ"));
                return;
              }
              resolve(r.split(",")[1] ?? "");
            };
            reader.onerror = () => reject(new Error("อ่านไฟล์ไม่สำเร็จ"));
            reader.readAsDataURL(file);
          });
          base64 = raw;
          mimeType = file.type || "image/jpeg";
        }
        const idToken = await user.getIdToken();
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
          }),
        });
        const data = await parseApiJsonResponse(res);
        if (!res.ok) {
          throw new Error(
            String(data.error ?? data.message ?? "วิเคราะห์ไม่สำเร็จ"),
          );
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "อัปโหลดล้มเหลว");
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [user],
  );

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-zinc-500">
        กำลังโหลด…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-zinc-500">
        กำลังไปหน้าแรก…
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {user.photoURL ? (
            <Image
              src={user.photoURL}
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-full border border-zinc-200 dark:border-zinc-700"
              unoptimized
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-sm font-semibold dark:bg-zinc-700">
              {(user.displayName || user.email || "?").slice(0, 1)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-zinc-900 dark:text-zinc-50">
              {user.displayName || "ผู้ใช้"}
            </p>
            <p className="truncate text-xs text-zinc-500">
              เป้าโปรตีน {proteinGoal}g · แคล {calorieGoal} kcal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut(getAuthClient())}
          className="shrink-0 rounded-full border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          ออก
        </button>
      </header>

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          ความคืบหน้าวันนี้
        </h2>
        <div className="mt-4 space-y-4">
          <div>
            <div className="mb-1 flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span>โปรตีน</span>
              <span>
                {totals.protein.toFixed(0)}g / {proteinGoal}g
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span>แคลอรี่</span>
              <span>
                {Math.round(totals.calories)} / {calorieGoal} kcal
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-amber-500 transition-[width]"
                style={{ width: `${caloriePct}%` }}
              />
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          คาร์บ {totals.carbs.toFixed(0)}g · ไขมัน {totals.fat.toFixed(0)}g
        </p>
      </section>

      <section className="rounded-2xl border border-amber-200/80 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/40">
        <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
          สรุป &amp; คำแนะนำ (วันนี้)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/90">
          {dailyAdviceThai(totals.protein, proteinGoal)}
        </p>
      </section>

      <div className="flex flex-col gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-emerald-600 px-4 text-base font-semibold text-white shadow-md transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? "กำลังวิเคราะห์…" : "ถ่ายรูป / อัปโหลดมื้ออาหาร"}
        </button>
        {error ? (
          <p className="text-center text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          มื้อวันนี้
        </h2>
        {meals.length === 0 ? (
          <p className="text-sm text-zinc-500">ยังไม่มีมื้อ — ลองกดปุ่มด้านบน</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {meals.map((m) => (
              <li
                key={m.id}
                className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
              >
                {m.imageUrl ? (
                  <Image
                    src={m.imageUrl}
                    alt=""
                    width={72}
                    height={72}
                    className="h-[72px] w-[72px] shrink-0 rounded-lg object-cover"
                    unoptimized
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-zinc-900 dark:text-zinc-50">
                    {m.mealName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {m.calories} kcal · P {m.protein}g · C {m.carbs}g · F{" "}
                    {m.fat}g
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {m.aiAdvice}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
