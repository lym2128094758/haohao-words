// Pro-grade Dictation & Spelling Grader + Chapter/Draft Flow State Helpers
// Supports all 24 verified spelling rules (Standard Mode + IELTS Number/Unit/Ordinal Mode)
// plus monotonic Wrong-Word Draft resume and Chapter sequential resume.

export interface GraderWordSpec {
  word: string;
  spelling_combinations?: string[] | string;
  equivalent_answers?: string[] | string;
  various_words?: string[] | string;
}

export interface GradeOptions {
  /** Whether letter case is ignored (e.g., Apple == apple). Default: false when strict, user-toggleable! */
  ignoreCase?: boolean;
  /** Enable IELTS listening number/ordinal/unit equivalence mode (no accent stripping, supports twenty-one==21, 1st==first, 5 kg==5 kilograms, 50%==50 per cent, a half==0.5, full-width digits). */
  ieltsNumberMode?: boolean;
  /** Automatically accept common UK/US spelling variants (colour/color, centre/center, etc.) in standard mode. Default: false unless enabled. */
  acceptUkUsVariants?: boolean;
}

const UK_US_PAIRS: [string, string][] = [
  ["colour", "color"],
  ["favour", "favor"],
  ["honour", "honor"],
  ["humour", "humor"],
  ["labour", "labor"],
  ["neighbour", "neighbor"],
  ["flavour", "flavor"],
  ["behaviour", "behavior"],
  ["centre", "center"],
  ["theatre", "theater"],
  ["metre", "meter"],
  ["litre", "liter"],
  ["fibre", "fiber"],
  ["defence", "defense"],
  ["offence", "offense"],
  ["licence", "license"],
  ["practise", "practice"],
  ["organise", "organize"],
  ["realise", "realize"],
  ["recognise", "recognize"],
  ["analyse", "analyze"],
  ["apologise", "apologize"],
  ["catalogue", "catalog"],
  ["dialogue", "dialog"],
  ["programme", "program"],
  ["travelling", "traveling"],
  ["travelled", "traveled"],
  ["cancelled", "canceled"],
  ["cancelling", "canceling"],
  ["jewellery", "jewelry"],
  ["grey", "gray"],
  ["cheque", "check"],
  ["tyre", "tire"],
  ["aeroplane", "airplane"],
  ["aluminium", "aluminum"],
  ["maths", "math"],
];

const UK_US_MAP = new Map<string, string[]>();
for (const [a, b] of UK_US_PAIRS) {
  UK_US_MAP.set(a, [...(UK_US_MAP.get(a) || []), b]);
  UK_US_MAP.set(b, [...(UK_US_MAP.get(b) || []), a]);
}

function toHalfWidth(str: string): string {
  return str.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  ).replace(/\u3000/g, " ");
}

function stripDiacritics(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normalizeNumericCommas(str: string): string {
  return str.replace(/(?<=\d),(?=\d{3}\b)/g, "");
}

function parseCandidateList(raw?: string[] | string): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim()).filter(Boolean);
  }
  const s = String(raw).trim();
  if (!s) return [];
  // Strict JSON array rule: ONLY parse as array if it is a valid JSON array string!
  // A plain string like "dog,fox" MUST NOT be split by comma (Case 14).
  if (s.startsWith("[")) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || "").trim()).filter(Boolean);
      }
    } catch {
      return [];
    }
  }
  return [s];
}

function collectCandidates(spec: GraderWordSpec, opts: GradeOptions): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (val: string) => {
    const t = String(val || "").trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    out.push(t);
  };

  add(spec.word);
  for (const c of parseCandidateList(spec.spelling_combinations)) add(c);
  for (const c of parseCandidateList(spec.equivalent_answers)) add(c);
  for (const c of parseCandidateList(spec.various_words)) add(c);

  if (opts.acceptUkUsVariants && !opts.ieltsNumberMode) {
    const lower = spec.word.trim().toLowerCase();
    const variants = UK_US_MAP.get(lower) || [];
    for (const v of variants) {
      // Preserve initial capitalization if original word was capitalized
      if (spec.word[0] && spec.word[0] === spec.word[0].toUpperCase() && spec.word[0] !== spec.word[0].toLowerCase()) {
        add(v[0].toUpperCase() + v.slice(1));
      } else {
        add(v);
      }
    }
  }

  return out;
}

// ---------- Standard Mode Matching ----------

function normalizeStandard(str: string, ignoreCase: boolean): string {
  let s = str.trim();
  s = normalizeNumericCommas(s);
  s = stripDiacritics(s);
  // Treat hyphen as space equivalence (well-known == well known), keep apostrophe strict (don't != dont)
  s = s.replace(/-/g, " ").replace(/\s+/g, " ");
  if (ignoreCase) s = s.toLowerCase();
  return s;
}

function matchStandardCandidate(candidate: string, userInput: string, ignoreCase: boolean): boolean {
  const normTarget = normalizeStandard(candidate, ignoreCase);
  const normInput = normalizeStandard(userInput, ignoreCase);
  if (!normInput) return false;
  if (normTarget === normInput) return true;

  // Asymmetric space rule:
  // If target contains a space (e.g. "ice cream" or hyphenated "well-known"),
  // removing spaces on both sides matches ("icecream").
  // If target has NO spaces ("icecream"), adding spaces ("ice cream") is NOT accepted!
  const targetHasSpace = /\s/.test(candidate.trim()) || candidate.includes("-");
  if (targetHasSpace) {
    const compactTarget = normTarget.replace(/\s+/g, "");
    const compactInput = normInput.replace(/\s+/g, "");
    if (compactTarget === compactInput) return true;
  }

  return false;
}

// ---------- IELTS Number / Ordinal / Unit Smart Mode ----------

const SMALL_NUMS: Record<string, number> = {
  zero: 0,
  oh: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const TENS_NUMS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const ORDINAL_WORDS: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
  thirteenth: 13,
  fourteenth: 14,
  fifteenth: 15,
  sixteenth: 16,
  seventeenth: 17,
  eighteenth: 18,
  nineteenth: 19,
  twentieth: 20,
  thirtieth: 30,
  fortieth: 40,
  fiftieth: 50,
  sixtieth: 60,
  seventieth: 70,
  eightieth: 80,
  ninetieth: 90,
  hundredth: 100,
};

const FRACTION_PHRASES: Record<string, string> = {
  "a half": "0.5",
  "one half": "0.5",
  half: "0.5",
  "a quarter": "0.25",
  "one quarter": "0.25",
  "three quarters": "0.75",
};

// Same-unit alias groups ONLY — intentionally NO cross-unit scale conversion (5 kg != 5000 g)
const UNIT_ALIASES: [RegExp, string][] = [
  [/\b(?:per\s*cent|percent)\b/gi, "%"],
  [/\b(?:kilograms?|kgs?)\b/gi, "kg"],
  [/\b(?:grams?|grammes?|gms?)\b/gi, "g"],
  [/\b(?:milligrams?|mgs?)\b/gi, "mg"],
  [/\b(?:kilometres?|kilometers?|kms?)\b/gi, "km"],
  [/\b(?:metres?|meters?)\b/gi, "m"],
  [/\b(?:centimetres?|centimeters?|cms?)\b/gi, "cm"],
  [/\b(?:millimetres?|millimeters?|mms?)\b/gi, "mm"],
  [/\b(?:litres?|liters?)\b/gi, "l"],
  [/\b(?:millilitres?|milliliters?|mls?)\b/gi, "ml"],
  [/\b(?:hours?|hrs?)\b/gi, "h"],
  [/\b(?:minutes?|mins?)\b/gi, "min"],
  [/\b(?:seconds?|secs?)\b/gi, "s"],
  [/\b(?:pounds?|lbs?)\b/gi, "lb"],
  [/\b(?:dollars?|usd)\b/gi, "$"],
  [/\b(?:euros?|eur)\b/gi, "€"],
  [/\b(?:gbp)\b/gi, "£"],
];

function parseEnglishCardinal(tokens: string[]): number | null {
  if (!tokens.length) return null;
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const rawTok of tokens) {
    const t = rawTok.toLowerCase();
    if (t === "and") continue;
    if (t in SMALL_NUMS) {
      current += SMALL_NUMS[t];
      matchedAny = true;
    } else if (t in TENS_NUMS) {
      current += TENS_NUMS[t];
      matchedAny = true;
    } else if (t === "hundred") {
      current = (current || 1) * 100;
      matchedAny = true;
    } else if (t === "thousand") {
      total += (current || 1) * 1000;
      current = 0;
      matchedAny = true;
    } else if (t === "million") {
      total += (current || 1) * 1_000_000;
      current = 0;
      matchedAny = true;
    } else {
      return null;
    }
  }
  return matchedAny ? total + current : null;
}

function parseEnglishOrdinal(str: string): string | null {
  const clean = str.trim().toLowerCase().replace(/-/g, " ").replace(/\s+/g, " ");
  // Direct numeric ordinal e.g. 1st, 2nd, 3rd, 21st
  const numOrd = clean.match(/^(\d+)(?:st|nd|rd|th)$/);
  if (numOrd) {
    return `__ORD_${Number(numOrd[1])}__`;
  }
  // Word ordinal e.g. "first", "twenty first"
  if (clean in ORDINAL_WORDS) {
    return `__ORD_${ORDINAL_WORDS[clean]}__`;
  }
  const parts = clean.split(" ");
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    if (last in ORDINAL_WORDS) {
      const head = parseEnglishCardinal(parts.slice(0, -1));
      if (head !== null) {
        return `__ORD_${head + ORDINAL_WORDS[last]}__`;
      }
    }
  }
  return null;
}

function normalizeIeltsText(raw: string, ignoreCase: boolean): string {
  // Note: IELTS strict mode preserves diacritics (Case 24: café != cafe)
  let s = toHalfWidth(raw).trim();
  s = normalizeNumericCommas(s);

  const lower = s.toLowerCase().replace(/\s+/g, " ");

  // 1) Exact ordinal check (keeps 1st != 1 while matching 1st == first!)
  const ordToken = parseEnglishOrdinal(s);
  if (ordToken) return ordToken;

  // 2) Fraction phrases ("a half" -> "0.5")
  if (lower in FRACTION_PHRASES) {
    return FRACTION_PHRASES[lower];
  }

  // 3) Pure English cardinal number ("twenty-one" -> "21")
  const wordNumTokens = lower.replace(/-/g, " ").split(/\s+/).filter(Boolean);
  if (wordNumTokens.every((t) => /^[a-z]+$/.test(t))) {
    const card = parseEnglishCardinal(wordNumTokens);
    if (card !== null) return String(card);
  }

  // 4) Replace hyphen between words for non-accented normalization, preserve case unless ignoreCase
  let out = ignoreCase ? s.toLowerCase() : s;

  // Canonicalize same-unit aliases
  for (const [re, canonical] of UNIT_ALIASES) {
    out = out.replace(re, canonical);
  }

  // Normalize spacing around %, currency symbols, and between number + unit ("50 %" -> "50%", "5kg" -> "5 kg")
  out = out.replace(/(\d)\s*%/g, "$1%");
  out = out.replace(/([$€£])\s+(\d)/g, "$1$2");
  out = out.replace(/(\d)\s*(kg|mg|km|cm|mm|ml|min|lb|g|m|l|h|s)\b/gi, (_, num, unit) => `${num} ${unit.toLowerCase()}`);

  // Normalize numeric decimals like 0.50 -> 0.5
  out = out.replace(/\b(\d+\.\d*?[1-9])0+\b/g, "$1").replace(/\b(\d+)\.0+\b/g, "$1");
  out = out.replace(/\s+/g, " ").trim();

  // Also replace inline number words before units (e.g. "five kg" -> "5 kg")
  out = out.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\b/gi,
    (match) => {
      const toks = match.toLowerCase().replace(/-/g, " ").split(/\s+/);
      const val = parseEnglishCardinal(toks);
      return val !== null ? String(val) : match;
    }
  );

  return out;
}

function matchIeltsCandidate(candidate: string, userInput: string, ignoreCase: boolean): boolean {
  if (!userInput.trim()) return false;
  const normTarget = normalizeIeltsText(candidate, ignoreCase);
  const normInput = normalizeIeltsText(userInput, ignoreCase);
  if (normTarget === normInput) return true;
  // Also allow currency prefix/suffix match for same currency (e.g., "$5" == "5$")
  const curTarget = normTarget.replace(/^(\d+(?:\.\d+)?)\s*([$€£])$/, "$2$1");
  const curInput = normInput.replace(/^(\d+(?:\.\d+)?)\s*([$€£])$/, "$2$1");
  return curTarget === curInput;
}

/**
 * Main grading entry point (matches all 24 verified cases from 判题测试.md).
 */
export function gradeDictationAnswer(
  wordOrSpec: string | GraderWordSpec,
  userInput: string,
  options: GradeOptions = {}
): {
  isCorrect: boolean;
  matchedCandidate: string | null;
  normalizedInput: string;
} {
  const spec: GraderWordSpec =
    typeof wordOrSpec === "string" ? { word: wordOrSpec } : wordOrSpec;
  const rawInput = String(userInput ?? "");
  const trimmedInput = rawInput.trim();
  if (!trimmedInput) {
    return { isCorrect: false, matchedCandidate: null, normalizedInput: "" };
  }

  const ignoreCase = Boolean(options.ignoreCase);
  const ieltsNumberMode = Boolean(options.ieltsNumberMode);
  const candidates = collectCandidates(spec, options);

  for (const cand of candidates) {
    const ok = ieltsNumberMode
      ? matchIeltsCandidate(cand, trimmedInput, ignoreCase)
      : matchStandardCandidate(cand, trimmedInput, ignoreCase);
    if (ok) {
      return {
        isCorrect: true,
        matchedCandidate: cand,
        normalizedInput: trimmedInput,
      };
    }
  }

  return {
    isCorrect: false,
    matchedCandidate: null,
    normalizedInput: trimmedInput,
  };
}

// ============================================================================
// Pure Flow State Helpers (verified against 流程测试.md scenarios)
// ============================================================================

export interface ErrorPracticeDraft {
  id?: string;
  words: {
    id: number;
    word: string;
    phonetic?: string;
    meaning: string;
    vocabulary_id?: string;
    wrong_count?: number;
  }[];
  current_index: number;
  progress_num: number;
  mode?: string;
  status: "active" | "completed" | "abandoned";
  updated_at: string;
}

/**
 * Monotonically advance an error-practice draft when a word answer arrives.
 * - Matches both string & number IDs (`String(w.id) === String(answeredWordId)`)
 * - Never moves progress backwards if an earlier request settles late
 * - Keeps position unchanged when word ID is not found
 */
export function advanceErrorPracticeDraft(
  draft: ErrorPracticeDraft,
  answeredWordId: number | string
): ErrorPracticeDraft {
  if (!draft || !Array.isArray(draft.words) || draft.words.length === 0) return draft;
  const idx = draft.words.findIndex((w) => String(w.id) === String(answeredWordId));
  if (idx === -1) return draft;

  const nextPos = Math.min(draft.words.length, idx + 1);
  const nextCurrentIndex = Math.max(draft.current_index || 0, nextPos);
  const nextProgressNum = Math.max(draft.progress_num || 0, nextPos);

  return {
    ...draft,
    current_index: nextCurrentIndex,
    progress_num: nextProgressNum,
    status: nextProgressNum >= draft.words.length ? "completed" : "active",
    updated_at: new Date().toISOString(),
  };
}

/**
 * Resolve which word index to resume at when opening an error-practice draft.
 * - Explicit index (e.g. `0`) takes priority
 * - Otherwise takes `Math.max(draft.current_index, draft.progress_num)`
 * - Clamps cleanly into `[0, wordsLength - 1]` so it never returns out-of-bounds
 */
export function resolveDraftResumeIndex(
  draft: Pick<ErrorPracticeDraft, "current_index" | "progress_num"> | null | undefined,
  wordsLength: number,
  explicitIndex: number | null = null
): number {
  if (wordsLength <= 0) return 0;
  const raw =
    explicitIndex !== null && explicitIndex !== undefined && Number.isFinite(explicitIndex)
      ? explicitIndex
      : Math.max(draft?.current_index ?? 0, draft?.progress_num ?? 0);
  return Math.max(0, Math.min(wordsLength - 1, Math.floor(raw)));
}

/**
 * Prepare chapter word ordering & starting index for sequential resume (`顺序续学`).
 * - Filters out stale completed IDs not present in this chapter
 * - Moves already-completed words to the front and sets `startIndex` to the first unpracticed word
 * - If all words in the chapter are already completed, sets `allCompleted = true` and `startIndex = 0`
 *   (preventing the `undefined` currentWord edge case!)
 */
export function prepareChapterResumeOrder<T extends { id: number | string }>(
  chapterWords: T[],
  completedIds: (number | string)[],
  lastBatchKey: string | null = null
): {
  orderedWords: T[];
  startIndex: number;
  completedCount: number;
  allCompleted: boolean;
  reusedBatchKey: string | null;
} {
  if (!chapterWords.length) {
    return {
      orderedWords: [],
      startIndex: 0,
      completedCount: 0,
      allCompleted: false,
      reusedBatchKey: null,
    };
  }

  const validIdSet = new Set(chapterWords.map((w) => String(w.id)));
  const validCompleted = new Set(
    (completedIds || []).map((id) => String(id)).filter((id) => validIdSet.has(id))
  );

  if (validCompleted.size === 0) {
    return {
      orderedWords: [...chapterWords],
      startIndex: 0,
      completedCount: 0,
      allCompleted: false,
      reusedBatchKey: null,
    };
  }

  const doneWords = chapterWords.filter((w) => validCompleted.has(String(w.id)));
  const remainingWords = chapterWords.filter((w) => !validCompleted.has(String(w.id)));
  const orderedWords = [...doneWords, ...remainingWords];

  if (remainingWords.length === 0) {
    return {
      orderedWords: [...chapterWords],
      startIndex: 0,
      completedCount: doneWords.length,
      allCompleted: true,
      reusedBatchKey: lastBatchKey,
    };
  }

  return {
    orderedWords,
    startIndex: doneWords.length,
    completedCount: doneWords.length,
    allCompleted: false,
    reusedBatchKey: lastBatchKey,
  };
}

// ============================================================================
// Subtle Web Audio API Feedback Tones (zero external sound assets!)
// ============================================================================

let sharedAudioCtx: AudioContext | null = null;

export function playFeedbackTone(kind: "correct" | "wrong"): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    const ctx = sharedAudioCtx;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === "correct") {
      // Crisp bright two-note Apple-like chime (C6 -> E6)
      osc.type = "sine";
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.setValueAtTime(1318.5, now + 0.075);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else {
      // Gentle muted low double-tap (A3 -> F3)
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(174.6, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch {
    // Ignore autoplay / AudioContext restrictions cleanly
  }
}

export function playKeystrokeClick(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    const ctx = sharedAudioCtx;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(720 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.018);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.022);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  } catch {}
}
