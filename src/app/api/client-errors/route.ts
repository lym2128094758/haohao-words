import { NextRequest, NextResponse } from "next/server";

const MAX_PAYLOAD_BYTES = 4096;
const MAX_RING_ENTRIES = 200;
const MAX_PER_IP_PER_MINUTE = 30;

declare global {
  // eslint-disable-next-line no-var
  var __haohaoClientErrors: { ts: string; payload: unknown }[] | undefined;
  // eslint-disable-next-line no-var
  var __haohaoClientErrorIpLog: Map<string, number[]> | undefined;
}

function getClientErrorRing(): { ts: string; payload: unknown }[] {
  if (!globalThis.__haohaoClientErrors) {
    globalThis.__haohaoClientErrors = [];
  }
  return globalThis.__haohaoClientErrors;
}

function getIpLog(): Map<string, number[]> {
  if (!globalThis.__haohaoClientErrorIpLog) {
    globalThis.__haohaoClientErrorIpLog = new Map();
  }
  return globalThis.__haohaoClientErrorIpLog;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "local";
    const now = Date.now();
    const ipMap = getIpLog();
    const recent = (ipMap.get(ip) || []).filter((t) => now - t < 60_000);
    if (recent.length >= MAX_PER_IP_PER_MINUTE) {
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED" } }, { status: 429 });
    }
    recent.push(now);
    ipMap.set(ip, recent);

    const raw = await req.text();
    if (raw.length > MAX_PAYLOAD_BYTES) {
      return NextResponse.json({ success: false, error: { code: "PAYLOAD_TOO_LARGE" } }, { status: 413 });
    }

    let payload: unknown = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      payload = { raw: raw.slice(0, 500) };
    }

    const ring = getClientErrorRing();
    ring.push({ ts: new Date().toISOString(), payload });
    if (ring.length > MAX_RING_ENTRIES) {
      ring.splice(0, ring.length - MAX_RING_ENTRIES);
    }
  } catch {}
  return NextResponse.json({ success: true });
}
