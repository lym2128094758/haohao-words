// Speech Shadowing & IELTS Speaking Evaluation Engine
// Pure, deterministic TypeScript module (zero network dependencies):
// 1. scoreShadowingSpeech: DP word-level alignment (matched / substituted / omitted), WPM fluency gauge, Band estimate
// 2. scoreIeltsSpeakingResponse: Open-ended IELTS Part 1-3 rubric scorer (WPM, filler density, collocation hit rate, discourse markers, lexical diversity)

export type AlignedWordStatus = "matched" | "substituted" | "omitted";

export interface AlignedWordToken {
  expected: string;
  spoken?: string;
  status: AlignedWordStatus;
}

export interface ShadowingScoreResult {
  overallScore: number; // 0-100
  accuracyPct: number; // 0-100
  completenessPct: number; // 0-100
  wpm: number;
  paceStatus: "slow" | "steady" | "ideal" | "fast";
  paceLabel: string;
  bandEstimate: number; // 4.5 - 8.5
  matchedCount: number;
  substitutedCount: number;
  omittedCount: number;
  extraWords: string[];
  alignment: AlignedWordToken[];
  feedbackTips: string[];
}

export interface IeltsSpeakingScoreResult {
  wordCount: number;
  durationSec: number;
  wpm: number;
  paceStatus: "slow" | "steady" | "ideal" | "fast";
  paceLabel: string;
  lexicalDiversityPct: number;
  fillerCount: number;
  fillerHits: { phrase: string; count: number }[];
  matchedCollocations: string[];
  missedCollocations: { phrase: string; meaning: string }[];
  discourseMarkers: string[];
  fluencyBand: number;
  lexicalBand: number;
  overallBand: number;
  coachingTips: string[];
}

const CONTRACTION_MAP: Record<string, string> = {
  "can't": "cannot",
  "won't": "will not",
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "haven't": "have not",
  "hasn't": "has not",
  "hadn't": "had not",
  "wouldn't": "would not",
  "couldn't": "could not",
  "shouldn't": "should not",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "i'm": "i am",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "i've": "i have",
  "we've": "we have",
  "they've": "they have",
  "i'll": "i will",
  "we'll": "we will",
  "let's": "let us",
};

const NUMBER_WORDS: Record<string, string> = {
  "0": "zero",
  "1": "one",
  "2": "two",
  "3": "three",
  "4": "four",
  "5": "five",
  "6": "six",
  "7": "seven",
  "8": "eight",
  "9": "nine",
  "10": "ten",
  "11": "eleven",
  "12": "twelve",
  "15": "fifteen",
  "20": "twenty",
  "24": "twenty four",
  "25": "twenty five",
  "30": "thirty",
  "40": "forty",
  "45": "forty five",
  "50": "fifty",
  "60": "sixty",
  "70": "seventy",
  "75": "seventy five",
  "80": "eighty",
  "90": "ninety",
  "100": "one hundred",
};

function expandSpokenText(raw: string): string {
  let s = String(raw || "")
    .replace(/[’‘`]/g, "'")
    .replace(/%/g, " percent ")
    .replace(/\$(\d+)/g, "$1 dollars ")
    .replace(/£(\d+)/g, "$1 pounds ");

  s = s.replace(/\b([a-z]+'[a-z]+)\b/gi, (m) => CONTRACTION_MAP[m.toLowerCase()] || m);
  return s;
}

function normalizeToken(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  if (NUMBER_WORDS[clean]) return NUMBER_WORDS[clean].replace(/\s+/g, "");
  // Fold common UK/US spelling variants so pronunciation isn't penalized for British vs American STT output
  return clean
    .replace(/our$/, "or")
    .replace(/ise$/, "ize")
    .replace(/ising$/, "izing")
    .replace(/ised$/, "ized")
    .replace(/re$/, "er");
}

function tokenizeDisplay(raw: string): string[] {
  return String(raw || "")
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^[“"(\[]+|[”")\].,!?;:]+$/g, ""))
    .filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function tokensMatch(expNorm: string, spkNorm: string): boolean {
  if (!expNorm || !spkNorm) return false;
  if (expNorm === spkNorm) return true;
  // Common STT homophone / weak-form equivalences
  if (
    (expNorm === "per" && spkNorm === "percent") ||
    (expNorm === "centre" && spkNorm === "center") ||
    (expNorm === "cannot" && spkNorm === "cant")
  ) {
    return true;
  }
  // Allow tiny plural/tense STT slip only if words are long (>=6 chars) and edit distance === 1?
  // No — keep strict so pronunciation errors (e.g. singular/plural or -ed endings) are accurately caught!
  return false;
}

export function classifySpeakingPace(wpm: number): {
  status: "slow" | "steady" | "ideal" | "fast";
  label: string;
  paceScore: number;
} {
  if (wpm <= 0) return { status: "slow", label: "未检测到有效语速", paceScore: 0 };
  if (wpm < 105) {
    return {
      status: "slow",
      label: "偏慢（停顿或卡顿较多）",
      paceScore: Math.max(45, Math.round((wpm / 105) * 72)),
    };
  }
  if (wpm < 130) {
    return {
      status: "steady",
      label: "稳健清晰（接近黄金流利度）",
      paceScore: Math.round(78 + ((wpm - 105) / 25) * 16),
    };
  }
  if (wpm <= 165) {
    return {
      status: "ideal",
      label: "雅思 7.5+ 黄金流利区间 (130–165 WPM)",
      paceScore: 100,
    };
  }
  return {
    status: "fast",
    label: "偏快（注意清晰吐字与意群停顿）",
    paceScore: Math.max(70, Math.round(100 - (wpm - 165) * 0.45)),
  };
}

function roundHalfBand(val: number): number {
  const clamped = Math.min(8.5, Math.max(4.5, val));
  return Math.round(clamped * 2) / 2;
}

export function scoreShadowingSpeech(
  referenceSentence: string,
  spokenTranscript: string,
  durationSec: number
): ShadowingScoreResult {
  const expDisplay = tokenizeDisplay(referenceSentence);
  const spkDisplay = tokenizeDisplay(expandSpokenText(spokenTranscript));
  const expNorm = expDisplay.map((t) => normalizeToken(expandSpokenText(t).replace(/\s+/g, "")));
  const spkNorm = spkDisplay.map((t) => normalizeToken(t));

  const m = expNorm.length;
  const n = spkNorm.length;

  // DP edit alignment: 0 = exact match, 1 = substitution (slightly cheaper if phonetically/orthographically close), 1 = delete/insert
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const bt: ("M" | "S" | "D" | "I")[][] = Array.from({ length: m + 1 }, () =>
    new Array<"M" | "S" | "D" | "I">(n + 1).fill("M")
  );

  for (let i = 1; i <= m; i++) {
    dp[i][0] = i;
    bt[i][0] = "D";
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j;
    bt[0][j] = "I";
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (tokensMatch(expNorm[i - 1], spkNorm[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1];
        bt[i][j] = "M";
      } else {
        const dist = levenshtein(expNorm[i - 1], spkNorm[j - 1]);
        const subCost = dist <= 2 ? 0.85 : 1.05;
        const delCost = dp[i - 1][j] + 1;
        const insCost = dp[i][j - 1] + 1;
        const repCost = dp[i - 1][j - 1] + subCost;

        if (repCost <= delCost && repCost <= insCost) {
          dp[i][j] = repCost;
          bt[i][j] = "S";
        } else if (delCost <= insCost) {
          dp[i][j] = delCost;
          bt[i][j] = "D";
        } else {
          dp[i][j] = insCost;
          bt[i][j] = "I";
        }
      }
    }
  }

  // Backtrack alignment
  const alignment: AlignedWordToken[] = [];
  const extraWords: string[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const op = bt[i][j];
    if (i > 0 && j > 0 && (op === "M" || op === "S")) {
      alignment.push({
        expected: expDisplay[i - 1],
        spoken: spkDisplay[j - 1],
        status: op === "M" ? "matched" : "substituted",
      });
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || op === "D")) {
      alignment.push({
        expected: expDisplay[i - 1],
        status: "omitted",
      });
      i -= 1;
    } else {
      extraWords.push(spkDisplay[j - 1]);
      j -= 1;
    }
  }
  alignment.reverse();
  extraWords.reverse();

  const matchedCount = alignment.filter((t) => t.status === "matched").length;
  const substitutedCount = alignment.filter((t) => t.status === "substituted").length;
  const omittedCount = alignment.filter((t) => t.status === "omitted").length;

  const accuracyPct = m > 0 ? Math.round((matchedCount / m) * 100) : 0;
  const completenessPct = m > 0 ? Math.round(((m - omittedCount) / m) * 100) : 0;
  const safeDur = Math.max(0.8, durationSec || 0);
  const wpm = n > 0 ? Math.round((n / safeDur) * 60) : 0;
  const pace = classifySpeakingPace(wpm);

  const overallScore =
    n === 0
      ? 0
      : Math.min(
          100,
          Math.round(accuracyPct * 0.65 + completenessPct * 0.2 + pace.paceScore * 0.15)
        );
  const bandEstimate =
    n === 0 ? 4.5 : roundHalfBand(4.5 + (overallScore / 100) * 4.0);

  const feedbackTips: string[] = [];
  const subWords = alignment
    .filter((t) => t.status === "substituted")
    .map((t) => `${t.expected}（识别为 ${t.spoken}）`)
    .slice(0, 4);
  const omitWords = alignment
    .filter((t) => t.status === "omitted")
    .map((t) => t.expected)
    .slice(0, 4);

  if (subWords.length > 0) {
    feedbackTips.push(`发音识别偏差词：${subWords.join("、")}，建议点击该词慢速回听纠正元音或尾音。`);
  }
  if (omitWords.length > 0) {
    feedbackTips.push(`检测到漏读/吞音词：${omitWords.join("、")}，注意冠词、介词或复数尾音清晰带过。`);
  }
  if (pace.status === "slow") {
    feedbackTips.push(`当前语速 ${wpm} WPM 偏慢，可先开 0.85x 连读标音熟悉意群，再逐步提速至 130+ WPM。`);
  } else if (pace.status === "fast") {
    feedbackTips.push(`当前语速 ${wpm} WPM 偏快，建议在从句与逗号处留出 0.3 秒呼吸停顿，提升清晰度。`);
  } else if (accuracyPct >= 88) {
    feedbackTips.push(`节奏落在黄金流利区间（${wpm} WPM）且准确度达 ${accuracyPct}%，可以直接挑战下一句！`);
  }
  if (feedbackTips.length === 0) {
    feedbackTips.push("继续保持稳定语流，重点模仿原音的句子重音与升降调。");
  }

  return {
    overallScore,
    accuracyPct,
    completenessPct,
    wpm,
    paceStatus: pace.status,
    paceLabel: pace.label,
    bandEstimate,
    matchedCount,
    substitutedCount,
    omittedCount,
    extraWords,
    alignment,
    feedbackTips,
  };
}

// ============================================================================
// Open-Ended IELTS Speaking Part 1-3 Fluency & Lexical Scorer
// ============================================================================

const FILLER_PATTERNS = [
  "you know",
  "kind of",
  "sort of",
  "i mean",
  "um",
  "uh",
  "er",
  "err",
  "basically",
  "actually",
  "literally",
];

const DISCOURSE_MARKERS = [
  "firstly",
  "secondly",
  "moreover",
  "furthermore",
  "however",
  "nevertheless",
  "for instance",
  "for example",
  "on the other hand",
  "as a result",
  "consequently",
  "in contrast",
  "personally",
  "to be honest",
  "ultimately",
  "in addition",
  "that being said",
  "from my perspective",
];

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
  "is", "am", "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "it", "this", "that", "these", "those", "i", "you", "he",
  "she", "we", "they", "my", "your", "his", "her", "our", "their", "so", "very",
  "really", "just", "then", "there", "here", "as", "by", "from", "not", "no", "yes",
]);

export function scoreIeltsSpeakingResponse(
  transcript: string,
  durationSec: number,
  targetCollocations: { phrase: string; meaning: string }[],
  part: "Part 1" | "Part 2" | "Part 3"
): IeltsSpeakingScoreResult {
  const clean = String(transcript || "").trim();
  const words: string[] =
    clean
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .match(/[a-z][a-z'-]*/g) || [];
  const wordCount = words.length;
  const safeDur = Math.max(1, durationSec || Math.round((wordCount / 135) * 60) || 1);
  const wpm = wordCount > 0 ? Math.round((wordCount / safeDur) * 60) : 0;
  const pace = classifySpeakingPace(wpm);

  // Content-word lexical diversity
  const contentWords = words.filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const uniqueContent = new Set(contentWords);
  const lexicalDiversityPct =
    contentWords.length > 0 ? Math.round((uniqueContent.size / contentWords.length) * 100) : 0;

  // Filler hits
  const lowerText = ` ${clean.toLowerCase().replace(/[^a-z'\s]/g, " ").replace(/\s+/g, " ")} `;
  const fillerHits: { phrase: string; count: number }[] = [];
  let fillerCount = 0;
  for (const fp of FILLER_PATTERNS) {
    const re = new RegExp(`\\b${fp.replace(/\s+/g, "\\s+")}\\b`, "g");
    const matches = lowerText.match(re);
    if (matches && matches.length > 0) {
      fillerHits.push({ phrase: fp, count: matches.length });
      fillerCount += matches.length;
    }
  }

  // Discourse markers
  const discourseMarkers: string[] = [];
  for (const dm of DISCOURSE_MARKERS) {
    const re = new RegExp(`\\b${dm.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (re.test(lowerText)) discourseMarkers.push(dm);
  }

  // Target Band 7.5+ collocation coverage
  const matchedCollocations: string[] = [];
  const missedCollocations: { phrase: string; meaning: string }[] = [];
  for (const col of targetCollocations) {
    // Strip parenthetical hints and check stem match
    const normalizedPhrase = col.phrase
      .toLowerCase()
      .replace(/one's|sb\.|sth\./g, "")
      .replace(/[^a-z\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const keyTokens = normalizedPhrase.split(" ").filter((t) => t.length >= 3);
    const hit =
      (normalizedPhrase && lowerText.includes(` ${normalizedPhrase} `)) ||
      (keyTokens.length >= 2 && keyTokens.every((tk) => lowerText.includes(tk.slice(0, Math.max(4, tk.length - 1)))));
    if (hit) matchedCollocations.push(col.phrase);
    else missedCollocations.push(col);
  }

  // Band estimation
  const targetMinWords = part === "Part 2" ? 160 : 55;
  const lengthRatio = Math.min(1, wordCount / targetMinWords);
  const fillerPenalty = wordCount > 0 ? Math.min(1.5, (fillerCount / Math.max(20, wordCount)) * 18) : 0;

  const fluencyRaw =
    4.5 +
    lengthRatio * 1.4 +
    (pace.paceScore / 100) * 1.5 +
    Math.min(0.6, discourseMarkers.length * 0.25) -
    fillerPenalty;
  const fluencyBand = wordCount === 0 ? 4.5 : roundHalfBand(fluencyRaw);

  const collocationBonus =
    targetCollocations.length > 0
      ? Math.min(1.2, (matchedCollocations.length / Math.min(3, targetCollocations.length)) * 1.1)
      : 0.5;
  const lexicalRaw =
    4.5 +
    (Math.min(85, lexicalDiversityPct) / 85) * 2.1 +
    collocationBonus +
    (wordCount >= targetMinWords ? 0.5 : 0);
  const lexicalBand = wordCount === 0 ? 4.5 : roundHalfBand(lexicalRaw);
  const overallBand = roundHalfBand((fluencyBand + lexicalBand) / 2);

  const coachingTips: string[] = [];
  if (wordCount < targetMinWords) {
    coachingTips.push(
      `本轮作答约 ${wordCount} 词（${part} 建议至少达到 ${targetMinWords} 词），可补充 1 个具体时间/人物细节拉长陈述。`
    );
  }
  if (pace.status === "slow") {
    coachingTips.push(`当前语速 ${wpm} WPM 低于雅思流利甜区（130–160 WPM），建议先熟读加分词伙减少卡壳找词。`);
  } else if (pace.status === "ideal") {
    coachingTips.push(`语速 ${wpm} WPM 完美落在雅思 7.5+ 黄金流利区间！`);
  }
  if (fillerCount >= 3) {
    coachingTips.push(
      `检测到 ${fillerCount} 次填充词（${fillerHits.map((f) => f.phrase).slice(0, 3).join(" / ")}），尝试改用「Personally / For instance / That being said」自然过渡。`
    );
  }
  if (missedCollocations.length > 0) {
    coachingTips.push(
      `下一遍可刻意嵌入题卡高分词伙：${missedCollocations
        .slice(0, 2)
        .map((c) => c.phrase)
        .join("、")}，立刻拉高 Lexical Resource 分段。`
    );
  }
  if (discourseMarkers.length === 0) {
    coachingTips.push("建议加入 1–2 个逻辑路标词（如 For instance / On the other hand / Ultimately）提升条理性。");
  }

  return {
    wordCount,
    durationSec: safeDur,
    wpm,
    paceStatus: pace.status,
    paceLabel: pace.label,
    lexicalDiversityPct,
    fillerCount,
    fillerHits,
    matchedCollocations,
    missedCollocations,
    discourseMarkers,
    fluencyBand,
    lexicalBand,
    overallBand,
    coachingTips: coachingTips.slice(0, 4),
  };
}
