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
      { success: false, error: { code: "FORBIDDEN", message: "仅管理员可查看错误日志" } },
      { status: 403 }
    );
  }
  const memErrors = Array.isArray(globalThis.__haohaoClientErrors)
    ? globalThis.__haohaoClientErrors
    : [];
  const merged = [...db.clientErrors, ...memErrors].slice(-50).reverse();
  return NextResponse.json({
    success: true,
    data: {
      errors: merged,
      page_views_count: db.pageViews.length,
      devices_count: db.devices.length,
      study_segments_count: db.studySegments.length,
      recent_page_views: [...db.pageViews].reverse().slice(0, 20),
    },
  });
}
