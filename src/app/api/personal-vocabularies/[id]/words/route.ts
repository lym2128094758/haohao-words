import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词库不存在" } },
      { status: 404 }
    );
  }
  const words = db.personalWords.filter((w) => w.vocab_id === id);
  return NextResponse.json({ success: true, data: words });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词库不存在" } },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const word = String(body.word || "").trim();
  if (!word) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "请输入有效单词" } },
      { status: 400 }
    );
  }

  const existing = db.personalWords.find(
    (pw) => pw.vocab_id === id && pw.word.toLowerCase() === word.toLowerCase()
  );
  if (existing) {
    return NextResponse.json({
      success: true,
      data: { already_exists: true, vocab_name: vocab.name, word: existing },
    });
  }

  const newItem = {
    id: `pw_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    vocab_id: id,
    user_id: user.id,
    word,
    phonetic: String(body.phonetic || "").trim(),
    meaning: String(body.meaning || "自定义词条").trim(),
    example: String(body.example || "").trim(),
    status: "unlearned" as const,
    wrong_count: 0,
    created_at: new Date().toISOString(),
  };

  db.personalWords.push(newItem);
  writeDb(db);

  return NextResponse.json({
    success: true,
    data: { already_exists: false, vocab_name: vocab.name, word: newItem },
  });
}
