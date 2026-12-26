"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Flame, Headphones, PenTool, SlidersHorizontal } from "lucide-react";
import {
  DailyGoalPrefs,
  DEFAULT_DAILY_GOAL,
  getDailyGoalPrefs,
  getLocalDailyProgress,
  setDailyGoalPrefs,
} from "@/lib/daily-goal";

interface DailyGoalRingCardProps {
  serverTodayWords?: number;
  serverTodaySentences?: number;
  serverStreakDays?: number;
  compact?: boolean;
}

function ProgressRing({
  value,
  max,
  color,
  trackColor = "rgba(15,23,42,0.08)",
  size = 64,
  stroke = 6,
}: {
  value: number;
  max: number;
  color: string;
  trackColor?: string;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, Math.max(0, max > 0 ? value / max : 0));
  const dashOffset = circumference * (1 - ratio);

  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{ transition: "stroke-dashoffset 400ms ease" }}
      />
    </svg>
  );
}

export function DailyGoalRingCard({
  serverTodayWords = 0,
  serverTodaySentences = 0,
  serverStreakDays = 0,
  compact = false,
}: DailyGoalRingCardProps) {
  const [prefs, setPrefs] = useState<DailyGoalPrefs>(DEFAULT_DAILY_GOAL);
  const [localProgress, setLocalProgress] = useState({
    wordsDone: 0,
    sentencesDone: 0,
    localStreak: 0,
  });
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setPrefs(getDailyGoalPrefs());
    const p = getLocalDailyProgress();
    setLocalProgress({
      wordsDone: p.wordsDone,
      sentencesDone: p.sentencesDone,
      localStreak: p.localStreak,
    });
  }, []);

  const todayWords = Math.max(localProgress.wordsDone, serverTodayWords);
  const todaySentences = Math.max(localProgress.sentencesDone, serverTodaySentences);
  const streakDays = Math.max(localProgress.localStreak, serverStreakDays);
  const allGoalDone = todayWords >= prefs.wordsGoal && todaySentences >= prefs.sentencesGoal;

  const updatePrefs = (patch: Partial<DailyGoalPrefs>) => {
    setPrefs(setDailyGoalPrefs(patch));
  };

  return (
    <section
      className={`glass-panel rounded-[26px] ${
        compact ? "flex h-full flex-col justify-between p-4 sm:p-5" : "p-5 sm:p-6"
      }`}
      aria-label="今日学习目标与连续打卡"
    >
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        {/* Left: Dual Progress Rings */}
        <div className={`flex flex-wrap items-center ${compact ? "gap-3.5 sm:gap-4" : "gap-4 sm:gap-6"}`}>
          {/* Words Ring */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <ProgressRing value={todayWords} max={prefs.wordsGoal} color="#0066d6" />
              <span className="absolute font-mono text-xs font-bold text-[#101113]">
                {Math.min(100, Math.round((todayWords / Math.max(1, prefs.wordsGoal)) * 100))}%
              </span>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#696a6d]">今日练词目标</p>
              <p className="mt-0.5 font-mono text-base font-bold text-[#101113]">
                {todayWords} <span className="text-xs font-normal text-[#8e8e93]">/ {prefs.wordsGoal} 词</span>
              </p>
            </div>
          </div>

          {/* Sentences Ring */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <ProgressRing value={todaySentences} max={prefs.sentencesGoal} color="#059669" />
              <span className="absolute font-mono text-xs font-bold text-[#101113]">
                {Math.min(
                  100,
                  Math.round((todaySentences / Math.max(1, prefs.sentencesGoal)) * 100)
                )}
                %
              </span>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#696a6d]">今日精听目标</p>
              <p className="mt-0.5 font-mono text-base font-bold text-[#101113]">
                {todaySentences}{" "}
                <span className="text-xs font-normal text-[#8e8e93]">/ {prefs.sentencesGoal} 句</span>
              </p>
            </div>
          </div>

          {/* Streak Pill */}
          <div className="glass-subcard flex items-center gap-2 rounded-2xl px-3.5 py-2.5">
            <Flame className={`h-5 w-5 ${streakDays > 0 ? "text-[#ea580c]" : "text-[#8e8e93]"}`} />
            <div>
              <p className="text-[10px] text-[#696a6d]">连续打卡</p>
              <p className="font-mono text-sm font-bold text-[#101113]">
                {streakDays} <span className="text-[11px] font-normal text-[#696a6d]">天</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right: Quick Action + Goal Editor Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {allGoalDone ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> 今日双目标已达成
            </span>
          ) : (
            <>
              <Link
                href="/practice"
                className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
              >
                <PenTool className="h-3.5 w-3.5 text-[#0066d6]" /> 去听写
              </Link>
              <Link
                href="/practice?mode=sentence"
                className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#1759a8]"
              >
                <Headphones className="h-3.5 w-3.5" /> 去精听
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#52525b]"
            title="自定义每日词量与精听目标"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> 目标
          </button>
        </div>
      </div>

      {/* Inline Goal Editor */}
      {editing && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#52525b]">每日词量：</span>
            {[10, 20, 30, 50, 80].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updatePrefs({ wordsGoal: n })}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                  prefs.wordsGoal === n ? "bg-[#0066d6] text-white" : "glass-pill text-[#52525b]"
                }`}
              >
                {n} 词
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#52525b]">每日精听：</span>
            {[5, 10, 15, 25].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updatePrefs({ sentencesGoal: n })}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                  prefs.sentencesGoal === n
                    ? "bg-emerald-600 text-white"
                    : "glass-pill text-[#52525b]"
                }`}
              >
                {n} 句
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
