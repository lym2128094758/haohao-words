import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getVocabularyBooks } from "@/lib/vocab-store";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const bookMap = new Map(getVocabularyBooks().map((b) => [b.id, b.name]));
  const personalMap = new Map(db.personalVocabs.map((v) => [v.id, v.name]));
  const list = db.practiceSessions
    .filter((s) => s.user_id === user.id && s.completed_at)
    .sort((a, b) => Date.parse(b.completed_at || b.started_at) - Date.parse(a.completed_at || a.started_at))
    .slice(0, 30)
    .map((s) => {
      const total = Math.max(1, s.correct_answers + s.wrong_answers);
      return {
        ...s,
        vocabulary_name:
          s.vocabulary_id === "__wrong__"
            ? "错词本专项"
            : s.vocabulary_id === "__new__"
            ? "生词本专项"
            : bookMap.get(s.vocabulary_id) || personalMap.get(s.vocabulary_id) || s.vocabulary_id,
        accuracy: Math.round((s.correct_answers / total) * 100),
      };
    });
  return NextResponse.json({ success: true, data: list });
}
