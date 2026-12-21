import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getCuratedEtymology } from "@/lib/etymology-curated";
import { lookupOrGenerateEtymology, resolveTargetEnglishWord } from "@/lib/etymology-museum";
import { checkAiQuota } from "@/lib/rate-limit";
import { searchAllWords } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);

  const body = await req.json().catch(() => ({}));
  const rawWord = String(body?.word || "").trim();
  const wordId =
    body?.word_id !== undefined && body?.word_id !== null && Number.isFinite(Number(body.word_id))
      ? Number(body.word_id)
      : undefined;
  const forceRefresh = Boolean(user && body?.force_refresh);

  if (!rawWord && !wordId) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "请提供需要探索词源的单词" } },
      { status: 400 }
    );
  }

  const resolved = resolveTargetEnglishWord(rawWord, wordId);
  const lower = resolved.word.toLowerCase();
  const isCuratedHit = Boolean(!forceRefresh && lower && getCuratedEtymology(lower));
  const isCachedHit = Boolean(!forceRefresh && lower && db.aiCache?.[`etym_v1:${lower}`]);

  let allowLlm = Boolean(user);
  let quotaNotice = "";

  if (!user && !isCuratedHit && !isCachedHit) {
    quotaNotice = "访客体验模式已为你展示本地词根拆解与词典语源；登录后可解锁 AI 馆长深度考证。";
  } else if (user && !isCuratedHit && !isCachedHit) {
    const quota = checkAiQuota(user, true);
    if (!quota.allowed) {
      // Never leave the user empty-handed: gracefully degrade to rich local morphological + dictionary etymology!
      allowLlm = false;
      quotaNotice = `${quota.message}（已自动切换本地词根与词典考证引擎，依然为你保留词根拆解与同根词族）`;
    }
  }

  const { entry } = await lookupOrGenerateEtymology({
    word: resolved.word,
    wordId,
    phonetic: typeof body?.phonetic === "string" ? body.phonetic : undefined,
    meaning: typeof body?.meaning === "string" ? body.meaning : undefined,
    forceRefresh,
    allowLlm,
  });

  const freshDb = readDb();
  const uidStr = user ? String(user.id) : "";
  const bookmarks = uidStr ? freshDb.etymologyBookmarks?.[uidStr] || [] : [];
  const inBookmarks = bookmarks.some((b) => b.word.toLowerCase() === entry.word.toLowerCase());
  const localMatch =
    wordId ||
    resolved.localItem?.id ||
    searchAllWords(entry.word, 3).find(
      (w) => w.word.toLowerCase() === entry.word.toLowerCase()
    )?.id ||
    null;
  const inNewWords = Boolean(uidStr && localMatch && (freshDb.newWords[uidStr] || []).includes(localMatch));

  return NextResponse.json({
    success: true,
    data: {
      entry,
      in_bookmarks: inBookmarks,
      word_id: localMatch,
      in_new_words: inNewWords,
      quota_notice: quotaNotice || undefined,
    },
  });
}
