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
  const items = db.wrongWords
    .filter((w) => w.user_id === user.id)
    .sort((a, b) => Date.parse(b.last_wrong_at) - Date.parse(a.last_wrong_at))
    .map((w) => ({
      ...w,
      vocabulary_name: bookMap.get(w.vocabulary_id) || w.vocabulary_id || "其他词库",
    }));
  return NextResponse.json({ success: true, data: items });
}
