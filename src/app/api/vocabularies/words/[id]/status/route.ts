import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const wordId = Number(id);
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const status = body.status;
  if (!["unlearned", "learning", "mastered"].includes(status)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_STATUS", message: "无效的学习状态" } },
      { status: 400 }
    );
  }

  const key = String(user.id);
  if (!db.wordStatuses[key]) db.wordStatuses[key] = {};
  db.wordStatuses[key][wordId] = status;
  writeDb(db);

  return NextResponse.json({ success: true, data: { word_id: wordId, status } });
}
