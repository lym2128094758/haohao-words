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
    tagline: "30 句考场万能论证句 · 覆盖科技、教育、环保、社会治理",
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
      { id: 960011, word: "inevitable", phonetic: "/ɪnˈevɪtəbl/", meaning: "不可避免的", example: "Technological disruption is inevitable, yet human adaptability determines its final outcome.", example_cn: "技术变革不可避免，但人类的适应力决定其最终走向。" },
      { id: 960012, word: "allocate", phonetic: "/ˈæləkeɪt/", meaning: "分配；拨出", example: "Governments should allocate greater funding to rural schools and public libraries.", example_cn: "政府应当向乡村学校和公共图书馆拨出更多经费。" },
      { id: 960013, word: "foster", phonetic: "/ˈfɒstə(r)/", meaning: "促进；培养", example: "Open dialogue across generations helps foster mutual respect and social harmony.", example_cn: "跨代坦诚对话有助于促进相互尊重与社会和谐。" },
      { id: 960014, word: "alleviate", phonetic: "/əˈliːvieɪt/", meaning: "缓解；减轻", example: "Expanding reliable public transit can significantly alleviate peak-hour traffic congestion.", example_cn: "发展可靠的公共交通能够显著缓解高峰时段的交通拥堵。" },
      { id: 960015, word: "consolidate", phonetic: "/kənˈsɒlɪdeɪt/", meaning: "巩固；加强", example: "Regular review enables learners to consolidate fragile memories into lasting mastery.", example_cn: "定期复习能让学习者把脆弱的记忆巩固为持久的掌握。" },
      { id: 960016, word: "perspective", phonetic: "/pəˈspektɪv/", meaning: "视角；观点", example: "Studying abroad broadens students' perspectives beyond familiar cultural assumptions.", example_cn: "出国深造能将学生的视野拓宽到熟悉的文化预设之外。" },
      { id: 960017, word: "incentive", phonetic: "/ɪnˈsentɪv/", meaning: "激励；动机", example: "Tax rebates provide households with a strong incentive to adopt solar panels.", example_cn: "税收减免为家庭安装太阳能电池板提供了强有力的激励。" },
      { id: 960018, word: "deteriorate", phonetic: "/dɪˈtɪəriəreɪt/", meaning: "恶化；退化", example: "Without strict enforcement, regional air quality will rapidly deteriorate during winter.", example_cn: "如果没有严格执法，冬季区域空气质量将迅速恶化。" },
      { id: 960019, word: "consensus", phonetic: "/kənˈsensəs/", meaning: "共识", example: "Scientists have reached a broad consensus regarding the urgency of carbon reduction.", example_cn: "科学家们就碳减排的紧迫性达成了广泛共识。" },
      { id: 960020, word: "unprecedented", phonetic: "/ʌnˈpresɪdentɪd/", meaning: "史无前例的", example: "Digital platforms offer independent creators unprecedented access to global audiences.", example_cn: "数字平台为独立创作者提供了史无前例的触达全球受众的机会。" },
      { id: 960021, word: "preserve", phonetic: "/prɪˈzɜːv/", meaning: "保护；保存", example: "Historic neighborhoods deserve careful restoration to preserve local cultural identity.", example_cn: "历史街区值得精心修缮，以守护本土文化认同。" },
      { id: 960022, word: "efficient", phonetic: "/ɪˈfɪʃnt/", meaning: "高效的", example: "Smart logistics networks make cross-border trade faster and far more efficient.", example_cn: "智慧物流网络让跨境贸易更快捷、更高效。" },
      { id: 960023, word: "curb", phonetic: "/kɜːb/", meaning: "遏制；控制", example: "Clear platform rules are necessary to curb the spread of online misinformation.", example_cn: "明确的平台规则对于遏制网络虚假信息传播十分必要。" },
      { id: 960024, word: "priority", phonetic: "/praɪˈɒrəti/", meaning: "优先事项", example: "Protecting student mental health should remain a top priority for every university.", example_cn: "守护学生心理健康应当始终是每所高校的首要任务。" },
      { id: 960025, word: "bridge", phonetic: "/brɪdʒ/", meaning: "弥合；架起桥梁", example: "Affordable broadband helps bridge the digital divide between cities and remote villages.", example_cn: "平价宽带有助于弥合城市与偏远乡村之间的数字鸿沟。" },
      { id: 960026, word: "accountable", phonetic: "/əˈkaʊntəbl/", meaning: "负有责任的", example: "Public institutions must remain transparent and accountable to the citizens they serve.", example_cn: "公共机构必须保持透明，并对其服务的公民负责。" },
      { id: 960027, word: "discipline", phonetic: "/ˈdɪsəplɪn/", meaning: "自律；学科", example: "Consistent daily discipline outperforms occasional bursts of intense motivation.", example_cn: "持之以恒的日常自律远胜于偶尔迸发的高涨热情。" },
      { id: 960028, word: "thrive", phonetic: "/θraɪv/", meaning: "茁壮成长；繁荣", example: "Small businesses thrive when local regulations are predictable and fair.", example_cn: "当地方监管可预期且公平时，小微企业便能蓬勃发展。" },
      { id: 960029, word: "equilibrium", phonetic: "/ˌiːkwɪˈlɪbriəm/", meaning: "平衡；均衡", example: "Maintaining a healthy work-life equilibrium prevents chronic burnout over time.", example_cn: "保持健康的工作与生活平衡能够防止长期职业倦怠。" },
      { id: 960030, word: "legacy", phonetic: "/ˈleɡəsi/", meaning: "遗产；传承", example: "Clean rivers and green cities will be our most meaningful legacy for future generations.", example_cn: "清澈的河流与绿色的城市将是我们留给后代最有意义的遗产。" },
    ],
  },
  {
    id: "ielts_listening",
    name: "雅思听力 Part 1–4 场景整句精听",
    tagline: "30 句覆盖租房、图书馆、旅游、医疗、科研与数字单位",
    ieltsModeDefault: true,
    items: [
      { id: 960101, word: "discount", phonetic: "/ˈdɪskaʊnt/", meaning: "折扣", example: "Full-time students receive a 50% discount on annual museum passes.", example_cn: "全日制学生购买博物馆年卡可享受五折优惠。" },
      { id: 960102, word: "registration", phonetic: "/ˌredʒɪˈstreɪʃn/", meaning: "注册；登记", example: "The deadline for early registration is on the 1st of September.", example_cn: "早鸟报名的截止日期是九月一日。" },
      { id: 960103, word: "deposit", phonetic: "/dɪˈpɒzɪt/", meaning: "押金；定金", example: "The refundable deposit for bicycle rental is $45 in cash.", example_cn: "租借自行车的可退还押金为四十五美元现金。" },
      { id: 960104, word: "shuttle", phonetic: "/ˈʃʌtl/", meaning: "班车；摆渡车", example: "The airport shuttle departs every 15 minutes from the main entrance.", example_cn: "机场摆渡车每十五分钟从主入口发车。" },
      { id: 960105, word: "parcel", phonetic: "/ˈpɑːsl/", meaning: "包裹", example: "Each hand luggage parcel must weigh no more than 5 kg.", example_cn: "每件手提行李包裹重量不得超过五千克。" },
      { id: 960106, word: "seminar", phonetic: "/ˈsemɪnɑː(r)/", meaning: "研讨会", example: "There are twenty-one seats available in the second floor seminar room.", example_cn: "二楼研讨室里共有二十一个可用座位。" },
      { id: 960107, word: "trail", phonetic: "/treɪl/", meaning: "小径；步道", example: "The coastal cycling trail stretches 12 km past the old lighthouse.", example_cn: "海岸骑行步道经过老灯塔，全长十二公里。" },
      { id: 960108, word: "orientation", phonetic: "/ˌɔːriənˈteɪʃn/", meaning: "迎新会", example: "Please bring your student card to the orientation session at nine.", example_cn: "请携带学生证参加九点的新生说明会。" },
      { id: 960109, word: "accommodation", phonetic: "/əˌkɒməˈdeɪʃn/", meaning: "住宿", example: "Shared student accommodation near the campus costs $120 per week.", example_cn: "校园附近的合租学生宿舍每周租金为一百二十美元。" },
      { id: 960110, word: "passport", phonetic: "/ˈpɑːspɔːt/", meaning: "护照", example: "New gym members must bring a valid passport to collect their card.", example_cn: "新健身房会员须携带有效护照领取门禁卡。" },
      { id: 960111, word: "catalogue", phonetic: "/ˈkætəlɒɡ/", meaning: "目录", example: "You can reserve rare journals directly through the online library catalogue.", example_cn: "您可以直接通过图书馆在线目录预约珍稀期刊。" },
      { id: 960112, word: "exhibition", phonetic: "/ˌeksɪˈbɪʃn/", meaning: "展览会", example: "The coastal photography exhibition opens on the 5th of October.", example_cn: "海岸摄影展将于十月五日开幕。" },
      { id: 960113, word: "volunteer", phonetic: "/ˌvɒlənˈtɪə(r)/", meaning: "志愿者", example: "More than 1,000 volunteers joined the annual shoreline cleanup project.", example_cn: "超过一千名志愿者参加了年度海岸线清理项目。" },
      { id: 960114, word: "boots", phonetic: "/buːts/", meaning: "靴子", example: "Hikers are advised to wear waterproof boots because the path is muddy.", example_cn: "因步道泥泞，建议徒步者穿着防水靴。" },
      { id: 960115, word: "ventilation", phonetic: "/ˌventɪˈleɪʃn/", meaning: "通风", example: "The glass roof was redesigned to improve natural ventilation inside the greenhouse.", example_cn: "玻璃屋顶经过重新设计，以改善温室内的自然通风。" },
      { id: 960116, word: "sample", phonetic: "/ˈsɑːmpl/", meaning: "样本", example: "Both students agreed that the initial survey used an overly small sample.", example_cn: "两位学生一致认为初次调查的样本量过小。" },
      { id: 960117, word: "bias", phonetic: "/ˈbaɪəs/", meaning: "偏差；偏见", example: "Asking leading questions during interviews can introduce serious bias into the data.", example_cn: "在访谈中提出诱导性问题会给数据带来严重偏差。" },
      { id: 960118, word: "currents", phonetic: "/ˈkʌrənts/", meaning: "洋流；水流", example: "Early Pacific navigators relied on ocean currents and star patterns to steer.", example_cn: "早期太平洋航海家依靠洋流与星象来辨别航向。" },
      { id: 960119, word: "minerals", phonetic: "/ˈmɪnərəlz/", meaning: "矿物质", example: "Deep-sea bacteria derive energy from minerals dissolved near hydrothermal vents.", example_cn: "深海细菌从热泉附近溶解的矿物质中获取能量。" },
      { id: 960120, word: "breakage", phonetic: "/ˈbreɪkɪdʒ/", meaning: "破损；损耗", example: "Canal boats transported fragile pottery with far less breakage than road carts.", example_cn: "相比马车，运河驳船运送易碎瓷器时的破损率要低得多。" },
      { id: 960121, word: "appointment", phonetic: "/əˈpɔɪntmənt/", meaning: "预约", example: "Patients must give twenty-four hours notice to cancel a clinic appointment.", example_cn: "患者取消诊所预约须提前二十四小时通知。" },
      { id: 960122, word: "parking", phonetic: "/ˈpɑːkɪŋ/", meaning: "停车", example: "Visitor parking is completely free for the first 2 hours on Sundays.", example_cn: "周日访客停车前两小时完全免费。" },
      { id: 960123, word: "lockers", phonetic: "/ˈlɒkəz/", meaning: "储物柜", example: "There are sixty-four lockers available along the east corridor of the pool.", example_cn: "泳池东侧走廊共有六十四个可用储物柜。" },
      { id: 960124, word: "theatre", phonetic: "/ˈθɪətə(r)/", meaning: "阶梯教室；剧院", example: "The main lecture theatre seats 250 students and has automatic recording.", example_cn: "主阶梯教室可容纳二百五十名学生，并配有自动录播设备。" },
      { id: 960125, word: "wetland", phonetic: "/ˈwetlənd/", meaning: "湿地", example: "Nearly 75% of the coastal wetland reserve has been restored since 2015.", example_cn: "自 2015 年以来，近百分之七十五的海岸湿地保护区已得到修复。" },
      { id: 960126, word: "questionnaire", phonetic: "/ˌkwestʃəˈneə(r)/", meaning: "调查问卷", example: "Please complete the short feedback questionnaire before leaving the workshop.", example_cn: "离开工作坊前请填写这份简短的反馈问卷。" },
      { id: 960127, word: "scholarship", phonetic: "/ˈskɒləʃɪp/", meaning: "奖学金", example: "Postgraduate scholarship applications close on the 12th of July at noon.", example_cn: "研究生奖学金申请将于七月十二日中午截止。" },
      { id: 960128, word: "refreshments", phonetic: "/rɪˈfreʃmənts/", meaning: "茶点；点心", example: "Complimentary refreshments will be served in the courtyard during the break.", example_cn: "中场休息期间，庭院内将提供免费茶点。" },
      { id: 960129, word: "architecture", phonetic: "/ˈɑːkɪtektʃə(r)/", meaning: "建筑风格", example: "The walking tour highlights nineteenth-century stone architecture along the harbor.", example_cn: "徒步导览重点介绍港口沿线十九世纪的石砌建筑。" },
      { id: 960130, word: "renewable", phonetic: "/rɪˈnjuːəbl/", meaning: "可再生的", example: "Renewable wind power now accounts for 25% of the island's electricity.", example_cn: "可再生风电目前已占该岛电力供应的百分之二十五。" },
    ],
  },
  {
    id: "economist_academic",
    name: "经济学人 · 外刊地道学术句",
    tagline: "30 句外刊精炼表达 · 锤炼商业、科技与政策语感",
    items: [
      { id: 960201, word: "complacency", phonetic: "/kəmˈpleɪsnsi/", meaning: "自满；安于现状", example: "Historical precedents suggest that cognitive inertia and complacency are dangerous culprits.", example_cn: "历史先例表明，认知惯性与自满情绪是危险的罪魁祸首。" },
      { id: 960202, word: "catalyst", phonetic: "/ˈkætəlɪst/", meaning: "催化剂；促成因素", example: "Agile organizations turn volatile disruptions into catalysts for enduring innovation.", example_cn: "敏捷的组织能把剧烈动荡转化为持久创新的催化剂。" },
      { id: 960203, word: "serendipity", phonetic: "/ˌserənˈdɪpəti/", meaning: "机缘巧合", example: "Empirical studies show that serendipity remains a vital driver of scientific breakthroughs.", example_cn: "实证研究表明，机缘巧合依然是科学突破的重要推手。" },
      { id: 960204, word: "prestige", phonetic: "/preˈstiːʒ/", meaning: "威望；声望", example: "When prestige is reduced to simple rankings, scholars lose incentives for bold inquiry.", example_cn: "当声望被简化为单一排名时，学者便失去了大胆探索的动力。" },
      { id: 960205, word: "subtle", phonetic: "/ˈsʌtl/", meaning: "微妙的；精巧的", example: "Small changes in interest rates can produce subtle shifts across global markets.", example_cn: "利率的微小变动可能会在全球市场引发微妙的转向。" },
      { id: 960206, word: "vulnerable", phonetic: "/ˈvʌlnərəbl/", meaning: "脆弱的", example: "Overly concentrated supply chains leave major industries vulnerable to sudden shocks.", example_cn: "过度集中的供应链会使主要行业在突发冲击面前十分脆弱。" },
      { id: 960207, word: "volatility", phonetic: "/ˌvɒləˈtɪləti/", meaning: "剧烈波动", example: "Energy price volatility forces manufacturers to hedge raw material costs early.", example_cn: "能源价格的剧烈波动迫使制造商尽早对冲原材料成本。" },
      { id: 960208, word: "proliferate", phonetic: "/prəˈlɪfəreɪt/", meaning: "激增；迅速扩散", example: "Low-cost sensors have proliferated across logistics warehouses over the past decade.", example_cn: "过去十年间，低成本传感器在物流仓库中迅速普及。" },
      { id: 960209, word: "jurisdiction", phonetic: "/ˌdʒʊərɪsˈdɪkʃn/", meaning: "司法管辖权", example: "Cross-border data governance requires clear agreements across multiple legal jurisdictions.", example_cn: "跨境数据治理需要在多个司法管辖区之间达成明确协议。" },
      { id: 960210, word: "bureaucracy", phonetic: "/bjʊəˈrɒkrəsi/", meaning: "官僚体制", example: "Excessive bureaucracy slows down housing construction even where demand is acute.", example_cn: "即便在住房需求迫切的地区，繁冗的官僚程序也会拖慢建设进度。" },
      { id: 960211, word: "empirical", phonetic: "/ɪmˈpɪrɪkl/", meaning: "实证的", example: "Policy debates become far more productive when grounded in rigorous empirical evidence.", example_cn: "当政策辩论建立在严谨的实证证据之上时，会更有建设性。" },
      { id: 960212, word: "precedent", phonetic: "/ˈpresɪdənt/", meaning: "先例", example: "The court ruling set an influential precedent for digital copyright protection.", example_cn: "这项法院裁决为数字版权保护树立了极具影响力的先例。" },
      { id: 960213, word: "monopoly", phonetic: "/məˈnɒpəli/", meaning: "垄断", example: "Regulators closely scrutinize acquisitions that might entrench a dominant market monopoly.", example_cn: "监管机构会严密审查可能巩固市场垄断地位的收购案。" },
      { id: 960214, word: "demographics", phonetic: "/ˌdeməˈɡræfɪks/", meaning: "人口结构", example: "Shifting demographics are reshaping pension systems and healthcare spending worldwide.", example_cn: "人口结构变化正在重塑全球养老金体系与医疗支出。" },
      { id: 960215, word: "subsidy", phonetic: "/ˈsʌbsədi/", meaning: "补贴", example: "Targeted green subsidies helped battery makers scale production ahead of schedule.", example_cn: "定向绿色补贴帮助电池制造商提前实现了规模化生产。" },
      { id: 960216, word: "tariff", phonetic: "/ˈtærɪf/", meaning: "关税", example: "Sudden tariff increases often ripple down into higher prices for ordinary consumers.", example_cn: "关税突然上调往往会层层传导，最终推高普通消费者的物价。" },
      { id: 960217, word: "productivity", phonetic: "/ˌprɒdʌkˈtɪvəti/", meaning: "生产率", example: "Long-term wage growth ultimately depends on steady gains in national productivity.", example_cn: "长期工资增长归根结底取决于国家生产率的稳步提升。" },
      { id: 960218, word: "infrastructure", phonetic: "/ˈɪnfrəstrʌktʃə(r)/", meaning: "基础设施", example: "Upgrading ageing power grids is essential infrastructure for electrified transport.", example_cn: "升级老化电网是交通电动化不可或缺的基础设施。" },
      { id: 960219, word: "inflation", phonetic: "/ɪnˈfleɪʃn/", meaning: "通货膨胀", example: "Central banks raise borrowing costs when persistent inflation erodes household savings.", example_cn: "当持续通胀侵蚀家庭储蓄时，央行会提高借贷成本。" },
      { id: 960220, word: "diversify", phonetic: "/daɪˈvɜːsɪfaɪ/", meaning: "多元化；分散风险", example: "Prudent investors diversify portfolios across industries rather than chasing single trends.", example_cn: "审慎的投资者会在不同行业间分散组合，而非追逐单一风口。" },
      { id: 960221, word: "scrutiny", phonetic: "/ˈskruːtəni/", meaning: "严格审查", example: "Corporate climate pledges now face intense scrutiny from independent auditors.", example_cn: "企业的气候承诺如今面临独立审计机构的严格审视。" },
      { id: 960222, word: "threshold", phonetic: "/ˈθreʃhəʊld/", meaning: "门槛；阈值", example: "Once renewable costs cross a key threshold, adoption accelerates without state aid.", example_cn: "一旦可再生能源成本跨过关键门槛，无需政府补贴也会加速普及。" },
      { id: 960223, word: "paradox", phonetic: "/ˈpærədɒks/", meaning: "悖论", example: "Greater efficiency can create a paradox by encouraging people to consume even more.", example_cn: "更高的效率有时会引发悖论——反而刺激人们消耗得更多。" },
      { id: 960224, word: "ephemeral", phonetic: "/ɪˈfemərəl/", meaning: "短暂的", example: "Viral social media hype is notoriously ephemeral compared with genuine brand trust.", example_cn: "与真正的品牌信任相比，社交媒体上的爆红热度向来转瞬即逝。" },
      { id: 960225, word: "recalibrate", phonetic: "/ˌriːˈkælɪbreɪt/", meaning: "重新校准", example: "Global firms are recalibrating regional strategies to balance speed with resilience.", example_cn: "跨国企业正在重新校准区域战略，以平衡速度与韧性。" },
      { id: 960226, word: "obsolete", phonetic: "/ˌɒbsəˈliːt/", meaning: "过时的；淘汰的", example: "Rapid software updates can render expensive hardware obsolete within just three years.", example_cn: "快速的软件迭代可能短短三年内就让昂贵的硬件过时。" },
      { id: 960227, word: "stringent", phonetic: "/ˈstrɪndʒənt/", meaning: "严格的", example: "Aviation maintains an extraordinary safety record thanks to stringent inspection rules.", example_cn: "得益于极其严格的检修规范，航空业保持着卓越的安全记录。" },
      { id: 960228, word: "bottleneck", phonetic: "/ˈbɒtlnek/", meaning: "瓶颈", example: "Skilled technician shortages have become the primary bottleneck in chip fabrication.", example_cn: "熟练技术人才短缺已成为芯片制造领域的首要瓶颈。" },
      { id: 960229, word: "feasible", phonetic: "/ˈfiːzəbl/", meaning: "可行的", example: "Engineers confirmed that underground thermal storage is commercially feasible in northern cities.", example_cn: "工程师证实地下储热技术在北方城市具备商业可行性。" },
      { id: 960230, word: "momentum", phonetic: "/məˈmentəm/", meaning: "势头；动能", example: "Early pilot victories built crucial political momentum for nationwide rail reform.", example_cn: "早期试点项目的成功为全国铁路改革积蓄了关键势头。" },
    ],
  },
  {
    id: "daily_spoken",
    name: "美剧实用口语 · 脱口而出句",
    tagline: "30 句地道日常高频口语 · 听完就能直接开口说",
    items: [
      { id: 960301, word: "deadline", phonetic: "/ˈdedlaɪn/", meaning: "截止日期", example: "Thanks to the whole team, we managed to meet the tight deadline on time.", example_cn: "多亏了整个团队，我们如期赶上了紧迫的截止日期。" },
      { id: 960302, word: "travel", phonetic: "/ˈtrævl/", meaning: "旅行", example: "If you want to travel light across Europe, pack half the clothes you planned.", example_cn: "如果你想轻装游欧洲，把原计划带的衣服减掉一半。" },
      { id: 960303, word: "alcohol", phonetic: "/ˈælkəhɒl/", meaning: "酒精", example: "Since I have an early flight tomorrow, I ordered an alcohol-free cocktail.", example_cn: "因为明早要赶早班机，我点了一杯无酒精鸡尾酒。" },
      { id: 960304, word: "salary", phonetic: "/ˈsæləri/", meaning: "固定薪水", example: "Before signing the offer, always clarify whether the salary includes year-end bonuses.", example_cn: "签 Offer 前，务必问清薪资是否包含年终奖。" },
      { id: 960305, word: "bankrupt", phonetic: "/ˈbæŋkrʌpt/", meaning: "破产", example: "After two years of reckless spending without reserves, the startup nearly went bankrupt.", example_cn: "在没有现金储备的情况下盲目扩张两年后，这家创业公司险些破产。" },
      { id: 960306, word: "sarcasm", phonetic: "/ˈsɑːkæzəm/", meaning: "冷嘲热讽", example: "It is hard to detect gentle sarcasm in text messages without hearing the tone.", example_cn: "在文字消息里听不到语气，很难察觉轻微的反讽。" },
      { id: 960307, word: "raincheck", phonetic: "/ˈreɪntʃek/", meaning: "改天再约", example: "I am swamped tonight, so could I take a raincheck on dinner until Friday?", example_cn: "我今晚忙翻了，晚饭能改约到周五吗？" },
      { id: 960308, word: "commute", phonetic: "/kəˈmjuːt/", meaning: "通勤", example: "Listening to short English podcasts turned my boring subway commute into study time.", example_cn: "听简短英语播客把我无聊的地铁通勤变成了学习时间。" },
      { id: 960309, word: "hesitate", phonetic: "/ˈhezɪteɪt/", meaning: "犹豫", example: "Please do not hesitate to call me if anything unexpected comes up tonight.", example_cn: "如果今晚有任何突发情况，请随时给我打电话，别客气。" },
      { id: 960310, word: "overwhelmed", phonetic: "/ˌəʊvəˈwelmd/", meaning: "不堪重负的", example: "Whenever I feel overwhelmed by a big project, I break it into tiny steps.", example_cn: "每当我觉得大项目让人喘不过气时，就会把它拆成微小的步骤。" },
      { id: 960311, word: "spontaneous", phonetic: "/spɒnˈteɪniəs/", meaning: "随性的；自发的", example: "Our best road trip was a completely spontaneous drive to the coast on Saturday.", example_cn: "我们最棒的一次自驾游就是周六临时起意开车去海边。" },
      { id: 960312, word: "receipt", phonetic: "/rɪˈsiːt/", meaning: "小票；收据", example: "Keep your original receipt in case you decide to exchange the jacket later.", example_cn: "请保留原始小票，以防你之后想换这件夹克。" },
      { id: 960313, word: "craving", phonetic: "/ˈkreɪvɪŋ/", meaning: "强烈渴望（想吃）", example: "I suddenly have a huge craving for spicy noodles and iced lemon tea.", example_cn: "我突然超级想吃辣面和冰柠檬茶。" },
      { id: 960314, word: "recharge", phonetic: "/ˌriːˈtʃɑːdʒ/", meaning: "充电；恢复精力", example: "Taking a quiet Sunday afternoon off helps me recharge for the whole week.", example_cn: "周日下午安安静静歇一会儿，能帮我为一整周充好电。" },
      { id: 960315, word: "punctual", phonetic: "/ˈpʌŋktʃuəl/", meaning: "守时的", example: "She is remarkably punctual and has never arrived late to a single meeting.", example_cn: "她非常守时，从来没有一次开会迟到过。" },
      { id: 960316, word: "awkward", phonetic: "/ˈɔːkwəd/", meaning: "尴尬的", example: "There was an awkward silence for three seconds after he forgot her name.", example_cn: "他忘掉她名字后，现场尴尬地安静了三秒钟。" },
      { id: 960317, word: "coincidence", phonetic: "/kəʊˈɪnsɪdəns/", meaning: "巧合", example: "Running into my college roommate at Tokyo airport was an unbelievable coincidence.", example_cn: "在东京机场偶遇大学室友真是难以置信的巧合。" },
      { id: 960318, word: "compliment", phonetic: "/ˈkɒmplɪmənt/", meaning: "夸奖；赞美", example: "A sincere compliment about someone's effort can brighten their entire day.", example_cn: "一句对他人努力的真诚夸奖能点亮对方一整天的心情。" },
      { id: 960319, word: "stubborn", phonetic: "/ˈstʌbən/", meaning: "固执的", example: "My grandfather is too stubborn to ask for directions even when completely lost.", example_cn: "我爷爷固执得很，就算彻底迷路了也不肯问路。" },
      { id: 960320, word: "bargain", phonetic: "/ˈbɑːɡən/", meaning: "划算货；便宜交易", example: "Finding a solid leather backpack for forty dollars was a real bargain.", example_cn: "四十美元买到一个结实的皮质双肩包真是捡到便宜了。" },
      { id: 960321, word: "jetlag", phonetic: "/ˈdʒet læɡ/", meaning: "时差反应", example: "Staying hydrated and getting morning sunlight really helped me recover from jetlag.", example_cn: "多喝水加早起晒太阳真的帮我很快倒过了时差。" },
      { id: 960322, word: "procrastinate", phonetic: "/prəˈkræstɪneɪt/", meaning: "拖延", example: "I tend to procrastinate on writing emails unless I set a ten-minute timer.", example_cn: "要是不设个十分钟倒计时，我写邮件就老爱拖延。" },
      { id: 960323, word: "hospitality", phonetic: "/ˌhɒspɪˈtæləti/", meaning: "热情好客", example: "We were deeply touched by the warm hospitality of our hosts in Edinburgh.", example_cn: "爱丁堡房东的热情好客深深打动了我们。" },
      { id: 960324, word: "ingredient", phonetic: "/ɪnˈɡriːdiənt/", meaning: "食材；成分", example: "Fresh garlic is the secret ingredient that makes this tomato pasta unforgettable.", example_cn: "新鲜大蒜是让这道番茄意面令人难忘的秘诀食材。" },
      { id: 960325, word: "allergic", phonetic: "/əˈlɜːdʒɪk/", meaning: "过敏的", example: "Could you check whether this dessert contains peanuts because I am allergic?", example_cn: "能帮忙确认一下这道甜点含不含花生吗？我对花生过敏。" },
      { id: 960326, word: "itinerary", phonetic: "/aɪˈtɪnərəri/", meaning: "行程单", example: "Let us keep the afternoon itinerary flexible in case it starts pouring.", example_cn: "咱们下午的行程留点弹性吧，万一下起大雨来方便调整。" },
      { id: 960327, word: "genuine", phonetic: "/ˈdʒenjuɪn/", meaning: "真诚的；真正的", example: "Good friendships are built on genuine listening rather than constant advice.", example_cn: "好的友谊建立在真诚倾听之上，而不是不停讲道理。" },
      { id: 960328, word: "nostalgic", phonetic: "/nɒˈstældʒɪk/", meaning: "怀旧的", example: "Hearing that old summer song always makes me feel wonderfully nostalgic.", example_cn: "一听到那首老夏天的歌，我总会涌起美好的怀旧感。" },
      { id: 960329, word: "reimburse", phonetic: "/ˌriːɪmˈbɜːs/", meaning: "报销；偿还", example: "The company will reimburse all reasonable train tickets submitted by Friday.", example_cn: "公司将在周五前报销所有提交的合理火车票费用。" },
      { id: 960330, word: "wrap", phonetic: "/ræp/", meaning: "收尾；结束", example: "Let us wrap up this call and send everyone a quick written summary.", example_cn: "咱们结束这次电话会吧，回头给大家发一份简短的文字纪要。" },
    ],
  },
  {
    id: "business_interview",
    name: "外企面试 / 商务职场高频句",
    tagline: "24 句英文汇报、谈判、邮件与面试脱口金句",
    items: [
      { id: 960401, word: "align", phonetic: "/əˈlaɪn/", meaning: "对齐；达成一致", example: "Let us schedule a brief kickoff call to align on goals and key milestones.", example_cn: "咱们约一个简短的启动会，把目标和关键里程碑对齐一下。" },
      { id: 960402, word: "deliverable", phonetic: "/dɪˈlɪvərəbl/", meaning: "交付物", example: "Every phase of the contract lists clear deliverables and acceptance criteria.", example_cn: "合同的每个阶段都列明了清晰的交付物和验收标准。" },
      { id: 960403, word: "streamline", phonetic: "/ˈstriːmlaɪn/", meaning: "精简；优化流程", example: "Automating weekly invoices helped streamline our finance workflow by forty percent.", example_cn: "周度发票自动化帮我们把财务流程效率提升了百分之四十。" },
      { id: 960404, word: "stakeholder", phonetic: "/ˈsteɪkhəʊldə(r)/", meaning: "利益相关方", example: "We gathered feedback from key stakeholders before finalizing the product roadmap.", example_cn: "在最终敲定产品路线图前，我们收集了核心相关方的反馈。" },
      { id: 960405, word: "trade-off", phonetic: "/ˈtreɪd ɒf/", meaning: "权衡；取舍", example: "Every engineering architecture involves a thoughtful trade-off between latency and cost.", example_cn: "每套工程架构都需要在延迟与成本之间做出审慎权衡。" },
      { id: 960406, word: "scalable", phonetic: "/ˈskeɪləbl/", meaning: "可扩展的", example: "Our team redesigned the database schema to stay scalable under peak holiday traffic.", example_cn: "团队重构了数据库结构，使其在节假日流量高峰下依然可扩展。" },
      { id: 960407, word: "ownership", phonetic: "/ˈəʊnəʃɪp/", meaning: "主人翁意识；负责到底", example: "I took full ownership of the migration and resolved all edge cases before launch.", example_cn: "我全面负责了此次迁移，并在上线前解决了全部边界问题。" },
      { id: 960408, word: "constructive", phonetic: "/kənˈstrʌktɪv/", meaning: "建设性的", example: "Healthy design reviews focus on constructive critique rather than personal blame.", example_cn: "健康的设计评审聚焦于建设性意见，而非个人指责。" },
      { id: 960409, word: "negotiate", phonetic: "/nɪˈɡəʊʃieɪt/", meaning: "谈判；协商", example: "We successfully negotiated a flexible payment schedule with our primary supplier.", example_cn: "我们与主供应商成功谈妥了一套灵活的付款周期。" },
      { id: 960410, word: "benchmark", phonetic: "/ˈbentʃmɑːk/", meaning: "基准；标杆", example: "Let us benchmark our onboarding conversion rate against top industry peers.", example_cn: "咱们把新手引导转化率与行业头部竞品做一次基准对标。" },
      { id: 960411, word: "escalate", phonetic: "/ˈeskəleɪt/", meaning: "上报；升级处理", example: "If the outage lasts longer than ten minutes, escalate immediately to the on-call lead.", example_cn: "如果故障持续超过十分钟，请立刻上报给值班负责人。" },
      { id: 960412, word: "retrospective", phonetic: "/ˌretrəˈspektɪv/", meaning: "复盘会", example: "During our sprint retrospective, we identified three concrete ways to cut review delays.", example_cn: "在迭代复盘会上，我们找出了三个减少评审延迟的具体办法。" },
      { id: 960413, word: "retention", phonetic: "/rɪˈtenʃn/", meaning: "留存率", example: "Improving first-day experience lifted thirty-day user retention by twelve points.", example_cn: "优化首日体验使三十日用户留存率提升了十二个百分点。" },
      { id: 960414, word: "clarify", phonetic: "/ˈklærəfaɪ/", meaning: "澄清；说明", example: "Could you clarify whether the client expects localized copy in both markets?", example_cn: "能否确认一下客户是否要求两个市场都提供本地化文案？" },
      { id: 960415, word: "bottleneck", phonetic: "/ˈbɒtlnek/", meaning: "阻塞点；瓶颈", example: "Manual QA testing became our biggest release bottleneck last quarter.", example_cn: "人工回归测试成了我们上季度最大的发布瓶颈。" },
      { id: 960416, word: "collaborate", phonetic: "/kəˈlæbəreɪt/", meaning: "协作；合作", example: "I collaborated closely with designers and data analysts to launch the new dashboard.", example_cn: "我与设计师和数据分析师紧密协作，共同上线了新数据看板。" },
      { id: 960417, word: "consensus", phonetic: "/kənˈsensəs/", meaning: "共识", example: "Once we build consensus on the core metrics, execution becomes remarkably fast.", example_cn: "一旦大家在核心指标上达成共识，执行起来就会非常快。" },
      { id: 960418, word: "feasible", phonetic: "/ˈfiːzəbl/", meaning: "可行的", example: "Shipping a lightweight prototype by Friday is completely feasible with our current scope.", example_cn: "按当前范围，周五前交付一个轻量原型完全可行。" },
      { id: 960419, word: "prioritize", phonetic: "/praɪˈɒrətaɪz/", meaning: "排定优先级", example: "We need to prioritize high-impact bug fixes ahead of cosmetic visual tweaks.", example_cn: "我们需要把高影响度的缺陷修复排在外观微调之前。" },
      { id: 960420, word: "contingency", phonetic: "/kənˈtɪndʒənsi/", meaning: "应急预案", example: "Always prepare a rollback contingency plan before touching production databases.", example_cn: "动生产数据库之前，务必准备好回滚应急预案。" },
      { id: 960421, word: "transparency", phonetic: "/trænsˈpærənsi/", meaning: "透明度", example: "Radical transparency about project risks builds lasting trust with executive sponsors.", example_cn: "对项目风险保持高度透明，能赢得高层支持者的持久信任。" },
      { id: 960422, word: "quantify", phonetic: "/ˈkwɒntɪfaɪ/", meaning: "量化", example: "In your resume bullets, always quantify outcomes using concrete revenue or time saved.", example_cn: "写简历要点时，务必用具体的营收增长或节省时间来量化成果。" },
      { id: 960423, word: "onboarding", phonetic: "/ˈɒnbɔːdɪŋ/", meaning: "入职引导；新手上手", example: "Clear internal documentation cut new engineer onboarding time in half.", example_cn: "清晰的内部文档把新工程师的上手周期缩短了一半。" },
      { id: 960424, word: "proactive", phonetic: "/ˌprəʊˈæktɪv/", meaning: "主动出击的", example: "Taking a proactive approach to customer follow-ups significantly lowered churn.", example_cn: "主动回访客户大幅降低了流失率。" },
    ],
  },
  {
    id: "toefl_gre_long",
    name: "托福 / GRE 高阶学术长难句",
    tagline: "24 句科学史、考古、天文与认知心理硬核精听",
    items: [
      { id: 960501, word: "photosynthesis", phonetic: "/ˌfəʊtəʊˈsɪnθəsɪs/", meaning: "光合作用", example: "Marine phytoplankton drive global photosynthesis while producing half of Earth's breathable oxygen.", example_cn: "海洋浮游植物驱动全球光合作用，并产生了地球一半可供呼吸的氧气。" },
      { id: 960502, word: "excavation", phonetic: "/ˌekskəˈveɪʃn/", meaning: "考古发掘", example: "Recent excavations revealed intricate bronze tools predating earlier estimates by three centuries.", example_cn: "近期的考古发掘出土了精巧的青铜工具，比此前推测早了三个世纪。" },
      { id: 960503, word: "hypothesis", phonetic: "/haɪˈpɒθəsɪs/", meaning: "假设；假说", example: "A scientific hypothesis remains useful only if controlled experiments can potentially falsify it.", example_cn: "只有当对照实验有可能证伪它时，一个科学假说才具有价值。" },
      { id: 960504, word: "sediment", phonetic: "/ˈsedɪmənt/", meaning: "沉积物", example: "Layered lake sediments preserve microscopic pollen grains that reconstruct ancient rainfall patterns.", example_cn: "分层的湖底沉积物保存着微小花粉颗粒，可用于重建远古降雨模式。" },
      { id: 960505, word: "symbiotic", phonetic: "/ˌsɪmbaɪˈɒtɪk/", meaning: "共生的", example: "Coral reefs flourish through a delicate symbiotic partnership between polyps and microscopic algae.", example_cn: "珊瑚礁的繁盛源于珊瑚虫与微型藻类之间精妙的共生关系。" },
      { id: 960506, word: "anomaly", phonetic: "/əˈnɒməli/", meaning: "异常现象", example: "Astronomers noticed a subtle orbital anomaly that eventually pointed to an unseen planet.", example_cn: "天文学家注意到微小的轨道异常，最终由此发现了一颗未知行星。" },
      { id: 960507, word: "corroborate", phonetic: "/kəˈrɒbəreɪt/", meaning: "证实；佐证", example: "Independent satellite readings corroborate ground measurements of accelerating glacial melt.", example_cn: "独立的卫星观测数据佐证了地面测得的冰川加速消融现象。" },
      { id: 960508, word: "migration", phonetic: "/maɪˈɡreɪʃn/", meaning: "迁徙", example: "Arctic terns navigate astonishing seasonal migrations using Earth's magnetic field as a compass.", example_cn: "北极燕鸥以地球磁场为罗盘，完成惊人的季节性长途迁徙。" },
      { id: 960509, word: "neuroplasticity", phonetic: "/ˌnjʊərəʊplæˈstɪsəti/", meaning: "神经可塑性", example: "Adult neuroplasticity proves that learning musical instruments continues reshaping brain pathways throughout life.", example_cn: "成人神经可塑性证明，学习乐器终生都在重塑大脑神经通路。" },
      { id: 960510, word: "tectonic", phonetic: "/tekˈtɒnɪk/", meaning: "地壳构造的", example: "Slow tectonic collisions gradually uplifted ancient seabeds into towering mountain ranges.", example_cn: "缓慢的板块碰撞逐渐将远古海底抬升为巍峨山脉。" },
      { id: 960511, word: "ameliorate", phonetic: "/əˈmiːliəreɪt/", meaning: "改善；缓解", example: "Reforesting riverbanks helps ameliorate seasonal flooding while cooling nearby farmland.", example_cn: "河岸重新造林既能缓解季节性洪涝，又能为周边农田降温。" },
      { id: 960512, word: "obfuscate", phonetic: "/ˈɒbfʌskeɪt/", meaning: "混淆；使模糊", example: "Dense technical jargon often serves to obfuscate weak arguments rather than illuminate truth.", example_cn: "晦涩的专业术语往往不是为了阐明真理，而是掩盖薄弱的论点。" },
      { id: 960513, word: "equivocal", phonetic: "/ɪˈkwɪvəkl/", meaning: "模棱两可的", example: "Early clinical trials yielded equivocal outcomes that warranted a much larger cohort study.", example_cn: "早期临床试验结果模棱两可，因而需要更大规模的队列研究。" },
      { id: 960514, word: "recalcitrant", phonetic: "/rɪˈkælsɪtrənt/", meaning: "顽固不化的", example: "Even recalcitrant critics eventually acknowledged the robustness of the replicated findings.", example_cn: "就连最顽固的批评者最终也承认了复现结果的稳健性。" },
      { id: 960515, word: "magnanimous", phonetic: "/mæɡˈnænɪməs/", meaning: "宽宏大量的", example: "In a magnanimous gesture, the veteran scientist credited junior researchers on the breakthrough paper.", example_cn: "这位资深科学家展现出宽宏气度，在突破性论文中将功劳归于年轻研究者。" },
      { id: 960516, word: "capricious", phonetic: "/kəˈprɪʃəs/", meaning: "反复无常的", example: "Alpine climbers respect the capricious mountain weather that shifts from sun to hail within minutes.", example_cn: "高山攀登者敬畏变幻莫测的山地气候——短短几分钟就能晴转冰雹。" },
      { id: 960517, word: "pernicious", phonetic: "/pəˈnɪʃəs/", meaning: "极具破坏性的", example: "Microplastic runoff exerts a pernicious cumulative effect across coastal food webs.", example_cn: "微塑料径流对沿海食物网产生着极具破坏性的累积效应。" },
      { id: 960518, word: "quixotic", phonetic: "/kwɪkˈsɒtɪk/", meaning: "不切实际的", example: "Critics initially dismissed reusable rockets as a quixotic dream divorced from physics.", example_cn: "批评者起初将可回收火箭斥为脱离物理现实的堂吉诃德式幻想。" },
      { id: 960519, word: "taxonomy", phonetic: "/tækˈsɒnəmi/", meaning: "分类学", example: "DNA sequencing overturned traditional animal taxonomy based solely on outward anatomy.", example_cn: "DNA 测序推翻了仅凭外部解剖形态建立的传统动物分类学。" },
      { id: 960520, word: "metaphor", phonetic: "/ˈmetəfə(r)/", meaning: "隐喻", example: "Cognitive linguists argue that everyday spatial metaphors quietly structure how humans conceptualize time.", example_cn: "认知语言学家认为，日常空间隐喻悄然塑造着人类对时间的概念化方式。" },
      { id: 960521, word: "calibration", phonetic: "/ˌkælɪˈbreɪʃn/", meaning: "校准", example: "Radiocarbon dating requires meticulous calibration against ancient tree rings for exact accuracy.", example_cn: "放射性碳定年法必须与古老树轮精密校准才能获得精确年代。" },
      { id: 960522, word: "bioluminescence", phonetic: "/ˌbaɪəʊluːmɪˈnesns/", meaning: "生物发光", example: "Many abyssal fish rely on bioluminescence to attract prey and confuse distant predators.", example_cn: "许多深海鱼类依靠生物发光来吸引猎物并迷惑远处的捕食者。" },
      { id: 960523, word: "archival", phonetic: "/ɑːˈkaɪvl/", meaning: "档案的", example: "Digitizing fragile archival maps lets historians trace medieval trade routes with fresh precision.", example_cn: "将脆弱的古档案地图数字化，让历史学家得以更精准地追溯中世纪商路。" },
      { id: 960524, word: "synthesis", phonetic: "/ˈsɪnθəsɪs/", meaning: "综合；合成", example: "Great scholarship lies not in collecting isolated facts, but in bold interdisciplinary synthesis.", example_cn: "伟大的学术不在于堆砌孤立事实，而在于大胆的跨学科综合。" },
    ],
  },
];
