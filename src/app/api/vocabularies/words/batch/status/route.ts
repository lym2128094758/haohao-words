import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function PUT(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const wordIds = Array.isArray(body.wordIds) ? body.wordIds.map(Number).filter(Boolean) : [];
  const status = body.status;
  if (!["unlearned", "learning", "mastered"].includes(status) || !wordIds.length) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PARAMS", message: "参数无效" } },
      { status: 400 }
    );
  }
  const key = String(user.id);
  if (!db.wordStatuses[key]) db.wordStatuses[key] = {};
  for (const wid of wordIds) {
    db.wordStatuses[key][wid] = status;
  }
  if (!db.studyEvents) db.studyEvents = [];
  db.studyEvents.push({
    event_id: `batch_${Date.now()}`,
    user_id: user.id,
    word_id: wordIds[0],
    activity_type: `batch_${status}_${wordIds.length}`,
    ts: new Date().toISOString(),
  });
  writeDb(db);
  return NextResponse.json({ success: true, data: { updated: wordIds.length, status } });
}
