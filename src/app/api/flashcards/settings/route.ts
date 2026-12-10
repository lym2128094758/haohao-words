import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { getUserFsrsSettings, normalizeUserFsrsSettings } from "@/lib/fsrs-scheduler";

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
    data: getUserFsrsSettings(db, user.id),
  });
}

export async function PUT(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "请求体不是有效 JSON" } },
      { status: 400 }
    );
  }

  const current = getUserFsrsSettings(db, user.id);
  const next = normalizeUserFsrsSettings({
    ...current,
    ...(body || {}),
  });

  if (!db.fsrsSettings) db.fsrsSettings = {};
  db.fsrsSettings[String(user.id)] = next;
  writeDb(db);

  return NextResponse.json({
    success: true,
    data: next,
  });
}
