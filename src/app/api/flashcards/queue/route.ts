import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, RecallMode } from "@/lib/db";
import {
  buildFlashcardQueue,
  FlashcardSourceType,
  VALID_RECALL_MODES,
} from "@/lib/fsrs-scheduler";

export const dynamic = "force-dynamic";

const VALID_SOURCES = new Set<FlashcardSourceType>([
  "due",
  "public",
  "new_words",
  "wrong_words",
  "personal",
]);

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const rawSource = (sp.get("source") || "due") as FlashcardSourceType;
  const source: FlashcardSourceType = VALID_SOURCES.has(rawSource) ? rawSource : "due";

  const rawMode = (sp.get("mode") || "en2zh") as RecallMode;
  const mode: RecallMode = VALID_RECALL_MODES.includes(rawMode) ? rawMode : "en2zh";

  const vocabId = sp.get("vocab") || undefined;
  const limit = Number(sp.get("limit") || 30);

  const queue = buildFlashcardQueue(db, {
    userId: user.id,
    source,
    vocabId,
    mode,
    limit: Number.isFinite(limit) ? limit : 30,
  });

  return NextResponse.json({
    success: true,
    data: queue,
  });
}
