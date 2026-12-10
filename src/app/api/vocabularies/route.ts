import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getBookWords, getVocabularyBooks } from "@/lib/vocab-store";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  const body = await req.json().catch(() => ({}));
  const groupId = body.group_id;

  const books = getVocabularyBooks().filter((b) => !groupId || b.group_id === groupId);
  const userStatuses = user ? db.wordStatuses[String(user.id)] || {} : {};

  const enriched = books.map((book) => {
    const bookWords = getBookWords(book.id);
    let mastered = 0;
    let learning = 0;
    for (const w of bookWords) {
      const st = userStatuses[w.id];
      if (st === "mastered") mastered++;
      else if (st === "learning") learning++;
    }
    return {
      ...book,
      total_words: bookWords.length,
      mastered_count: mastered,
      learning_count: learning,
      progress: bookWords.length ? Math.round((mastered / bookWords.length) * 100) : 0,
    };
  });

  return NextResponse.json({ success: true, data: enriched });
}
