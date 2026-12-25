import { NextRequest, NextResponse } from "next/server";
import { extractToken, readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = readDb();
  const token = extractToken(req);
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    writeDb(db);
  }
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:";
  const res = NextResponse.json({ success: true });
  res.cookies.set("auth_token", "", {
    httpOnly: true,
    secure: isHttps,
    path: "/",
    maxAge: 0,
    sameSite: "lax",
  });
  return res;
}
