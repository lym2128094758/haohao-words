import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { askCuratorAboutWord, CURATOR_QA_PRESETS } from "@/lib/etymology-museum";
import { getCuratedCuratorAnswer } from "@/lib/curated-curator-qa";
import { checkAiQuota } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const word = String(body?.word || "").trim();
  const preset = typeof body?.preset === "string" ? body.preset.trim() : "";
  const question = String(body?.question || "").trim();

  if (!word || (!preset && !question)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PARAMS", message: "请提供单词与追问内容" } },
      { status: 400 }
    );
  }

  const lower = word.toLowerCase();
  const isCuratedHit = Boolean(preset && getCuratedCuratorAnswer({ word, preset }));
  const isPresetCached = Boolean(
    isCuratedHit ||
      (preset && CURATOR_QA_PRESETS[preset] && db.aiCache?.[`etym_qa_v1:${lower}:${preset}`])
  );

  let allowLlm = true;
  let quotaNotice = "";

  if (!isPresetCached) {
    const quota = checkAiQuota(user, true);
    if (!quota.allowed) {
      allowLlm = false;
      quotaNotice = `${quota.message}（已切换本地同根与近义词引擎为你回复）`;
    }
  }

  const result = await askCuratorAboutWord({
    word,
    preset,
    question,
    meaning: typeof body?.meaning === "string" ? body.meaning : undefined,
    hook: typeof body?.hook === "string" ? body.hook : undefined,
    allowLlm,
  });

  return NextResponse.json({
    success: true,
    data: {
      ...result,
      quota_notice: quotaNotice || undefined,
    },
  });
}
