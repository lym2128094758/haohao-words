import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import {
  CURATED_ETYMOLOGIES,
  ETYMOLOGY_LINEAGES,
  getDailyEtymologyWord,
} from "@/lib/etymology-curated";
import {
  getBookWords,
  getVocabularyBooks,
  getWordById,
  searchAllWords,
} from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

function seededPick<T>(arr: T[], count: number, seed: number): T[] {
  if (arr.length <= count) return arr.slice();
  const res: T[] = [];
  const used = new Set<number>();
  let s = (Math.abs(seed) || 1) % 2147483647;
  const nextRand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  let guard = 0;
  while (res.length < count && guard < count * 8) {
    guard++;
    const idx = Math.floor(nextRand() * arr.length);
    if (used.has(idx)) continue;
    used.add(idx);
    res.push(arr[idx]);
  }
  return res;
}

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const selectedBook = (sp.get("book") || "auto").trim();
  const seedParam = Number(sp.get("seed") || 0);
  const nowDaySeed = Math.floor(Date.now() / 86400_000);
  const pickSeed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : nowDaySeed * 31 + user.id;

  const uidStr = String(user.id);
  const bookmarks = db.etymologyBookmarks?.[uidStr] || [];
  const bookmarkedSet = new Set(bookmarks.map((b) => b.word.toLowerCase()));
  const newWordIds = db.newWords[uidStr] || [];
  const newWordSet = new Set<number>(newWordIds);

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

  // Previously AI-researched museum entries cached in db.aiCache
  const aiArchive: {
    word: string;
    phonetic: string;
    meaning: string;
    hook: string;
    tags: string[];
    generated_at: string;
    in_bookmarks: boolean;
  }[] = [];

  for (const [k, rec] of Object.entries(db.aiCache || {})) {
    if (!k.startsWith("etym_v1:")) continue;
    try {
      const parsed = JSON.parse(rec.content);
      const lw = String(parsed?.word || "").toLowerCase();
      if (!lw || CURATED_ETYMOLOGIES[lw]) continue;
      aiArchive.push({
        word: parsed.word,
        phonetic: parsed.phonetic || "",
        meaning: parsed.meaning || "",
        hook: parsed.hook || "",
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        generated_at: rec.generated_at || "",
        in_bookmarks: bookmarkedSet.has(lw),
      });
    } catch {}
  }
  aiArchive.sort((a, b) => (b.generated_at || "").localeCompare(a.generated_at || ""));

  // Vocab picks from user's New Words or any of the 24 full vocabulary books
  const books = getVocabularyBooks();
  const bookNameMap = new Map(books.map((b) => [b.id, b.name]));
  const curatedLowerSet = new Set(Object.keys(CURATED_ETYMOLOGIES));
  const aiArchiveLowerSet = new Set(aiArchive.map((a) => a.word.toLowerCase()));

  let pool: {
    word: string;
    phonetic: string;
    meaning: string;
    source_label: string;
    has_ai_cache: boolean;
  }[] = [];

  const pushUnique = (
    items: { word: string; phonetic?: string; meaning?: string; vocabulary_id?: string }[],
    labelOverride?: string
  ) => {
    const seen = new Set(pool.map((p) => p.word.toLowerCase()));
    for (const item of items) {
      const w = String(item.word || "").trim();
      const lw = w.toLowerCase();
      if (!w || !/^[a-zA-Z]{4,18}$/.test(w)) continue;
      if (curatedLowerSet.has(lw) || seen.has(lw)) continue;
      seen.add(lw);
      pool.push({
        word: w,
        phonetic: item.phonetic || "",
        meaning: item.meaning || "",
        source_label:
          labelOverride ||
          bookNameMap.get(item.vocabulary_id || "") ||
          item.vocabulary_id ||
          "词库",
        has_ai_cache: aiArchiveLowerSet.has(lw),
      });
    }
  };

  if (selectedBook === "new_words") {
    const nwItems = newWordIds
      .map((id) => getWordById(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    pushUnique(nwItems, "我的生词本");
  } else if (selectedBook === "auto") {
    // Mix user's new words first + rich etymological books (CET-6, IELTS, GRE, TOEFL, Oxford 5000)
    const nwItems = newWordIds
      .slice(-10)
      .map((id) => getWordById(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    pushUnique(nwItems, "生词本");
    for (const bid of ["gre", "ielts", "cet6", "toefl", "oxford-5000"]) {
      const bWords = getBookWords(bid);
      if (bWords.length > 0) {
        const sample = seededPick(bWords, 20, pickSeed + bid.length * 17);
        pushUnique(sample, bookNameMap.get(bid) || bid);
      }
    }
  } else {
    const bWords = getBookWords(selectedBook);
    pushUnique(bWords, bookNameMap.get(selectedBook) || selectedBook);
  }

  const vocabPicks = seededPick(pool, 24, pickSeed);

  const featuredBookIds = [
    "cet4",
    "cet6",
    "kaoyan",
    "ielts",
    "toefl",
    "gre",
    "oxford-5000",
    "programmer",
    "gaokao",
    "tem8",
  ];
  const vocabBooks = featuredBookIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .map((b) => ({
      id: b.id,
      name: b.name.replace(/（.*?）|\(.*?\)/g, "").trim(),
      total_words: b.total_words,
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
      ai_archive: aiArchive.slice(0, 60),
      ai_archive_count: aiArchive.length,
      vocab_picks: vocabPicks,
      vocab_books: vocabBooks,
      new_words_count: newWordIds.length,
      selected_book: selectedBook,
    },
  });
}
