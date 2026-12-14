import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { findRootFamilyWords } from "@/lib/etymology-morphemes";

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

  const sp = req.nextUrl.searchParams;
  const part = String(sp.get("part") || "").trim();
  const exclude = String(sp.get("exclude") || "").trim();
  const limit = Math.min(20, Math.max(4, Number(sp.get("limit") || 12)));

  if (!part) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_PART", message: "请提供词根或词缀" } },
      { status: 400 }
    );
  }

  const result = findRootFamilyWords(part, exclude, limit);
  return NextResponse.json({
    success: true,
    data: result,
  });
}
