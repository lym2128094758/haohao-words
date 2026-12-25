import { NextRequest, NextResponse } from "next/server";
import { getBookWords, getVocabularyBooks } from "@/lib/vocab-store";

function isCleanSentence(example?: string, exampleCn?: string): boolean {
  if (!example || !exampleCn) return false;
  const trimmed = example.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 5 || words.length > 26) return false;
  // Must look like an English sentence with ASCII letters
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  if (exampleCn.trim().length < 2) return false;
  return true;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const vocabId = (sp.get("vocab") || "ielts-high").trim();
  const mode = (sp.get("mode") || "chapter").trim(); // "chapter" | "random"
  const chapterIndex = Math.max(1, Number(sp.get("chapter") || 1));
  const chapterSize = Math.max(5, Math.min(30, Number(sp.get("chapterSize") || 12)));
  const limit = Math.max(5, Math.min(30, Number(sp.get("limit") || 12)));

  const books = getVocabularyBooks();
  const book = books.find((b) => b.id === vocabId) || books[0];
  if (!book) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "未找到词库" } },
      { status: 404 }
    );
  }

  const allWords = getBookWords(book.id);
  const sentenceWords = allWords.filter((w) => isCleanSentence(w.example, w.example_cn));
  const totalSentences = sentenceWords.length;
  const totalChapters = Math.max(1, Math.ceil(totalSentences / chapterSize));

  let selected = sentenceWords;
  if (mode === "random") {
    const copy = [...sentenceWords];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    selected = copy.slice(0, limit);
  } else {
    const clampedChapter = Math.min(chapterIndex, totalChapters);
    const start = (clampedChapter - 1) * chapterSize;
    selected = sentenceWords.slice(start, start + chapterSize);
  }

  return NextResponse.json({
    success: true,
    data: {
      vocab_id: book.id,
      book_name: book.name,
      total_sentences: totalSentences,
      total_chapters: totalChapters,
      chapter_index: Math.min(chapterIndex, totalChapters),
      chapter_size: chapterSize,
      items: selected.map((w) => ({
        id: w.id,
        word: w.word,
        phonetic: w.phonetic || "",
        pos: w.pos || "",
        meaning: w.meaning || "",
        example: (w.example || "").trim(),
        example_cn: (w.example_cn || "").trim(),
      })),
    },
  });
}
