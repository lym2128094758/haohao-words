"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Search, Sparkles, Volume2, XCircle } from "lucide-react";
import { speakWord } from "@/lib/speech";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";

interface ConfusableWordItem {
  word: string;
  phonetic: string;
  meaning: string;
  tip: string;
}

interface ConfusableGroup {
  id: string;
  title: string;
  category: string;
  words: ConfusableWordItem[];
  quiz: {
    sentence: string;
    answer: string;
    translation: string;
    explanation: string;
  };
}

interface Props {
  accent?: "en-US" | "en-GB";
}

function renderDiffWord(word: string, peerWords: string[]) {
  // Highlight letters that differ from the first sibling word so users instantly spot the trap!
  const ref = peerWords.find((p) => p.toLowerCase() !== word.toLowerCase()) || "";
  if (!ref) return <span>{word}</span>;
  const maxCommon = Math.min(word.length, ref.length);
  return (
    <span>
      {word.split("").map((ch, idx) => {
        const diff = idx >= maxCommon || ch.toLowerCase() !== ref[idx]?.toLowerCase();
        return (
          <span
            key={idx}
            className={
              diff ? "rounded bg-amber-500/20 px-0.5 text-amber-900 underline decoration-amber-500" : ""
            }
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}

export default function ConfusableTrainerPanel({ accent = "en-GB" }: Props) {
  const [groups, setGroups] = useState<ConfusableGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<"compare" | "quiz">("compare");
  const [groupIdx, setGroupIdx] = useState(0);
  const [picked, setPicked] = useState<string>("");
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [lookupQ, setLookupQ] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    base: { word: string; phonetic: string; meaning: string };
    neighbors: { word: string; phonetic: string; meaning: string; distance: number }[];
  } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/practice/confusables?fromWrong=1", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        if (!alive) return;
        setGroups(json?.data?.groups || []);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const current = groups[groupIdx] || null;
  const options = useMemo(() => {
    if (!current) return [];
    const list = current.words.map((w) => w.word);
    // Deterministic shuffle per group index
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 7 + groupIdx * 11) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [current, groupIdx]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupQ.trim();
    if (!clean) return;
    setLookupLoading(true);
    try {
      const r = await fetch(`/api/practice/confusables?q=${encodeURIComponent(clean)}`);
      const j = await r.json();
      setLookupResult(j?.data || null);
    } catch {
      setLookupResult(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleAnswer = (word: string) => {
    if (!current || picked) return;
    setPicked(word);
    const ok = word.toLowerCase() === current.quiz.answer.toLowerCase();
    setScore((prev) => ({ correct: prev.correct + (ok ? 1 : 0), total: prev.total + 1 }));
    recordLocalStudyIncrement("word", 1);
    speakWord(current.quiz.answer, { accent });
  };

  const goNext = () => {
    setPicked("");
    setGroupIdx((prev) => (prev + 1) % Math.max(1, groups.length));
  };

  if (loading) {
    return <p className="py-10 text-center text-xs text-[#696a6d]">正在加载形近易混词库…</p>;
  }

  return (
    <div className="mt-5 space-y-5 rounded-[26px] border border-white/75 bg-white/55 p-5 backdrop-blur-md">
      {/* Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#101113]">
            形近易混词防踩坑专练（{groups.length} 组高频 + 个人错词聚类）
          </h3>
          <p className="mt-0.5 text-[11px] text-[#696a6d]">
            自动高亮一字之差陷阱字母，先看对比速记卡，再做语境防坑测。
          </p>
        </div>
        <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setPhase("compare");
              setPicked("");
            }}
            className={`rounded-full px-3.5 py-1 font-medium transition ${
              phase === "compare" ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
            }`}
          >
            对比速记卡
          </button>
          <button
            type="button"
            onClick={() => {
              setPhase("quiz");
              setPicked("");
            }}
            className={`rounded-full px-3.5 py-1 font-medium transition ${
              phase === "quiz" ? "bg-[#1d1d1f] text-white shadow-2xs" : "text-[#696a6d]"
            }`}
          >
            语境防坑测 {score.total > 0 ? `(${score.correct}/${score.total})` : ""}
          </button>
        </div>
      </div>

      {/* Group Selector Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {groups.map((g, idx) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setGroupIdx(idx);
              setPicked("");
            }}
            className={`shrink-0 rounded-full px-3 py-1 font-en-display text-[11px] font-medium transition ${
              idx === groupIdx
                ? "bg-[#0066d6] text-white"
                : "glass-pill text-[#52525b] hover:text-[#101113]"
            }`}
          >
            {g.title}
          </button>
        ))}
      </div>

      {/* Active Group Card */}
      {current && phase === "compare" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-900">
              {current.category} · 第 {groupIdx + 1} / {groups.length} 组
            </span>
            <button
              type="button"
              onClick={() => setPhase("quiz")}
              className="inline-flex items-center gap-1 font-semibold text-[#0066d6] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" /> 立刻考考这组 →
            </button>
          </div>

          <div className={`grid gap-3 ${current.words.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {current.words.map((w) => (
              <div key={w.word} className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-en-display text-lg font-bold text-[#101113]">
                    {renderDiffWord(
                      w.word,
                      current.words.map((x) => x.word)
                    )}
                  </strong>
                  <button
                    type="button"
                    onClick={() => speakWord(w.word, { accent })}
                    className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#0066d6]"
                    title="发音"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {w.phonetic && <p className="mt-0.5 text-[11px] text-[#696a6d]">{w.phonetic}</p>}
                <p className="mt-2 text-xs font-medium text-[#27272a]">{w.meaning}</p>
                <p className="mt-2 rounded-xl bg-[#0066d6]/[0.06] px-2.5 py-1.5 text-[11px] text-[#0055b8]">
                  记忆钩子：{w.tip}
                </p>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={goNext}
              className="glass-btn-dark h-9 rounded-full px-5 text-xs font-medium text-white"
            >
              下一组易混词 →
            </button>
          </div>
        </div>
      )}

      {/* Quiz Phase */}
      {current && phase === "quiz" && (
        <div className="glass-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[#696a6d]">
            <span>
              第 {groupIdx + 1} / {groups.length} 题 · {current.category}
            </span>
            <button
              type="button"
              onClick={() => setScore({ correct: 0, total: 0 })}
              className="inline-flex items-center gap-1 hover:text-[#101113]"
            >
              <RotateCcw className="h-3 w-3" /> 重置得分
            </button>
          </div>

          <p className="font-en-display text-base font-semibold leading-relaxed text-[#101113]">
            {current.quiz.sentence}
          </p>

          <div className={`grid gap-2.5 ${options.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {options.map((opt) => {
              const isCorrect = opt.toLowerCase() === current.quiz.answer.toLowerCase();
              const isPicked = picked === opt;
              let cls = "glass-pill text-[#101113] hover:bg-white";
              if (picked) {
                if (isCorrect) cls = "border-emerald-500 bg-emerald-500/15 text-emerald-800";
                else if (isPicked) cls = "border-red-500 bg-red-500/15 text-red-700";
                else cls = "opacity-55 glass-pill";
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => handleAnswer(opt)}
                  className={`flex h-12 items-center justify-center gap-2 rounded-2xl border px-4 font-en-display text-base font-bold transition ${cls}`}
                >
                  {renderDiffWord(opt, options)}
                  {picked && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  {picked && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-red-600" />}
                </button>
              );
            })}
          </div>

          {picked && (
            <div className="space-y-2 rounded-2xl bg-black/[0.035] p-4 text-xs">
              <p className="font-medium text-[#101113]">{current.quiz.translation}</p>
              <p className="text-[#52525b]">{current.quiz.explanation}</p>
              <div className="pt-1 text-right">
                <button
                  type="button"
                  onClick={goNext}
                  className="glass-btn-dark h-9 rounded-full px-5 text-xs font-medium text-white"
                >
                  下一题 →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Custom Any-Word Confusable Finder (activates vocab-store findConfusableWords) */}
      <form
        onSubmit={handleLookup}
        className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
          <input
            value={lookupQ}
            onChange={(e) => setLookupQ(e.target.value)}
            placeholder="输入任意英文词，即时查全站 12.5 万词库中仅差 1–2 个字母的形近词（如 desert / statue）…"
            className="glass-input h-10 w-full rounded-full pl-9 pr-4 text-xs outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={lookupLoading || !lookupQ.trim()}
          className="glass-pill-blue h-10 rounded-full px-4 text-xs font-medium text-[#1759a8] disabled:opacity-45"
        >
          {lookupLoading ? "检索中…" : "查形近词"}
        </button>
      </form>

      {lookupResult && (
        <div className="glass-subcard rounded-2xl p-4 text-xs">
          <p className="font-semibold text-[#101113]">
            「{lookupResult.base.word}」的形近易混词（共找到 {lookupResult.neighbors.length} 个）：
          </p>
          {lookupResult.neighbors.length ? (
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lookupResult.neighbors.map((n) => (
                <div key={n.word} className="rounded-xl bg-white/75 p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <strong className="font-en-display text-sm text-[#101113]">
                      {renderDiffWord(n.word, [lookupResult.base.word])}
                    </strong>
                    <button
                      type="button"
                      onClick={() => speakWord(n.word, { accent })}
                      className="text-[#0066d6]"
                      title="发音"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#52525b]">{n.meaning}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-[#696a6d]">未找到仅差 1–2 个字母的常见形近词。</p>
          )}
        </div>
      )}
    </div>
  );
}
