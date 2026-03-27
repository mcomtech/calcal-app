import {
  cert,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

let adminApp: App | null = null;

/** Vercel / .env บางครั้งมีเครื่องหมายคำพูดครอบ JSON ทั้งก้อน เช่น '{"type":...}' ทำให้ JSON.parse พัง */
function normalizeServiceAccountEnv(raw: string): string {
  let s = raw.trim().replace(/^\uFEFF/, "");
  if (s.startsWith("base64:")) return s;
  if (
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith('"') && s.endsWith('"'))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

function parseServiceAccountJson(raw: string): Record<string, unknown> {
  const trimmed = normalizeServiceAccountEnv(raw);
  if (trimmed.startsWith("base64:")) {
    const buf = Buffer.from(trimmed.slice("base64:".length).trim(), "base64");
    return JSON.parse(buf.toString("utf8")) as Record<string, unknown>;
  }
  return JSON.parse(trimmed) as Record<string, unknown>;
}

export function getAdminApp(): App {
  if (adminApp) return adminApp;

  const existing = getApps();
  if (existing.length > 0) {
    adminApp = existing[0]!;
    return adminApp;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!raw) {
    throw new Error(
      "Missing FIREBASE_SERVICE_ACCOUNT_KEY — add the service account JSON in .env.local (local) or Vercel → Environment Variables (Production).",
    );
  }

  const serviceAccount = parseServiceAccountJson(raw);
  const projectId =
    (serviceAccount.project_id as string) ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  adminApp = initializeApp({
    credential: cert(serviceAccount as Parameters<typeof cert>[0]),
    projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });

  return adminApp;
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}

export function getAdminBucket() {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) throw new Error("Missing NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.");
  return getStorage(getAdminApp()).bucket(bucket);
}
