// Deterministic Spelling Error Pathology Classifier, Character-Level Diff & Local Stubborn-Word Tracker

export type SpellingPathologyId =
  | "double_letter"
  | "suffix_trap"
  | "vowel_confusion"
  | "transposition"
  | "silent_omission"
  | "phonetic_drift";

export interface SpellingPathologyMeta {
  id: SpellingPathologyId;
  label: string;
  shortLabel: string;
  tip: string;
  color: string;
}

export const SPELLING_PATHOLOGY_META: Record<SpellingPathologyId, SpellingPathologyMeta> = {
  double_letter: {
    id: "double_letter",
    label: "双写字母漏拼 / 多拼",
    shortLabel: "双写字母",
    tip: "重点盯住前缀同化双写（ac-com-, oc-cur-, com-mit-），读音重读音节后常双写辅音。",
    color: "#e11d48",
  },
  suffix_trap: {
    id: "suffix_trap",
    label: "易混后缀陷阱 (-able/-ible, -ance/-ence)",
    shortLabel: "后缀陷阱",
    tip: "记词根搭配：-able 常接完整词干，-ible 多接拉丁词根；-ance/-ant 与 -ence/-ent 成对记。",
    color: "#d97706",
  },
  vowel_confusion: {
    id: "vowel_confusion",
    label: "弱读元音混淆 (a/e/i/o/u)",
    shortLabel: "元音混淆",
    tip: "英语非重读音节常弱读为 /ə/，建议借助同族派生词的重读音节反推拼写（如 definite ← finite）。",
    color: "#7c3aed",
  },
  transposition: {
    id: "transposition",
    label: "相邻字母颠倒 (ie/ei 或手速换位)",
    shortLabel: "字母颠倒",
    tip: "牢记经典口诀「i before e except after c」（receive/perceive），盲打时放慢收尾 0.2 秒。",
    color: "#0284c7",
  },
  silent_omission: {
    id: "silent_omission",
    label: "不发音字母 / 中间辅音漏拼",
    shortLabel: "漏拼字母",
    tip: "如 environment 中的 n、government 中的 n，可刻意按「en-vi-ron-ment」分音节夸张默念。",
    color: "#059669",
  },
  phonetic_drift: {
    id: "phonetic_drift",
    label: "音形脱节 / 记忆提取中断",
    shortLabel: "音形脱节",
    tip: "该词尚未建立稳定的声音-拼写映射，建议在 5 分钟专练中先听 0.75x 慢读再分音节拆拼。",
    color: "#475569",
  },
};

export interface LetterDiffToken {
  char: string;
  kind: "match" | "missing" | "changed";
}

const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const SUFFIX_PAIRS: [string, string][] = [
  ["able", "ible"],
  ["ance", "ence"],
  ["ant", "ent"],
  ["tion", "sion"],
  ["cian", "tion"],
  ["ary", "ery"],
  ["ory", "ary"],
  ["er", "or"],
  ["ar", "er"],
  ["ize", "ise"],
  ["ous", "us"],
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/**
 * Computes character-level alignment of the expected word against a wrong attempt,
 * highlighting exact missing or mis-typed letters in the target word.
 */
export function buildExpectedLetterDiff(expected: string, typed: string): LetterDiffToken[] {
  const e = expected.trim();
  const t = typed.trim();
  if (!e || !t) {
    return e.split("").map((char) => ({ char, kind: "match" }));
  }
  const el = e.toLowerCase();
  const tl = t.toLowerCase();
  const m = el.length;
  const n = tl.length;

  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = el[i - 1] === tl[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }

  const tokens: LetterDiffToken[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && el[i - 1] === tl[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      tokens.push({ char: e[i - 1], kind: "match" });
      i -= 1;
      j -= 1;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      tokens.push({ char: e[i - 1], kind: "changed" });
      i -= 1;
      j -= 1;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      tokens.push({ char: e[i - 1], kind: "missing" });
      i -= 1;
    } else {
      // Extra letter typed by user; advance j only
      j -= 1;
    }
  }
  return tokens.reverse();
}

export function classifySpellingMistake(expected: string, typed: string): SpellingPathologyId {
  const e = expected.trim().toLowerCase();
  const t = typed.trim().toLowerCase();
  if (!e || !t || e === t) return "phonetic_drift";

  // 1. Check adjacent letter transposition (e.g. receive -> recieve)
  if (e.length === t.length) {
    const diffs: number[] = [];
    for (let i = 0; i < e.length; i++) {
      if (e[i] !== t[i]) diffs.push(i);
    }
    if (
      diffs.length === 2 &&
      diffs[1] === diffs[0] + 1 &&
      e[diffs[0]] === t[diffs[1]] &&
      e[diffs[1]] === t[diffs[0]]
    ) {
      return "transposition";
    }
  }

  // 2. Check double-letter omission or extra doubling (collapse consecutive duplicates)
  const collapse = (s: string) => s.replace(/(.)\1+/g, "$1");
  if (collapse(e) === collapse(t)) {
    return "double_letter";
  }

  // 3. Check classic confusable suffix trap
  for (const [s1, s2] of SUFFIX_PAIRS) {
    if (
      (e.endsWith(s1) && t.endsWith(s2)) ||
      (e.endsWith(s2) && t.endsWith(s1))
    ) {
      const stemE = e.endsWith(s1) ? e.slice(0, -s1.length) : e.slice(0, -s2.length);
      const stemT = t.endsWith(s1) ? t.slice(0, -s1.length) : t.slice(0, -s2.length);
      if (stemE.length >= 2 && levenshtein(stemE, stemT) <= 1) {
        return "suffix_trap";
      }
    }
  }

  // 4. Check vowel-only substitution (same consonant skeleton or vowel-only diffs)
  const dist = levenshtein(e, t);
  if (e.length === t.length && dist <= 2) {
    let allVowelDiffs = true;
    for (let i = 0; i < e.length; i++) {
      if (e[i] !== t[i] && !(VOWELS.has(e[i]) && VOWELS.has(t[i]))) {
        allVowelDiffs = false;
        break;
      }
    }
    if (allVowelDiffs) return "vowel_confusion";
  }

  // 5. Missing 1–2 letters (silent letter / consonant omission)
  if (t.length < e.length && e.length - t.length <= 2 && dist === e.length - t.length) {
    return "silent_omission";
  }

  // 6. Close edit distance with consonant skeleton match -> vowel confusion
  const stripVowels = (s: string) => s.replace(/[aeiou]/g, "");
  if (dist <= 2 && stripVowels(e) === stripVowels(t)) {
    return "vowel_confusion";
  }

  return "phonetic_drift";
}

// ============================================================================
// Client-side Local Stubborn Word Mirror (enables diagnosis for Guests too!)
// ============================================================================

const LOCAL_STUBBORN_KEY = "haohao_local_stubborn_words_v1";

export interface LocalStubbornEntry {
  word_id: number;
  word: string;
  phonetic: string;
  meaning: string;
  vocabulary_id: string;
  wrong_count: number;
  last_wrong_at: string;
  recent_typos: string[];
}

export function recordLocalSpellingMistake(entry: {
  word_id: number;
  word: string;
  phonetic?: string;
  meaning?: string;
  vocabulary_id?: string;
  typed?: string;
}): void {
  if (typeof window === "undefined" || !entry.word) return;
  try {
    const raw = localStorage.getItem(LOCAL_STUBBORN_KEY);
    const list: LocalStubbornEntry[] = raw ? JSON.parse(raw) : [];
    const lw = entry.word.trim().toLowerCase();
    const typed = (entry.typed || "").trim();
    const cleanTypo =
      typed &&
      typed !== "（未作答）" &&
      typed !== "（跳过）" &&
      typed.toLowerCase() !== lw &&
      /^[a-zA-Z\s\-'.]{1,48}$/.test(typed)
        ? typed
        : "";

    const idx = list.findIndex((x) => x.word.toLowerCase() === lw);
    if (idx >= 0) {
      const cur = list[idx];
      cur.wrong_count += 1;
      cur.last_wrong_at = new Date().toISOString();
      if (cleanTypo) {
        cur.recent_typos = [cleanTypo, ...cur.recent_typos.filter((x) => x !== cleanTypo)].slice(0, 5);
      }
      list.splice(idx, 1);
      list.unshift(cur);
    } else {
      list.unshift({
        word_id: entry.word_id,
        word: entry.word.trim(),
        phonetic: entry.phonetic || "",
        meaning: entry.meaning || "",
        vocabulary_id: entry.vocabulary_id || "",
        wrong_count: 1,
        last_wrong_at: new Date().toISOString(),
        recent_typos: cleanTypo ? [cleanTypo] : [],
      });
    }
    localStorage.setItem(LOCAL_STUBBORN_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {}
}

export function loadLocalStubbornEntries(): LocalStubbornEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_STUBBORN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface DiagnosedStubbornWord {
  word_id: number;
  word: string;
  phonetic: string;
  meaning: string;
  vocabulary_id: string;
  wrong_count: number;
  fsrs_lapses: number;
  overdue_hours: number;
  urgency_score: number;
  risk_level: "critical" | "high" | "medium";
  last_wrong_at: string;
  recent_typos: string[];
  pathology: SpellingPathologyId;
  letter_diff: LetterDiffToken[];
}

export interface StubbornDiagnosisPayload {
  total_stubborn: number;
  due_urgent_count: number;
  top_words: DiagnosedStubbornWord[];
  pathology_breakdown: {
    id: SpellingPathologyId;
    label: string;
    shortLabel: string;
    tip: string;
    color: string;
    count: number;
    pct: number;
  }[];
  primary_pathology: {
    id: SpellingPathologyId;
    label: string;
    tip: string;
  } | null;
}

export function buildDiagnosisFromEntries(
  entries: {
    word_id: number;
    word: string;
    phonetic: string;
    meaning: string;
    vocabulary_id: string;
    wrong_count: number;
    fsrs_lapses?: number;
    overdue_hours?: number;
    last_wrong_at: string;
    recent_typos?: string[];
  }[]
): StubbornDiagnosisPayload {
  const now = Date.now();
  const pathologyCounts = new Map<SpellingPathologyId, number>();

  const scored: DiagnosedStubbornWord[] = entries.map((e) => {
    const typos = Array.isArray(e.recent_typos) ? e.recent_typos.filter(Boolean) : [];
    const primaryTypo = typos[0] || "";
    const pathology: SpellingPathologyId = primaryTypo
      ? classifySpellingMistake(e.word, primaryTypo)
      : "phonetic_drift";

    if (primaryTypo) {
      pathologyCounts.set(pathology, (pathologyCounts.get(pathology) || 0) + 1);
    } else if (e.wrong_count >= 2) {
      pathologyCounts.set("phonetic_drift", (pathologyCounts.get("phonetic_drift") || 0) + 1);
    }

    const daysSinceWrong = Math.max(
      0,
      (now - (Date.parse(e.last_wrong_at) || now)) / (86400 * 1000)
    );
    // Ebbinghaus critical drop window: 0.5–7 days since mistake gets extra urgency boost
    const recencyWeight = daysSinceWrong <= 7 ? 1.4 : daysSinceWrong <= 21 ? 1.1 : 0.85;
    const lapses = e.fsrs_lapses || 0;
    const overdueHours = Math.max(0, e.overdue_hours || 0);
    const urgencyScore = Number(
      (
        e.wrong_count * 12 * recencyWeight +
        lapses * 15 +
        Math.min(25, overdueHours * 0.4)
      ).toFixed(1)
    );

    const risk_level: "critical" | "high" | "medium" =
      urgencyScore >= 38 || e.wrong_count >= 3 || lapses >= 2
        ? "critical"
        : urgencyScore >= 20 || e.wrong_count >= 2 || overdueHours > 0
        ? "high"
        : "medium";

    return {
      word_id: e.word_id,
      word: e.word,
      phonetic: e.phonetic || "",
      meaning: e.meaning || "",
      vocabulary_id: e.vocabulary_id || "",
      wrong_count: e.wrong_count,
      fsrs_lapses: lapses,
      overdue_hours: Math.round(overdueHours),
      urgency_score: urgencyScore,
      risk_level,
      last_wrong_at: e.last_wrong_at,
      recent_typos: typos,
      pathology,
      letter_diff: primaryTypo ? buildExpectedLetterDiff(e.word, primaryTypo) : [],
    };
  });

  scored.sort(
    (a, b) =>
      b.urgency_score - a.urgency_score ||
      b.wrong_count - a.wrong_count ||
      Date.parse(b.last_wrong_at) - Date.parse(a.last_wrong_at)
  );

  const totalTagged = Array.from(pathologyCounts.values()).reduce((s, n) => s + n, 0);
  const breakdown = Array.from(pathologyCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => {
      const meta = SPELLING_PATHOLOGY_META[id];
      return {
        ...meta,
        count,
        pct: totalTagged > 0 ? Math.round((count / totalTagged) * 100) : 0,
      };
    });

  const dueUrgentCount = scored.filter(
    (x) => x.risk_level === "critical" || x.overdue_hours > 0
  ).length;

  return {
    total_stubborn: scored.length,
    due_urgent_count: dueUrgentCount,
    top_words: scored.slice(0, 12),
    pathology_breakdown: breakdown,
    primary_pathology: breakdown[0]
      ? { id: breakdown[0].id, label: breakdown[0].label, tip: breakdown[0].tip }
      : null,
  };
}
