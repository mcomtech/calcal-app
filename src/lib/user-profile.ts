import { doc, getDoc, setDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { getDb } from "@/lib/firebase";

const DEFAULTS = {
  weight: 82.1,
  proteinGoal: 130,
  dailyCalorieGoal: 2500,
};

export async function ensureUserProfile(user: User): Promise<void> {
  const ref = doc(getDb(), "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, {
    displayName: user.displayName ?? null,
    photoURL: user.photoURL ?? null,
    weight: DEFAULTS.weight,
    proteinGoal: DEFAULTS.proteinGoal,
    dailyCalorieGoal: DEFAULTS.dailyCalorieGoal,
  });
}
