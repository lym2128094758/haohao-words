import { NextRequest, NextResponse } from "next/server";
import { FsrsRatingName, getAuthUser, readDb, RecallMode, writeDb } from "@/lib/db";
import {
  applyFsrsReviewToDb,
  VALID_RATINGS,
  VALID_RECALL_MODES,
} from "@/lib/fsrs-scheduler";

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

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "请求体不是有效 JSON" } },
      { status: 400 }
    );
  }

  const reviewEventId = String(body?.review_event_id || "").trim();
  const cardId = String(body?.card_id || "").trim();
  const word = String(body?.word || "").trim();
  const vocabularyId = String(body?.vocabulary_id || "").trim() || "cet4-core";
  const mode = String(body?.mode || "en2zh") as RecallMode;
  const rating = String(body?.rating || "") as FsrsRatingName;
  const wordId =
    body?.word_id !== undefined && body?.word_id !== null && Number.isFinite(Number(body.word_id))
      ? Number(body.word_id)
      : null;
  const personalWordId = body?.personal_word_id ? String(body.personal_word_id) : null;
  const hintLevel = Number(body?.hint_level ?? 0);
  const responseMs = Number(body?.response_ms ?? 0);

  if (!reviewEventId || reviewEventId.length > 120) {
    return NextResponse.json(
      { success: false, error: { code: "MISSING_EVENT_ID", message: "缺少幂等 review_event_id" } },
      { status: 400 }
    );
  }
  if (!cardId || !word) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_CARD", message: "缺少卡片标识或词条内容" } },
      { status: 400 }
    );
  }
  if (!VALID_RECALL_MODES.includes(mode)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_MODE", message: "不支持的回忆方向 mode" } },
      { status: 400 }
    );
  }
  if (!VALID_RATINGS.includes(rating)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_RATING", message: "评分必须是 Again / Hard / Good / Easy" },
      },
      { status: 400 }
    );
  }

  const result = applyFsrsReviewToDb(db, {
    userId: user.id,
    reviewEventId,
    cardId,
    wordId,
    personalWordId,
    word,
    vocabularyId,
    mode,
    rating,
    hintLevel,
    responseMs,
  });

  if (!result.deduplicated) {
    writeDb(db);
  }

  return NextResponse.json({
    success: true,
    data: {
      deduplicated: result.deduplicated,
      log_id: result.log.id,
      review_event_id: result.log.review_event_id,
      card_state: result.stateRecord.card,
      due_at: result.log.due_at,
      interval_label: result.intervalLabel,
      state_label: result.stateLabel,
      word_status: result.wordStatus,
      algorithm_version: result.stateRecord.algorithm_version,
    },
  });
}
