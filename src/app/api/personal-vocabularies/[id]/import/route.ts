import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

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
  const lines = String(body.text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const added = [];
  for (const line of lines) {
    const parts = line.split(/[\t|,:：-]\s*/);
    const word = (parts[0] || "").trim();
    if (!word) continue;
    const meaning = (parts.slice(1).join(" · ") || "自定义词条").trim();
    const item = {
      id: `pw_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      vocab_id: id,
      word,
      phonetic: "",
      meaning,
      example: "",
      status: "unlearned" as const,
      wrong_count: 0,
      created_at: new Date().toISOString(),
    };
    db.personalWords.push(item);
    added.push(item);
  }
  writeDb(db);
  return NextResponse.json({ success: true, data: { imported: added.length, items: added } });
}
