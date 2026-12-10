import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getWordById } from "@/lib/vocab-store";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const wordId = Number(body.word_id);
  const isCorrect = Boolean(body.is_correct);
  const practiceType = String(body.question_type || "dictation");

  if (!isCorrect && wordId) {
    const wordObj = getWordById(wordId);
    if (wordObj) {
      const existing = db.wrongWords.find((w) => w.user_id === user.id && w.word_id === wordId);
      if (existing) {
        existing.wrong_count += 1;
        existing.last_wrong_at = new Date().toISOString();
      } else {
        db.wrongWords.push({
          id: `ww_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
          user_id: user.id,
          word_id: wordId,
          vocabulary_id: wordObj.vocabulary_id,
          word: wordObj.word,
          phonetic: wordObj.phonetic,
          meaning: wordObj.meaning,
          practice_type: practiceType,
          wrong_count: 1,
          last_wrong_at: new Date().toISOString(),
        });
      }
      writeDb(db);
    }
  }
  return NextResponse.json({ success: true });
}
