import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const finished = db.practiceSessions.filter((s) => s.user_id === user.id && s.completed_at);
  const totalCorrect = finished.reduce((sum, s) => sum + s.correct_answers, 0);
  const totalWrong = finished.reduce((sum, s) => sum + s.wrong_answers, 0);
  const totalAnswered = totalCorrect + totalWrong;
  const totalSeconds = finished.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);

  return NextResponse.json({
    success: true,
    data: {
      total_sessions: finished.length,
      total_answered: totalAnswered,
      total_correct: totalCorrect,
      total_wrong: totalWrong,
      accuracy: totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
      total_minutes: Math.round(totalSeconds / 60),
    },
  });
}
