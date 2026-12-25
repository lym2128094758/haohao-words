"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, RotateCcw, ScrollText, Sparkles, Volume2 } from "lucide-react";
import { FAILURE_ATTRIBUTION_META, FailureAttribution, LabelMastery } from "@/lib/sentence-dictation";
import { speakWord } from "@/lib/speech";

export interface PracticeSummaryItem {
  word_id: number;
  word: string;
  phonetic: string;
  meaning: string;
  example?: string;
  example_cn?: string;
  user_answer: string;
  is_correct: boolean;
  reportOk: boolean;
}

export interface PracticeSummarySheetProps {
  mode: string;
  sentenceSubMode: string;
  sessionLabel: string;
  correctCount: number;
  wrongCount: number;
  accent: "en-US" | "en-GB";
  playSpeed: number;
  reviewItems: PracticeSummaryItem[];
  wrongReviewItems: PracticeSummaryItem[];
  labelSessionLog: {
    sentence: string;
    mastery: LabelMastery;
    reasons: FailureAttribution[];
  }[];
  activeChapterMeta: {
    chapterIndex: number;
    totalChapters: number;
  } | null;
  onRetryWrong: () => void;
  onNextChapter: (nextIndex: number) => void;
  onExit: () => void;
  onInspectWord: (
    item: { id: number; word: string; phonetic: string; meaning: string },
    tab: "etymology" | "basic_memory"
  ) => void;
}

export default function PracticeSummarySheet({
  mode,
  sentenceSubMode,
  sessionLabel,
  correctCount,
  wrongCount,
  accent,
  playSpeed,
  reviewItems,
  wrongReviewItems,
  labelSessionLog,
  activeChapterMeta,
  onRetryWrong,
  onNextChapter,
  onExit,
  onInspectWord,
}: PracticeSummarySheetProps) {
  const isSentenceMode = mode === "sentence";
  const unitLabel = isSentenceMode ? "句" : "词";

  return (
    <div className="mt-8">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#059669]" />
        <h2 className="mt-3 text-xl font-semibold text-[#101113]">本轮练习完成</h2>
        <p className="mt-1 text-xs text-[#696a6d]">{sessionLabel}</p>
        <p className="mt-2 text-sm text-[#52525b]">
          正确 <strong className="text-emerald-700">{correctCount}</strong> 题 · 错误{" "}
          <strong className="text-red-600">{wrongCount}</strong> 题 · 正确率{" "}
          <strong className="text-[#101113]">
            {Math.round((correctCount / Math.max(1, correctCount + wrongCount)) * 100)}%
          </strong>
        </p>

        {/* Label Listening Distribution Report */}
        {isSentenceMode && sentenceSubMode === "label" && labelSessionLog.length > 0 && (
          <div className="mx-auto mt-4 max-w-lg rounded-2xl border border-black/[0.08] bg-white/75 p-4 text-left text-xs">
            <p className="font-semibold text-[#101113]">标记式精听掌握与归因分布</p>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-500/12 p-2.5">
                <p className="text-[11px] text-emerald-800">听懂</p>
                <strong className="text-base font-bold text-emerald-700">
                  {labelSessionLog.filter((x) => x.mastery === "understood").length}
                </strong>
              </div>
              <div className="rounded-xl bg-amber-500/12 p-2.5">
                <p className="text-[11px] text-amber-800">模糊</p>
                <strong className="text-base font-bold text-amber-700">
                  {labelSessionLog.filter((x) => x.mastery === "fuzzy").length}
                </strong>
              </div>
              <div className="rounded-xl bg-red-500/12 p-2.5">
                <p className="text-[11px] text-red-800">茫然</p>
                <strong className="text-base font-bold text-red-700">
                  {labelSessionLog.filter((x) => x.mastery === "blank").length}
                </strong>
              </div>
            </div>
            {FAILURE_ATTRIBUTION_META.some((a) =>
              labelSessionLog.some((x) => x.reasons.includes(a.id))
            ) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52525b]">
                <span>失分原因统计：</span>
                {FAILURE_ATTRIBUTION_META.map((a) => {
                  const cnt = labelSessionLog.filter((x) => x.reasons.includes(a.id)).length;
                  if (!cnt) return null;
                  return (
                    <span
                      key={a.id}
                      className="rounded-full bg-amber-500/12 px-2.5 py-0.5 font-medium text-amber-900"
                    >
                      {a.label} × {cnt}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          {wrongReviewItems.length > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#bd541d] px-5 text-xs font-medium text-white shadow-xs hover:brightness-110"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 立刻复刷本轮 {wrongReviewItems.length}{" "}
              {isSentenceMode ? "条错句" : "个错词"}
            </button>
          )}
          {activeChapterMeta && activeChapterMeta.chapterIndex < activeChapterMeta.totalChapters && (
            <button
              type="button"
              onClick={() => onNextChapter(activeChapterMeta.chapterIndex + 1)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-medium text-white"
            >
              下一章（第 {activeChapterMeta.chapterIndex + 1} 章） →
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-11 items-center rounded-full border border-black/[0.1] bg-white/80 px-5 text-xs font-medium text-[#101113] hover:bg-white"
          >
            返回章节/模式选择
          </button>
          {!isSentenceMode && (
            <Link
              href="/study-tools/wrong-words"
              className="inline-flex h-11 items-center rounded-full border border-black/[0.1] bg-white/80 px-5 text-xs font-medium text-[#101113] hover:bg-white"
            >
              查看错词本
            </Link>
          )}
        </div>
      </div>

      {/* Detailed Answer Sheet */}
      {reviewItems.length > 0 && (
        <div className="mt-6 rounded-[24px] border border-black/[0.06] bg-white/65 p-4">
          <p className="text-xs font-semibold text-[#101113]">
            本轮作答复盘（共 {reviewItems.length} {unitLabel}）
            {isSentenceMode && wrongReviewItems.length > 0 && (
              <span className="ml-2 font-normal text-[#0066d6]">
                · 错句已自动收录至「精听错句本」
              </span>
            )}
          </p>
          <div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {reviewItems.map((it, idx) => (
              <div
                key={`${it.word}_${idx}`}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                  it.is_correct ? "bg-emerald-50/70" : "bg-red-50/80"
                }`}
              >
                <div className="min-w-0 flex-1">
                  {isSentenceMode && it.example ? (
                    <>
                      <p className="font-en-display text-[13px] font-medium text-[#101113]">
                        {it.example}
                      </p>
                      {it.example_cn && (
                        <p className="mt-0.5 text-[11px] text-[#52525b]">{it.example_cn}</p>
                      )}
                      {!it.is_correct && it.user_answer && (
                        <p className="mt-1 inline-block rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-700">
                          你的作答：{it.user_answer}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <strong className="text-[#101113]">{it.word}</strong>
                        <span className="text-[11px] text-[#696a6d]">{it.phonetic}</span>
                        {!it.is_correct && (
                          <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-700">
                            你的作答：{it.user_answer || "空"}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#52525b]">{it.meaning}</p>
                    </>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {!isSentenceMode && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectWord(
                            {
                              id: it.word_id,
                              word: it.word,
                              phonetic: it.phonetic,
                              meaning: it.meaning,
                            },
                            "etymology"
                          )
                        }
                        className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#7c3aed] hover:bg-white"
                      >
                        <ScrollText className="h-3 w-3" /> 词源
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectWord(
                            {
                              id: it.word_id,
                              word: it.word,
                              phonetic: it.phonetic,
                              meaning: it.meaning,
                            },
                            "basic_memory"
                          )
                        }
                        className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1759a8]"
                      >
                        <Sparkles className="h-3 w-3" /> 速记卡
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      speakWord(isSentenceMode && it.example ? it.example : it.word, {
                        accent,
                        rate: playSpeed,
                      })
                    }
                    className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
                    title="播放发音"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
