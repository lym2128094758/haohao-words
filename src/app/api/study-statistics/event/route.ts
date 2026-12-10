import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) return NextResponse.json({ success: true });
  const body = await req.json().catch(() => ({}));
  if (!db.studyEvents) db.studyEvents = [];
  db.studyEvents.push({
    event_id: String(body.event_id || Date.now()),
    user_id: user.id,
    word_id: Number(body.word_id || 0),
    activity_type: String(body.activity_type || "study"),
    ts: new Date().toISOString(),
  });
  if (db.studyEvents.length > 3000) db.studyEvents = db.studyEvents.slice(-3000);
  writeDb(db);
  return NextResponse.json({ success: true });
}
