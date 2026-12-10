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
  if (user.role !== "admin") {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "仅管理员可访问系统统计" } },
      { status: 403 }
    );
  }
  return NextResponse.json({
    success: true,
    data: {
      total_users: db.users.length,
      practice_sessions: db.practiceSessions.length,
      users: db.users.map((u) => ({
        id: u.id,
        phone: u.phone,
        email: u.email,
        status: u.status,
        created_at: u.created_at,
      })),
    },
  });
}
