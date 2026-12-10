import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import {
  computeCardRetrievability,
  getUserFsrsSettings,
  previewCardIntervals,
  stateEnumToLabel,
  undoFsrsReviewInDb,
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

  const logId = String(body?.log_id || body?.review_event_id || "").trim();
  if (!logId) {
    return NextResponse.json(
      { success: false, error: { code: "MISSING_LOG_ID", message: "缺少需要撤销的记录 ID" } },
      { status: 400 }
    );
  }

  const now = new Date();
  const res = undoFsrsReviewInDb(db, user.id, logId, now);
  if (!res.ok) {
    const status = res.code === "STALE_UNDO" ? 409 : 400;
    return NextResponse.json(
      { success: false, error: { code: res.code || "UNDO_FAILED", message: res.message || "撤销失败" } },
      { status }
    );
  }

  writeDb(db);

  const settings = getUserFsrsSettings(db, user.id);
  const restored = res.restoredState ?? null;

  return NextResponse.json({
    success: true,
    data: {
      undone_log_id: res.undoneLog?.id,
      card_id: res.undoneLog?.card_id,
      mode: res.undoneLog?.mode,
      restored_state: restored,
      restored_state_label: stateEnumToLabel(restored?.state),
      restored_retrievability: computeCardRetrievability(restored, now, settings.request_retention),
      restored_intervals: previewCardIntervals(restored, now, settings.request_retention),
    },
  });
}
