import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";
import { createBatchStorySseResponse } from "@/lib/drama-theater-engine";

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

  const list = (db.aiStories || []).filter((s) => s.user_id === user.id);
  return NextResponse.json({
    success: true,
    data: list,
  });
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  const words = Array.isArray(body?.words) ? body.words : [];
  const genre = typeof body?.genre === "string" ? body.genre : "palace_drama";

  const quota = checkAiQuota(user, true);
  if (!quota.allowed) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: quota.message } },
      { status: 429 }
    );
  }

  return createBatchStorySseResponse({
    userId: user.id,
    words,
    genre,
  });
}

export async function DELETE(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json(
      { success: false, error: { code: "MISSING_ID", message: "缺少剧集 ID" } },
      { status: 400 }
    );
  }

  if (db.aiStories) {
    db.aiStories = db.aiStories.filter((s) => !(s.id === id && s.user_id === user.id));
    writeDb(db);
  }

  return NextResponse.json({ success: true });
}
