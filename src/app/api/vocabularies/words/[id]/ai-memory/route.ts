import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";
import { createAiMemorySseResponse } from "@/lib/ai-memory-engine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "请先登录后再使用 AI 助记" } },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  const wordId = Number(id);
  const body = await req.json().catch(() => ({}));
  const forceRefresh = Boolean(body.force_refresh);
  const style = body.story_style ? String(body.story_style) : "basic_memory";
  const isCached = Boolean(
    !forceRefresh && Number.isFinite(wordId) && wordId > 0 && db.aiCache?.[`v5:${wordId}:${style}`]
  );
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
    wordId: Number.isFinite(wordId) && wordId > 0 ? wordId : undefined,
    word: body.word ? String(body.word) : undefined,
    storyStyle: style,
    forceRefresh,
  });
}
