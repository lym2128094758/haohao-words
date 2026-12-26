import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { lookupExactWordMetadata } from "@/lib/vocab-store";

interface StructuredImportItem {
  word: string;
  phonetic?: string;
  meaning?: string;
  example?: string;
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
  const skipDuplicates = body.skip_duplicates !== false;

  const existingLower = new Set(
    db.personalWords
      .filter((pw) => pw.vocab_id === id)
      .map((pw) => pw.word.trim().toLowerCase())
  );

  const candidates: StructuredImportItem[] = [];

  if (Array.isArray(body.items) && body.items.length > 0) {
    for (const raw of body.items.slice(0, 300)) {
      const word = String(raw?.word || "").trim();
      if (!word) continue;
      candidates.push({
        word,
        phonetic: String(raw?.phonetic || "").trim(),
        meaning: String(raw?.meaning || "").trim(),
        example: String(raw?.example || "").trim(),
      });
    }
  } else {
    const lines = String(body.text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines.slice(0, 300)) {
      const parts = line.split(/[\t|,:：-]\s*/);
      const word = (parts[0] || "").trim();
      if (!word) continue;
      const userMeaning = parts.slice(1).join(" · ").trim();
      candidates.push({ word, meaning: userMeaning });
    }
  }

  const added = [];
  let skippedDuplicates = 0;

  for (const cand of candidates) {
    const lw = cand.word.toLowerCase();
    if (skipDuplicates && existingLower.has(lw)) {
      skippedDuplicates += 1;
      continue;
    }
    existingLower.add(lw);

    const meta = lookupExactWordMetadata(lw);
    const item = {
      id: `pw_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      vocab_id: id,
      word: cand.word,
      phonetic: cand.phonetic || meta?.phonetic || "",
      meaning: cand.meaning || meta?.meaning || "自定义词条",
      example: cand.example || meta?.example || "",
      status: "unlearned" as const,
      wrong_count: 0,
      created_at: new Date().toISOString(),
    };
    db.personalWords.push(item);
    added.push(item);
  }

  writeDb(db);
  return NextResponse.json({
    success: true,
    data: {
      imported: added.length,
      skipped_duplicates: skippedDuplicates,
      items: added,
    },
  });
}
