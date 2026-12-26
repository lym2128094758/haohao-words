import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import {
  getBookWords,
  getCocaRank,
  getVocabularyBooks,
  getWordById,
} from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const allBooks = getVocabularyBooks();
  const bookMap = new Map(allBooks.map((b) => [b.id, b]));

  const targetId = sp.get("target") || "ielts-high";
  const targetBook = bookMap.get(targetId) || allBooks.find((b) => b.id === "ielts-high") || allBooks[0];

  const rawBases = (sp.get("bases") ?? "cet4-core")
    .split(",")
    .map((s) => s.trim())
    .filter((id) => id && bookMap.has(id));

  const includeMasteredParam = sp.get("include_mastered");
  const filter = (sp.get("filter") || "delta") as "delta" | "overlap" | "all";
  const sort = (sp.get("sort") || "coca") as "coca" | "default" | "az";
  const q = (sp.get("q") || "").trim().toLowerCase();
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const limit = Math.max(10, Math.min(100, Number(sp.get("limit") || 36) || 36));

  const db = readDb();
  const user = getAuthUser(req, db);
  const statuses = user ? db.wordStatuses[String(user.id)] || {} : {};

  const includeMastered =
    includeMasteredParam !== null ? includeMasteredParam === "1" : Boolean(user);

  // Build known baseline word set (lowercase) from selected base books + optional mastered words
  const baseWordSet = new Set<string>();
  const baseBookMeta: { id: string; name: string; level: string; total_words: number }[] = [];

  for (const baseId of rawBases) {
    const bk = bookMap.get(baseId);
    if (!bk) continue;
    baseBookMeta.push({
      id: bk.id,
      name: bk.name,
      level: bk.level,
      total_words: bk.total_words,
    });
    const bWords = getBookWords(baseId);
    for (const w of bWords) {
      baseWordSet.add(w.word.toLowerCase());
    }
  }

  let masteredAddedCount = 0;
  let totalUserMastered = 0;
  if (user) {
    for (const [widStr, st] of Object.entries(statuses)) {
      if (st === "mastered") {
        totalUserMastered += 1;
        if (includeMastered) {
          const item = getWordById(Number(widStr));
          if (item) {
            const lw = item.word.toLowerCase();
            if (!baseWordSet.has(lw)) {
              baseWordSet.add(lw);
              masteredAddedCount += 1;
            }
          }
        }
      }
    }
  }

  // Partition target book words into overlap vs pure incremental delta
  const targetWords = getBookWords(targetBook.id);
  const enrichedAll: {
    id: number;
    word: string;
    phonetic: string;
    pos: string;
    meaning: string;
    example: string;
    example_cn: string;
    vocabulary_id: string;
    in_base: boolean;
    status: string;
    coca_rank: number | null;
  }[] = [];

  let overlapCount = 0;
  let deltaCount = 0;

  for (const w of targetWords) {
    const lw = w.word.toLowerCase();
    const inBase = baseWordSet.has(lw);
    if (inBase) overlapCount += 1;
    else deltaCount += 1;

    const rank = getCocaRank(w.word);
    enrichedAll.push({
      id: w.id,
      word: w.word,
      phonetic: w.phonetic || "",
      pos: w.pos || "",
      meaning: w.meaning || "",
      example: w.example || "",
      example_cn: w.example_cn || "",
      vocabulary_id: w.vocabulary_id,
      in_base: inBase,
      status: statuses[w.id] || "unlearned",
      coca_rank: rank < 999999 ? rank : null,
    });
  }

  // Filter by tab + search query
  let filtered = enrichedAll.filter((w) => {
    if (filter === "delta" && w.in_base) return false;
    if (filter === "overlap" && !w.in_base) return false;
    if (q) {
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Sort
  if (sort === "coca") {
    filtered = [...filtered].sort((a, b) => {
      const ra = a.coca_rank ?? 999999;
      const rb = b.coca_rank ?? 999999;
      if (ra !== rb) return ra - rb;
      return a.word.localeCompare(b.word);
    });
  } else if (sort === "az") {
    filtered = [...filtered].sort((a, b) => a.word.localeCompare(b.word));
  }

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const pagedWords = filtered.slice(start, start + limit);

  const targetTotal = targetWords.length;
  const overlapPct = targetTotal > 0 ? Number(((overlapCount / targetTotal) * 100).toFixed(1)) : 0;
  const deltaPct = targetTotal > 0 ? Number(((deltaCount / targetTotal) * 100).toFixed(1)) : 0;
  const dailyPace = 30;
  const estimatedDaysFull = Math.ceil(targetTotal / dailyPace);
  const estimatedDaysDelta = Math.ceil(deltaCount / dailyPace);
  const daysSaved = Math.max(0, estimatedDaysFull - estimatedDaysDelta);

  return NextResponse.json({
    success: true,
    data: {
      books: allBooks.map((b) => ({
        id: b.id,
        group_id: b.group_id,
        name: b.name,
        level: b.level,
        total_words: b.total_words,
        cover_color: b.cover_color,
      })),
      target_book: {
        id: targetBook.id,
        name: targetBook.name,
        level: targetBook.level,
        total_words: targetTotal,
        cover_color: targetBook.cover_color,
      },
      base_books: baseBookMeta,
      include_mastered: includeMastered,
      is_logged_in: Boolean(user),
      total_user_mastered: totalUserMastered,
      metrics: {
        target_total: targetTotal,
        base_union_total: baseWordSet.size,
        mastered_added_count: masteredAddedCount,
        overlap_count: overlapCount,
        overlap_pct: overlapPct,
        delta_count: deltaCount,
        delta_pct: deltaPct,
        daily_pace: dailyPace,
        estimated_days_full: estimatedDaysFull,
        estimated_days_delta: estimatedDaysDelta,
        days_saved: daysSaved,
      },
      pagination: {
        page: safePage,
        limit,
        total: totalFiltered,
        total_pages: totalPages,
      },
      words: pagedWords,
    },
  });
}
