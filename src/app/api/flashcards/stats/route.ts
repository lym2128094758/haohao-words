import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { computeFsrsStats } from "@/lib/fsrs-scheduler";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  return NextResponse.json({
    success: true,
    data: computeFsrsStats(db, user.id),
  });
}
