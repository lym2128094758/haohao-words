import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { buildDiagnosisFromEntries } from "@/lib/spelling-pathology";
import { getWordById } from "@/lib/vocab-store";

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

  const now = Date.now();
  const byWordLower = new Map<
    string,
    {
      word_id: number;
      word: string;
      phonetic: string;
      meaning: string;
      vocabulary_id: string;
      wrong_count: number;
      fsrs_lapses: number;
      overdue_hours: number;
      last_wrong_at: string;
      recent_typos: string[];
    }
  >();

  // 1. Pull all wrong words from dictation / practice
  for (const ww of db.wrongWords) {
    if (ww.user_id !== user.id) continue;
    const lw = ww.word.trim().toLowerCase();
    const existing = byWordLower.get(lw);
    if (!existing) {
      byWordLower.set(lw, {
        word_id: ww.word_id,
        word: ww.word,
        phonetic: ww.phonetic || "",
        meaning: ww.meaning || "",
        vocabulary_id: ww.vocabulary_id || "",
        wrong_count: ww.wrong_count || 1,
        fsrs_lapses: 0,
        overdue_hours: 0,
        last_wrong_at: ww.last_wrong_at || new Date().toISOString(),
        recent_typos: Array.isArray(ww.recent_typos) ? [...ww.recent_typos] : [],
      });
    } else {
      existing.wrong_count += ww.wrong_count || 1;
      if (Date.parse(ww.last_wrong_at) > Date.parse(existing.last_wrong_at)) {
        existing.last_wrong_at = ww.last_wrong_at;
      }
      if (Array.isArray(ww.recent_typos)) {
        for (const t of ww.recent_typos) {
          if (!existing.recent_typos.includes(t)) existing.recent_typos.push(t);
        }
        existing.recent_typos = existing.recent_typos.slice(0, 5);
      }
    }
  }

  // 2. Merge FSRS cards with lapses >= 1 or overdue cards that are at risk of forgetting
  for (const st of Object.values(db.fsrsCardStates || {})) {
    if (st.user_id !== user.id) continue;
    const lapses = st.card?.lapses || 0;
    const dueMs = Date.parse(st.card?.due || "");
    const overdueHours = Number.isFinite(dueMs) && dueMs < now ? (now - dueMs) / 3600_000 : 0;
    if (lapses <= 0 && overdueHours < 12) continue;

    const lw = st.word.trim().toLowerCase();
    const existing = byWordLower.get(lw);
    if (existing) {
      existing.fsrs_lapses = Math.max(existing.fsrs_lapses, lapses);
      existing.overdue_hours = Math.max(existing.overdue_hours, overdueHours);
    } else if (lapses >= 1) {
      const catalogWord = st.word_id ? getWordById(st.word_id) : undefined;
      byWordLower.set(lw, {
        word_id: st.word_id || 960000,
        word: st.word,
        phonetic: catalogWord?.phonetic || "",
        meaning: catalogWord?.meaning || "",
        vocabulary_id: st.vocabulary_id || "",
        wrong_count: lapses,
        fsrs_lapses: lapses,
        overdue_hours: overdueHours,
        last_wrong_at: st.updated_at || new Date().toISOString(),
        recent_typos: [],
      });
    }
  }

  const diagnosis = buildDiagnosisFromEntries(Array.from(byWordLower.values()));
  return NextResponse.json({
    success: true,
    data: diagnosis,
  });
}
