import { NextResponse } from "next/server";
import { getStorageEngineStatus, readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  // Ensure DB is initialized / migrated cleanly on first check
  readDb();
  const storage = getStorageEngineStatus();
  return NextResponse.json({
    success: true,
    data: {
      buildId: "20261227-sqlite-wal",
      storage,
    },
  });
}
