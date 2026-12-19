import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getBookWords, getVocabularyBooks } from "@/lib/vocab-store";

export const dynamic = "force-dynamic";

function clampChapterSize(raw: number): number {
  if ([20, 25, 30, 50].includes(raw)) return raw;
  return 30;
}

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  const sp = req.nextUrl.searchParams;
  const vocabId = (sp.get("vocab") || "cet4-core").trim();
  const chapterSize = clampChapterSize(Number(sp.get("size") || 30));
  const chapterParam = sp.get("chapter");

  const book = getVocabularyBooks().find((b) => b.id === vocabId);
  if (!book) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "未找到对应词库" } },
      { status: 404 }
    );
  }

  const allWords = getBookWords(vocabId);
  const totalWords = allWords.length;
  const totalChapters = Math.max(1, Math.ceil(totalWords / chapterSize));
  const userProgressMap = user ? db.chapterProgress?.[String(user.id)] || {} : {};

  if (chapterParam) {
    const chapterIndex = Math.max(1, Math.min(totalChapters, Math.floor(Number(chapterParam) || 1)));
    const startIdx = (chapterIndex - 1) * chapterSize;
    const endIdx = Math.min(totalWords, startIdx + chapterSize);
    const words = allWords.slice(startIdx, endIdx);
    const key = `${vocabId}:${chapterSize}:${chapterIndex}`;
    const prog = userProgressMap[key] || null;
    const validIds = new Set(words.map((w) => w.id));
    const completedIds = (prog?.completed_ids || []).filter((id) => validIds.has(id));

    return NextResponse.json({
      success: true,
      data: {
        book,
        chapter_index: chapterIndex,
        chapter_size: chapterSize,
        total_chapters: totalChapters,
        start: startIdx + 1,
        end: endIdx,
        words,
        completed_ids: completedIds,
        last_batch_key: prog?.last_batch_key || null,
        last_accuracy: prog?.last_accuracy ?? null,
        completed_rounds: prog?.completed_rounds || 0,
      },
    });
  }

  const chapters = [];
  for (let idx = 1; idx <= totalChapters; idx++) {
    const startIdx = (idx - 1) * chapterSize;
    const endIdx = Math.min(totalWords, startIdx + chapterSize);
    const wordCount = Math.max(0, endIdx - startIdx);
    const key = `${vocabId}:${chapterSize}:${idx}`;
    const prog = userProgressMap[key];
    const completedCount = prog ? Math.min(wordCount, (prog.completed_ids || []).length) : 0;
    const isFinished = wordCount > 0 && completedCount >= wordCount;
    const inProgress = completedCount > 0 && completedCount < wordCount;
    chapters.push({
      chapter_index: idx,
      label: `第 ${idx} 章`,
      range_label: `${startIdx + 1}–${endIdx}`,
      word_count: wordCount,
      completed_count: completedCount,
      progress_pct: wordCount > 0 ? Math.round((completedCount / wordCount) * 100) : 0,
      last_accuracy: prog?.last_accuracy ?? null,
      completed_rounds: prog?.completed_rounds || 0,
      in_progress: inProgress,
      is_finished: isFinished,
      updated_at: prog?.updated_at || null,
    });
  }

  return NextResponse.json({
    success: true,
    data: {
      book,
      chapter_size: chapterSize,
      total_words: totalWords,
      total_chapters: totalChapters,
      chapters,
    },
  });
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
  const sp = req.nextUrl.searchParams;
  const vocabId = (sp.get("vocab") || "").trim();
  const chapterSize = clampChapterSize(Number(sp.get("size") || 30));
  const chapterIndex = Math.max(1, Math.floor(Number(sp.get("chapter") || 1)));
  if (!vocabId) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PARAMS", message: "缺少词库 ID" } },
      { status: 400 }
    );
  }

  const uid = String(user.id);
  const key = `${vocabId}:${chapterSize}:${chapterIndex}`;
  if (db.chapterProgress?.[uid]?.[key]) {
    delete db.chapterProgress[uid][key];
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}
