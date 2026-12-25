import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getBookWords, getCocaRank, getVocabularyBooks } from "@/lib/vocab-store";
import type { WordItem } from "@/lib/seed-words";

export const dynamic = "force-dynamic";

const STOP_WORDS = new Set([
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with",
  "he", "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her",
  "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up",
  "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time",
  "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could",
  "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think",
  "also", "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even",
  "new", "want", "because", "any", "these", "give", "day", "most", "us", "is", "are", "was",
  "were", "been", "being", "has", "had", "does", "did", "doing", "done", "may", "might", "must",
  "shall", "should", "very", "much", "more", "many", "such", "own", "same", "too", "through",
  "still", "where", "while", "before", "between", "under", "again", "both", "each", "few",
  "those", "down", "off", "here", "why", "every", "never", "always", "often", "however", "yet",
  "since", "until", "within", "without", "among", "during", "around", "against", "across",
  "along", "toward", "towards", "upon", "into", "onto", "per", "via", "etc",
]);

const BOOK_PRIORITY = [
  "cet6-core",
  "kaoyan",
  "ielts",
  "toefl",
  "cet4-core",
  "gre",
  "tem8",
  "oxford-5000",
  "coca-20000",
];

declare global {
  // eslint-disable-next-line no-var
  var __haohaoLowerIndex: Map<string, { item: WordItem; bookName: string }> | undefined;
}

function getWordIndex(): Map<string, { item: WordItem; bookName: string }> {
  if (globalThis.__haohaoLowerIndex) return globalThis.__haohaoLowerIndex;
  const map = new Map<string, { item: WordItem; bookName: string }>();
  const books = getVocabularyBooks();
  const ordered = [
    ...BOOK_PRIORITY.map((id) => books.find((b) => b.id === id)).filter(Boolean),
    ...books.filter((b) => !BOOK_PRIORITY.includes(b.id)),
  ];
  for (const book of ordered) {
    if (!book) continue;
    const shortName = book.name.replace(/（.*?）|\(.*?\)/g, "").trim();
    const words = getBookWords(book.id);
    for (const w of words) {
      const lw = w.word.trim().toLowerCase();
      if (!lw || map.has(lw)) continue;
      map.set(lw, { item: w, bookName: shortName });
    }
  }
  globalThis.__haohaoLowerIndex = map;
  return map;
}

function lemmatizeLookup(
  rawLower: string,
  index: Map<string, { item: WordItem; bookName: string }>
): { lemma: string; entry: { item: WordItem; bookName: string } } | null {
  if (index.has(rawLower)) {
    return { lemma: rawLower, entry: index.get(rawLower)! };
  }
  const candidates: string[] = [];
  if (rawLower.endsWith("ies") && rawLower.length > 4) {
    candidates.push(rawLower.slice(0, -3) + "y");
  }
  if (rawLower.endsWith("ied") && rawLower.length > 4) {
    candidates.push(rawLower.slice(0, -3) + "y");
  }
  if (rawLower.endsWith("es") && rawLower.length > 4) {
    candidates.push(rawLower.slice(0, -2));
    candidates.push(rawLower.slice(0, -1));
  }
  if (rawLower.endsWith("s") && rawLower.length > 3 && !rawLower.endsWith("ss")) {
    candidates.push(rawLower.slice(0, -1));
  }
  if (rawLower.endsWith("ed") && rawLower.length > 4) {
    candidates.push(rawLower.slice(0, -2));
    candidates.push(rawLower.slice(0, -1));
    // doubled consonant e.g. stopped -> stop
    const stem = rawLower.slice(0, -2);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
  }
  if (rawLower.endsWith("ing") && rawLower.length > 5) {
    const stem = rawLower.slice(0, -3);
    candidates.push(stem);
    candidates.push(stem + "e");
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
  }
  if (rawLower.endsWith("er") && rawLower.length > 4) {
    candidates.push(rawLower.slice(0, -2));
    candidates.push(rawLower.slice(0, -1));
  }
  if (rawLower.endsWith("est") && rawLower.length > 5) {
    candidates.push(rawLower.slice(0, -3));
    candidates.push(rawLower.slice(0, -2));
  }

  for (const cand of candidates) {
    if (index.has(cand)) {
      return { lemma: cand, entry: index.get(cand)! };
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  const body = await req.json().catch(() => ({}));

  const text = String(body?.text || "").trim().slice(0, 16000);
  const excludeMastered = body?.exclude_mastered !== false;
  const minCocaRank = Math.max(0, Math.min(20000, Number(body?.min_coca_rank ?? 1500)));

  if (!text) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY_TEXT", message: "请先粘贴一段英文文章、真题阅读或摘要" } },
      { status: 400 }
    );
  }

  const index = getWordIndex();
  const userStatuses = user ? db.wordStatuses[String(user.id)] || {} : {};
  const masteredWords = new Set<string>();
  if (user && excludeMastered) {
    for (const [idStr, st] of Object.entries(userStatuses)) {
      if (st === "mastered") {
        // Check lazily below via word_id as well
        masteredWords.add(idStr);
      }
    }
  }

  // Split text preserving punctuation & whitespace so frontend can highlight exact occurrences!
  const rawTokens = text.split(/([A-Za-z]+(?:-[A-Za-z]+)*)/g);
  let totalTokens = 0;
  const extractedMap = new Map<
    string,
    {
      word_id: number;
      word: string;
      surface_forms: string[];
      phonetic: string;
      pos: string;
      meaning: string;
      example: string;
      example_cn: string;
      vocabulary_id: string;
      vocabulary_name: string;
      coca_rank: number | null;
      status: "unlearned" | "learning" | "mastered";
      count: number;
    }
  >();

  const segments: { text: string; lemma?: string }[] = [];

  for (const part of rawTokens) {
    if (!part) continue;
    if (!/^[A-Za-z]+(?:-[A-Za-z]+)*$/.test(part)) {
      segments.push({ text: part });
      continue;
    }
    totalTokens += 1;
    const lower = part.toLowerCase();
    if (lower.length < 3 || STOP_WORDS.has(lower)) {
      segments.push({ text: part });
      continue;
    }

    const hit = lemmatizeLookup(lower, index);
    if (!hit) {
      segments.push({ text: part });
      continue;
    }

    const { lemma, entry } = hit;
    if (STOP_WORDS.has(lemma)) {
      segments.push({ text: part });
      continue;
    }

    const rank = getCocaRank(lemma);
    const wordStatus = (userStatuses[entry.item.id] || "unlearned") as
      | "unlearned"
      | "learning"
      | "mastered";

    // Filter out ultra-basic words below minCocaRank threshold & mastered words
    if (minCocaRank > 0 && rank < minCocaRank) {
      segments.push({ text: part });
      continue;
    }
    if (excludeMastered && (wordStatus === "mastered" || masteredWords.has(String(entry.item.id)))) {
      segments.push({ text: part });
      continue;
    }

    const existing = extractedMap.get(lemma);
    if (existing) {
      existing.count += 1;
      if (!existing.surface_forms.includes(part)) {
        existing.surface_forms.push(part);
      }
    } else {
      extractedMap.set(lemma, {
        word_id: entry.item.id,
        word: entry.item.word,
        surface_forms: [part],
        phonetic: entry.item.phonetic || "",
        pos: entry.item.pos || "",
        meaning: entry.item.meaning || "",
        example: entry.item.example || "",
        example_cn: entry.item.example_cn || "",
        vocabulary_id: entry.item.vocabulary_id,
        vocabulary_name: entry.bookName,
        coca_rank: rank < 999999 ? rank : null,
        status: wordStatus,
        count: 1,
      });
    }

    segments.push({ text: part, lemma });
  }

  // Sort by difficulty: higher COCA rank (rarer / harder words) or higher occurrence first
  const extractedWords = Array.from(extractedMap.values()).sort((a, b) => {
    const ra = a.coca_rank ?? 25000;
    const rb = b.coca_rank ?? 25000;
    return rb - ra || b.count - a.count;
  });

  return NextResponse.json({
    success: true,
    data: {
      total_tokens: totalTokens,
      extracted_count: extractedWords.length,
      extracted_words: extractedWords,
      segments,
    },
  });
}
