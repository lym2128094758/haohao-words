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
  const seed = String(body.seed || "");
  if (!/^na1\.[a-f0-9]{32}$/.test(seed)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_SEED", message: "无效的头像种子" } },
      { status: 400 }
    );
  }
  user.avatar_url = seed;
  writeDb(db);
  return NextResponse.json({ success: true, data: { avatar_url: seed } });
}
