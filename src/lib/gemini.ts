import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `You are a professional nutritionist. Analyze the provided food image. Estimate: 1. Meal Name 2. Calories 3. Protein (g) 4. Carbs (g) 5. Fat (g).
Strict Constraint: Return ONLY a JSON object with keys: 'meal_name', 'calories', 'protein', 'carbs', 'fat'. Use Thai food standards for estimation. If uncertain, provide a realistic average for that dish.`;

export type NutritionJson = {
  meal_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

function extractJson(text: string): NutritionJson {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = fence ? fence[1]!.trim() : trimmed;
  const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
  return {
    meal_name: String(parsed.meal_name ?? "มื้ออาหาร"),
    calories: Number(parsed.calories) || 0,
    protein: Number(parsed.protein) || 0,
    carbs: Number(parsed.carbs) || 0,
    fat: Number(parsed.fat) || 0,
  };
}

export async function analyzeFoodImageBase64(
  imageBase64: string,
  mimeType: string,
): Promise<NutritionJson> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Missing GEMINI_API_KEY.");

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: "gemini-1.5-pro",
    systemInstruction: SYSTEM_PROMPT,
  });

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: mimeType || "image/jpeg",
        data: imageBase64,
      },
    },
    {
      text: "Analyze this image and respond with the JSON only.",
    },
  ]);

  const text = result.response.text();
  return extractJson(text);
}
