import fs from "fs";
import path from "path";
import { SEED_WORDS, VOCABULARY_BOOKS, WordItem, VocabularyBook, VocabularyGroup } from "./seed-words";

const VOCAB_DIR = path.join(process.cwd(), "data", "vocabularies");

export const FULL_VOCABULARY_GROUPS: VocabularyGroup[] = [
  { id: "exam", name: "大学与考研", description: "四级、六级、考研红宝书、专四、专八、专升本完整全库", order: 1 },
  { id: "abroad", name: "留学与出国", description: "雅思、托福、GRE、SAT、GMAT、PTE 全量学术词库", order: 2 },
  { id: "school", name: "中小学与剑桥", description: "小学、初中、高考 3500、剑桥 KET / PET 全库", order: 3 },
  { id: "nce", name: "新概念英语", description: "新概念英语 1–4 册完整课文词汇", order: 4 },
  { id: "general", name: "权威词频与通用", description: "牛津 5000 与 COCA 20000 权威分级词频库", order: 5 },
  { id: "business", name: "职场与行业", description: "BEC 商务英语、托业 TOEIC 与程序员专业英语", order: 6 },
];

interface VocabCache {
  books: VocabularyBook[];
  byBook: Map<string, WordItem[]>;
  byId: Map<number, WordItem>;
  byLower: Map<string, { item: WordItem; bookNames: string[] }>;
  allWords: WordItem[];
  cocaRank: Map<string, number>;
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoVocabCache: VocabCache | undefined;
}

function loadCache(): VocabCache {
  if (globalThis.__haohaoVocabCache) return globalThis.__haohaoVocabCache;

  const catalogPath = path.join(VOCAB_DIR, "catalog.json");
  let books: VocabularyBook[] = [];
  const byBook = new Map<string, WordItem[]>();
  const byId = new Map<number, WordItem>();
  const byLower = new Map<string, { item: WordItem; bookNames: string[] }>();
  const allWords: WordItem[] = [];

  if (fs.existsSync(catalogPath)) {
    try {
      books = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as VocabularyBook[];
    } catch {
      books = VOCABULARY_BOOKS;
    }
  } else {
    books = VOCABULARY_BOOKS;
  }

  for (const book of books) {
    const seedForBook = SEED_WORDS.filter((w) => w.vocabulary_id === book.id);
    const merged: WordItem[] = [];
    const seenLower = new Set<string>();

    for (const sw of seedForBook) {
      merged.push(sw);
      seenLower.add(sw.word.toLowerCase());
    }

    const filePath = path.join(VOCAB_DIR, `${book.id}.json`);
    if (fs.existsSync(filePath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as WordItem[];
        for (const item of raw) {
          const lower = String(item.word || "").toLowerCase();
          if (!lower || seenLower.has(lower)) continue;
          seenLower.add(lower);
          merged.push(item);
        }
      } catch {}
    }

    book.total_words = merged.length;
    byBook.set(book.id, merged);
    for (const w of merged) {
      byId.set(w.id, w);
      allWords.push(w);
      const lw = w.word.toLowerCase();
      const existing = byLower.get(lw);
      if (!existing) {
        byLower.set(lw, { item: w, bookNames: [book.name] });
      } else {
        if (!existing.bookNames.includes(book.name)) {
          existing.bookNames.push(book.name);
        }
        // Prefer richer entry with phonetic + example + meaning
        const curScore =
          (existing.item.phonetic ? 1 : 0) +
          (existing.item.example ? 2 : 0) +
          (existing.item.meaning ? 1 : 0);
        const nextScore =
          (w.phonetic ? 1 : 0) + (w.example ? 2 : 0) + (w.meaning ? 1 : 0);
        if (nextScore > curScore) {
          existing.item = w;
        }
      }
    }
  }

  const cocaRank = new Map<string, number>();
  const cocaWords = byBook.get("coca-20000") || [];
  cocaWords.forEach((w, idx) => {
    const lw = w.word.toLowerCase();
    if (!cocaRank.has(lw)) cocaRank.set(lw, idx + 1);
  });

  const cache: VocabCache = { books, byBook, byId, byLower, allWords, cocaRank };
  globalThis.__haohaoVocabCache = cache;
  return cache;
}

export function getCocaRank(word: string): number {
  return loadCache().cocaRank.get(word.toLowerCase()) ?? 999999;
}

export function getVocabularyGroups(): VocabularyGroup[] {
  return FULL_VOCABULARY_GROUPS;
}

export function getVocabularyBooks(): VocabularyBook[] {
  return loadCache().books;
}

export function getBookWords(bookId: string): WordItem[] {
  return loadCache().byBook.get(bookId) || [];
}

export function getWordById(wordId: number): WordItem | undefined {
  return loadCache().byId.get(wordId);
}

export function searchAllWords(query: string, limit = 30): (WordItem & { vocabulary_name: string })[] {
  const cache = loadCache();
  const q = query.trim().toLowerCase();
  const bookNameMap = new Map(cache.books.map((b) => [b.id, b.name]));

  if (!q) {
    return cache.allWords.slice(0, limit).map((w) => ({
      ...w,
      vocabulary_name: bookNameMap.get(w.vocabulary_id) || w.vocabulary_id,
    }));
  }

  const exact: WordItem[] = [];
  const prefix: WordItem[] = [];
  const contains: WordItem[] = [];
  const meaningMatch: WordItem[] = [];
  const seenWordBook = new Set<string>();

  for (const w of cache.allWords) {
    const wl = w.word.toLowerCase();
    const key = `${wl}::${w.vocabulary_id}`;
    if (seenWordBook.has(key)) continue;

    if (wl === q) {
      seenWordBook.add(key);
      exact.push(w);
    } else if (wl.startsWith(q)) {
      seenWordBook.add(key);
      prefix.push(w);
    } else if (wl.includes(q)) {
      seenWordBook.add(key);
      contains.push(w);
    } else if (w.meaning.toLowerCase().includes(q)) {
      seenWordBook.add(key);
      meaningMatch.push(w);
    }

    if (exact.length + prefix.length >= limit * 2 && exact.length >= 10) {
      break;
    }
  }

  return [...exact, ...prefix, ...contains, ...meaningMatch].slice(0, limit).map((w) => ({
    ...w,
    vocabulary_name: bookNameMap.get(w.vocabulary_id) || w.vocabulary_id,
  }));
}

function editDistanceAtMost2(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 2) return 3;
  if (a === b) return 0;
  let prev = new Array(lb + 1);
  let curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > 2) return 3;
    [prev, curr] = [curr, prev];
  }
  return prev[lb];
}

export function findConfusableWords(
  targetWord: string,
  limit = 5
): { word: string; phonetic: string; pos: string; meaning: string; distance: number }[] {
  const target = targetWord.trim().toLowerCase();
  if (!target || target.length < 3 || !/^[a-z]+$/.test(target)) return [];
  const cache = loadCache();
  const seen = new Set<string>([target]);
  const dist1: { word: string; phonetic: string; pos: string; meaning: string; distance: number; rank: number }[] = [];
  const dist2: { word: string; phonetic: string; pos: string; meaning: string; distance: number; rank: number }[] = [];

  for (const w of cache.allWords) {
    const wl = w.word.toLowerCase();
    if (seen.has(wl) || !/^[a-z]+$/.test(wl)) continue;
    if (Math.abs(wl.length - target.length) > 1) continue;
    // Quick prefix/suffix filter so scan stays sub-millisecond
    if (wl[0] !== target[0] && wl[wl.length - 1] !== target[target.length - 1]) continue;
    const d = editDistanceAtMost2(target, wl);
    if (d === 1 || d === 2) {
      seen.add(wl);
      const item = {
        word: w.word,
        phonetic: w.phonetic || "",
        pos: w.pos || "",
        meaning: w.meaning || "",
        distance: d,
        rank: cache.cocaRank.get(wl) ?? 999999,
      };
      if (d === 1) dist1.push(item);
      else dist2.push(item);
      if (dist1.length >= 16 && dist2.length >= 20) break;
    }
  }

  dist1.sort((a, b) => a.rank - b.rank);
  dist2.sort((a, b) => a.rank - b.rank);
  return [...dist1, ...dist2].slice(0, limit).map(({ word, phonetic, pos, meaning, distance }) => ({
    word,
    phonetic,
    pos,
    meaning,
    distance,
  }));
}

export function findWordBooks(targetWord: string): { id: string; name: string; level: string }[] {
  const target = targetWord.trim().toLowerCase();
  if (!target) return [];
  const cache = loadCache();
  const matched: { id: string; name: string; level: string }[] = [];
  for (const book of cache.books) {
    const words = cache.byBook.get(book.id) || [];
    if (words.some((w) => w.word.toLowerCase() === target)) {
      matched.push({ id: book.id, name: book.name, level: book.level });
    }
  }
  return matched;
}

export function lookupExactWordMetadata(
  word: string
): {
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  bookNames: string[];
} | null {
  const key = word.trim().toLowerCase();
  if (!key) return null;
  const hit = loadCache().byLower.get(key);
  if (!hit) return null;
  return {
    word: hit.item.word,
    phonetic: hit.item.phonetic || "",
    meaning: hit.item.meaning || "",
    example: hit.item.example || "",
    bookNames: hit.bookNames.slice(0, 4),
  };
}
