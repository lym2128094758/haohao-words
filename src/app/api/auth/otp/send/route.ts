import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSmtpConfig, sendOtpEmail } from "@/lib/mailer";

declare global {
  // eslint-disable-next-line no-var
  var __haohaoOtpHourlyLog: Map<string, number[]> | undefined;
  // eslint-disable-next-line no-var
  var __haohaoOtpIpHourlyLog: Map<string, number[]> | undefined;
}

function getHourlyStore(): Map<string, number[]> {
  if (!globalThis.__haohaoOtpHourlyLog) {
    globalThis.__haohaoOtpHourlyLog = new Map();
  }
  return globalThis.__haohaoOtpHourlyLog;
}

function getIpHourlyStore(): Map<string, number[]> {
  if (!globalThis.__haohaoOtpIpHourlyLog) {
    globalThis.__haohaoOtpIpHourlyLog = new Map();
  }
  return globalThis.__haohaoOtpIpHourlyLog;
}

function extractClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local";
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const channel: "phone" | "email" = body.channel === "email" || body.email ? "email" : "phone";

  if (channel !== "email") {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "EMAIL_ONLY",
          message: "当前已启用真实邮箱验证码登录，请使用邮箱接收验证码",
        },
      },
      { status: 400 }
    );
  }

  const account = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account) || account.length > 200) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_EMAIL", message: "请输入正确的邮箱地址" } },
      { status: 400 }
    );
  }

  const smtp = getSmtpConfig();
  if (!smtp.configured) {
    return NextResponse.json(
      { success: false, error: { code: "SMTP_NOT_CONFIGURED", message: "邮件发送服务未配置" } },
      { status: 503 }
    );
  }

  const now = Date.now();
  const db = readDb();
  const existing = db.otps[account];
  if (existing?.sentAt && now - existing.sentAt < 60_000) {
    const waitSec = Math.ceil((60_000 - (now - existing.sentAt)) / 1000);
    return NextResponse.json(
      {
        success: false,
        error: { code: "OTP_COOLDOWN", message: `发送过于频繁，请 ${waitSec} 秒后再试` },
      },
      { status: 429 }
    );
  }

  const clientIp = extractClientIp(req);
  const ipStore = getIpHourlyStore();
  const ipRecent = (ipStore.get(clientIp) || []).filter((t) => now - t < 3600_000);
  if (ipRecent.length >= 20) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "OTP_IP_LIMIT", message: "当前网络请求验证码过于频繁，请稍后再试" },
      },
      { status: 429 }
    );
  }

  const hourlyStore = getHourlyStore();
  const recent = (hourlyStore.get(account) || []).filter((t) => now - t < 3600_000);
  if (recent.length >= 8) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "OTP_HOURLY_LIMIT", message: "该邮箱本小时验证码请求次数过多，请稍后再试" },
      },
      { status: 429 }
    );
  }

  const code = String(crypto.randomInt(100000, 1000000));

  try {
    await sendOtpEmail(account, code);
  } catch (err: any) {
    console.error("Failed to send OTP email:", err?.code || "", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "EMAIL_SEND_FAILED",
          message: "验证码邮件发送失败，请检查邮箱地址是否正确或稍后再试",
        },
      },
      { status: 502 }
    );
  }

  recent.push(now);
  hourlyStore.set(account, recent);
  ipRecent.push(now);
  ipStore.set(clientIp, ipRecent);

  db.otps[account] = {
    code,
    channel: "email",
    sentAt: now,
    attempts: 0,
    expiresAt: now + 10 * 60 * 1000,
  };
  writeDb(db);

  return NextResponse.json({
    success: true,
    data: {
      channel: "email",
      account,
      delivered: true,
      cooldown_seconds: 60,
    },
  });
}
