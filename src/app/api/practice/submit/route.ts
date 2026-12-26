import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getWordById } from "@/lib/vocab-store";
import { advanceErrorPracticeDraft } from "@/lib/dictation-grader";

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
  const wordId = Number(body.word_id);
  const isCorrect = Boolean(body.is_correct);
  const practiceType = String(body.question_type || "dictation");
  const vocabId = typeof body.vocabulary_id === "string" ? body.vocabulary_id.trim() : "";
  const chapterIndex =
    body.chapter_index !== undefined && body.chapter_index !== null
      ? Math.max(1, Math.floor(Number(body.chapter_index)))
      : null;
  const chapterSize =
    body.chapter_size !== undefined && body.chapter_size !== null
      ? Math.max(10, Math.floor(Number(body.chapter_size)))
      : 30;
  const batchKey = typeof body.batch_key === "string" ? body.batch_key.trim() : "";
  const isErrorDraft = Boolean(body.is_error_draft);
  const rawUserAnswer = typeof body.user_answer === "string" ? body.user_answer.trim() : "";
  const cleanTypo =
    !isCorrect &&
    (practiceType === "dictation" || practiceType === "spelling") &&
    rawUserAnswer &&
    rawUserAnswer !== "（未作答）" &&
    rawUserAnswer !== "（跳过）" &&
    /^[a-zA-Z\s\-'.]{1,48}$/.test(rawUserAnswer)
      ? rawUserAnswer
      : "";

  let dirty = false;

  // 1) Auto-record wrong public words into wrongWords
  if (!isCorrect && wordId) {
    const wordObj = getWordById(wordId);
    if (wordObj) {
      const existing = db.wrongWords.find((w) => w.user_id === user.id && w.word_id === wordId);
      if (existing) {
        existing.wrong_count += 1;
        existing.practice_type = practiceType;
        existing.last_wrong_at = new Date().toISOString();
        if (cleanTypo && cleanTypo.toLowerCase() !== wordObj.word.toLowerCase()) {
          const prev = Array.isArray(existing.recent_typos) ? existing.recent_typos : [];
          existing.recent_typos = [cleanTypo, ...prev.filter((t) => t !== cleanTypo)].slice(0, 5);
        }
      } else {
        db.wrongWords.push({
          id: `ww_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
          user_id: user.id,
          word_id: wordId,
          vocabulary_id: wordObj.vocabulary_id,
          word: wordObj.word,
          phonetic: wordObj.phonetic,
          meaning: wordObj.meaning,
          practice_type: practiceType,
          wrong_count: 1,
          last_wrong_at: new Date().toISOString(),
          ...(cleanTypo && cleanTypo.toLowerCase() !== wordObj.word.toLowerCase()
            ? { recent_typos: [cleanTypo] }
            : {}),
        });
      }
      dirty = true;
    }
  }

  // 2) Update chapter sequential resume progress if practicing a book chapter
  if (vocabId && chapterIndex && wordId > 0) {
    const uid = String(user.id);
    if (!db.chapterProgress) db.chapterProgress = {};
    if (!db.chapterProgress[uid]) db.chapterProgress[uid] = {};
    const key = `${vocabId}:${chapterSize}:${chapterIndex}`;
    const prev = db.chapterProgress[uid][key] || {
      vocabulary_id: vocabId,
      chapter_index: chapterIndex,
      chapter_size: chapterSize,
      completed_ids: [],
      correct_ids: [],
      wrong_ids: [],
      last_batch_key: batchKey || `batch_${Date.now()}`,
      last_accuracy: 0,
      completed_rounds: 0,
      updated_at: new Date().toISOString(),
    };

    const completedSet = new Set(prev.completed_ids);
    const correctSet = new Set(prev.correct_ids);
    const wrongSet = new Set(prev.wrong_ids);

    completedSet.add(wordId);
    if (isCorrect) {
      correctSet.add(wordId);
      wrongSet.delete(wordId);
    } else {
      wrongSet.add(wordId);
      correctSet.delete(wordId);
    }

    const totalDone = Math.max(1, completedSet.size);
    prev.completed_ids = Array.from(completedSet);
    prev.correct_ids = Array.from(correctSet);
    prev.wrong_ids = Array.from(wrongSet);
    if (batchKey) prev.last_batch_key = batchKey;
    prev.last_accuracy = Math.round((correctSet.size / totalDone) * 100);
    prev.updated_at = new Date().toISOString();

    db.chapterProgress[uid][key] = prev;
    dirty = true;
  }

  // 3) Advance wrong-word practice draft monotonically when practicing a draft
  if (isErrorDraft && wordId) {
    const uid = String(user.id);
    const draft = db.errorPracticeDrafts?.[uid];
    if (draft && draft.status === "active") {
      const next = advanceErrorPracticeDraft(draft, wordId);
      db.errorPracticeDrafts![uid] = {
        ...draft,
        current_index: next.current_index,
        progress_num: next.progress_num,
        status: next.status,
        updated_at: next.updated_at,
      };
      dirty = true;
    }
  }

  if (dirty) {
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}
