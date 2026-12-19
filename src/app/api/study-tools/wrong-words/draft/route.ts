import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { advanceErrorPracticeDraft } from "@/lib/dictation-grader";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const draft = db.errorPracticeDrafts?.[String(user.id)] || null;
  if (!draft || draft.status !== "active" || !draft.words?.length) {
    return NextResponse.json({ success: true, data: null });
  }
  return NextResponse.json({ success: true, data: draft });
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
  const rawWords = Array.isArray(body?.words) ? body.words : [];
  const words = rawWords
    .filter((w: any) => w && w.word)
    .slice(0, 100)
    .map((w: any, idx: number) => ({
      id: Number(w.id ?? w.word_id ?? 800000 + idx),
      word: String(w.word),
      phonetic: String(w.phonetic || ""),
      meaning: String(w.meaning || ""),
      vocabulary_id: w.vocabulary_id ? String(w.vocabulary_id) : undefined,
      wrong_count: Number(w.wrong_count || 1),
    }));

  if (!words.length) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY_WORDS", message: "请至少选择 1 个错词" } },
      { status: 400 }
    );
  }

  if (!db.errorPracticeDrafts) db.errorPracticeDrafts = {};
  const draft = {
    id: `draft_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
    user_id: user.id,
    words,
    current_index: Math.max(0, Math.min(words.length - 1, Number(body?.current_index || 0))),
    progress_num: Math.max(0, Math.min(words.length, Number(body?.progress_num || 0))),
    mode: String(body?.mode || "dictation"),
    status: "active" as const,
    updated_at: new Date().toISOString(),
  };
  db.errorPracticeDrafts[String(user.id)] = draft;
  writeDb(db);
  return NextResponse.json({ success: true, data: draft });
}

export async function PATCH(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const uid = String(user.id);
  const existing = db.errorPracticeDrafts?.[uid];
  if (!existing) {
    return NextResponse.json({ success: true, data: null });
  }

  const body = await req.json().catch(() => ({}));
  if (body?.status === "completed" || body?.status === "abandoned") {
    existing.status = body.status;
    existing.updated_at = new Date().toISOString();
    writeDb(db);
    return NextResponse.json({ success: true, data: existing });
  }

  if (body?.word_id !== undefined && body?.word_id !== null) {
    const next = advanceErrorPracticeDraft(existing, body.word_id);
    db.errorPracticeDrafts![uid] = {
      ...existing,
      current_index: next.current_index,
      progress_num: next.progress_num,
      status: next.status,
      updated_at: next.updated_at,
    };
    writeDb(db);
    return NextResponse.json({ success: true, data: db.errorPracticeDrafts![uid] });
  }

  return NextResponse.json({ success: true, data: existing });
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
  const uid = String(user.id);
  if (db.errorPracticeDrafts?.[uid]) {
    delete db.errorPracticeDrafts[uid];
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}
