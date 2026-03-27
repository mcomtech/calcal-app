import type { Timestamp } from "firebase/firestore";

export type UserProfile = {
  displayName: string | null;
  photoURL: string | null;
  weight: number;
  proteinGoal: number;
  dailyCalorieGoal: number;
};

export type MealDoc = {
  userId: string;
  timestamp: Timestamp;
  imageUrl: string;
  mealName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  aiAdvice: string;
};
