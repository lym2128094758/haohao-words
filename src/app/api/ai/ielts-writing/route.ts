import { NextRequest, NextResponse } from "next/server";
import { buildChatCompletionsUrl, getAuthUser, readDb, resolveAiConfig } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface IeltsAiReviewResult {
  overall_band: number;
  criteria: {
    tr: { band: number; label: string; comment: string };
    cc: { band: number; label: string; comment: string };
    lr: { band: number; label: string; comment: string };
    gra: { band: number; label: string; comment: string };
  };
  strengths: string[];
  corrections: {
    original: string;
    improved: string;
    issue: string;
    category: string;
  }[];
  upgraded_paragraph: string;
  action_plan: string[];
  model?: string;
}

function extractJsonObject(raw: string): any {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("无法解析考官返回的评分 JSON");
  }
}

function clampBand(v: unknown, fallback = 6.0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(4, Math.min(9, Math.round(n * 2) / 2));
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "AUTH_REQUIRED", message: "请先登录后再使用 AI 考官逐句精批" },
      },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const task = body?.task === "Task 1" ? "Task 1" : "Task 2";
  const promptText = String(body?.prompt || "").trim().slice(0, 1200);
  const essay = String(body?.essay || "").trim();
  const tags = Array.isArray(body?.tags) ? body.tags.map(String).slice(0, 6) : [];

  if (essay.length < 40) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "ESSAY_TOO_SHORT", message: "作文内容太短，请至少写满 40 个字符再提交精批" },
      },
      { status: 400 }
    );
  }
  if (essay.length > 6000) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "ESSAY_TOO_LONG", message: "单次批改作文请控制在 6,000 字符以内" },
      },
      { status: 400 }
    );
  }

  const cfg = resolveAiConfig(db);
  if (!cfg.baseUrl || !cfg.apiKey) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "AI_NOT_CONFIGURED",
          message: "服务端暂未配置大模型接口，可先使用免费的本地结构诊断",
        },
      },
      { status: 503 }
    );
  }

  const quota = checkAiQuota(user, true);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "RATE_LIMITED", message: quota.message || "今日 AI 批改次数已达上限" },
      },
      { status: 429 }
    );
  }

  const systemPrompt = `You are a certified senior IELTS Writing Examiner. Grade the candidate's ${task} essay strictly against official IELTS band descriptors (TR/TA, CC, LR, GRA).
Respond ONLY with a valid JSON object matching this exact schema (comments and explanations in concise, direct Chinese; improved sentences and upgraded paragraph in natural Band 7.5-8.0 academic English):
{
  "overall_band": 6.5,
  "criteria": {
    "tr": { "band": 6.5, "comment": "..." },
    "cc": { "band": 6.5, "comment": "..." },
    "lr": { "band": 6.0, "comment": "..." },
    "gra": { "band": 6.5, "comment": "..." }
  },
  "strengths": ["...", "..."],
  "corrections": [
    { "original": "exact sentence or clause from candidate essay", "improved": "Band 7.5+ natural rewrite", "issue": "中文说明语法/搭配/逻辑问题", "category": "语法纠错 | 词汇升格 | 衔接逻辑" }
  ],
  "upgraded_paragraph": "Rewrite the weakest body paragraph from the candidate's essay to Band 7.5+ level while keeping their core idea.",
  "action_plan": ["具体可执行的提分建议1", "具体可执行的提分建议2", "具体可执行的提分建议3"]
}
Rules:
- Provide 3 to 5 high-value corrections quoting real phrases from the essay.
- Be honest with band scores (do not inflate short or off-topic essays).
- Return pure JSON only, no markdown commentary outside the JSON object.`;

  const userPrompt = [
    `【题型】IELTS ${task}`,
    promptText ? `【题目】${promptText}` : "",
    tags.length ? `【考生自检关注点】${tags.join("、")}` : "",
    `【考生作文】\n${essay}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const endpoint = buildChatCompletionsUrl(cfg.baseUrl);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: AbortSignal.timeout(40_000),
      body: JSON.stringify({
        model: cfg.model || "deepseek-chat",
        temperature: 0.25,
        max_tokens: 1800,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    const rawText = await res.text();
    let parsedResp: any = null;
    try {
      parsedResp = JSON.parse(rawText);
    } catch {}

    if (!res.ok) {
      const msg = parsedResp?.error?.message || parsedResp?.message || `模型接口返回 HTTP ${res.status}`;
      return NextResponse.json(
        { success: false, error: { code: "AI_UPSTREAM_ERROR", message: `考官批改失败：${msg}` } },
        { status: 502 }
      );
    }

    const content = String(parsedResp?.choices?.[0]?.message?.content || "");
    const obj = extractJsonObject(content);

    const trBand = clampBand(obj?.criteria?.tr?.band, 6.0);
    const ccBand = clampBand(obj?.criteria?.cc?.band, 6.0);
    const lrBand = clampBand(obj?.criteria?.lr?.band, 6.0);
    const graBand = clampBand(obj?.criteria?.gra?.band, 6.0);
    const avgBand = Math.round(((trBand + ccBand + lrBand + graBand) / 4) * 2) / 2;

    const result: IeltsAiReviewResult = {
      overall_band: clampBand(obj?.overall_band, avgBand),
      criteria: {
        tr: {
          band: trBand,
          label: task === "Task 1" ? "任务完成度 (TA)" : "任务回应 (TR)",
          comment: String(obj?.criteria?.tr?.comment || "扣题情况已评估"),
        },
        cc: {
          band: ccBand,
          label: "连贯与衔接 (CC)",
          comment: String(obj?.criteria?.cc?.comment || "段落衔接已评估"),
        },
        lr: {
          band: lrBand,
          label: "词汇丰富度 (LR)",
          comment: String(obj?.criteria?.lr?.comment || "词汇准确度已评估"),
        },
        gra: {
          band: graBand,
          label: "语法多样性与准确度 (GRA)",
          comment: String(obj?.criteria?.gra?.comment || "句式与语法已评估"),
        },
      },
      strengths: Array.isArray(obj?.strengths)
        ? obj.strengths.map(String).filter(Boolean).slice(0, 4)
        : [],
      corrections: Array.isArray(obj?.corrections)
        ? obj.corrections
            .filter((c: any) => c && (c.original || c.improved))
            .slice(0, 6)
            .map((c: any) => ({
              original: String(c.original || ""),
              improved: String(c.improved || ""),
              issue: String(c.issue || ""),
              category: String(c.category || "表达优化"),
            }))
        : [],
      upgraded_paragraph: String(obj?.upgraded_paragraph || ""),
      action_plan: Array.isArray(obj?.action_plan)
        ? obj.action_plan.map(String).filter(Boolean).slice(0, 4)
        : [],
      model: parsedResp?.model || cfg.model,
    };

    return NextResponse.json({
      success: true,
      data: result,
      meta: { remaining_quota: quota.remaining },
    });
  } catch (err: any) {
    console.error("IELTS AI writing grading failed:", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "AI_REQUEST_FAILED",
          message: "考官批改超时或解析失败，请稍后重试（免费本地诊断仍可直接使用）",
        },
      },
      { status: 502 }
    );
  }
}
