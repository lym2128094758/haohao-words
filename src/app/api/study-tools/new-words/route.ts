import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getWordById } from "@/lib/vocab-store";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const ids = db.newWords[String(user.id)] || [];
  const statuses = db.wordStatuses[String(user.id)] || {};
  const list = ids
    .map((id) => getWordById(id))
    .filter(Boolean)
    .map((w) => ({ ...w!, status: statuses[w!.id] || "unlearned" }));
  return NextResponse.json({ success: true, data: list });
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
  const wordId = Number(body.word_id);
  const key = String(user.id);
  if (!db.newWords[key]) db.newWords[key] = [];
  if (wordId && !db.newWords[key].includes(wordId)) {
    db.newWords[key].unshift(wordId);
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const wordId = Number(body.word_id);
  const key = String(user.id);
  db.newWords[key] = (db.newWords[key] || []).filter((id) => id !== wordId);
  writeDb(db);
  return NextResponse.json({ success: true });
}
