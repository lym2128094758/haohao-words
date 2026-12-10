import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getBookWords, getCocaRank, getVocabularyBooks } from "@/lib/vocab-store";

function seededHash(id: number, seed: number): number {
  let x = (id ^ (seed * 2654435761)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function reverseStr(s: string): string {
  return s.toLowerCase().split("").reverse().join("");
}

const STATUS_PRIORITY: Record<string, number> = {
  unlearned: 0,
  learning: 1,
  mastered: 2,
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const user = getAuthUser(req, db);
  const book = getVocabularyBooks().find((b) => b.id === id);
  if (!book) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "未找到该词库" } },
      { status: 404 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") || 1));
  const limit = Math.max(1, Math.min(200, Number(sp.get("limit") || 30)));
  const statusFilter = (sp.get("status") || "all").trim();
  const q = (sp.get("q") || "").trim().toLowerCase();
  const letter = (sp.get("letter") || "").trim().toLowerCase();
  const sort = (sp.get("sort") || "default").trim();
  const seed = Number(sp.get("seed") || 2026);
  const mode = sp.get("mode") || "list";

  const statuses = user ? db.wordStatuses[String(user.id)] || {} : {};
  const newWordSet = new Set(user ? db.newWords[String(user.id)] || [] : []);
  const rawWords = getBookWords(id);

  let mastered = 0;
  let learning = 0;
  for (const w of rawWords) {
    const st = statuses[w.id];
    if (st === "mastered") mastered++;
    else if (st === "learning") learning++;
  }

  let filtered = rawWords.filter((w) => {
    const st = statuses[w.id] || "unlearned";
    if (statusFilter !== "all" && st !== statusFilter) return false;
    if (letter && /^[a-z]$/.test(letter)) {
      if (!w.word.toLowerCase().startsWith(letter)) return false;
    }
    if (q) {
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (q && sort === "default" && mode !== "practice") {
    const rankMatch = (w: { word: string }) => {
      const wl = w.word.toLowerCase();
      if (wl === q) return 0;
      if (wl.startsWith(q)) return 1;
      if (wl.includes(q)) return 2;
      return 3;
    };
    filtered = [...filtered].sort((a, b) => rankMatch(a) - rankMatch(b));
  }

  if (mode === "practice") {
    const pool = filtered.filter((w) => (statuses[w.id] || "unlearned") !== "mastered");
    const source = pool.length >= limit ? pool : filtered;
    const copy = [...source];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    filtered = copy.slice(0, limit);
  } else if (sort !== "default") {
    filtered = [...filtered];
    switch (sort) {
      case "az":
        filtered.sort((a, b) => a.word.localeCompare(b.word, "en", { sensitivity: "base" }));
        break;
      case "za":
        filtered.sort((a, b) => b.word.localeCompare(a.word, "en", { sensitivity: "base" }));
        break;
      case "random":
        filtered.sort((a, b) => seededHash(a.id, seed) - seededHash(b.id, seed));
        break;
      case "len_asc":
        filtered.sort((a, b) => a.word.length - b.word.length || a.word.localeCompare(b.word));
        break;
      case "len_desc":
        filtered.sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
        break;
      case "freq":
        filtered.sort((a, b) => getCocaRank(a.word) - getCocaRank(b.word) || a.id - b.id);
        break;
      case "suffix":
        filtered.sort((a, b) => reverseStr(a.word).localeCompare(reverseStr(b.word)));
        break;
      case "status_asc":
        filtered.sort(
          (a, b) =>
            (STATUS_PRIORITY[statuses[a.id] || "unlearned"] ?? 0) -
              (STATUS_PRIORITY[statuses[b.id] || "unlearned"] ?? 0) || a.id - b.id
        );
        break;
      case "status_desc":
        filtered.sort(
          (a, b) =>
            (STATUS_PRIORITY[statuses[b.id] || "unlearned"] ?? 0) -
              (STATUS_PRIORITY[statuses[a.id] || "unlearned"] ?? 0) || a.id - b.id
        );
        break;
    }
  }

  if (q && mode !== "practice") {
    const exactMatch = filtered.filter((w) => w.word.toLowerCase() === q);
    const rest = filtered.filter((w) => w.word.toLowerCase() !== q);
    if (exactMatch.length) {
      filtered = [...exactMatch, ...rest];
    }
  }

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));
  const safePage = Math.min(page, totalPages);
  const start = mode === "practice" ? 0 : (safePage - 1) * limit;
  const pageItems = filtered.slice(start, start + limit).map((w) => {
    const rank = getCocaRank(w.word);
    return {
      ...w,
      coca_rank: rank < 999999 ? rank : null,
      status: statuses[w.id] || "unlearned",
      in_new_words: newWordSet.has(w.id),
    };
  });

  return NextResponse.json({
    success: true,
    data: {
      book: { ...book, total_words: rawWords.length },
      words: pageItems,
      pagination: {
        page: safePage,
        limit,
        total_filtered: totalFiltered,
        total_pages: totalPages,
      },
      stats: {
        total: rawWords.length,
        mastered,
        learning,
        unlearned: rawWords.length - mastered - learning,
        progress: rawWords.length ? Math.round((mastered / rawWords.length) * 100) : 0,
      },
    },
  });
}
