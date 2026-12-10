import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json().catch(() => ({}));
    const db = readDb();
    db.clientErrors.push({ ts: new Date().toISOString(), payload });
    if (db.clientErrors.length > 200) db.clientErrors = db.clientErrors.slice(-200);
    writeDb(db);
  } catch {}
  return NextResponse.json({ success: true });
}
