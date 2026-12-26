import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getCuratedEtymology } from "@/lib/etymology-curated";
import { analyzeWordMorphemes } from "@/lib/etymology-morphemes";
import { lookupExactWordMetadata } from "@/lib/vocab-store";

interface ParsedCandidate {
  word: string;
  userMeaning: string;
  userPhonetic: string;
  userExample: string;
}

function parseRawVocabularyInput(rawText: string): ParsedCandidate[] {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: ParsedCandidate[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    // Skip CSV/TSV header row
    if (idx === 0 && /^(word|单词|英文)\s*[,\t|]/i.test(line)) {
      continue;
    }

    // Case 1: Tab / pipe / dash / colon delimited structured line
    if (/[\t|:：]|\s-\s/.test(line)) {
      const parts = line
        .split(/\t|\||(?:\s+-\s+)|[:：]/)
        .map((p) => p.trim())
        .filter(Boolean);
      const word = (parts[0] || "").replace(/^["']|["']$/g, "").trim();
      if (word && /[a-zA-Z]/.test(word) && word.length <= 64) {
        out.push({
          word,
          userMeaning: parts[1] || "",
          userPhonetic: parts[2] && /^[/[]/.test(parts[2]) ? parts[2] : "",
          userExample: parts[2] && !/^[/[]/.test(parts[2]) ? parts[2] : parts[3] || "",
        });
      }
      continue;
    }

    // Case 2: CSV line with Chinese meaning or quotes: "resilient,有韧性的,/rɪˈzɪliənt/"
    if (line.includes(",") && /[\u4e00-\u9fa5]/.test(line)) {
      const parts = line
        .split(",")
        .map((p) => p.replace(/^["']|["']$/g, "").trim());
      const word = parts[0] || "";
      if (word && /[a-zA-Z]/.test(word) && word.length <= 64) {
        out.push({
          word,
          userMeaning: parts[1] || "",
          userPhonetic: parts[2] || "",
          userExample: parts[3] || "",
        });
      }
      continue;
    }

    // Case 3: Pure word list (comma, semicolon, or whitespace separated English words/phrases)
    if (line.includes(",") || line.includes(";") || line.includes("；") || line.includes("，")) {
      const tokens = line
        .split(/[,;；，]+/)
        .map((t) => t.replace(/^[\d.\s\-•*]+/, "").replace(/^["']|["']$/g, "").trim())
        .filter((t) => t && /^[a-zA-Z][a-zA-Z0-9\s\-'.]{0,50}$/.test(t));
      for (const t of tokens) {
        out.push({ word: t, userMeaning: "", userPhonetic: "", userExample: "" });
      }
      continue;
    }

    // Case 4: Single line "word meaning" where meaning contains Chinese characters
    const zhSplit = line.match(/^([a-zA-Z][a-zA-Z\s\-'.]{0,42}?)\s+([\u4e00-\u9fa5].+)$/);
    if (zhSplit) {
      out.push({
        word: zhSplit[1].trim(),
        userMeaning: zhSplit[2].trim(),
        userPhonetic: "",
        userExample: "",
      });
      continue;
    }

    // Case 5: Plain English words separated by spaces (or a single word/phrase per line)
    const cleanLine = line.replace(/^[\d.\s\-•*]+/, "").trim();
    if (/^[a-zA-Z][a-zA-Z\-'.]{0,48}$/.test(cleanLine)) {
      out.push({ word: cleanLine, userMeaning: "", userPhonetic: "", userExample: "" });
    } else {
      const wordsInLine = cleanLine.match(/[a-zA-Z][a-zA-Z\-']{1,32}/g) || [];
      for (const w of wordsInLine) {
        out.push({ word: w, userMeaning: "", userPhonetic: "", userExample: "" });
      }
    }
  }

  return out;
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const rawText = String(body.text || "");
  const vocabId = typeof body.vocab_id === "string" ? body.vocab_id.trim() : "";

  if (!rawText.trim()) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY_INPUT", message: "请粘贴要导入的单词文本" } },
      { status: 400 }
    );
  }

  // Check existing words in target personal vocabulary (ownership verified)
  const existingInVocab = new Set<string>();
  if (vocabId) {
    const owned = db.personalVocabs.find((v) => v.id === vocabId && v.user_id === user.id);
    if (owned) {
      for (const pw of db.personalWords) {
        if (pw.vocab_id === owned.id) {
          existingInVocab.add(pw.word.trim().toLowerCase());
        }
      }
    }
  }

  const parsed = parseRawVocabularyInput(rawText);
  const seenLower = new Set<string>();
  let duplicateInInput = 0;
  let alreadyInVocabCount = 0;
  let autoEnrichedCount = 0;
  let unmatchedCount = 0;

  const items: {
    word: string;
    phonetic: string;
    meaning: string;
    example: string;
    source_books: string[];
    etymology_hint: string;
    matched_catalog: boolean;
    already_in_vocab: boolean;
  }[] = [];

  for (const cand of parsed) {
    const lw = cand.word.trim().toLowerCase();
    if (!lw) continue;
    if (seenLower.has(lw)) {
      duplicateInInput += 1;
      continue;
    }
    seenLower.add(lw);
    if (items.length >= 300) break;

    const meta = lookupExactWordMetadata(lw);
    const curated = getCuratedEtymology(lw);
    let etymHint = curated?.hook || "";
    if (!etymHint) {
      const morph = analyzeWordMorphemes(lw);
      if (morph.morphemes.length > 0) {
        etymHint = morph.morphemes.map((m) => `${m.part}(${m.gloss})`).join(" + ");
      }
    }

    const alreadyInVocab = existingInVocab.has(lw);
    if (alreadyInVocab) alreadyInVocabCount += 1;
    if (meta) autoEnrichedCount += 1;
    else unmatchedCount += 1;

    items.push({
      word: meta?.word || cand.word.trim(),
      phonetic: cand.userPhonetic || meta?.phonetic || "",
      meaning: cand.userMeaning || meta?.meaning || "",
      example: cand.userExample || meta?.example || "",
      source_books: meta?.bookNames || [],
      etymology_hint: etymHint,
      matched_catalog: Boolean(meta),
      already_in_vocab: alreadyInVocab,
    });
  }

  return NextResponse.json({
    success: true,
    data: {
      summary: {
        raw_count: parsed.length,
        unique_count: items.length,
        duplicate_in_input: duplicateInInput,
        already_in_vocab: alreadyInVocabCount,
        auto_enriched: autoEnrichedCount,
        unmatched: unmatchedCount,
      },
      items,
    },
  });
}
