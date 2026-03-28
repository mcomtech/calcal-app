import { put } from "@vercel/blob";
import { FieldValue } from "firebase-admin/firestore";
import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { resolveBlobReadWriteToken } from "@/lib/blob-token";
import { analyzeFoodImageBase64 } from "@/lib/gemini";
import { mealAiAdvice } from "@/lib/meal-advice";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = {
  imageBase64: string;
  mimeType?: string;
};

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const userId = decoded.uid;

    const body = (await req.json()) as Body;
    if (!body.imageBase64 || typeof body.imageBase64 !== "string") {
      return NextResponse.json(
        { error: "imageBase64 is required" },
        { status: 400 },
      );
    }

    let rawBase64 = body.imageBase64.trim();
    if (rawBase64.includes(",")) {
      rawBase64 = rawBase64.split(",")[1] ?? rawBase64;
    }

    const mimeType = body.mimeType?.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

    const nutrition = await analyzeFoodImageBase64(rawBase64, mimeType);

    const ext =
      mimeType === "image/png"
        ? "png"
        : mimeType === "image/webp"
          ? "webp"
          : "jpg";
    const mealId = randomUUID();
    const pathname = `meals/${userId}/${mealId}.${ext}`;

    const buffer = Buffer.from(rawBase64, "base64");

    const blobToken = resolveBlobReadWriteToken();
    if (!blobToken) {
      return NextResponse.json(
        {
          error:
            "Missing Blob read-write token. In Vercel: Storage → your Blob store → confirm the env (often BLOB_READ_WRITE_TOKEN, or PREFIX_BLOB_READ_WRITE_TOKEN if you set a prefix). Enable it for Production/Preview/Development as needed, redeploy, and run `vercel env pull` for local dev.",
        },
        { status: 500 },
      );
    }

    const blob = await put(pathname, buffer, {
      access: "public",
      contentType: mimeType,
      token: blobToken,
    });

    const imageUrl = blob.url;

    const aiAdvice = mealAiAdvice(nutrition.protein);

    await getAdminDb()
      .collection("meals")
      .doc(mealId)
      .set({
        userId,
        timestamp: FieldValue.serverTimestamp(),
        imageUrl,
        mealName: nutrition.meal_name,
        calories: nutrition.calories,
        protein: nutrition.protein,
        carbs: nutrition.carbs,
        fat: nutrition.fat,
        aiAdvice,
      });

    return NextResponse.json({
      mealId,
      mealName: nutrition.meal_name,
      calories: nutrition.calories,
      protein: nutrition.protein,
      carbs: nutrition.carbs,
      fat: nutrition.fat,
      aiAdvice,
      imageUrl,
    });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
