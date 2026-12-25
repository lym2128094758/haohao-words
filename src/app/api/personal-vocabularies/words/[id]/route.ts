import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function PUT(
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
  const item = db.personalWords.find((w) => w.id === id);
  if (!item) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词条不存在" } },
      { status: 404 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === item.vocab_id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词条不存在" } },
      { status: 404 }
    );
  }
  const body = await req.json().catch(() => ({}));
  if (typeof body.word === "string" && body.word.trim()) item.word = body.word.trim();
  if (typeof body.phonetic === "string") item.phonetic = body.phonetic.trim();
  if (typeof body.meaning === "string") item.meaning = body.meaning.trim();
  if (typeof body.example === "string") item.example = body.example.trim();
  if (["unlearned", "learning", "mastered"].includes(body.status)) item.status = body.status;
  writeDb(db);
  return NextResponse.json({ success: true, data: item });
}

export async function DELETE(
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
  const item = db.personalWords.find((w) => w.id === id);
  if (!item) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词条不存在" } },
      { status: 404 }
    );
  }
  const vocab = db.personalVocabs.find((v) => v.id === item.vocab_id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词条不存在" } },
      { status: 404 }
    );
  }
  db.personalWords = db.personalWords.filter((w) => w.id !== id);
  writeDb(db);
  return NextResponse.json({ success: true });
}
