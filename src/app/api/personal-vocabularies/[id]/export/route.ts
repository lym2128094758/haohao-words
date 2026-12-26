import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import {
  buildAnkiApkgBuffer,
  buildEudicCsvString,
  buildEudicTxtString,
  buildMaiMemoTxtString,
} from "@/lib/vocab-exchange";

export const dynamic = "force-dynamic";

function safeAsciiName(name: string): string {
  const cleaned = name.replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 48) || "haohao-words";
}

export async function GET(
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
      { success: false, error: { code: "NOT_FOUND", message: "词库不存在或无访问权限" } },
      { status: 404 }
    );
  }

  const words = db.personalWords
    .filter((pw) => pw.vocab_id === id)
    .map((pw) => ({
      word: pw.word,
      phonetic: pw.phonetic || "",
      meaning: pw.meaning || "",
      example: pw.example || "",
      tag: vocab.name,
    }));

  if (words.length === 0) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY_VOCAB", message: "词库为空，无法导出" } },
      { status: 400 }
    );
  }

  const format = String(req.nextUrl.searchParams.get("format") || "apkg").toLowerCase();
  const baseAscii = safeAsciiName(vocab.name);
  const encodedFull = encodeURIComponent(vocab.name.slice(0, 60));

  if (format === "apkg") {
    const buf = buildAnkiApkgBuffer(vocab.name, words);
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${baseAscii}.apkg"; filename*=UTF-8''${encodedFull}.apkg`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "eudic-csv") {
    const csv = buildEudicCsvString(words, vocab.name);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseAscii}_eudic.csv"; filename*=UTF-8''${encodedFull}_eudic.csv`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "eudic-txt") {
    const txt = buildEudicTxtString(words);
    return new NextResponse(txt, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseAscii}_eudic.txt"; filename*=UTF-8''${encodedFull}_eudic.txt`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "maimemo") {
    const txt = buildMaiMemoTxtString(words, 50);
    return new NextResponse(txt, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseAscii}_maimemo.txt"; filename*=UTF-8''${encodedFull}_maimemo.txt`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    { success: false, error: { code: "INVALID_FORMAT", message: "不支持的导出格式" } },
    { status: 400 }
  );
}
