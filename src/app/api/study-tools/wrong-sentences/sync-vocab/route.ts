import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { searchAllWords } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

const DEFAULT_VOCAB_NAME = "精听错句难词";
const STOP_WORDS = new Set([
  "about", "after", "again", "against", "almost", "already", "always", "among", "another",
  "around", "because", "before", "being", "between", "could", "during", "every", "first",
  "found", "great", "having", "however", "into", "large", "might", "never", "other",
  "people", "place", "point", "right", "should", "since", "small", "something", "state",
  "still", "study", "their", "there", "these", "thing", "think", "those", "three", "through",
  "today", "under", "using", "water", "where", "which", "while", "without", "world", "would",
  "years", "young", "sentence",
]);

function pickCoreWord(rawWord: string, sentence: string): string {
  const cleanWord = String(rawWord || "").trim();
  if (
    cleanWord &&
    !/^sentence\s*\d*$/i.test(cleanWord) &&
    /^[A-Za-z][A-Za-z\-']{1,38}$/.test(cleanWord)
  ) {
    return cleanWord;
  }
  const tokens = String(sentence || "")
    .replace(/[^A-Za-z\-'\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^['-]+|['-]+$/g, ""))
    .filter((t) => t.length >= 5 && !STOP_WORDS.has(t.toLowerCase()));
  if (tokens.length) {
    tokens.sort((a, b) => b.length - a.length);
    return tokens[0];
  }
  const fallback = String(sentence || "")
    .replace(/[^A-Za-z\s]/g, " ")
    .split(/\s+/)
    .find((t) => t.length >= 3);
  return fallback || "";
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "AUTH_REQUIRED", message: "请先登录后再将精听错句难词同步至个人词库与闪卡" },
      },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const requestedVocabId = typeof body?.vocab_id === "string" ? body.vocab_id.trim() : "";

  let targetVocab = requestedVocabId
    ? db.personalVocabs.find((v) => v.id === requestedVocabId && v.user_id === user.id)
    : db.personalVocabs.find((v) => v.user_id === user.id && v.name === DEFAULT_VOCAB_NAME);

  if (requestedVocabId && !targetVocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "目标自建词库不存在" } },
      { status: 404 }
    );
  }

  const now = new Date().toISOString();
  if (!targetVocab) {
    targetVocab = {
      id: `pv_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      user_id: user.id,
      name: DEFAULT_VOCAB_NAME,
      description: "自动从精听错句本提炼的核心难词，支持直接进入 FSRS 闪卡间隔复习",
      sort_order: db.personalVocabs.filter((v) => v.user_id === user.id).length,
      created_at: now,
    };
    db.personalVocabs.unshift(targetVocab);
  }

  const incomingItems = Array.isArray(body?.items) && body.items.length
    ? body.items
    : (db.wrongSentences || []).filter((s) => s.user_id === user.id);

  if (!incomingItems.length) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY_LIST", message: "精听错句本为空，暂无可同步的难词" } },
      { status: 400 }
    );
  }

  const existingLower = new Set(
    db.personalWords
      .filter((w) => w.vocab_id === targetVocab!.id)
      .map((w) => w.word.toLowerCase())
  );

  let addedCount = 0;
  let skippedCount = 0;
  const addedWords: string[] = [];

  for (const rawItem of incomingItems.slice(0, 120)) {
    const sentence = String(rawItem?.sentence || rawItem?.example || "").trim();
    const core = pickCoreWord(String(rawItem?.word || ""), sentence);
    if (!core) continue;

    const lower = core.toLowerCase();
    if (existingLower.has(lower)) {
      skippedCount += 1;
      continue;
    }

    let phonetic = String(rawItem?.phonetic || "").trim();
    let meaning = String(rawItem?.meaning || "").trim();

    if (!phonetic || !meaning || meaning.startsWith("自定义") || meaning === "精听错句复刷") {
      const hit = searchAllWords(core, 5).find((w) => w.word.toLowerCase() === lower);
      if (hit) {
        if (!phonetic && hit.phonetic) phonetic = hit.phonetic;
        if (hit.meaning) meaning = hit.meaning;
      }
    }
    if (!meaning) {
      meaning = String(rawItem?.translation || "精听错句核心词").slice(0, 120);
    }

    db.personalWords.unshift({
      id: `pw_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      vocab_id: targetVocab.id,
      word: core,
      phonetic,
      meaning,
      example: sentence.slice(0, 400),
      status: "unlearned",
      wrong_count: Math.max(1, Number(rawItem?.wrong_count) || 1),
      created_at: now,
    });
    existingLower.add(lower);
    addedCount += 1;
    addedWords.push(core);
  }

  writeDb(db);

  const totalInVocab = db.personalWords.filter((w) => w.vocab_id === targetVocab!.id).length;

  return NextResponse.json({
    success: true,
    data: {
      vocab_id: targetVocab.id,
      vocab_name: targetVocab.name,
      added_count: addedCount,
      skipped_count: skippedCount,
      total_in_vocab: totalInVocab,
      added_words: addedWords.slice(0, 20),
      flashcard_url: `/flashcards?source=personal&vocab=${encodeURIComponent(targetVocab.id)}`,
      vocab_url: `/my-vocabularies?vocabId=${encodeURIComponent(targetVocab.id)}`,
    },
  });
}
