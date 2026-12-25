import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateAvatarSeed, readDb, writeDb } from "@/lib/db";

function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const channel: "phone" | "email" = body.channel === "email" || body.email ? "email" : "phone";

  if (channel !== "email") {
    return NextResponse.json(
      { success: false, error: { code: "EMAIL_ONLY", message: "请使用邮箱验证码登录" } },
      { status: 400 }
    );
  }

  const account = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account)) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_EMAIL", message: "邮箱格式不正确" } },
      { status: 400 }
    );
  }

  const db = readDb();
  const pending = db.otps[account];
  if (!pending || pending.expiresAt < Date.now()) {
    delete db.otps[account];
    writeDb(db);
    return NextResponse.json(
      { success: false, error: { code: "OTP_EXPIRED", message: "验证码已过期，请重新获取" } },
      { status: 400 }
    );
  }

  if (pending.code !== code) {
    pending.attempts = (pending.attempts || 0) + 1;
    if (pending.attempts >= 5) {
      delete db.otps[account];
      writeDb(db);
      return NextResponse.json(
        {
          success: false,
          error: { code: "OTP_LOCKED", message: "验证码错误次数过多，已失效，请重新发送" },
        },
        { status: 400 }
      );
    }
    writeDb(db);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "OTP_INVALID",
          message: `验证码不正确（还可重试 ${5 - pending.attempts} 次）`,
        },
      },
      { status: 400 }
    );
  }

  delete db.otps[account];

  const shouldBeAdmin = isAdminEmail(account);
  let user = db.users.find((u) => (u.email || "").toLowerCase() === account);
  if (!user) {
    const now = new Date().toISOString();
    user = {
      id: db.nextUserId++,
      phone: null,
      email: account,
      status: "active",
      role: shouldBeAdmin ? "admin" : "user",
      avatar_url: generateAvatarSeed(),
      created_at: now,
    };
    db.users.push(user);
  } else if (shouldBeAdmin && user.role !== "admin") {
    user.role = "admin";
  }

  const token = `hhw_${crypto.randomBytes(24).toString("hex")}`;
  db.sessions[token] = user.id;
  writeDb(db);

  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:";
  const res = NextResponse.json({
    success: true,
    data: { user },
  });
  res.cookies.set("auth_token", token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
