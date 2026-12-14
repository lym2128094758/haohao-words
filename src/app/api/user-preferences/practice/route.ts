import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

const VALID_EN_FONTS = new Set(["newsreader", "source-serif", "lora", "georgia", "system-sans"]);
const VALID_ZH_FONTS = new Set(["system-cn", "noto-sans-sc", "noto-serif-sc", "lxgw-wenkai"]);

const DEFAULT_PRACTICE_PREFS = {
  accent: "en-US" as const,
  rate: 0.92,
  autoPlayOnClick: false,
  autoPlayInPractice: true,
  defaultCount: 10,
  enFont: "newsreader",
  zhFont: "system-cn",
};

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) return NextResponse.json({ success: true, data: DEFAULT_PRACTICE_PREFS });
  const saved = db.practicePreferences?.[String(user.id)] || {};
  return NextResponse.json({ success: true, data: { ...DEFAULT_PRACTICE_PREFS, ...saved } });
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
  if (!db.practicePreferences) db.practicePreferences = {};
  const key = String(user.id);
  db.practicePreferences[key] = {
    ...DEFAULT_PRACTICE_PREFS,
    ...(db.practicePreferences[key] || {}),
    ...(body.accent === "en-US" || body.accent === "en-GB" ? { accent: body.accent } : {}),
    ...(typeof body.rate === "number" ? { rate: Math.max(0.6, Math.min(1.4, body.rate)) } : {}),
    ...(typeof body.autoPlayOnClick === "boolean" ? { autoPlayOnClick: body.autoPlayOnClick } : {}),
    ...(typeof body.autoPlayInPractice === "boolean"
      ? { autoPlayInPractice: body.autoPlayInPractice }
      : {}),
    ...(typeof body.defaultCount === "number" ? { defaultCount: body.defaultCount } : {}),
    ...(typeof body.enFont === "string" && VALID_EN_FONTS.has(body.enFont)
      ? { enFont: body.enFont }
      : {}),
    ...(typeof body.zhFont === "string" && VALID_ZH_FONTS.has(body.zhFont)
      ? { zhFont: body.zhFont }
      : {}),
  };
  writeDb(db);
  return NextResponse.json({ success: true, data: db.practicePreferences[key] });
}
