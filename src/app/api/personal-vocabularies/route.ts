import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const vocabs = db.personalVocabs
    .filter((v) => v.user_id === user.id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((v) => ({
      ...v,
      word_count: db.personalWords.filter((w) => w.vocab_id === v.id).length,
    }));
  return NextResponse.json({ success: true, data: vocabs });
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
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_NAME", message: "请输入词库名称" } },
      { status: 400 }
    );
  }
  const item = {
    id: `pv_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    user_id: user.id,
    name,
    description: String(body.description || "").trim(),
    sort_order: db.personalVocabs.filter((v) => v.user_id === user.id).length,
    created_at: new Date().toISOString(),
  };
  db.personalVocabs.push(item);
  writeDb(db);
  return NextResponse.json({ success: true, data: { ...item, word_count: 0 } });
}
