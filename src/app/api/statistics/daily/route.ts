import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  const toDay = (iso: string) => new Date(Date.parse(iso) + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const map = new Map<string, { date: string; minutes: number; events: number; practices: number }>();

  const nowMs = Date.now() + 8 * 3600 * 1000;
  for (let i = 89; i >= 0; i--) {
    const d = new Date(nowMs - i * 86400 * 1000).toISOString().slice(0, 10);
    map.set(d, { date: d, minutes: 0, events: 0, practices: 0 });
  }

  for (const s of db.studySegments) {
    if (s.user_id !== user.id) continue;
    const d = toDay(s.started_at);
    const cell = map.get(d);
    if (cell) {
      const sec = Math.max(0, Math.min(120, (Date.parse(s.ended_at) - Date.parse(s.started_at)) / 1000));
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
      cell.events += p.correct_answers + p.wrong_answers;
    }
  }
  for (const e of db.studyEvents || []) {
    if (e.user_id !== user.id) continue;
    const d = toDay(e.ts);
    const cell = map.get(d);
    if (cell) cell.events += 1;
  }

  const days = Array.from(map.values()).map((c) => ({
    ...c,
    minutes: Math.round(c.minutes * 10) / 10,
  }));

  return NextResponse.json({ success: true, data: days });
}
