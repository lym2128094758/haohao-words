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
  const vocab = db.personalVocabs.find((v) => v.id === id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词库不存在" } },
      { status: 404 }
    );
  }
  const body = await req.json().catch(() => ({}));
  if (typeof body.name === "string" && body.name.trim()) vocab.name = body.name.trim();
  if (typeof body.description === "string") vocab.description = body.description.trim();
  writeDb(db);
  return NextResponse.json({ success: true, data: vocab });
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
  const vocab = db.personalVocabs.find((v) => v.id === id && v.user_id === user.id);
  if (!vocab) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "词库不存在" } },
      { status: 404 }
    );
  }
  db.personalVocabs = db.personalVocabs.filter((v) => !(v.id === id && v.user_id === user.id));
  db.personalWords = db.personalWords.filter((w) => w.vocab_id !== id);
  writeDb(db);
  return NextResponse.json({ success: true });
}
