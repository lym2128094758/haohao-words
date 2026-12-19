import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const rawStart = (sp.get("start_date") || "").trim();
  const rawEnd = (sp.get("end_date") || "").trim();

  const toDay = (iso: string) =>
    new Date(Date.parse(iso) + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const nowBjtMs = Date.now() + 8 * 3600 * 1000;
  const todayStr = new Date(nowBjtMs).toISOString().slice(0, 10);

  let endDayStr = DATE_RE.test(rawEnd) ? rawEnd : todayStr;
  let startDayStr = DATE_RE.test(rawStart)
    ? rawStart
    : new Date(nowBjtMs - 89 * 86400 * 1000).toISOString().slice(0, 10);

  if (startDayStr > endDayStr) {
    [startDayStr, endDayStr] = [endDayStr, startDayStr];
  }

  // Cap range to 366 days cleanly
  const startUtc = Date.parse(`${startDayStr}T00:00:00Z`);
  const endUtc = Date.parse(`${endDayStr}T00:00:00Z`);
  const spanDays = Math.min(365, Math.max(0, Math.round((endUtc - startUtc) / 86400000)));

  const map = new Map<
    string,
    {
      date: string;
      minutes: number;
      events: number;
      practices: number;
      correct: number;
      wrong: number;
    }
  >();

  for (let i = 0; i <= spanDays; i++) {
    const d = new Date(startUtc + i * 86400000).toISOString().slice(0, 10);
    map.set(d, { date: d, minutes: 0, events: 0, practices: 0, correct: 0, wrong: 0 });
  }

  for (const s of db.studySegments) {
    if (s.user_id !== user.id) continue;
    const d = toDay(s.started_at);
    const cell = map.get(d);
    if (cell) {
      const sec = Math.max(
        0,
        Math.min(120, (Date.parse(s.ended_at) - Date.parse(s.started_at)) / 1000)
      );
      cell.minutes += sec / 60;
    }
  }
  for (const p of db.practiceSessions) {
    if (p.user_id !== user.id || !p.completed_at) continue;
    const d = toDay(p.completed_at);
    const cell = map.get(d);
    if (cell) {
      cell.practices += 1;
      cell.minutes += (p.duration_seconds || 0) / 60;
      cell.correct += p.correct_answers || 0;
      cell.wrong += p.wrong_answers || 0;
      cell.events += (p.correct_answers || 0) + (p.wrong_answers || 0);
    }
  }
  for (const e of db.studyEvents || []) {
    if (e.user_id !== user.id) continue;
    const d = toDay(e.ts);
    const cell = map.get(d);
    if (cell) cell.events += 1;
  }

  const days = Array.from(map.values()).map((c) => {
    const totalAns = c.correct + c.wrong;
    return {
      ...c,
      minutes: Math.round(c.minutes * 10) / 10,
      accuracy: totalAns > 0 ? Math.round((c.correct / totalAns) * 100) : null,
    };
  });

  const totalMinutes = Math.round(days.reduce((a, b) => a + b.minutes, 0) * 10) / 10;
  const totalPractices = days.reduce((a, b) => a + b.practices, 0);
  const totalCorrect = days.reduce((a, b) => a + b.correct, 0);
  const totalWrong = days.reduce((a, b) => a + b.wrong, 0);
  const totalAnswered = totalCorrect + totalWrong;
  const activeDays = days.filter((d) => d.minutes > 0 || d.practices > 0 || d.events > 0).length;

  return NextResponse.json({
    success: true,
    data: days,
    summary: {
      start_date: startDayStr,
      end_date: endDayStr,
      total_days: days.length,
      active_days: activeDays,
      total_minutes: totalMinutes,
      total_practices: totalPractices,
      total_answered: totalAnswered,
      total_correct: totalCorrect,
      total_wrong: totalWrong,
      avg_accuracy: totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null,
    },
  });
}
