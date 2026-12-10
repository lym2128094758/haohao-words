import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getBookWords, getVocabularyBooks } from "@/lib/vocab-store";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  const statuses = db.wordStatuses[String(user.id)] || {};
  let mastered = 0;
  let learning = 0;
  for (const val of Object.values(statuses)) {
    if (val === "mastered") mastered++;
    else if (val === "learning") learning++;
  }

  const userSegments = db.studySegments.filter((s) => s.user_id === user.id);
  const segMs = userSegments.reduce((sum, s) => {
    const d = Date.parse(s.ended_at) - Date.parse(s.started_at);
    return sum + (d > 0 && d < 120000 ? d : 0);
  }, 0);

  const userPractices = db.practiceSessions.filter((s) => s.user_id === user.id && s.completed_at);
  const practiceSec = userPractices.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
  const totalMinutes = Math.max(
    Math.round((segMs / 1000 + practiceSec) / 60),
    userSegments.length > 0 || userPractices.length > 0 ? 1 : 0
  );

  // Active days set for streak calculation
  const daySet = new Set<string>();
  const toDay = (iso: string) => new Date(Date.parse(iso) + 8 * 3600 * 1000).toISOString().slice(0, 10);
  for (const s of userSegments) daySet.add(toDay(s.started_at));
  for (const p of userPractices) daySet.add(toDay(p.completed_at || p.started_at));
  for (const e of db.studyEvents || []) {
    if (e.user_id === user.id) daySet.add(toDay(e.ts));
  }
  daySet.add(toDay(new Date().toISOString()));

  let streak = 0;
  let cursor = Date.now() + 8 * 3600 * 1000;
  while (daySet.has(new Date(cursor).toISOString().slice(0, 10))) {
    streak++;
    cursor -= 86400 * 1000;
  }

  const booksProgress = getVocabularyBooks().map((book) => {
    const words = getBookWords(book.id);
    let bm = 0;
    let bl = 0;
    for (const w of words) {
      if (statuses[w.id] === "mastered") bm++;
      else if (statuses[w.id] === "learning") bl++;
    }
    return {
      id: book.id,
      name: book.name,
      level: book.level,
      total: words.length,
      mastered: bm,
      learning: bl,
      progress: words.length ? Math.round((bm / words.length) * 100) : 0,
    };
  });

  return NextResponse.json({
    success: true,
    data: {
      mastered_words: mastered,
      learning_words: learning,
      new_words_count: (db.newWords[String(user.id)] || []).length,
      wrong_words_count: db.wrongWords.filter((w) => w.user_id === user.id).length,
      practice_sessions: userPractices.length,
      total_focus_minutes: totalMinutes,
      streak_days: streak,
      active_days_total: daySet.size,
      books_progress: booksProgress,
    },
  });
}
