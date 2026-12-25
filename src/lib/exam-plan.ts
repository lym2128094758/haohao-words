export interface ExamPlanConfig {
  examId: string;
  examName: string;
  examDate: string; // YYYY-MM-DD
  targetBookId: string;
  targetBookName: string;
  targetBookWords: number;
}

export interface ExamPreset {
  id: string;
  name: string;
  defaultBookId: string;
  defaultBookName: string;
  defaultBookWords: number;
  defaultDaysFromNow: number;
}

export const EXAM_PRESETS: ExamPreset[] = [
  {
    id: "ielts",
    name: "雅思 IELTS",
    defaultBookId: "ielts-high",
    defaultBookName: "雅思 IELTS 核心全库",
    defaultBookWords: 10922,
    defaultDaysFromNow: 60,
  },
  {
    id: "cet4",
    name: "大学英语四级 CET-4",
    defaultBookId: "cet4-core",
    defaultBookName: "四级 CET-4 核心全库",
    defaultBookWords: 4541,
    defaultDaysFromNow: 45,
  },
  {
    id: "cet6",
    name: "大学英语六级 CET-6",
    defaultBookId: "cet6-core",
    defaultBookName: "六级 CET-6 核心全库",
    defaultBookWords: 5400,
    defaultDaysFromNow: 45,
  },
  {
    id: "kaoyan",
    name: "考研英语",
    defaultBookId: "kaoyan-core",
    defaultBookName: "考研红宝书全库",
    defaultBookWords: 5500,
    defaultDaysFromNow: 90,
  },
  {
    id: "toefl",
    name: "托福 TOEFL",
    defaultBookId: "toefl-core",
    defaultBookName: "托福 TOEFL 核心词库",
    defaultBookWords: 8000,
    defaultDaysFromNow: 75,
  },
  {
    id: "gre",
    name: "GRE 学术词汇",
    defaultBookId: "gre-core",
    defaultBookName: "GRE 核心词库",
    defaultBookWords: 7500,
    defaultDaysFromNow: 90,
  },
];

const PLAN_KEY = "haohao_exam_countdown_plan_v1";

function futureDateStr(days: number): string {
  const ms = Date.now() + 8 * 3600 * 1000 + days * 86400 * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function getDefaultExamPlan(): ExamPlanConfig {
  const p = EXAM_PRESETS[0];
  return {
    examId: p.id,
    examName: p.name,
    examDate: futureDateStr(p.defaultDaysFromNow),
    targetBookId: p.defaultBookId,
    targetBookName: p.defaultBookName,
    targetBookWords: p.defaultBookWords,
  };
}

export function loadExamPlan(): ExamPlanConfig {
  if (typeof window === "undefined") return getDefaultExamPlan();
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    if (!raw) return getDefaultExamPlan();
    const parsed = JSON.parse(raw);
    if (parsed?.examId && parsed?.examDate && parsed?.targetBookId) {
      return parsed as ExamPlanConfig;
    }
  } catch {}
  return getDefaultExamPlan();
}

export function saveExamPlan(plan: ExamPlanConfig): ExamPlanConfig {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    } catch {}
  }
  return plan;
}

export function computeDaysLeft(examDate: string): number {
  const todayBjt = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const t1 = Date.parse(`${todayBjt}T00:00:00Z`);
  const t2 = Date.parse(`${examDate}T00:00:00Z`);
  if (!Number.isFinite(t2)) return 45;
  return Math.max(0, Math.ceil((t2 - t1) / 86400_000));
}
