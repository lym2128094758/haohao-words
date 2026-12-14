import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import {
  CURATED_ETYMOLOGIES,
  ETYMOLOGY_LINEAGES,
  getDailyEtymologyWord,
} from "@/lib/etymology-curated";
import { searchAllWords } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const uidStr = String(user.id);
  const bookmarks = db.etymologyBookmarks?.[uidStr] || [];
  const bookmarkedSet = new Set(bookmarks.map((b) => b.word.toLowerCase()));
  const newWordSet = new Set<number>(db.newWords[uidStr] || []);

  const daily = getDailyEtymologyWord(new Date());
  const dailyLocal = searchAllWords(daily.entry.word, 3).find(
    (w) => w.word.toLowerCase() === daily.entry.word.toLowerCase()
  );

  const lineages = ETYMOLOGY_LINEAGES.map((lin) => ({
    id: lin.id,
    title: lin.title,
    subtitle: lin.subtitle,
    badgeColor: lin.badgeColor,
    items: lin.words
      .map((wKey) => CURATED_ETYMOLOGIES[wKey])
      .filter(Boolean)
      .map((e) => ({
        word: e.word,
        phonetic: e.phonetic,
        meaning: e.meaning,
        hook: e.hook,
        tags: e.tags,
        in_bookmarks: bookmarkedSet.has(e.word.toLowerCase()),
      })),
  }));

  return NextResponse.json({
    success: true,
    data: {
      daily: {
        date_label: daily.dateLabel,
        entry: daily.entry,
        in_bookmarks: bookmarkedSet.has(daily.entry.word.toLowerCase()),
        word_id: dailyLocal?.id ?? null,
        in_new_words: dailyLocal ? newWordSet.has(dailyLocal.id) : false,
      },
      lineages,
      bookmarks,
      curated_count: Object.keys(CURATED_ETYMOLOGIES).length,
    },
  });
}
