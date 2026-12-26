"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Headphones,
  Layers,
  PenTool,
  SlidersHorizontal,
} from "lucide-react";
import {
  computeDaysLeft,
  EXAM_PRESETS,
  ExamPlanConfig,
  getDefaultExamPlan,
  loadExamPlan,
  saveExamPlan,
} from "@/lib/exam-plan";
import { getLocalDailyProgress } from "@/lib/daily-goal";

interface ExamCountdownCardProps {
  books?: { id: string; name: string; total_words: number; mastered_count?: number }[];
  dueFlashcards?: number;
  todayReviewedFlashcards?: number;
  serverTodayWords?: number;
  serverTodaySentences?: number;
  compact?: boolean;
}

export function ExamCountdownCard({
  books = [],
  dueFlashcards = 0,
  todayReviewedFlashcards = 0,
  serverTodayWords = 0,
  serverTodaySentences = 0,
  compact = false,
}: ExamCountdownCardProps) {
  const [plan, setPlan] = useState<ExamPlanConfig>(getDefaultExamPlan);
  const [editing, setEditing] = useState(false);
  const [localDone, setLocalDone] = useState({ wordsDone: 0, sentencesDone: 0 });

  useEffect(() => {
    setPlan(loadExamPlan());
    const p = getLocalDailyProgress();
    setLocalDone({ wordsDone: p.wordsDone, sentencesDone: p.sentencesDone });
  }, []);

  const matchedBook = books.find((b) => b.id === plan.targetBookId);
  const totalWords = matchedBook?.total_words || plan.targetBookWords || 4500;
  const masteredWords = matchedBook?.mastered_count || 0;
  const remainingWords = Math.max(0, totalWords - masteredWords);

  const daysLeft = computeDaysLeft(plan.examDate);
  const effectiveDays = Math.max(7, daysLeft);
  const dailyNewTarget = Math.min(120, Math.max(15, Math.ceil(remainingWords / effectiveDays)));
  const dailySentenceTarget = daysLeft <= 30 ? 12 : 8;

  const todayWords = Math.max(localDone.wordsDone, serverTodayWords);
  const todaySentences = Math.max(localDone.sentencesDone, serverTodaySentences);

  const step1Done = todayWords >= dailyNewTarget;
  const step2Done = dueFlashcards === 0 && todayReviewedFlashcards > 0;
  const step3Done = todaySentences >= dailySentenceTarget;
  const completedSteps = [step1Done, step2Done, step3Done].filter(Boolean).length;

  const selectPreset = (presetId: string) => {
    const preset = EXAM_PRESETS.find((x) => x.id === presetId);
    if (!preset) return;
    const ms = Date.now() + 8 * 3600 * 1000 + preset.defaultDaysFromNow * 86400 * 1000;
    const next: ExamPlanConfig = {
      examId: preset.id,
      examName: preset.name,
      examDate: new Date(ms).toISOString().slice(0, 10),
      targetBookId: preset.defaultBookId,
      targetBookName: preset.defaultBookName,
      targetBookWords: preset.defaultBookWords,
    };
    setPlan(saveExamPlan(next));
  };

  const updateDate = (examDate: string) => {
    const next = { ...plan, examDate };
    setPlan(saveExamPlan(next));
  };

  const updateBook = (bookId: string) => {
    const bk = books.find((b) => b.id === bookId);
    const next: ExamPlanConfig = {
      ...plan,
      targetBookId: bookId,
      targetBookName: bk?.name || plan.targetBookName,
      targetBookWords: bk?.total_words || plan.targetBookWords,
    };
    setPlan(saveExamPlan(next));
  };

  return (
    <section
      className={`glass-panel flex h-full flex-col justify-between rounded-[26px] ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6"
      }`}
      aria-label="考前倒计时与每日三步路线图"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0055b8]">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#101113]">
                {plan.examName} · 倒计时{" "}
                <span className="font-mono text-base font-bold text-[#0066d6]">{daysLeft}</span> 天
              </h2>
              <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-[#52525b]">
                目标日 {plan.examDate}
              </span>
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                今日路线 {completedSteps} / 3
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#696a6d]">
              主攻词书「{matchedBook?.name || plan.targetBookName}」剩余{" "}
              <strong>{remainingWords.toLocaleString()}</strong> 词 · 按考期动态分配每日任务
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#52525b]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> {editing ? "收起计划设置" : "设定考期与词书"}
        </button>
      </div>

      {/* Inline Exam Plan Editor */}
      {editing && (
        <div className="mt-4 space-y-3 border-t border-black/[0.06] pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-[#52525b]">目标考试：</span>
            {EXAM_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                className={`rounded-full px-3 py-1 font-medium transition ${
                  plan.examId === p.id ? "bg-[#1d1d1f] text-white" : "glass-pill text-[#52525b]"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-[#52525b]">
              <span>考试日期：</span>
              <input
                type="date"
                value={plan.examDate}
                onChange={(e) => updateDate(e.target.value)}
                className="glass-input h-9 rounded-full px-3 text-xs outline-none"
              />
            </label>
            {books.length > 0 && (
              <label className="inline-flex items-center gap-2 text-[#52525b]">
                <span>主攻词书：</span>
                <select
                  value={plan.targetBookId}
                  onChange={(e) => updateBook(e.target.value)}
                  className="glass-input h-9 rounded-full px-3 text-xs outline-none"
                >
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.total_words} 词)
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Daily 3-Step Roadmap Checklist */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        <Link
          href={`/practice?vocab=${encodeURIComponent(plan.targetBookId)}`}
          className="glass-subcard group flex items-center justify-between gap-2 rounded-2xl p-3.5 transition hover:bg-white/80"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            {step1Done ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#0066d6]" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#101113]">
                1. 新词拼听 {dailyNewTarget} 词
              </p>
              <p className="mt-0.5 text-[11px] text-[#696a6d]">
                今日已完成 {todayWords} / {dailyNewTarget}
              </p>
            </div>
          </div>
          <PenTool className="h-4 w-4 shrink-0 text-[#8e8e93] group-hover:text-[#0066d6]" />
        </Link>

        <Link
          href="/flashcards"
          className="glass-subcard group flex items-center justify-between gap-2 rounded-2xl p-3.5 transition hover:bg-white/80"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            {step2Done ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#101113]">
                2. 清空到期闪卡
              </p>
              <p className="mt-0.5 text-[11px] text-[#696a6d]">
                {dueFlashcards > 0 ? `待复习 ${dueFlashcards} 张` : `今日已刷 ${todayReviewedFlashcards} 次`}
              </p>
            </div>
          </div>
          <Layers className="h-4 w-4 shrink-0 text-[#8e8e93] group-hover:text-violet-600" />
        </Link>

        <Link
          href="/practice?mode=sentence"
          className="glass-subcard group flex items-center justify-between gap-2 rounded-2xl p-3.5 transition hover:bg-white/80"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            {step3Done ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#101113]">
                3. 真人精听 {dailySentenceTarget} 句
              </p>
              <p className="mt-0.5 text-[11px] text-[#696a6d]">
                今日已完成 {todaySentences} / {dailySentenceTarget}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-[#8e8e93] group-hover:text-emerald-600">
            <Headphones className="h-4 w-4" />
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </Link>
      </div>
    </section>
  );
}
