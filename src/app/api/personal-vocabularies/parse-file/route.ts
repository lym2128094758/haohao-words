import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { getCuratedEtymology } from "@/lib/etymology-curated";
import { analyzeWordMorphemes } from "@/lib/etymology-morphemes";
import { lookupExactWordMetadata } from "@/lib/vocab-store";
import {
  parseAnkiApkgBuffer,
  parseExchangeText,
  ParsedExchangeResult,
} from "@/lib/vocab-exchange";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB safety ceiling

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  let parsed: ParsedExchangeResult;
  let vocabId = "";

  try {
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      vocabId = String(formData.get("vocab_id") || "").trim();

      if (!(file instanceof File)) {
        return NextResponse.json(
          { success: false, error: { code: "MISSING_FILE", message: "请选择要导入的词库文件" } },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { success: false, error: { code: "FILE_TOO_LARGE", message: "单个词库文件不能超过 12MB" } },
          { status: 413 }
        );
      }

      const filename = file.name || "import.txt";
      const arrBuf = await file.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;

      if (/\.apkg$/i.test(filename) || isZip) {
        parsed = parseAnkiApkgBuffer(buf, filename);
      } else {
        const text = buf.toString("utf8");
        parsed = parseExchangeText(text, filename);
      }
    } else {
      const body = await req.json().catch(() => ({}));
      const rawText = String(body.text || "");
      const filename = String(body.filename || "paste.txt");
      vocabId = String(body.vocab_id || "").trim();
      if (!rawText.trim()) {
        return NextResponse.json(
          { success: false, error: { code: "EMPTY_INPUT", message: "请粘贴或上传词库内容" } },
          { status: 400 }
        );
      }
      parsed = parseExchangeText(rawText, filename);
    }
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "PARSE_FAILED",
          message: err?.message || "词库文件解析失败，请检查文件格式",
        },
      },
      { status: 400 }
    );
  }

  // Ownership-checked duplicate lookup in target personal vocab
  const existingInVocab = new Set<string>();
  if (vocabId) {
    const owned = db.personalVocabs.find((v) => v.id === vocabId && v.user_id === user.id);
    if (owned) {
      for (const pw of db.personalWords) {
        if (pw.vocab_id === owned.id) {
          existingInVocab.add(pw.word.trim().toLowerCase());
        }
      }
    }
  }

  const seenLower = new Set<string>();
  let duplicateInInput = 0;
  let alreadyInVocabCount = 0;
  let autoEnrichedCount = 0;
  let unmatchedCount = 0;

  const items: {
    word: string;
    phonetic: string;
    meaning: string;
    example: string;
    tag: string;
    source_books: string[];
    etymology_hint: string;
    matched_catalog: boolean;
    already_in_vocab: boolean;
  }[] = [];

  for (const cand of parsed.items) {
    const lw = cand.word.trim().toLowerCase();
    if (!lw) continue;
    if (seenLower.has(lw)) {
      duplicateInInput += 1;
      continue;
    }
    seenLower.add(lw);

    const already = existingInVocab.has(lw);
    if (already) alreadyInVocabCount += 1;

    const meta = lookupExactWordMetadata(lw);
    const curated = getCuratedEtymology(lw);
    let etymologyHint = curated?.hook || "";
    if (!etymologyHint) {
      const morph = analyzeWordMorphemes(lw);
      if (morph.morphemes.length > 0) {
        etymologyHint = morph.morphemes.map((m) => `${m.part}(${m.gloss})`).join(" + ");
      }
    }

    const matchedCatalog = Boolean(meta);
    if (matchedCatalog) autoEnrichedCount += 1;
    else unmatchedCount += 1;

    items.push({
      word: meta?.word || cand.word.trim(),
      phonetic: cand.phonetic || meta?.phonetic || "",
      meaning: cand.meaning || meta?.meaning || "",
      example: cand.example || meta?.example || "",
      tag: cand.tag || "",
      source_books: meta?.bookNames?.slice(0, 4) || [],
      etymology_hint: etymologyHint,
      matched_catalog: matchedCatalog,
      already_in_vocab: already,
    });

    if (items.length >= 500) break;
  }

  return NextResponse.json({
    success: true,
    data: {
      detected_format: parsed.format,
      format_label: parsed.formatLabel,
      suggested_deck_name: parsed.deckName,
      warning: parsed.warning || null,
      summary: {
        raw_count: parsed.items.length,
        unique_count: items.length,
        duplicate_in_input: duplicateInInput,
        already_in_vocab: alreadyInVocabCount,
        auto_enriched: autoEnrichedCount,
        unmatched: unmatchedCount,
      },
      items,
    },
  });
}
