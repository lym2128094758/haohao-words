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
  const session = db.practiceSessions.find(
    (s) => s.id === body.session_id && s.user_id === user.id
  );
  if (session) {
    session.correct_answers = Number(body.correct_answers || 0);
    session.wrong_answers = Number(body.wrong_answers || 0);
    session.duration_seconds = Number(body.duration_seconds || 0);
    session.completed_at = new Date().toISOString();

    // Update chapter completed_rounds & last_accuracy if this session was a chapter run
    const vocabId = session.vocabulary_id;
    const chIdx = session.chapter_index || Number(body.chapter_index || 0) || null;
    const chSize = session.chapter_size || Number(body.chapter_size || 30);
    if (chIdx && vocabId && !vocabId.startsWith("__")) {
      const uid = String(user.id);
      const key = `${vocabId}:${chSize}:${chIdx}`;
      const prog = db.chapterProgress?.[uid]?.[key];
      if (prog) {
        const total = Math.max(1, session.correct_answers + session.wrong_answers);
        prog.last_accuracy = Math.round((session.correct_answers / total) * 100);
        prog.completed_rounds = (prog.completed_rounds || 0) + 1;
        prog.updated_at = new Date().toISOString();
      }
    }

    // If this was an error-draft session, mark draft completed
    if (body.is_error_draft) {
      const uid = String(user.id);
      const draft = db.errorPracticeDrafts?.[uid];
      if (draft && draft.status === "active") {
        draft.status = "completed";
        draft.progress_num = draft.words.length;
        draft.updated_at = new Date().toISOString();
      }
    }

    writeDb(db);
  }
  return NextResponse.json({ success: true, data: session || null });
}
