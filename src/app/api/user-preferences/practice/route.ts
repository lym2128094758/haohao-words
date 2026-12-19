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
  // 爱听写-grade dictation preferences
  playSpeed: 1.0,
  playInterval: 2,
  repetitions: 2,
  ignoreCase: true,
  autoSubmit: false,
  continuousMode: false,
  ieltsNumberMode: false,
  acceptUkUs: true,
  soundEffects: true,
  chapterSize: 30,
  lastCollectVocabId: "",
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
    ...(typeof body.rate === "number" ? { rate: Math.max(0.6, Math.min(1.5, body.rate)) } : {}),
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
    ...(typeof body.playSpeed === "number"
      ? { playSpeed: Math.max(0.75, Math.min(1.5, body.playSpeed)) }
      : {}),
    ...(typeof body.playInterval === "number"
      ? { playInterval: Math.max(1, Math.min(8, Math.round(body.playInterval))) }
      : {}),
    ...(typeof body.repetitions === "number"
      ? { repetitions: [0, 1, 2, 3, 5].includes(body.repetitions) ? body.repetitions : 2 }
      : {}),
    ...(typeof body.ignoreCase === "boolean" ? { ignoreCase: body.ignoreCase } : {}),
    ...(typeof body.autoSubmit === "boolean" ? { autoSubmit: body.autoSubmit } : {}),
    ...(typeof body.continuousMode === "boolean" ? { continuousMode: body.continuousMode } : {}),
    ...(typeof body.ieltsNumberMode === "boolean"
      ? { ieltsNumberMode: body.ieltsNumberMode }
      : {}),
    ...(typeof body.acceptUkUs === "boolean" ? { acceptUkUs: body.acceptUkUs } : {}),
    ...(typeof body.soundEffects === "boolean" ? { soundEffects: body.soundEffects } : {}),
    ...(typeof body.chapterSize === "number" && [20, 25, 30, 50].includes(body.chapterSize)
      ? { chapterSize: body.chapterSize }
      : {}),
    ...(typeof body.lastCollectVocabId === "string"
      ? { lastCollectVocabId: body.lastCollectVocabId }
      : {}),
  };
  writeDb(db);
  return NextResponse.json({ success: true, data: db.practicePreferences[key] });
}
