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
  const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
  ids.forEach((id, idx) => {
    const v = db.personalVocabs.find((item) => item.id === id && item.user_id === user.id);
    if (v) v.sort_order = idx;
  });
  writeDb(db);
  return NextResponse.json({ success: true });
}
