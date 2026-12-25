export interface DailyGoalPrefs {
  wordsGoal: number;
  sentencesGoal: number;
}

export interface LocalDailyProgress {
  date: string;
  wordsDone: number;
  sentencesDone: number;
  localStreak: number;
}

const GOAL_PREFS_KEY = "haohao_daily_goal_prefs_v1";
const PROGRESS_KEY = "haohao_daily_progress_v1";
const ACTIVE_DAYS_KEY = "haohao_local_active_days_v1";

export const DEFAULT_DAILY_GOAL: DailyGoalPrefs = {
  wordsGoal: 20,
  sentencesGoal: 5,
};

export function getBjtDayKey(offsetDays = 0): string {
  const ms = Date.now() + 8 * 3600 * 1000 - offsetDays * 86400 * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function getDailyGoalPrefs(): DailyGoalPrefs {
  if (typeof window === "undefined") return DEFAULT_DAILY_GOAL;
  try {
    const raw = localStorage.getItem(GOAL_PREFS_KEY);
    if (!raw) return DEFAULT_DAILY_GOAL;
    const parsed = JSON.parse(raw);
    return {
      wordsGoal: Math.max(5, Math.min(200, Number(parsed.wordsGoal) || 20)),
      sentencesGoal: Math.max(1, Math.min(100, Number(parsed.sentencesGoal) || 5)),
    };
  } catch {
    return DEFAULT_DAILY_GOAL;
  }
}

export function setDailyGoalPrefs(next: Partial<DailyGoalPrefs>): DailyGoalPrefs {
  const merged: DailyGoalPrefs = {
    ...getDailyGoalPrefs(),
    ...next,
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(GOAL_PREFS_KEY, JSON.stringify(merged));
    } catch {}
  }
  return merged;
}

function computeStreakFromDays(days: string[]): number {
  const set = new Set(days);
  const today = getBjtDayKey(0);
  const yesterday = getBjtDayKey(1);
  if (!set.has(today) && !set.has(yesterday)) return 0;
  let streak = 0;
  let offset = set.has(today) ? 0 : 1;
  while (set.has(getBjtDayKey(offset))) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

export function getLocalDailyProgress(): LocalDailyProgress {
  const today = getBjtDayKey(0);
  if (typeof window === "undefined") {
    return { date: today, wordsDone: 0, sentencesDone: 0, localStreak: 0 };
  }
  let wordsDone = 0;
  let sentencesDone = 0;
  let activeDays: string[] = [];
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.date === today) {
        wordsDone = Number(parsed.wordsDone) || 0;
        sentencesDone = Number(parsed.sentencesDone) || 0;
      }
    }
    const rawDays = localStorage.getItem(ACTIVE_DAYS_KEY);
    if (rawDays) {
      const parsedDays = JSON.parse(rawDays);
      if (Array.isArray(parsedDays)) activeDays = parsedDays.map(String);
    }
  } catch {}
  return {
    date: today,
    wordsDone,
    sentencesDone,
    localStreak: computeStreakFromDays(activeDays),
  };
}

export function recordLocalStudyIncrement(kind: "word" | "sentence", amount = 1): void {
  if (typeof window === "undefined") return;
  const today = getBjtDayKey(0);
  const cur = getLocalDailyProgress();
  const next = {
    date: today,
    wordsDone: cur.wordsDone + (kind === "word" ? amount : 0),
    sentencesDone: cur.sentencesDone + (kind === "sentence" ? amount : 0),
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    const rawDays = localStorage.getItem(ACTIVE_DAYS_KEY);
    const list: string[] = rawDays ? JSON.parse(rawDays) : [];
    const set = new Set(Array.isArray(list) ? list.map(String) : []);
    set.add(today);
    const trimmed = Array.from(set).sort().slice(-120);
    localStorage.setItem(ACTIVE_DAYS_KEY, JSON.stringify(trimmed));
  } catch {}
}

export interface CustomSentenceHistoryItem {
  id: string;
  title: string;
  text: string;
  sentenceCount: number;
  savedAt: string;
}

export const CUSTOM_ARTICLE_HISTORY_KEY = "haohao_custom_sentence_history_v1";
export const READER_HANDOFF_KEY = "haohao_reader_to_practice_article";

export function loadCustomArticleHistory(): CustomSentenceHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ARTICLE_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function saveCustomArticleHistory(
  text: string,
  sentenceCount: number,
  explicitTitle?: string
): CustomSentenceHistoryItem[] {
  if (typeof window === "undefined") return [];
  const clean = text.trim();
  if (!clean) return loadCustomArticleHistory();
  const autoTitle =
    explicitTitle?.trim() ||
    clean
      .split(/[\r\n.!?]+/)
      .map((s) => s.trim())
      .find((s) => s.length >= 6)
      ?.slice(0, 44) ||
    "自定义英文精听材料";

  const existing = loadCustomArticleHistory();
  const deduped = existing.filter((item) => item.text.trim() !== clean);
  const next: CustomSentenceHistoryItem[] = [
    {
      id: `ca_${Date.now()}`,
      title: autoTitle,
      text: clean.slice(0, 12000),
      sentenceCount,
      savedAt: new Date().toISOString(),
    },
    ...deduped,
  ].slice(0, 5);
  try {
    localStorage.setItem(CUSTOM_ARTICLE_HISTORY_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function deleteCustomArticleHistory(id: string): CustomSentenceHistoryItem[] {
  if (typeof window === "undefined") return [];
  const next = loadCustomArticleHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(CUSTOM_ARTICLE_HISTORY_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
