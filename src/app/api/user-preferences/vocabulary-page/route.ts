import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

const DEFAULT_PREFS = {
  sort: "default",
  layout: "list",
  pageSize: 30,
  hideMeaning: false,
  gridCols: "auto",
  showLeftSidebar: true,
  showRightPanel: true,
};

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json({ success: true, data: DEFAULT_PREFS });
  }
  const saved = db.vocabPreferences?.[String(user.id)] || {};
  return NextResponse.json({
    success: true,
    data: { ...DEFAULT_PREFS, ...saved },
  });
}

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
  if (!db.vocabPreferences) db.vocabPreferences = {};
  const key = String(user.id);
  db.vocabPreferences[key] = {
    ...DEFAULT_PREFS,
    ...(db.vocabPreferences[key] || {}),
    ...(typeof body.sort === "string" ? { sort: body.sort } : {}),
    ...(typeof body.layout === "string" ? { layout: body.layout } : {}),
    ...(typeof body.pageSize === "number" ? { pageSize: body.pageSize } : {}),
    ...(typeof body.hideMeaning === "boolean" ? { hideMeaning: body.hideMeaning } : {}),
    ...(typeof body.gridCols === "string" ? { gridCols: body.gridCols } : {}),
    ...(typeof body.showLeftSidebar === "boolean" ? { showLeftSidebar: body.showLeftSidebar } : {}),
    ...(typeof body.showRightPanel === "boolean" ? { showRightPanel: body.showRightPanel } : {}),
  };
  writeDb(db);
  return NextResponse.json({ success: true, data: db.vocabPreferences[key] });
}
