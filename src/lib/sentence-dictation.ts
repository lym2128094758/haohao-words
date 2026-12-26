// Sentence Dictation / Recitation Multi-Token Equivalence DP Diff Engine
// + 4-Category Semantic Cloze Generator (answer_expression / logic_signal / question_paraphrase / key_constraint)
// + Label Listening Mastery & Failure Attribution Types
// + Curated Sentence Packs & IELTS Section 1 Number / Ordinal / Unit / Currency Drill Bank

import { gradeDictationAnswer } from "./dictation-grader";

export interface SentenceDiffToken {
  status: "correct" | "wrong" | "missing" | "extra";
  expected?: string;
  actual?: string;
}

export interface SentenceGradeResult {
  isExact: boolean;
  isPass: boolean;
  accuracy: number;
  correctCount: number;
  totalExpected: number;
  tokens: SentenceDiffToken[];
}

export type ClozeCategory =
  | "answer_expression"
  | "logic_signal"
  | "question_paraphrase"
  | "key_constraint";

export const CLOZE_CATEGORY_META: { id: ClozeCategory; label: string; desc: string }[] = [
  { id: "answer_expression", label: "答案核心词", desc: "挖空本句核心考词与高频实词" },
  { id: "logic_signal", label: "转折/否定信号", desc: "挖空 but / although / not / unless 等逻辑转折词" },
  { id: "question_paraphrase", label: "同义替换表达", desc: "挖空高阶学术形容词、动词与同义替换词" },
  { id: "key_constraint", label: "关键限定/数字", desc: "挖空数字、百分比、日期、金额与限定条件" },
];

export interface ClozeSegment {
  id: string;
  text: string;
  blank: boolean;
  category?: ClozeCategory;
}

export type LabelMastery = "understood" | "fuzzy" | "blank";
export type FailureAttribution = "vocab" | "grammar" | "speed";

export const LABEL_MASTERY_META: { id: LabelMastery; key: string; label: string; tone: string }[] = [
  { id: "understood", key: "1", label: "听懂", tone: "emerald" },
  { id: "fuzzy", key: "2", label: "模糊", tone: "amber" },
  { id: "blank", key: "3", label: "茫然", tone: "red" },
];

export const FAILURE_ATTRIBUTION_META: { id: FailureAttribution; label: string }[] = [
  { id: "vocab", label: "词汇量不足" },
  { id: "grammar", label: "语法复杂" },
  { id: "speed", label: "语速过快" },
];

const DIACRITIC_MAP: Record<string, string> = {
  à: "a", á: "a", â: "a", ã: "a", ä: "a", å: "a", ā: "a",
  è: "e", é: "e", ê: "e", ë: "e", ē: "e",
  ì: "i", í: "i", î: "i", ï: "i", ī: "i",
  ò: "o", ó: "o", ô: "o", õ: "o", ö: "o", ø: "o", ō: "o",
  ù: "u", ú: "u", û: "u", ü: "u", ū: "u",
  ñ: "n", ç: "c", ß: "ss", æ: "ae", œ: "oe",
  À: "A", Á: "A", Â: "A", Ã: "A", Ä: "A", Å: "A",
  È: "E", É: "E", Ê: "E", Ë: "E",
  Ì: "I", Í: "I", Î: "I", Ï: "I",
  Ò: "O", Ó: "O", Ô: "O", Ö: "O",
  Ù: "U", Ú: "U", Ü: "U", Ñ: "N", Ç: "C", Æ: "AE", Œ: "OE",
};

export function foldDiacritics(s: string): string {
  let out = "";
  for (const ch of s) {
    out += DIACRITIC_MAP[ch] ?? ch;
  }
  return out;
}

function normalizeSmartPunctuation(s: string): string {
  return foldDiacritics(String(s || ""))
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00A0/g, " ");
}

/**
 * Split an English sentence into comparable word tokens while stripping trailing/leading
 * sentence punctuation (.,!?;:"()) yet preserving internal apostrophes & decimals (don't, 0.5, $12.50, 50%).
 */
export function tokenizeSentenceWords(sentence: string): string[] {
  const cleaned = normalizeSmartPunctuation(sentence).trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\s+/)
    .map((tok) => tok.replace(/^[^A-Za-z0-9$€£%]+|[^A-Za-z0-9%]+$/g, ""))
    .filter(Boolean);
}

// Multi-token equivalence canonicalization (e.g. "cannot" <-> "can not", "don't" <-> "do not",
// "50%" <-> "50 percent" <-> "50 per cent", "twenty-one" <-> "twenty one" <-> "21")
const MULTI_TOKEN_EQUIV_GROUPS: string[][] = [
  ["cannot", "can not", "can't"],
  ["don't", "do not"],
  ["doesn't", "does not"],
  ["didn't", "did not"],
  ["won't", "will not"],
  ["wouldn't", "would not"],
  ["couldn't", "could not"],
  ["shouldn't", "should not"],
  ["isn't", "is not"],
  ["aren't", "are not"],
  ["wasn't", "was not"],
  ["weren't", "were not"],
  ["haven't", "have not"],
  ["hasn't", "has not"],
  ["hadn't", "had not"],
  ["it's", "it is"],
  ["that's", "that is"],
  ["there's", "there is"],
  ["we're", "we are"],
  ["they're", "they are"],
  ["you're", "you are"],
  ["i'm", "i am"],
  ["let's", "let us"],
  ["a half", "0.5", "half"],
  ["a quarter", "0.25", "quarter"],
  ["twenty-one", "twenty one", "21"],
  ["forty-five", "forty five", "45"],
  ["per cent", "percent", "%"],
  ["full-time", "full time"],
  ["face-to-face", "face to face"],
  ["alcohol-free", "alcohol free"],
  ["year-end", "year end"],
  ["well-known", "well known"],
  ["ice cream", "ice-cream", "icecream"],
];

const PHRASE_CANON_MAP = new Map<string, string>();
for (const group of MULTI_TOKEN_EQUIV_GROUPS) {
  const canon = `EQ:${group[0]}`;
  for (const variant of group) {
    PHRASE_CANON_MAP.set(variant.toLowerCase(), canon);
  }
}

function getMultiTokenKeys(
  tokens: string[],
  startIdx: number,
  opts: { ignoreCase: boolean; ieltsNumberMode: boolean }
): { len: number; key: string }[] {
  const res: { len: number; key: string }[] = [];
  const maxLen = Math.min(3, tokens.length - startIdx);
  for (let len = 1; len <= maxLen; len++) {
    const slice = tokens.slice(startIdx, startIdx + len);
    const joined = slice.join(" ").toLowerCase();
    const mapped = PHRASE_CANON_MAP.get(joined);
    if (mapped) {
      res.push({ len, key: mapped });
    }
    // Dynamic number + unit / currency / percent folding (e.g. "50%" <-> "50 percent" <-> "50 per cent", "$45" <-> "45 dollars", "5 kg" <-> "5 kilograms")
    if (opts.ieltsNumberMode || len >= 2) {
      if (len === 1 && /^\d+(?:\.\d+)?%$/.test(joined)) {
        res.push({ len: 1, key: `PCT:${joined.slice(0, -1)}` });
      }
      if (len === 2 && /^\d+(?:\.\d+)?$/.test(slice[0]) && /^(?:percent|%)$/i.test(slice[1])) {
        res.push({ len: 2, key: `PCT:${slice[0]}` });
      }
      if (len === 3 && /^\d+(?:\.\d+)?$/.test(slice[0]) && slice[1].toLowerCase() === "per" && slice[2].toLowerCase() === "cent") {
        res.push({ len: 3, key: `PCT:${slice[0]}` });
      }
      if (len === 1 && /^\$\d+(?:\.\d+)?$/.test(joined)) {
        res.push({ len: 1, key: `USD:${joined.slice(1)}` });
      }
      if (len === 2 && /^\d+(?:\.\d+)?$/.test(slice[0]) && /^dollars?$/i.test(slice[1])) {
        res.push({ len: 2, key: `USD:${slice[0]}` });
      }
      if (len === 2 && /^\d+(?:\.\d+)?$/.test(slice[0])) {
        const u = slice[1].toLowerCase();
        if (/^(?:kg|kgs|kilogram|kilograms)$/.test(u)) res.push({ len: 2, key: `KG:${slice[0]}` });
        if (/^(?:km|kms|kilometer|kilometers|kilometre|kilometres)$/.test(u)) res.push({ len: 2, key: `KM:${slice[0]}` });
        if (/^(?:min|mins|minute|minutes)$/.test(u)) res.push({ len: 2, key: `MIN:${slice[0]}` });
        if (/^(?:hr|hrs|hour|hours|h)$/.test(u)) res.push({ len: 2, key: `HR:${slice[0]}` });
        if (/^(?:m|meter|meters|metre|metres)$/.test(u)) res.push({ len: 2, key: `M:${slice[0]}` });
        if (/^(?:l|liter|liters|litre|litres)$/.test(u)) res.push({ len: 2, key: `L:${slice[0]}` });
        if (/^(?:g|gram|grams)$/.test(u)) res.push({ len: 2, key: `G:${slice[0]}` });
        if (/^(?:s|sec|secs|second|seconds)$/.test(u)) res.push({ len: 2, key: `SEC:${slice[0]}` });
      }
    }
    if (len === 1 && opts.ignoreCase) {
      // Single-token hyphen-joined form vs 2-token space form
      if (slice[0].includes("-")) {
        res.push({ len: 1, key: `HYPH:${slice[0].toLowerCase().replace(/-/g, " ")}` });
      }
    }
    if (len === 2 && opts.ignoreCase) {
      res.push({ len: 2, key: `HYPH:${slice[0].toLowerCase()} ${slice[1].toLowerCase()}` });
    }
  }
  return res;
}

function tokensMatch(
  expectedTok: string,
  actualTok: string,
  opts: { ignoreCase: boolean; ieltsNumberMode: boolean; acceptUkUs: boolean }
): boolean {
  const e = expectedTok.trim();
  const a = actualTok.trim();
  if (!e || !a) return false;
  if (opts.ignoreCase ? e.toLowerCase() === a.toLowerCase() : e === a) {
    return true;
  }
  return gradeDictationAnswer(e, a, {
    ignoreCase: opts.ignoreCase,
    ieltsNumberMode: opts.ieltsNumberMode,
    acceptUkUsVariants: opts.acceptUkUs,
  }).isCorrect;
}

interface DpStep {
  prevI: number;
  prevJ: number;
  op: "match" | "replace" | "delete" | "insert";
}

/**
 * Multi-token equivalence DP Edit-Distance grader for English sentence dictation & recitation.
 * - Tolerates minor punctuation & diacritic differences (é -> e, smart quotes)
 * - Supports 0-cost multi-token phrase equivalence (cannot <-> can not, 50% <-> 50 per cent, $45 <-> 45 dollars, twenty-one <-> twenty one <-> 21)
 * - Supports UK/US spelling & IELTS number-unit equivalence
 * - Produces crisp per-word diff tokens (correct / wrong / missing / extra)
 */
export function gradeSentenceDictation(
  targetSentence: string,
  userInput: string,
  options: {
    ignoreCase?: boolean;
    ieltsNumberMode?: boolean;
    acceptUkUs?: boolean;
    passThreshold?: number;
  } = {}
): SentenceGradeResult {
  const ignoreCase = options.ignoreCase ?? true;
  const ieltsNumberMode = options.ieltsNumberMode ?? false;
  const acceptUkUs = options.acceptUkUs ?? true;
  const passThreshold = options.passThreshold ?? 90;

  const exp = tokenizeSentenceWords(targetSentence);
  const act = tokenizeSentenceWords(userInput);

  if (!exp.length) {
    return {
      isExact: false,
      isPass: false,
      accuracy: 0,
      correctCount: 0,
      totalExpected: 0,
      tokens: [],
    };
  }

  if (!act.length) {
    return {
      isExact: false,
      isPass: false,
      accuracy: 0,
      correctCount: 0,
      totalExpected: exp.length,
      tokens: exp.map((w) => ({ status: "missing", expected: w })),
    };
  }

  const m = exp.length;
  const n = act.length;
  const INF = 1e9;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(INF));
  const parent: (DpStep | null)[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
  dp[0][0] = 0;

  const expKeys = Array.from({ length: m }, (_, i) =>
    getMultiTokenKeys(exp, i, { ignoreCase, ieltsNumberMode })
  );
  const actKeys = Array.from({ length: n }, (_, j) =>
    getMultiTokenKeys(act, j, { ignoreCase, ieltsNumberMode })
  );

  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      const cur = dp[i][j];
      if (cur >= INF) continue;

      // Delete expected token (missing)
      if (i < m && cur + 1 < dp[i + 1][j]) {
        dp[i + 1][j] = cur + 1;
        parent[i + 1][j] = { prevI: i, prevJ: j, op: "delete" };
      }
      // Insert actual token (extra)
      if (j < n && cur + 1 < dp[i][j + 1]) {
        dp[i][j + 1] = cur + 1;
        parent[i][j + 1] = { prevI: i, prevJ: j, op: "insert" };
      }
      // 1-to-1 match or replace
      if (i < m && j < n) {
        const matched = tokensMatch(exp[i], act[j], { ignoreCase, ieltsNumberMode, acceptUkUs });
        const cost = matched ? cur : cur + 1;
        if (cost < dp[i + 1][j + 1]) {
          dp[i + 1][j + 1] = cost;
          parent[i + 1][j + 1] = { prevI: i, prevJ: j, op: matched ? "match" : "replace" };
        }
      }
      // Multi-token 0-cost phrase equivalence match
      if (i < m && j < n) {
        for (const ek of expKeys[i]) {
          for (const ak of actKeys[j]) {
            if (ek.key !== ak.key) continue;
            const ni = i + ek.len;
            const nj = j + ak.len;
            if (cur < dp[ni][nj]) {
              dp[ni][nj] = cur;
              parent[ni][nj] = { prevI: i, prevJ: j, op: "match" };
            }
          }
        }
      }
    }
  }

  // Backtrack optimal path
  const ops: SentenceDiffToken[] = [];
  let i = m;
  let j = n;
  let correctCount = 0;

  while (i > 0 || j > 0) {
    const step = parent[i][j];
    if (!step) {
      if (i > 0) {
        ops.unshift({ status: "missing", expected: exp[i - 1] });
        i -= 1;
      } else {
        ops.unshift({ status: "extra", actual: act[j - 1] });
        j -= 1;
      }
      continue;
    }
    if (step.op === "match") {
      const expSpan = exp.slice(step.prevI, i);
      const actSpan = act.slice(step.prevJ, j);
      ops.unshift({
        status: "correct",
        expected: expSpan.join(" "),
        actual: actSpan.join(" "),
      });
      correctCount += expSpan.length;
    } else if (step.op === "replace") {
      ops.unshift({
        status: "wrong",
        expected: exp[step.prevI],
        actual: act[step.prevJ],
      });
    } else if (step.op === "delete") {
      ops.unshift({ status: "missing", expected: exp[step.prevI] });
    } else {
      ops.unshift({ status: "extra", actual: act[step.prevJ] });
    }
    i = step.prevI;
    j = step.prevJ;
  }

  const editDist = dp[m][n];
  const denom = Math.max(m, n, 1);
  const accuracy = Math.max(0, Math.round((1 - editDist / denom) * 100));
  const isExact = editDist === 0;
  const isPass = isExact || accuracy >= passThreshold;

  return {
    isExact,
    isPass,
    accuracy,
    correctCount,
    totalExpected: m,
    tokens: ops,
  };
}

// ============================================================================
// 4-Category Semantic Cloze Builder (inspired by idictation /essaylisten cloze)
// ============================================================================

const LOGIC_SIGNALS = new Set([
  "although", "though", "however", "but", "yet", "not", "never", "neither", "nor",
  "unless", "despite", "without", "instead", "rather", "while", "whereas", "since",
  "because", "therefore", "before", "after", "when", "if", "whether", "no", "none",
]);

const CONSTRAINT_WORDS = new Set([
  "every", "each", "annual", "monthly", "weekly", "daily", "only", "least", "most",
  "more", "less", "above", "below", "under", "over", "half", "quarter", "first",
  "second", "third", "tenth", "nine", "ten", "five", "twelve", "fifteen", "twenty",
  "thirty", "forty", "fifty", "hundred", "thousand", "kg", "km", "g", "m", "l",
  "minutes", "hours", "seconds", "metres", "meters", "litres", "liters", "dollars",
  "cash", "full-time", "refundable", "early", "september", "may", "friday", "tight",
]);

const FUNCTION_STOPWORDS = new Set([
  "the", "a", "an", "in", "on", "at", "to", "for", "of", "by", "from", "with", "as",
  "is", "are", "was", "were", "be", "been", "being", "has", "have", "had", "can",
  "could", "will", "would", "should", "may", "might", "must", "do", "does", "did",
  "that", "this", "these", "those", "it", "its", "we", "they", "you", "i", "he", "she",
  "their", "our", "your", "my", "there", "here", "and", "or", "so", "into", "across",
  "past", "than", "also", "now", "all",
]);

/**
 * Split a sentence into alternating visible text & semantic cloze blanks
 * based on selected cloze categories + the item's focus word.
 */
export function buildSentenceCloze(
  sentence: string,
  focusWord: string,
  selectedCategories: ClozeCategory[]
): ClozeSegment[] {
  const categories = selectedCategories.length
    ? selectedCategories
    : (["answer_expression", "key_constraint"] as ClozeCategory[]);
  const catSet = new Set(categories);
  const focusLower = (focusWord || "").trim().toLowerCase();

  const rawParts = sentence.split(/(\s+)/);
  const segments: ClozeSegment[] = [];
  let blankCount = 0;

  const classifyWord = (clean: string): ClozeCategory | null => {
    const lower = clean.toLowerCase();
    if (!lower) return null;

    if (
      catSet.has("answer_expression") &&
      focusLower &&
      (lower === focusLower || lower.startsWith(focusLower.slice(0, Math.max(4, focusLower.length - 1))))
    ) {
      return "answer_expression";
    }
    if (catSet.has("key_constraint") && (/\d/.test(clean) || clean.startsWith("$") || clean.endsWith("%") || CONSTRAINT_WORDS.has(lower))) {
      return "key_constraint";
    }
    if (catSet.has("logic_signal") && LOGIC_SIGNALS.has(lower)) {
      return "logic_signal";
    }
    if (
      catSet.has("question_paraphrase") &&
      lower.length >= 7 &&
      !FUNCTION_STOPWORDS.has(lower) &&
      !LOGIC_SIGNALS.has(lower)
    ) {
      return "question_paraphrase";
    }
    return null;
  };

  let tokenIndex = 0;
  for (const part of rawParts) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      segments.push({ id: `sp_${tokenIndex++}`, text: part, blank: false });
      continue;
    }
    // Separate leading/trailing punctuation from the core word
    const m = part.match(/^([^A-Za-z0-9$€£%]*)([A-Za-z0-9$€£%'-]+?)([^A-Za-z0-9%]*)$/);
    if (!m) {
      segments.push({ id: `tx_${tokenIndex++}`, text: part, blank: false });
      continue;
    }
    const [, lead, core, trail] = m;
    const cat = classifyWord(core);
    if (cat) {
      if (lead) segments.push({ id: `ld_${tokenIndex++}`, text: lead, blank: false });
      segments.push({ id: `bl_${tokenIndex++}`, text: core, blank: true, category: cat });
      blankCount += 1;
      if (trail) segments.push({ id: `tr_${tokenIndex++}`, text: trail, blank: false });
    } else {
      segments.push({ id: `tx_${tokenIndex++}`, text: part, blank: false });
    }
  }

  // Fallback: ensure at least 2 meaningful blanks if the selected filters matched nothing
  if (blankCount === 0) {
    let added = 0;
    for (const seg of segments) {
      if (seg.blank || /^\s+$/.test(seg.text)) continue;
      const clean = seg.text.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
      if (clean.length >= 5 && !FUNCTION_STOPWORDS.has(clean.toLowerCase())) {
        seg.blank = true;
        seg.text = clean;
        seg.category = "answer_expression";
        added += 1;
        if (added >= 3) break;
      }
    }
  }

  return segments;
}

export function assembleClozeSentence(
  segments: ClozeSegment[],
  answers: Record<string, string>
): string {
  return segments
    .map((seg) => (seg.blank ? String(answers[seg.id] || "").trim() : seg.text))
    .join("");
}
