"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Flame,
  PenTool,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  buildDiagnosisFromEntries,
  DiagnosedStubbornWord,
  loadLocalStubbornEntries,
  SPELLING_PATHOLOGY_META,
  StubbornDiagnosisPayload,
} from "@/lib/spelling-pathology";
import { speakWord } from "@/lib/speech";

interface StubbornWordsDiagnosisCardProps {
  serverDiagnosis?: StubbornDiagnosisPayload | null;
  compact?: boolean;
  onLaunchWords?: (words: DiagnosedStubbornWord[]) => void;
}

export function StubbornWordsDiagnosisCard({
  serverDiagnosis = null,
  compact = false,
  onLaunchWords,
}: StubbornWordsDiagnosisCardProps) {
  const router = useRouter();
  const [localEntries, setLocalEntries] = useState<ReturnType<typeof loadLocalStubbornEntries>>([]);

  useEffect(() => {
    setLocalEntries(loadLocalStubbornEntries());
  }, []);

  const diagnosis = useMemo<StubbornDiagnosisPayload>(() => {
    // Merge server stubborn words with any richer local recent_typos
    if (serverDiagnosis && serverDiagnosis.total_stubborn > 0) {
      if (!localEntries.length) return serverDiagnosis;
      const localMap = new Map(localEntries.map((x) => [x.word.toLowerCase(), x]));
      const mergedEntries = serverDiagnosis.top_words.map((w) => {
        const loc = localMap.get(w.word.toLowerCase());
        const combinedTypos = Array.from(
          new Set([...(w.recent_typos || []), ...(loc?.recent_typos || [])])
        ).slice(0, 5);
        return {
          word_id: w.word_id,
          word: w.word,
          phonetic: w.phonetic || loc?.phonetic || "",
          meaning: w.meaning || loc?.meaning || "",
          vocabulary_id: w.vocabulary_id || loc?.vocabulary_id || "",
          wrong_count: Math.max(w.wrong_count, loc?.wrong_count || 0),
          fsrs_lapses: w.fsrs_lapses,
          overdue_hours: w.overdue_hours,
          last_wrong_at: w.last_wrong_at,
          recent_typos: combinedTypos,
        };
      });
      return buildDiagnosisFromEntries(mergedEntries);
    }
    return buildDiagnosisFromEntries(localEntries);
  }, [serverDiagnosis, localEntries]);

  const topWords = diagnosis.top_words.slice(0, compact ? 6 : 10);

  const handleLaunchDrill = () => {
    const picked = diagnosis.top_words.slice(0, 15);
    if (!picked.length) return;
    if (onLaunchWords) {
      onLaunchWords(picked);
      return;
    }
    try {
      sessionStorage.setItem(
        "haohao_practice_custom_words_handoff",
        JSON.stringify({
          label: `5 分钟顽固错词消灭专练（Top ${picked.length} 词）`,
          words: picked.map((w, idx) => ({
            id: w.word_id > 0 ? w.word_id : 955000 + idx,
            word: w.word,
            phonetic: w.phonetic,
            meaning: w.meaning,
            vocabulary_id: w.vocabulary_id,
          })),
        })
      );
    } catch {}
    router.push("/practice?source=handoff");
  };

  if (diagnosis.total_stubborn === 0) {
    if (compact) return null;
    return (
      <section className="glass-panel rounded-[26px] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-[#101113]">顽固错词与拼写病理诊断</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#696a6d]">
          目前暂无高频顽固错词记录。完成一轮听写或闪卡复习后，系统会自动分析你的易错字母位（双写字母、易混后缀、弱读元音、相邻颠倒）并生成 5 分钟消灭专练。
        </p>
      </section>
    );
  }

  return (
    <section
      className={`glass-panel rounded-[26px] ${compact ? "p-4 sm:p-5" : "p-5 sm:p-6"}`}
      aria-label="顽固错词与拼写病理诊断"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/14 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
              <AlertTriangle className="h-3 w-3" /> 遗忘高危诊断
            </span>
            <h2 className="text-sm font-semibold text-[#101113]">
              Top {topWords.length} 顽固错词与拼写病理分析
            </h2>
            {diagnosis.due_urgent_count > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                <Flame className="h-3 w-3" /> {diagnosis.due_urgent_count} 词正处遗忘临界点
              </span>
            )}
          </div>
          {diagnosis.primary_pathology ? (
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">
              头号拼写病灶：
              <strong className="text-[#101113]">{diagnosis.primary_pathology.label}</strong> —{" "}
              {diagnosis.primary_pathology.tip}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#696a6d]">
              综合听写错误次数、FSRS 遗忘拉扯与艾宾浩斯时间窗，自动锁定最急需消灭的顽固词。
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleLaunchDrill}
          className="glass-btn-dark inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white"
        >
          <PenTool className="h-3.5 w-3.5" />
          5 分钟消灭专练（{Math.min(15, diagnosis.total_stubborn)} 词）
        </button>
      </div>

      {/* Pathology Breakdown Bars */}
      {diagnosis.pathology_breakdown.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {diagnosis.pathology_breakdown.slice(0, 4).map((b) => (
            <div
              key={b.id}
              className="glass-subcard inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px]"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: b.color }}
              />
              <span className="font-medium text-[#101113]">{b.shortLabel}</span>
              <span className="font-mono text-[#696a6d]">
                {b.count} 词 ({b.pct}%)
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Top Stubborn Words Grid */}
      <div className={`mt-3.5 grid gap-2.5 ${compact ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
        {topWords.map((w) => {
          const pMeta = SPELLING_PATHOLOGY_META[w.pathology];
          const riskBadge =
            w.risk_level === "critical"
              ? { text: "高危", cls: "bg-rose-500/14 text-rose-700" }
              : w.risk_level === "high"
              ? { text: "易忘", cls: "bg-amber-500/15 text-amber-800" }
              : { text: "待固", cls: "bg-sky-500/12 text-[#0055b8]" };

          return (
            <div
              key={`${w.word_id}-${w.word}`}
              className="glass-subcard flex flex-col justify-between rounded-2xl p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {/* Word with exact letter-level error highlighting when typo history exists */}
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      {w.letter_diff.length > 0 ? (
                        <strong className="font-en-display text-base font-bold tracking-wide text-[#101113]">
                          {w.letter_diff.map((tok, i) =>
                            tok.kind === "match" ? (
                              <span key={i}>{tok.char}</span>
                            ) : (
                              <span
                                key={i}
                                title={tok.kind === "missing" ? "曾漏拼该字母" : "曾拼错该字母"}
                                className={`mx-[0.5px] rounded px-0.5 ${
                                  tok.kind === "missing"
                                    ? "bg-rose-500/20 text-rose-700 underline decoration-rose-500"
                                    : "bg-amber-500/25 text-amber-900 underline decoration-amber-600"
                                }`}
                              >
                                {tok.char}
                              </span>
                            )
                          )}
                        </strong>
                      ) : (
                        <strong className="font-en-display text-base font-bold text-[#101113]">
                          {w.word}
                        </strong>
                      )}
                      {w.phonetic && (
                        <span className="font-mono text-[10.5px] text-[#696a6d]">{w.phonetic}</span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                      <span className={`rounded-full px-1.5 py-0.5 font-semibold ${riskBadge.cls}`}>
                        {riskBadge.text}
                      </span>
                      <span className="rounded-full bg-black/[0.05] px-1.5 py-0.5 font-mono text-[#52525b]">
                        错 {w.wrong_count} 次
                      </span>
                      {w.fsrs_lapses > 0 && (
                        <span className="rounded-full bg-violet-500/12 px-1.5 py-0.5 text-violet-700">
                          闪卡忘 {w.fsrs_lapses}
                        </span>
                      )}
                      {w.overdue_hours >= 12 && (
                        <span className="rounded-full bg-amber-500/12 px-1.5 py-0.5 text-amber-800">
                          超期 {Math.round(w.overdue_hours / 24) || 1}天
                        </span>
                      )}
                      <span
                        className="rounded-full px-1.5 py-0.5 font-medium"
                        style={{
                          backgroundColor: `${pMeta.color}18`,
                          color: pMeta.color,
                        }}
                      >
                        {pMeta.shortLabel}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakWord(w.word)}
                    aria-label={`朗读 ${w.word}`}
                    className="glass-pill inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-1.5 line-clamp-1 text-[11.5px] text-[#52525b]">
                  {w.meaning || "暂无释义"}
                </p>

                {w.recent_typos.length > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-[10.5px] text-rose-700">
                    <Sparkles className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">
                      曾误拼：<code className="font-mono line-through">{w.recent_typos[0]}</code>
                    </span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
