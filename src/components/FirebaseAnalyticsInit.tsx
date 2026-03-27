"use client";

import { getAnalytics, isSupported } from "firebase/analytics";
import { useEffect } from "react";
import { getFirebaseApp } from "@/lib/firebase";

/** Initializes Firebase Analytics in the browser when supported. */
export default function FirebaseAnalyticsInit() {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) return;
      const ok = await isSupported();
      if (!ok || cancelled) return;
      getAnalytics(getFirebaseApp());
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
