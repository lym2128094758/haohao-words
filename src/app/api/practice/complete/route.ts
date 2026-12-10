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
    writeDb(db);
  }
  return NextResponse.json({ success: true, data: session || null });
}
