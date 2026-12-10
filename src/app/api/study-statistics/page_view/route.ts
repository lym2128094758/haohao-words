import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const db = readDb();
    db.pageViews.push({
      id: String(body.id || Date.now()),
      account: body.account,
      feature: body.feature,
      metric: body.metric,
      source: body.source,
      book: body.book,
      ts: new Date().toISOString(),
    });
    if (db.pageViews.length > 500) db.pageViews = db.pageViews.slice(-500);
    writeDb(db);
  } catch {}
  return NextResponse.json({ success: true });
}
