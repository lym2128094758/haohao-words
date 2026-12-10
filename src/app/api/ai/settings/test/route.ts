import { NextRequest, NextResponse } from "next/server";
import { buildChatCompletionsUrl, getAuthUser, readDb, resolveAiConfig } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "仅管理员可测试大模型端点" } },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const saved = resolveAiConfig(db);
  const baseUrl = String(body?.baseUrl || saved.baseUrl || "").trim().replace(/\/+$/, "");
  const apiKey = String(body?.apiKey || saved.apiKey || "").trim();
  const model = String(body?.model || saved.model || "").trim();

  if (!baseUrl || !apiKey || !model) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "MISSING_CONFIG", message: "请先填写 Base URL、API Key 与模型名称" },
      },
      { status: 400 }
    );
  }

  const endpoint = buildChatCompletionsUrl(baseUrl);
  const startedAt = Date.now();

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model,
        max_tokens: 128,
        temperature: 0,
        messages: [{ role: "user", content: "只回复：OK" }],
      }),
    });

    const latencyMs = Date.now() - startedAt;
    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {}

    if (!res.ok) {
      const msg =
        parsed?.error?.message ||
        parsed?.message ||
        `端点返回 HTTP ${res.status}`;
      return NextResponse.json(
        {
          success: false,
          error: { code: `UPSTREAM_${res.status}`, message: `连通性测试失败：${msg}` },
        },
        { status: 400 }
      );
    }

    const reply = String(parsed?.choices?.[0]?.message?.content || "OK").trim().slice(0, 60);
    return NextResponse.json({
      success: true,
      data: {
        model: parsed?.model || model,
        latency_ms: latencyMs,
        reply,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: `连接端点失败：${err?.message || "请求超时或网络不可达"}`,
        },
      },
      { status: 400 }
    );
  }
}
