import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildChatCompletionsUrl, getAuthUser, readDb, resolveAiConfig } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SENTENCES_PER_BATCH = 30;
const MAX_SENTENCE_CHARS = 480;

declare global {
  // eslint-disable-next-line no-var
  var __haohaoSentZhCache: Map<string, string> | undefined;
}

function getZhCache(): Map<string, string> {
  if (!globalThis.__haohaoSentZhCache) {
    globalThis.__haohaoSentZhCache = new Map();
  }
  return globalThis.__haohaoSentZhCache;
}

function hashSentence(s: string): string {
  return crypto
    .createHash("sha1")
    .update(s.trim().toLowerCase().replace(/\s+/g, " "))
    .digest("hex");
}

function extractStringArray(raw: string): string[] {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed.map((x) => String(x ?? "").trim());
    if (Array.isArray(parsed?.translations)) {
      return parsed.translations.map((x: unknown) => String(x ?? "").trim());
    }
  } catch {}
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start >= 0 && end > start) {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    if (Array.isArray(parsed)) return parsed.map((x) => String(x ?? "").trim());
  }
  throw new Error("无法解析翻译结果");
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "AUTH_REQUIRED", message: "请先登录后再使用 AI 一键补齐逐句中文翻译" },
      },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const rawList = Array.isArray(body?.sentences) ? body.sentences : [];
  const sentences: string[] = rawList
    .map((s: unknown) => String(s || "").replace(/\s+/g, " ").trim().slice(0, MAX_SENTENCE_CHARS))
    .filter((s: string) => s.length >= 3)
    .slice(0, MAX_SENTENCES_PER_BATCH);

  if (!sentences.length) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "EMPTY_SENTENCES", message: "未检测到需要翻译的有效英文句子" },
      },
      { status: 400 }
    );
  }

  const cache = getZhCache();
  const results: string[] = new Array(sentences.length).fill("");
  const missingIndices: number[] = [];

  sentences.forEach((s, i) => {
    const hit = cache.get(hashSentence(s));
    if (hit) {
      results[i] = hit;
    } else {
      missingIndices.push(i);
    }
  });

  if (missingIndices.length === 0) {
    return NextResponse.json({
      success: true,
      data: {
        items: sentences.map((en, i) => ({ en, zh: results[i] })),
        cached_count: sentences.length,
        translated_count: 0,
      },
    });
  }

  const cfg = resolveAiConfig(db);
  if (!cfg.baseUrl || !cfg.apiKey) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "AI_NOT_CONFIGURED", message: "服务端暂未配置大模型翻译接口" },
      },
      { status: 503 }
    );
  }

  const quota = checkAiQuota(user, true);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "RATE_LIMITED", message: quota.message || "今日 AI 额度已用完" },
      },
      { status: 429 }
    );
  }

  const toTranslate = missingIndices.map((idx) => sentences[idx]);
  const systemPrompt = `You are a professional English-to-Chinese academic & IELTS translator.
Translate each English sentence in the input JSON array into concise, natural, accurate Simplified Chinese suitable for bilingual dictation practice.
Return ONLY a JSON array of strings with the EXACT SAME length and order as the input array. No explanations, no numbering prefixes, no markdown outside the JSON array.`;

  const endpoint = buildChatCompletionsUrl(cfg.baseUrl);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: AbortSignal.timeout(35_000),
      body: JSON.stringify({
        model: cfg.model || "deepseek-chat",
        temperature: 0.2,
        max_tokens: 2000,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(toTranslate) },
        ],
      }),
    });

    const rawText = await res.text();
    let parsedResp: any = null;
    try {
      parsedResp = JSON.parse(rawText);
    } catch {}

    if (!res.ok) {
      const msg = parsedResp?.error?.message || parsedResp?.message || `HTTP ${res.status}`;
      return NextResponse.json(
        { success: false, error: { code: "AI_UPSTREAM_ERROR", message: `翻译服务失败：${msg}` } },
        { status: 502 }
      );
    }

    const content = String(parsedResp?.choices?.[0]?.message?.content || "");
    const translatedArr = extractStringArray(content);

    let translatedCount = 0;
    missingIndices.forEach((origIdx, pos) => {
      const zh = (translatedArr[pos] || "").trim();
      if (zh) {
        results[origIdx] = zh;
        translatedCount += 1;
        cache.set(hashSentence(sentences[origIdx]), zh);
      }
    });

    // Cap in-memory cache cleanly at 5,000 entries
    if (cache.size > 5000) {
      const keys = Array.from(cache.keys()).slice(0, 1000);
      keys.forEach((k) => cache.delete(k));
    }

    return NextResponse.json({
      success: true,
      data: {
        items: sentences.map((en, i) => ({ en, zh: results[i] || "" })),
        cached_count: sentences.length - missingIndices.length,
        translated_count: translatedCount,
      },
      meta: { remaining_quota: quota.remaining },
    });
  } catch (err: any) {
    console.error("Sentence translation failed:", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        error: { code: "TRANSLATE_FAILED", message: "逐句翻译超时或解析失败，请稍后重试" },
      },
      { status: 502 }
    );
  }
}
