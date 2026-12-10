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
  return NextResponse.json({ success: true, data: user });
}
