import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { searchAllWords } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }
  const list = db.etymologyBookmarks?.[String(user.id)] || [];
  return NextResponse.json({ success: true, data: list });
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const word = String(body?.word || "").trim();
  const meaning = String(body?.meaning || "").trim();
  const hook = String(body?.hook || "").trim();
  const phonetic = String(body?.phonetic || "").trim();
  const syncNewWord = Boolean(body?.sync_new_word);

  if (!word) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "缺少单词" } },
      { status: 400 }
    );
  }

  const uidStr = String(user.id);
  if (!db.etymologyBookmarks) db.etymologyBookmarks = {};
  if (!db.etymologyBookmarks[uidStr]) db.etymologyBookmarks[uidStr] = [];

  const localMatch = searchAllWords(word, 3).find(
    (w) => w.word.toLowerCase() === word.toLowerCase()
  );
  const resolvedWordId =
    typeof body?.word_id === "number" ? body.word_id : localMatch?.id ?? null;

  const list = db.etymologyBookmarks[uidStr];
  const existingIdx = list.findIndex((b) => b.word.toLowerCase() === word.toLowerCase());
  const record = {
    word,
    phonetic,
    meaning: meaning || localMatch?.meaning || "",
    hook: hook || `${word} · 词源记忆卡`,
    word_id: resolvedWordId,
    added_at: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
  }

  if (syncNewWord && resolvedWordId) {
    if (!db.newWords[uidStr]) db.newWords[uidStr] = [];
    if (!db.newWords[uidStr].includes(resolvedWordId)) {
      db.newWords[uidStr].unshift(resolvedWordId);
    }
  }

  writeDb(db);
  return NextResponse.json({
    success: true,
    data: {
      bookmark: record,
      bookmarks: list,
      in_new_words: Boolean(resolvedWordId && (db.newWords[uidStr] || []).includes(resolvedWordId)),
    },
  });
}

export async function DELETE(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const word = (req.nextUrl.searchParams.get("word") || "").trim().toLowerCase();
  if (!word) {
    return NextResponse.json(
      { success: false, error: { code: "MISSING_WORD", message: "缺少需要移出的单词" } },
      { status: 400 }
    );
  }

  const uidStr = String(user.id);
  if (db.etymologyBookmarks?.[uidStr]) {
    db.etymologyBookmarks[uidStr] = db.etymologyBookmarks[uidStr].filter(
      (b) => b.word.toLowerCase() !== word
    );
    writeDb(db);
  }

  return NextResponse.json({
    success: true,
    data: { bookmarks: db.etymologyBookmarks?.[uidStr] || [] },
  });
}
