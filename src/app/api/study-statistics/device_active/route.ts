import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, writeDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const db = readDb();
    const user = getAuthUser(req, db);
    if (user) {
      db.devices.push({
        device_id: String(body.device_id || "unknown"),
        user_id: user.id,
        device_type: String(body.device_type || "desktop"),
        occurred_at: Number(body.occurred_at || Date.now()),
      });
      if (db.devices.length > 500) db.devices = db.devices.slice(-500);
      writeDb(db);
    }
  } catch {}
  return NextResponse.json({ success: true });
}
