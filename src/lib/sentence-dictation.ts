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

// ============================================================================
// Curated IELTS Section 1 Number / Unit / Ordinal / Date Drill Pack
// ============================================================================

export interface DrillItem {
  id: number;
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  example_cn: string;
}

export const IELTS_NUMBER_UNIT_DRILLS: DrillItem[] = [
  { id: 950001, word: "twenty-one", phonetic: "/ˌtwentiˈwʌn/", pos: "num.", meaning: "二十一（支持输入 21）", example: "The museum opens to visitors aged twenty-one and above.", example_cn: "博物馆对二十一岁及以上的访客开放。" },
  { id: 950002, word: "1st", phonetic: "/fɜːst/", pos: "ord.", meaning: "第一（支持输入 first，不可写 1）", example: "The orientation session starts on the 1st of September.", example_cn: "新生说明会将于九月一日开始。" },
  { id: 950003, word: "5 kg", phonetic: "/faɪv ˈkɪləɡræmz/", pos: "meas.", meaning: "五千克（支持输入 5 kilograms）", example: "Each carry-on parcel must weigh no more than 5 kg.", example_cn: "每件随身包裹重量不得超过五千克。" },
  { id: 950004, word: "50%", phonetic: "/ˈfɪfti pəˈsent/", pos: "meas.", meaning: "百分之五十（支持输入 50 per cent）", example: "Full-time students receive a 50% discount on annual passes.", example_cn: "全日制学生购买年卡可享受五折优惠。" },
  { id: 950005, word: "a half", phonetic: "/ə hɑːf/", pos: "num.", meaning: "二分之一；一半（支持输入 0.5）", example: "The train ride from the airport takes a half hour.", example_cn: "从机场乘火车需要半小时。" },
  { id: 950006, word: "1,000", phonetic: "/wʌn ˈθaʊznd/", pos: "num.", meaning: "一千（支持输入 1000）", example: "More than 1,000 volunteers joined the coastal cleanup.", example_cn: "超过一千名志愿者参加了海岸清理活动。" },
  { id: 950007, word: "2nd", phonetic: "/ˈsekənd/", pos: "ord.", meaning: "第二（支持输入 second）", example: "Please submit your housing form on the 2nd floor.", example_cn: "请在二楼提交您的住宿申请表。" },
  { id: 950008, word: "3rd", phonetic: "/θɜːd/", pos: "ord.", meaning: "第三（支持输入 third）", example: "The library closes early on the 3rd Friday of each month.", example_cn: "图书馆每月第三个周五提前闭馆。" },
  { id: 950009, word: "15 minutes", phonetic: "/ˌfɪfˈtiːn ˈmɪnɪts/", pos: "meas.", meaning: "十五分钟（支持 15 mins / 15 min）", example: "The shuttle bus departs every 15 minutes from Gate B.", example_cn: "摆渡巴士每十五分钟从 B 登机口发车。" },
  { id: 950010, word: "200 metres", phonetic: "/tuː ˈhʌndrəd ˈmiːtəz/", pos: "meas.", meaning: "两百米（支持 200 meters / 200 m）", example: "Walk 200 metres past the fountain and turn left.", example_cn: "走过喷泉两百米后向左转。" },
  { id: 950011, word: "3 hours", phonetic: "/θriː ˈaʊəz/", pos: "meas.", meaning: "三小时（支持 3 hrs / 3 h）", example: "The guided walking tour lasts approximately 3 hours.", example_cn: "导览徒步游大约持续三小时。" },
  { id: 950012, word: "25%", phonetic: "/ˌtwentiˈfaɪv pəˈsent/", pos: "meas.", meaning: "百分之二十五（支持 25 percent）", example: "Renewable energy now accounts for 25% of regional power.", example_cn: "可再生能源目前占区域电力的百分之二十五。" },
  { id: 950013, word: "12 km", phonetic: "/twelv ˈkɪləmiːtəz/", pos: "meas.", meaning: "十二公里（支持 12 kilometers / 12 kilometres）", example: "The cycling trail stretches 12 km along the river.", example_cn: "骑行步道沿河延伸十二公里。" },
  { id: 950014, word: "2 litres", phonetic: "/tuː ˈliːtəz/", pos: "meas.", meaning: "两升（支持 2 liters / 2 l）", example: "Hikers are advised to carry at least 2 litres of water.", example_cn: "建议徒步者至少携带两升饮用水。" },
  { id: 950015, word: "$45", phonetic: "/ˈfɔːti faɪv ˈdɒləz/", pos: "curr.", meaning: "四十五美元（支持 45 dollars）", example: "The refundable deposit for locker rental is $45.", example_cn: "储物柜租借的可退还押金为四十五美元。" },
  { id: 950016, word: "well-known", phonetic: "/ˌwelˈnəʊn/", pos: "adj.", meaning: "著名的（连字符/空格等价）", example: "She is a well-known architect specializing in green buildings.", example_cn: "她是一位专攻绿色建筑的著名建筑师。" },
  { id: 950017, word: "ice cream", phonetic: "/ˌaɪs ˈkriːm/", pos: "n.", meaning: "冰淇淋（复合空格词）", example: "The seaside kiosk sells homemade vanilla ice cream.", example_cn: "海边小亭售卖自制香草冰淇淋。" },
  { id: 950018, word: "colour", phonetic: "/ˈkʌlə(r)/", pos: "n.", meaning: "颜色（英美拼写互通 color）", example: "Visitors can choose their preferred colour for the badge.", example_cn: "访客可以为胸牌选择喜欢的颜色。" },
  { id: 950019, word: "forty-five", phonetic: "/ˌfɔːtiˈfaɪv/", pos: "num.", meaning: "四十五（支持输入 45）", example: "There are forty-five seats available in the seminar room.", example_cn: "研讨室里共有四十五个座位。" },
  { id: 950020, word: "a quarter", phonetic: "/ə ˈkwɔːtə(r)/", pos: "num.", meaning: "四分之一（支持输入 0.25）", example: "Nearly a quarter of applicants came from overseas.", example_cn: "近四分之一的申请者来自海外。" },
  { id: 950021, word: "500 g", phonetic: "/faɪv ˈhʌndrəd ɡræmz/", pos: "meas.", meaning: "五百克（支持 500 grams）", example: "Add 500 g of wholemeal flour to the mixing bowl.", example_cn: "向搅拌碗中加入五百克全麦面粉。" },
  { id: 950022, word: "10th", phonetic: "/tenθ/", pos: "ord.", meaning: "第十（支持输入 tenth）", example: "The deadline for early registration is the 10th of May.", example_cn: "早鸟报名的截止日期是五月十日。" },
  { id: 950023, word: "30 seconds", phonetic: "/ˈθɜːti ˈsekəndz/", pos: "meas.", meaning: "三十秒（支持 30 secs / 30 s）", example: "You have 30 seconds to check your answers before Part Two.", example_cn: "在第二部分开始前，你有三十秒检查答案。" },
  { id: 950024, word: "100%", phonetic: "/wʌn ˈhʌndrəd pəˈsent/", pos: "meas.", meaning: "百分之百（支持 100 per cent）", example: "All packaging materials in this store are 100% recyclable.", example_cn: "本店所有包装材料均百分之百可回收。" },
  { id: 950025, word: "4th", phonetic: "/fɔːθ/", pos: "ord.", meaning: "第四（支持输入 fourth）", example: "The language laboratory is located on the 4th floor.", example_cn: "语言实验室位于四楼。" },
  { id: 950026, word: "5th", phonetic: "/fɪfθ/", pos: "ord.", meaning: "第五（支持输入 fifth）", example: "Our music festival takes place on the 5th of October.", example_cn: "我们的音乐节在十月五日举行。" },
  { id: 950027, word: "12th", phonetic: "/twelfθ/", pos: "ord.", meaning: "第十二（注意拼写 twelfth）", example: "Final exam results will be published on the 12th of July.", example_cn: "期末考试成绩将于七月十二日公布。" },
  { id: 950028, word: "20th", phonetic: "/ˈtwentiəθ/", pos: "ord.", meaning: "第二十（支持输入 twentieth）", example: "The exhibition celebrates 20th century coastal photography.", example_cn: "该展览纪念二十世纪海岸摄影作品。" },
  { id: 950029, word: "thirty-two", phonetic: "/ˌθɜːtiˈtuː/", pos: "num.", meaning: "三十二（支持输入 32）", example: "The coach can accommodate thirty-two passengers comfortably.", example_cn: "这辆大巴可以舒适容纳三十二名乘客。" },
  { id: 950030, word: "sixty-four", phonetic: "/ˌsɪkstiˈfɔː(r)/", pos: "num.", meaning: "六十四（支持输入 64）", example: "There are sixty-four lockers in the east corridor.", example_cn: "东侧走廊共有六十四个储物柜。" },
  { id: 950031, word: "seventy-five", phonetic: "/ˌsevntiˈfaɪv/", pos: "num.", meaning: "七十五（支持输入 75）", example: "Seventy-five volunteers signed up for the weekend survey.", example_cn: "七十五名志愿者报名参加了周末调研。" },
  { id: 950032, word: "eighty-nine", phonetic: "/ˌeɪtiˈnaɪn/", pos: "num.", meaning: "八十九（支持输入 89）", example: "Eighty-nine percent of residents supported the new bike lane.", example_cn: "百分之八十九的居民支持新建自行车道。" },
  { id: 950033, word: "10 kg", phonetic: "/ten ˈkɪləɡræmz/", pos: "meas.", meaning: "十千克（支持 10 kilograms）", example: "Checked baggage for domestic flights allows up to 10 kg free.", example_cn: "国内航班托运行李免费额度为十千克。" },
  { id: 950034, word: "250 g", phonetic: "/tuː ˈhʌndrəd ˈfɪfti ɡræmz/", pos: "meas.", meaning: "二百五十克（支持 250 grams）", example: "Each sample bag must contain at least 250 g of soil.", example_cn: "每个样本袋须至少装有二百五十克土壤。" },
  { id: 950035, word: "500 metres", phonetic: "/faɪv ˈhʌndrəd ˈmiːtəz/", pos: "meas.", meaning: "五百米（支持 500 meters / 500 m）", example: "The car park is 500 metres north of the main entrance.", example_cn: "停车场位于主入口以北五百米处。" },
  { id: 950036, word: "8 km", phonetic: "/eɪt ˈkɪləmiːtəz/", pos: "meas.", meaning: "八公里（支持 8 kilometers / 8 kilometres）", example: "The guided forest trail covers roughly 8 km in total.", example_cn: "导览森林步道全程大约八公里。" },
  { id: 950037, word: "5 litres", phonetic: "/faɪv ˈliːtəz/", pos: "meas.", meaning: "五升（支持 5 liters / 5 l）", example: "The portable container holds up to 5 litres of drinking water.", example_cn: "这个便携水箱最多可装五升饮用水。" },
  { id: 950038, word: "45 minutes", phonetic: "/ˌfɔːti faɪv ˈmɪnɪts/", pos: "meas.", meaning: "四十五分钟（支持 45 mins / 45 min）", example: "Every consultation slot lasts 45 minutes including Q&A.", example_cn: "每次咨询时段为四十五分钟（含问答）。" },
  { id: 950039, word: "2 hours", phonetic: "/tuː ˈaʊəz/", pos: "meas.", meaning: "两小时（支持 2 hrs / 2 h）", example: "Parking is completely free for the first 2 hours on Sundays.", example_cn: "周日停车前两小时完全免费。" },
  { id: 950040, word: "15%", phonetic: "/ˌfɪfˈtiːn pəˈsent/", pos: "meas.", meaning: "百分之十五（支持 15 percent / 15 per cent）", example: "Group bookings of ten or more enjoy a 15% reduction.", example_cn: "十人及以上团体预订可享八五折（减免 15%）。" },
  { id: 950041, word: "75%", phonetic: "/ˌsevnti faɪv pəˈsent/", pos: "meas.", meaning: "百分之七十五（支持 75 percent / 75 per cent）", example: "Nearly 75% of the wetland area has been restored.", example_cn: "近百分之七十五的湿地面积已得到修复。" },
  { id: 950042, word: "$120", phonetic: "/wʌn ˈhʌndrəd ˈtwenti ˈdɒləz/", pos: "curr.", meaning: "一百二十美元（支持 120 dollars）", example: "The annual membership fee for families is $120.", example_cn: "家庭年度会员费为一百二十美元。" },
  { id: 950043, word: "$18", phonetic: "/ˌeɪˈtiːn ˈdɒləz/", pos: "curr.", meaning: "十八美元（支持 18 dollars）", example: "Adult day tickets cost $18 if booked online in advance.", example_cn: "提前网上预订成人日票仅需十八美元。" },
  { id: 950044, word: "2,500", phonetic: "/tuː ˈθaʊznd faɪv ˈhʌndrəd/", pos: "num.", meaning: "两千五百（支持输入 2500）", example: "The auditorium seats 2,500 guests across two tiers.", example_cn: "礼堂上下两层共可容纳两千五百名观众。" },
  { id: 950045, word: "10,000", phonetic: "/ten ˈθaʊznd/", pos: "num.", meaning: "一万（支持输入 10000）", example: "Over 10,000 archival photographs have been digitized.", example_cn: "超过一万张档案照片已完成数字化。" },
  { id: 950046, word: "centre", phonetic: "/ˈsentə(r)/", pos: "n.", meaning: "中心（英美拼写互通 center）", example: "The sports centre stays open until ten on weekdays.", example_cn: "体育中心工作日开放至晚上十点。" },
  { id: 950047, word: "theatre", phonetic: "/ˈθɪətə(r)/", pos: "n.", meaning: "剧院（英美拼写互通 theater）", example: "The lecture theatre is equipped with simultaneous translation.", example_cn: "阶梯教室配备了同声传译设备。" },
  { id: 950048, word: "programme", phonetic: "/ˈprəʊɡræm/", pos: "n.", meaning: "项目；节目单（英美拼写互通 program）", example: "The summer exchange programme runs for six weeks.", example_cn: "暑期交换项目为期六周。" },
  { id: 950049, word: "catalogue", phonetic: "/ˈkætəlɒɡ/", pos: "n.", meaning: "目录；编目（英美拼写互通 catalog）", example: "You can reserve rare books through the online catalogue.", example_cn: "您可以通过在线目录预约珍本图书。" },
  { id: 950050, word: "neighbour", phonetic: "/ˈneɪbə(r)/", pos: "n.", meaning: "邻居（英美拼写互通 neighbor）", example: "Please inform your neighbour before holding evening rehearsals.", example_cn: "晚间排练前请提前告知邻居。" },
  { id: 950051, word: "organisation", phonetic: "/ˌɔːɡənaɪˈzeɪʃn/", pos: "n.", meaning: "组织；机构（英美互通 organization）", example: "Our charity organisation funds rural literacy workshops.", example_cn: "我们的慈善机构资助乡村读写工坊。" },
  { id: 950052, word: "part-time", phonetic: "/ˌpɑːt ˈtaɪm/", pos: "adj.", meaning: "兼职的（连字符/空格等价）", example: "International students may work part-time during term.", example_cn: "国际学生在学期内可以做兼职工作。" },
  { id: 950053, word: "check-in", phonetic: "/ˈtʃek ɪn/", pos: "n.", meaning: "办理入住/登机（连字符/空格等价）", example: "Online check-in opens twenty-four hours before departure.", example_cn: "起飞前二十四小时开放网上值机。" },
  { id: 950054, word: "twenty-four", phonetic: "/ˌtwentiˈfɔː(r)/", pos: "num.", meaning: "二十四（支持输入 24）", example: "Emergency maintenance is available twenty-four hours a day.", example_cn: "紧急维修服务全天二十四小时可用。" },
  { id: 950055, word: "30 km", phonetic: "/ˈθɜːti ˈkɪləmiːtəz/", pos: "meas.", meaning: "三十公里（支持 30 kilometers / 30 kilometres）", example: "The marine reserve lies 30 km off the southern coast.", example_cn: "海洋保护区位于南部海岸外三十公里处。" },
  { id: 950056, word: "90%", phonetic: "/ˈnaɪnti pəˈsent/", pos: "meas.", meaning: "百分之九十（支持 90 percent / 90 per cent）", example: "More than 90% of graduates found work within six months.", example_cn: "超过百分之九十的毕业生在六个月内找到工作。" },
  { id: 950057, word: "6th", phonetic: "/sɪksθ/", pos: "ord.", meaning: "第六（支持输入 sixth）", example: "The seminar room is on the 6th floor next to the lift.", example_cn: "研讨室位于六楼电梯旁。" },
  { id: 950058, word: "7th", phonetic: "/ˈsevnθ/", pos: "ord.", meaning: "第七（支持输入 seventh）", example: "Term begins officially on the 7th of September.", example_cn: "新学期将于九月七日正式开学。" },
  { id: 950059, word: "8th", phonetic: "/eɪtθ/", pos: "ord.", meaning: "第八（支持输入 eighth）", example: "This year marks the 8th annual robotics competition.", example_cn: "今年是第八届年度机器人大赛。" },
  { id: 950060, word: "9th", phonetic: "/naɪnθ/", pos: "ord.", meaning: "第九（支持输入 ninth，注意无 e）", example: "The 9th chapter summarizes all experimental findings.", example_cn: "第九章总结了所有实验发现。" },
];

// ============================================================================
// Curated Sentence Dictation & Recitation Packs
// ============================================================================

export interface SentencePackItem {
  id: number;
  word: string; // key focus word in the sentence
  phonetic: string;
  meaning: string;
  example: string; // full target sentence
  example_cn: string; // Chinese translation for recitation
}

export interface SentencePack {
  id: string;
  name: string;
  tagline: string;
  ieltsModeDefault?: boolean;
  items: SentencePackItem[];
}

export const CURATED_SENTENCE_PACKS: SentencePack[] = [
  {
    id: "exam_writing",
    name: "四六级 / 考研写作高分金句",
    tagline: "背一句顶十个孤立词 · 考场作文直接套用",
    items: [
      { id: 960001, word: "resilience", phonetic: "/rɪˈzɪljəns/", meaning: "韧性；逆境复原力", example: "True resilience is forged not by avoiding setbacks, but by learning from every failure.", example_cn: "真正的韧性并非来自逃避挫折，而是在每一次失败中汲取成长。" },
      { id: 960002, word: "mitigate", phonetic: "/ˈmɪtɪɡeɪt/", meaning: "减轻；缓和（风险/影响）", example: "Practical policies are urgently needed to mitigate the risks of rapid urban expansion.", example_cn: "亟需切实可行的政策来减轻城市快速扩张带来的风险。" },
      { id: 960003, word: "ubiquitous", phonetic: "/juːˈbɪkwɪtəs/", meaning: "无处不在的", example: "Although smartphones have become ubiquitous, genuine face-to-face communication remains irreplaceable.", example_cn: "尽管智能手机已无处不在，但真诚的面对面交流依然无可替代。" },
      { id: 960004, word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", meaning: "模棱两可的；有歧义的", example: "Clear standards leave no room for ambiguous interpretations in academic research.", example_cn: "明确的标准在学术研究中不给模棱两可的解释留余地。" },
      { id: 960005, word: "pragmatic", phonetic: "/præɡˈmætɪk/", meaning: "务实的；讲究实效的", example: "A pragmatic balance between innovation and regulation benefits society as a whole.", example_cn: "在创新与监管之间取得务实平衡，将造福整个社会。" },
      { id: 960006, word: "coherent", phonetic: "/kəʊˈhɪərənt/", meaning: "连贯的；条理清晰的", example: "A coherent essay guides the reader smoothly from the opening thesis to the final conclusion.", example_cn: "一篇条理连贯的文章能顺畅地将读者从开篇论点引向最终结论。" },
      { id: 960007, word: "indispensable", phonetic: "/ˌɪndɪˈspensəbl/", meaning: "不可或缺的", example: "Critical thinking has become an indispensable skill in the age of artificial intelligence.", example_cn: "在人工智能时代，批判性思维已成为不可或缺的能力。" },
      { id: 960008, word: "paradigm", phonetic: "/ˈpærədaɪm/", meaning: "范式；典范", example: "Lifelong learning represents a major paradigm shift in modern higher education.", example_cn: "终身学习代表着现代高等教育的一次重大范式转变。" },
      { id: 960009, word: "sustainable", phonetic: "/səˈsteɪnəbl/", meaning: "可持续的", example: "Economic prosperity should never come at the expense of sustainable ecosystems.", example_cn: "经济繁荣绝不应以牺牲可持续生态系统为代价。" },
      { id: 960010, word: "cultivate", phonetic: "/ˈkʌltɪveɪt/", meaning: "培养；耕作", example: "Reading widely helps young people cultivate empathy and independent judgment.", example_cn: "广泛阅读有助于年轻人培养同理心与独立判断力。" },
    ],
  },
  {
    id: "ielts_listening",
    name: "雅思听力高频场景整句精听",
    tagline: "校园租房 · 图书馆 · 旅游导览 · 含数字与单位",
    ieltsModeDefault: true,
    items: [
      { id: 960101, word: "discount", phonetic: "/ˈdɪskaʊnt/", meaning: "折扣", example: "Full-time students receive a 50% discount on annual museum passes.", example_cn: "全日制学生购买博物馆年卡可享受五折优惠。" },
      { id: 960102, word: "registration", phonetic: "/ˌredʒɪˈstreɪʃn/", meaning: "注册；登记", example: "The deadline for early registration is on the 1st of September.", example_cn: "早鸟报名的截止日期是九月一日。" },
      { id: 960103, word: "deposit", phonetic: "/dɪˈpɒzɪt/", meaning: "押金；定金", example: "The refundable deposit for bicycle rental is $45 in cash.", example_cn: "租借自行车的可退还押金为四十五美元现金。" },
      { id: 960104, word: "shuttle", phonetic: "/ˈʃʌtl/", meaning: "班车；摆渡车", example: "The airport shuttle departs every 15 minutes from the main entrance.", example_cn: "机场摆渡车每十五分钟从主入口发车。" },
      { id: 960105, word: "parcel", phonetic: "/ˈpɑːsl/", meaning: "包裹", example: "Each hand luggage parcel must weigh no more than 5 kg.", example_cn: "每件手提行李包裹重量不得超过五千克。" },
      { id: 960106, word: "seminar", phonetic: "/ˈsemɪnɑː(r)/", meaning: "研讨会", example: "There are twenty-one seats available in the second floor seminar room.", example_cn: "二楼研讨室里共有二十一个可用座位。" },
      { id: 960107, word: "trail", phonetic: "/treɪl/", meaning: "小径；步道", example: "The coastal cycling trail stretches 12 km past the old lighthouse.", example_cn: "海岸骑行步道经过老灯塔，全长十二公里。" },
      { id: 960108, word: "orientation", phonetic: "/ˌɔːriənˈteɪʃn/", meaning: "迎新会；方向指引", example: "Please bring your student card to the orientation session at nine.", example_cn: "请携带学生证参加九点的新生说明会。" },
    ],
  },
  {
    id: "economist_academic",
    name: "经济学人 · 外刊地道学术句",
    tagline: "锤炼外刊语感 · 高阶词汇放进整句秒记",
    items: [
      { id: 960201, word: "complacency", phonetic: "/kəmˈpleɪsnsi/", meaning: "自满；安于现状", example: "Historical precedents suggest that cognitive inertia and complacency are dangerous culprits.", example_cn: "历史先例表明，认知惯性与自满情绪是危险的罪魁祸首。" },
      { id: 960202, word: "catalyst", phonetic: "/ˈkætəlɪst/", meaning: "催化剂；促成因素", example: "Agile organizations turn volatile disruptions into catalysts for enduring innovation.", example_cn: "敏捷的组织能把剧烈动荡转化为持久创新的催化剂。" },
      { id: 960203, word: "serendipity", phonetic: "/ˌserənˈdɪpəti/", meaning: "机缘巧合；意外发现", example: "Empirical studies show that serendipity remains a vital driver of scientific breakthroughs.", example_cn: "实证研究表明，机缘巧合依然是科学突破的重要推手。" },
      { id: 960204, word: "prestige", phonetic: "/preˈstiːʒ/", meaning: "威望；声望", example: "When prestige is reduced to simple rankings, scholars lose incentives for bold inquiry.", example_cn: "当声望被简化为单一排名时，学者便失去了大胆探索的动力。" },
      { id: 960205, word: "subtle", phonetic: "/ˈsʌtl/", meaning: "微妙的；精巧的", example: "Small changes in interest rates can produce subtle shifts across global markets.", example_cn: "利率的微小变动可能会在全球市场引发微妙的转向。" },
      { id: 960206, word: "vulnerable", phonetic: "/ˈvʌlnərəbl/", meaning: "脆弱的；易受冲击的", example: "Overly concentrated supply chains leave major industries vulnerable to sudden shocks.", example_cn: "过度集中的供应链会使主要行业在突发冲击面前十分脆弱。" },
    ],
  },
  {
    id: "daily_spoken",
    name: "美剧实用口语 · 脱口而出句",
    tagline: "日常高频表达 · 听完就能在真实对话里用",
    items: [
      { id: 960301, word: "deadline", phonetic: "/ˈdedlaɪn/", meaning: "截止日期", example: "Thanks to the whole team, we managed to meet the tight deadline on time.", example_cn: "多亏了整个团队，我们如期赶上了紧迫的截止日期。" },
      { id: 960302, word: "travel", phonetic: "/ˈtrævl/", meaning: "旅行", example: "If you want to travel light across Europe, pack half the clothes you planned.", example_cn: "如果你想轻装游欧洲，把原计划带的衣服减掉一半。" },
      { id: 960303, word: "alcohol", phonetic: "/ˈælkəhɒl/", meaning: "酒精", example: "Since I have an early flight tomorrow, I ordered an alcohol-free cocktail.", example_cn: "因为明早要赶早班机，我点了一杯无酒精鸡尾酒。" },
      { id: 960304, word: "salary", phonetic: "/ˈsæləri/", meaning: "固定薪水", example: "Before signing the offer, always clarify whether the salary includes year-end bonuses.", example_cn: "签 Offer 前，务必问清薪资是否包含年终奖。" },
      { id: 960305, word: "bankrupt", phonetic: "/ˈbæŋkrʌpt/", meaning: "破产", example: "After two years of reckless spending without reserves, the startup nearly went bankrupt.", example_cn: "在没有现金储备的情况下盲目扩张两年后，这家创业公司险些破产。" },
      { id: 960306, word: "sarcasm", phonetic: "/ˈsɑːkæzəm/", meaning: "冷嘲热讽", example: "It is hard to detect gentle sarcasm in text messages without hearing the tone.", example_cn: "在文字消息里听不到语气，很难察觉轻微的反讽。" },
    ],
  },
];
