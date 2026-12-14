import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getCuratedEtymology } from "@/lib/etymology-curated";
import { lookupOrGenerateEtymology } from "@/lib/etymology-museum";
import { checkAiQuota } from "@/lib/rate-limit";
import { searchAllWords } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const word = String(body?.word || "").trim();
  const wordId =
    body?.word_id !== undefined && body?.word_id !== null && Number.isFinite(Number(body.word_id))
      ? Number(body.word_id)
      : undefined;
  const forceRefresh = Boolean(body?.force_refresh);

  if (!word && !wordId) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "请提供需要探索词源的单词" } },
      { status: 400 }
    );
  }

  const lower = word.toLowerCase();
  const isCuratedHit = Boolean(!forceRefresh && lower && getCuratedEtymology(lower));
  const isCachedHit = Boolean(!forceRefresh && lower && db.aiCache?.[`etym_v1:${lower}`]);

  if (!isCuratedHit && !isCachedHit) {
    const quota = checkAiQuota(user, true);
    if (!quota.allowed) {
      return NextResponse.json(
        { success: false, error: { code: "RATE_LIMITED", message: quota.message } },
        { status: 429 }
      );
    }
  }

  const { entry } = await lookupOrGenerateEtymology({
    word,
    wordId,
    phonetic: typeof body?.phonetic === "string" ? body.phonetic : undefined,
    meaning: typeof body?.meaning === "string" ? body.meaning : undefined,
    forceRefresh,
  });

  const freshDb = readDb();
  const uidStr = String(user.id);
  const bookmarks = freshDb.etymologyBookmarks?.[uidStr] || [];
  const inBookmarks = bookmarks.some((b) => b.word.toLowerCase() === entry.word.toLowerCase());
  const localMatch =
    wordId ||
    searchAllWords(entry.word, 3).find(
      (w) => w.word.toLowerCase() === entry.word.toLowerCase()
    )?.id ||
    null;
  const inNewWords = Boolean(localMatch && (freshDb.newWords[uidStr] || []).includes(localMatch));

  return NextResponse.json({
    success: true,
    data: {
      entry,
      in_bookmarks: inBookmarks,
      word_id: localMatch,
      in_new_words: inNewWords,
    },
  });
}
