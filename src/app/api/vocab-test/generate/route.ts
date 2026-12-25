import { NextRequest, NextResponse } from "next/server";
import { getBookWords } from "@/lib/vocab-store";
import { formatWordMeaning } from "@/lib/format";

interface BandSpec {
  band: 1 | 2 | 3 | 4 | 5 | 6;
  books: string[];
}

const BAND_SPECS: BandSpec[] = [
  { band: 1, books: ["pep-xiaoxue", "chuzhong-core"] },
  { band: 2, books: ["highschool-core", "cet4-core"] },
  { band: 3, books: ["cet6-core", "kaoyan-core"] },
  { band: 4, books: ["ielts-high"] },
  { band: 5, books: ["toefl-academic", "tem8-core"] },
  { band: 6, books: ["gre-core", "gmat-core"] },
];

interface PoolWord {
  id: number;
  band: 1 | 2 | 3 | 4 | 5 | 6;
  word: string;
  phonetic: string;
  meaning: string;
}

let cachedBands: Map<1 | 2 | 3 | 4 | 5 | 6, PoolWord[]> | null = null;
let cachedTotalPool = 0;

function cleanMeaning(raw: string): string {
  const formatted = formatWordMeaning("", raw);
  const parts = formatted
    .split(/[；;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const uniq: string[] = [];
  for (const p of parts) {
    if (seen.has(p)) continue;
    seen.add(p);
    uniq.push(p);
    if (uniq.length >= 3) break;
  }
  const joined = uniq.join("；");
  return joined.length <= 44 ? joined : joined.slice(0, 40) + "…";
}

function getTieredPools() {
  if (cachedBands) return { bands: cachedBands, totalPool: cachedTotalPool };

  const seenWords = new Set<string>();
  const bands = new Map<1 | 2 | 3 | 4 | 5 | 6, PoolWord[]>();
  let total = 0;

  for (const spec of BAND_SPECS) {
    const list: PoolWord[] = [];
    for (const bookId of spec.books) {
      const words = getBookWords(bookId);
      for (const w of words) {
        const cleanWord = (w.word || "").trim();
        const lower = cleanWord.toLowerCase();
        // Single clean English words only (3-18 letters, no spaces/digits)
        if (!/^[a-z]{3,18}$/.test(lower)) continue;
        if (seenWords.has(lower)) continue;
        const meaning = cleanMeaning(w.meaning || "");
        if (meaning.length < 2) continue;
        // Skip meanings that leak the English word itself
        if (meaning.toLowerCase().includes(lower)) continue;

        seenWords.add(lower);
        list.push({
          id: w.id,
          band: spec.band,
          word: cleanWord,
          phonetic: w.phonetic || "",
          meaning,
        });
      }
    }
    bands.set(spec.band, list);
    total += list.length;
  }

  cachedBands = bands;
  cachedTotalPool = total;
  return { bands, totalPool: total };
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  const n = Math.min(count, copy.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
    out.push(copy[i]);
  }
  return out;
}

export async function GET(req: NextRequest) {
  const rawCount = Number(req.nextUrl.searchParams.get("count") || 24);
  const count = rawCount === 60 ? 60 : rawCount === 36 ? 36 : 24;
  const perBand = Math.floor(count / 6);

  const { bands, totalPool } = getTieredPools();
  const items: {
    id: number;
    band: 1 | 2 | 3 | 4 | 5 | 6;
    word: string;
    phonetic: string;
    correct: string;
    distractors: [string, string, string];
  }[] = [];

  for (const band of [1, 2, 3, 4, 5, 6] as const) {
    const pool = bands.get(band) || [];
    const chosen = pickRandom(pool, perBand);
    for (const target of chosen) {
      const distractors: string[] = [];
      let tries = 0;
      while (distractors.length < 3 && tries < 60 && pool.length > 4) {
        tries++;
        const cand = pool[Math.floor(Math.random() * pool.length)];
        if (
          cand.word !== target.word &&
          cand.meaning !== target.meaning &&
          !distractors.includes(cand.meaning)
        ) {
          distractors.push(cand.meaning);
        }
      }
      while (distractors.length < 3) {
        distractors.push("暂缺释义选项");
      }
      items.push({
        id: target.id,
        band,
        word: target.word,
        phonetic: target.phonetic,
        correct: target.meaning,
        distractors: [distractors[0], distractors[1], distractors[2]],
      });
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      count: items.length,
      total_pool: totalPool,
      band_sizes: {
        1: bands.get(1)?.length || 0,
        2: bands.get(2)?.length || 0,
        3: bands.get(3)?.length || 0,
        4: bands.get(4)?.length || 0,
        5: bands.get(5)?.length || 0,
        6: bands.get(6)?.length || 0,
      },
      items,
    },
  });
}
