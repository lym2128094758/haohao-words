import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TTS_CACHE_DIR = path.join(process.cwd(), "data", "tts-cache");
const MAX_TEXT_LENGTH = 420;
const MAX_CACHE_FILES = 2500;
const MAX_UNCACHED_PER_MIN_IP = 60;

const VOICE_MAP: Record<string, string> = {
  "en-GB": "en-GB-SoniaNeural",
  "en-US": "en-US-JennyNeural",
  "zh-CN": "zh-CN-XiaoxiaoNeural",
};

declare global {
  // eslint-disable-next-line no-var
  var __haohaoTtsInFlight: Map<string, Promise<Buffer>> | undefined;
  // eslint-disable-next-line no-var
  var __haohaoTtsIpLog: Map<string, number[]> | undefined;
  // eslint-disable-next-line no-var
  var __haohaoTtsWriteCount: number | undefined;
}

function getInFlight(): Map<string, Promise<Buffer>> {
  if (!globalThis.__haohaoTtsInFlight) {
    globalThis.__haohaoTtsInFlight = new Map();
  }
  return globalThis.__haohaoTtsInFlight;
}

function getIpLog(): Map<string, number[]> {
  if (!globalThis.__haohaoTtsIpLog) {
    globalThis.__haohaoTtsIpLog = new Map();
  }
  return globalThis.__haohaoTtsIpLog;
}

function sanitizeText(raw: string): string {
  return raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function maybePruneCache(): void {
  const count = (globalThis.__haohaoTtsWriteCount || 0) + 1;
  globalThis.__haohaoTtsWriteCount = count;
  if (count % 100 !== 0) return;

  try {
    const names = fs.readdirSync(TTS_CACHE_DIR).filter((n) => n.endsWith(".mp3"));
    if (names.length <= MAX_CACHE_FILES) return;
    const stats = names
      .map((n) => {
        const full = path.join(TTS_CACHE_DIR, n);
        try {
          return { full, mtime: fs.statSync(full).mtimeMs };
        } catch {
          return { full, mtime: 0 };
        }
      })
      .sort((a, b) => a.mtime - b.mtime);

    const toDelete = stats.slice(0, stats.length - Math.floor(MAX_CACHE_FILES * 0.85));
    for (const item of toDelete) {
      try {
        fs.unlinkSync(item.full);
      } catch {}
    }
  } catch {}
}

async function synthesizeMp3(text: string, voice: string): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  return await new Promise<Buffer>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("TTS synthesis timed out"));
    }, 12_000);

    try {
      const { audioStream } = tts.toStream(text);
      const chunks: Buffer[] = [];
      audioStream.on("data", (chunk: Uint8Array | Buffer) => {
        chunks.push(Buffer.from(chunk));
      });
      audioStream.on("end", () => {
        clearTimeout(timer);
        const buf = Buffer.concat(chunks);
        if (buf.length < 128) {
          reject(new Error("Empty audio buffer from neural TTS"));
          return;
        }
        resolve(buf);
      });
      audioStream.on("error", (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      });
    } catch (err) {
      clearTimeout(timer);
      reject(err);
    }
  });
}

export async function GET(req: NextRequest) {
  const rawText = req.nextUrl.searchParams.get("text") || "";
  const accentParam = req.nextUrl.searchParams.get("accent") || "en-GB";
  const accent =
    accentParam === "en-US" ? "en-US" : accentParam === "zh-CN" ? "zh-CN" : "en-GB";
  const voice = VOICE_MAP[accent];

  const text = sanitizeText(rawText);
  if (!text || text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_TEXT",
          message: `朗读文本长度需在 1–${MAX_TEXT_LENGTH} 字符之间`,
        },
      },
      { status: 400 }
    );
  }

  const hash = crypto.createHash("sha1").update(`${voice}|${text}`).digest("hex");
  const cachePath = path.join(TTS_CACHE_DIR, `${hash}.mp3`);

  // 1. Instant disk cache hit (<5ms)
  if (fs.existsSync(cachePath)) {
    try {
      const cached = fs.readFileSync(cachePath);
      if (cached.length >= 128) {
        return new NextResponse(new Uint8Array(cached), {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "Content-Length": String(cached.length),
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-TTS-Cache": "HIT",
            "X-TTS-Voice": voice,
          },
        });
      }
    } catch {}
  }

  // 2. Per-IP rate limit only on uncached synthesis requests
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const now = Date.now();
  const ipLog = getIpLog();
  const recent = (ipLog.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= MAX_UNCACHED_PER_MIN_IP) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: "语音合成请求过于频繁，请稍后再试" } },
      { status: 429 }
    );
  }
  recent.push(now);
  ipLog.set(ip, recent);

  // 3. Deduplicate concurrent synthesis for identical text+voice
  const inFlight = getInFlight();
  let job = inFlight.get(hash);
  if (!job) {
    job = synthesizeMp3(text, voice).finally(() => {
      inFlight.delete(hash);
    });
    inFlight.set(hash, job);
  }

  try {
    const audioBuf = await job;
    try {
      if (!fs.existsSync(TTS_CACHE_DIR)) {
        fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
      }
      const tmp = `${cachePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, audioBuf);
      fs.renameSync(tmp, cachePath);
      maybePruneCache();
    } catch {}

    return new NextResponse(new Uint8Array(audioBuf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audioBuf.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-TTS-Cache": "MISS",
        "X-TTS-Voice": voice,
      },
    });
  } catch (err: any) {
    console.error("Neural TTS failed:", err?.message || err);
    return NextResponse.json(
      { success: false, error: { code: "TTS_UNAVAILABLE", message: "神经网络语音暂不可用" } },
      { status: 502 }
    );
  }
}
