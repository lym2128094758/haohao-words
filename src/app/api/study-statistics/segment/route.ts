import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) return NextResponse.json({ success: true });
  const body = await req.json().catch(() => ({}));
  if (body.started_at && body.ended_at) {
    db.studySegments.push({
      segment_id: String(body.segment_id || Date.now()),
      session_id: String(body.session_id || "default"),
      user_id: user.id,
      started_at: String(body.started_at),
      ended_at: String(body.ended_at),
    });
    if (db.studySegments.length > 2000) db.studySegments = db.studySegments.slice(-2000);
    writeDb(db);
  }
  return NextResponse.json({ success: true });
}
