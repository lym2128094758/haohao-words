import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";
import { createAiMemorySseResponse } from "@/lib/ai-memory-engine";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "请先登录后再使用 AI 助记" } },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const forceRefresh = Boolean(body.force_refresh);
  const style = body.story_style ? String(body.story_style) : "basic_memory";
  const cacheHitKey = body.word_id
    ? `v5:${Number(body.word_id)}:${style}`
    : body.word
    ? `v5:${String(body.word).trim().toLowerCase()}:${style}`
    : "";
  const isCached = Boolean(!forceRefresh && cacheHitKey && db.aiCache?.[cacheHitKey]);
  if (!isCached) {
    const quota = checkAiQuota(user, true);
    if (!quota.allowed) {
      return NextResponse.json(
        { success: false, error: { code: "RATE_LIMITED", message: quota.message } },
        { status: 429 }
      );
    }
  }
  return createAiMemorySseResponse({
    wordId: body.word_id ? Number(body.word_id) : undefined,
    word: body.word ? String(body.word) : undefined,
    phonetic: body.phonetic ? String(body.phonetic) : undefined,
    meaning: body.meaning ? String(body.meaning) : undefined,
    example: body.example ? String(body.example) : undefined,
    example_cn: body.example_cn ? String(body.example_cn) : undefined,
    storyStyle: style,
    forceRefresh,
  });
}
