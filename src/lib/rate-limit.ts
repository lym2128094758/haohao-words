import type { UserRecord } from "./db";

export const DAILY_AI_LIMIT_USER = 25;
export const MINUTE_AI_LIMIT_USER = 6;

interface QuotaState {
  day: string;
  dayCount: number;
  recentTs: number[];
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoAiQuotaMap: Map<number, QuotaState> | undefined;
}

function getStore(): Map<number, QuotaState> {
  if (!globalThis.__haohaoAiQuotaMap) {
    globalThis.__haohaoAiQuotaMap = new Map();
  }
  return globalThis.__haohaoAiQuotaMap;
}

function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface QuotaCheckResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  message?: string;
}

export function checkAiQuota(user: UserRecord, consume = true): QuotaCheckResult {
  if (user.role === "admin") {
    return { allowed: true, remaining: 9999, limit: 9999 };
  }

  const now = new Date();
  const nowMs = now.getTime();
  const day = todayKey(now);
  const store = getStore();
  let st = store.get(user.id);
  if (!st || st.day !== day) {
    st = { day, dayCount: 0, recentTs: [] };
    store.set(user.id, st);
  }

  // Prune timestamps older than 60 seconds
  st.recentTs = st.recentTs.filter((t) => nowMs - t < 60_000);

  if (st.recentTs.length >= MINUTE_AI_LIMIT_USER) {
    return {
      allowed: false,
      remaining: Math.max(0, DAILY_AI_LIMIT_USER - st.dayCount),
      limit: DAILY_AI_LIMIT_USER,
      message: "操作太快啦，请稍等 1 分钟再继续生成 AI 剧情",
    };
  }

  if (st.dayCount >= DAILY_AI_LIMIT_USER) {
    return {
      allowed: false,
      remaining: 0,
      limit: DAILY_AI_LIMIT_USER,
      message: `今日 AI 生成配额已用完（${DAILY_AI_LIMIT_USER}/${DAILY_AI_LIMIT_USER}），明日自动重置；已缓存的词卡与历史剧集可免费查看`,
    };
  }

  if (consume) {
    st.dayCount += 1;
    st.recentTs.push(nowMs);
  }

  return {
    allowed: true,
    remaining: Math.max(0, DAILY_AI_LIMIT_USER - st.dayCount),
    limit: DAILY_AI_LIMIT_USER,
  };
}
