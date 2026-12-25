import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function normalizeKey(sentence: string): string {
  return sentence.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const list = (db.wrongSentences || [])
    .filter((s) => s.user_id === user.id)
    .sort((a, b) => (b.last_wrong_at || "").localeCompare(a.last_wrong_at || ""));

  return NextResponse.json({
    success: true,
    data: list,
  });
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
  const sentence = String(body?.sentence || "").trim().slice(0, 500);
  if (sentence.length < 3) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_SENTENCE", message: "请输入有效英文句子" } },
      { status: 400 }
    );
  }

  const translation = String(body?.translation || "").trim().slice(0, 500);
  const word = String(body?.word || "").trim().slice(0, 100);
  const phonetic = String(body?.phonetic || "").trim().slice(0, 100);
  const meaning = String(body?.meaning || "").trim().slice(0, 300);
  const sourceMode = String(body?.source_mode || "sentence").trim().slice(0, 40);
  const incomingReasons = Array.isArray(body?.reasons)
    ? body.reasons.map(String).filter(Boolean).slice(0, 5)
    : [];

  if (!db.wrongSentences) db.wrongSentences = [];
  const key = normalizeKey(sentence);
  const now = new Date().toISOString();
  const existing = db.wrongSentences.find(
    (item) => item.user_id === user.id && normalizeKey(item.sentence) === key
  );

  if (existing) {
    existing.wrong_count = (existing.wrong_count || 1) + 1;
    existing.last_wrong_at = now;
    if (translation && !existing.translation) existing.translation = translation;
    if (incomingReasons.length) {
      const merged = new Set([...(existing.reasons || []), ...incomingReasons]);
      existing.reasons = Array.from(merged).slice(0, 5);
    }
    writeDb(db);
    return NextResponse.json({ success: true, data: existing });
  }

  const record = {
    id: `ws_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    user_id: user.id,
    sentence,
    translation,
    word,
    phonetic,
    meaning,
    reasons: incomingReasons,
    source_mode: sourceMode,
    wrong_count: 1,
    last_wrong_at: now,
  };
  db.wrongSentences.unshift(record);
  // Keep latest 300 wrong sentences per user to prevent unbounded growth
  const userIds = db.wrongSentences.filter((x) => x.user_id === user.id);
  if (userIds.length > 300) {
    const dropSet = new Set(userIds.slice(300).map((x) => x.id));
    db.wrongSentences = db.wrongSentences.filter((x) => !dropSet.has(x.id));
  }
  writeDb(db);
  return NextResponse.json({ success: true, data: record });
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
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: "MISSING_ID", message: "缺少错句 ID" } },
      { status: 400 }
    );
  }
  if (!db.wrongSentences) db.wrongSentences = [];
  const before = db.wrongSentences.length;
  db.wrongSentences = db.wrongSentences.filter((s) => !(s.id === id && s.user_id === user.id));
  if (db.wrongSentences.length === before) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "错句不存在" } },
      { status: 404 }
    );
  }
  writeDb(db);
  return NextResponse.json({ success: true });
}
