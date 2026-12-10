import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb, resolveAiConfig, writeDb } from "@/lib/db";

function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "****";
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

export async function GET(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  const cfg = resolveAiConfig(db);
  const isAdmin = user.role === "admin";
  return NextResponse.json({
    success: true,
    data: {
      isAdmin,
      baseUrl: isAdmin ? cfg.baseUrl : "",
      model: cfg.model || "deepseek-chat",
      hasApiKey: Boolean(cfg.apiKey),
      maskedApiKey: isAdmin ? maskKey(cfg.apiKey) : "",
      source: isAdmin ? cfg.source : cfg.apiKey ? "server" : "none",
      cachedCount: Object.keys(db.aiCache || {}).length,
    },
  });
}

export async function PUT(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "AUTH_REQUIRED", message: "需要认证令牌" } },
      { status: 401 }
    );
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "仅管理员可修改全局大模型配置" } },
      { status: 403 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const prev = db.aiConfig || { baseUrl: "", apiKey: "", model: "gpt-4o-mini" };
  const nextBaseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim().replace(/\/+$/, "") : prev.baseUrl;
  const nextModel = typeof body.model === "string" && body.model.trim() ? body.model.trim() : prev.model;
  let nextKey = prev.apiKey;
  if (body.clearKey === true) {
    nextKey = "";
  } else if (typeof body.apiKey === "string" && body.apiKey.trim()) {
    nextKey = body.apiKey.trim();
  }
  db.aiConfig = { baseUrl: nextBaseUrl, apiKey: nextKey, model: nextModel };
  writeDb(db);
  return NextResponse.json({
    success: true,
    data: {
      baseUrl: db.aiConfig.baseUrl,
      model: db.aiConfig.model,
      hasApiKey: Boolean(db.aiConfig.apiKey),
      maskedApiKey: maskKey(db.aiConfig.apiKey),
    },
  });
}
