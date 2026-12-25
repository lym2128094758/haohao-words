import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getWordById } from "@/lib/vocab-store";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ vocabId: string; wordId: string }> }
) {
  const { vocabId, wordId } = await context.params;
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === vocabId && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "自建词库不存在" } },
      { status: 404 }
    );
  }
  const pubWord = getWordById(Number(wordId));
  if (!pubWord) {
    return NextResponse.json(
      { success: false, error: { code: "WORD_NOT_FOUND", message: "公共词条不存在" } },
      { status: 404 }
    );
  }
  const exists = db.personalWords.find(
    (w) => w.vocab_id === vocabId && w.word.toLowerCase() === pubWord.word.toLowerCase()
  );
  if (!exists) {
    db.personalWords.unshift({
      id: `pw_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      vocab_id: vocabId,
      word: pubWord.word,
      phonetic: pubWord.phonetic,
      meaning: pubWord.meaning,
      example: pubWord.example,
      status: "unlearned",
      wrong_count: 0,
      created_at: new Date().toISOString(),
    });
    writeDb(db);
  }
  return NextResponse.json({ success: true, data: { vocab_name: vocab.name } });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ vocabId: string; wordId: string }> }
) {
  const { vocabId, wordId } = await context.params;
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === vocabId && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "自建词库不存在" } },
      { status: 404 }
    );
  }
  const pubWord = getWordById(Number(wordId));
  if (pubWord) {
    db.personalWords = db.personalWords.filter(
      (w) => !(w.vocab_id === vocabId && w.word.toLowerCase() === pubWord.word.toLowerCase())
    );
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}
