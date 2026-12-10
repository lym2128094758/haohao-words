import { NextRequest, NextResponse } from "next/server";
import { extractToken, readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = readDb();
  const token = extractToken(req);
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    writeDb(db);
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set("auth_token", "", { path: "/", maxAge: 0, sameSite: "lax" });
  return res;
}
