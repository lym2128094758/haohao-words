import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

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
  const session = {
    id: `ps_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    user_id: user.id,
    vocabulary_id: String(body.vocabulary_id || "cet4-core"),
    practice_type: String(body.practice_type || "dictation"),
    total_questions: Number(body.total_questions || 10),
    correct_answers: 0,
    wrong_answers: 0,
    duration_seconds: 0,
    started_at: new Date().toISOString(),
    completed_at: null,
    chapter_index: body.chapter_index ? Number(body.chapter_index) : null,
    chapter_size: body.chapter_size ? Number(body.chapter_size) : null,
    batch_key: body.batch_key ? String(body.batch_key) : null,
  };
  db.practiceSessions.push(session);
  writeDb(db);
  return NextResponse.json({ success: true, data: session });
}
