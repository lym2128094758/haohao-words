"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Headphones,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
} from "lucide-react";
import {
  estimateVocabularySize,
  VOCAB_BAND_META,
  VOCAB_TEST_BANK,
  VocabEstimate,
  VocabTestItem,
} from "@/lib/vocab-test-bank";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";
import { practiceApi } from "@/lib/api-client";

type TrackKind = "reading" | "listening";
type TestLength = 24 | 36 | 60;

interface SavedTestRecord {
  date: string;
  track: TrackKind;
  estimatedWords: number;
  ieltsBand: string;
  count: number;
}

const HISTORY_KEY = "haohao_vocab_test_history_v1";

function buildSessionItems(length: TestLength): VocabTestItem[] {
  const perBand = length === 60 ? 10 : 4;
  const out: VocabTestItem[] = [];
  for (const band of [1, 2, 3, 4, 5, 6] as const) {
    const pool = VOCAB_TEST_BANK.filter((x) => x.band === band);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    out.push(...shuffled.slice(0, perBand));
  }
  // Interleave slightly while keeping gradual difficulty ramp
  return out;
}

function defaultDateOffset(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

export default function VocabTestPage() {
  const [track, setTrack] = useState<TrackKind>("reading");
  const [length, setLength] = useState<TestLength>(24);
  const [phase, setPhase] = useState<"lobby" | "testing" | "result">("lobby");
  const [items, setItems] = useState<VocabTestItem[]>([]);
  const [poolSize, setPoolSize] = useState<number>(0);
  const [loadingTest, setLoadingTest] = useState(false);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<{ band: 1 | 2 | 3 | 4 | 5 | 6; isCorrect: boolean }[]>([]);
  const [estimate, setEstimate] = useState<VocabEstimate | null>(null);
  const [history, setHistory] = useState<SavedTestRecord[]>([]);

  // Study Plan Calculator state (inspired by idictation /main/solution)
  const [targetWords, setTargetWords] = useState<number>(7500);
  const [finishDate, setFinishDate] = useState<string>(() => defaultDateOffset(45));
  const [examDate, setExamDate] = useState<string>(() => defaultDateOffset(75));

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      if (Array.isArray(raw)) setHistory(raw);
    } catch {}
  }, []);

  const current = items[idx] || null;

  const options = useMemo(() => {
    if (!current) return [];
    const arr = [current.correct, ...current.distractors];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (current.id * 11 + i * 7 + idx * 3) % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [current, idx]);

  // Auto-speak in listening track
  useEffect(() => {
    if (phase === "testing" && track === "listening" && current) {
      speakWord(current.word, { accent: "en-US", rate: 0.95 });
    }
  }, [phase, track, current]);

  const startTest = async () => {
    setLoadingTest(true);
    let picked: VocabTestItem[] = [];
    try {
      const res = await practiceApi.generateVocabTest(length);
      if (res.data?.items?.length) {
        picked = res.data.items;
        setPoolSize(res.data.total_pool || 0);
      }
    } catch {
      picked = [];
    } finally {
      setLoadingTest(false);
    }
    if (!picked.length) {
      picked = buildSessionItems(length === 36 ? 24 : length);
    }
    setItems(picked);
    setIdx(0);
    setResults([]);
    setEstimate(null);
    setPhase("testing");
  };

  const handleAnswer = useCallback(
    (chosen: string | null) => {
      if (!current) return;
      const isCorrect = chosen !== null && chosen === current.correct;
      playFeedbackTone(isCorrect ? "correct" : "wrong");
      const nextResults = [...results, { band: current.band, isCorrect }];
      setResults(nextResults);

      if (idx + 1 >= items.length) {
        const est = estimateVocabularySize(nextResults);
        setEstimate(est);
        setTargetWords((prev) => Math.max(prev, Math.min(11500, est.estimatedWords + 2000)));
        setPhase("result");
        const rec: SavedTestRecord = {
          date: new Date().toLocaleString("zh-CN", { hour12: false }),
          track,
          estimatedWords: est.estimatedWords,
          ieltsBand: est.ieltsBand,
          count: items.length,
        };
        setHistory((prev) => {
          const updated = [rec, ...prev].slice(0, 12);
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      } else {
        setIdx((n) => n + 1);
      }
    },
    [current, idx, items.length, results, track]
  );

  // Keyboard shortcuts: 1-4 select, 5 don't know, F2 replay
  useEffect(() => {
    if (phase !== "testing" || !current) return;
    const onKey = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const opt = options[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          handleAnswer(opt);
        }
      } else if (e.key === "5" || e.key === "0") {
        e.preventDefault();
        handleAnswer(null);
      } else if (e.key === "F2" || (e.ctrlKey && e.code === "Space")) {
        e.preventDefault();
        speakWord(current.word, { accent: "en-US", rate: 0.95 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, handleAnswer, options, phase]);

  const currentBaseVocab = estimate?.estimatedWords || history[0]?.estimatedWords || 4000;

  // Smart study plan math (modeled on idictation /main/solution heuristics)
  const plan = useMemo(() => {
    const todayMs = new Date().setHours(0, 0, 0, 0);
    const finishMs = new Date(finishDate).setHours(0, 0, 0, 0);
    const examMs = new Date(examDate).setHours(0, 0, 0, 0);
    const learnDays = Math.max(7, Math.round((finishMs - todayMs) / 86400000));
    const examDays = Math.max(learnDays, Math.round((examMs - todayMs) / 86400000));
    const gapWords = Math.max(300, targetWords - currentBaseVocab);
    const dailyNew = Math.ceil(gapWords / learnDays);
    // Ebbinghaus review multiplier (~2.4x steady state during learning window)
    const dailyReview = Math.round(dailyNew * 2.4);
    // ~0.45 min per new word + ~0.22 min per review word
    const dailyMinutes = Math.round(dailyNew * 0.45 + dailyReview * 0.22);
    const warnings: { level: "warn" | "danger"; text: string }[] = [];
    if (learnDays > 60) {
      warnings.push({
        level: "warn",
        text: "新学周期超过 60 天（2个月）：周期拉得过长会让后期艾宾浩斯复习雪球激增，建议浓缩至 45–60 天内完成新学。",
      });
    }
    if (dailyMinutes > 360) {
      warnings.push({
        level: "danger",
        text: `预计每日平均用时约 ${(dailyMinutes / 60).toFixed(1)} 小时（超过 6 小时），任务难度极高，建议延后新学完成日期或适度调低目标词汇量。`,
      });
    } else if (dailyMinutes > 180) {
      warnings.push({
        level: "warn",
        text: `预计每日平均用时约 ${(dailyMinutes / 60).toFixed(1)} 小时（超过 3 小时），负荷偏高，建议预留充足整块时间或微调计划。`,
      });
    }
    return { learnDays, examDays, gapWords, dailyNew, dailyReview, dailyMinutes, warnings };
  }, [currentBaseVocab, examDate, finishDate, targetWords]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#52525b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回首页
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#101113] sm:text-2xl">
              双轨词汇量快测 · 智能备考方案
            </h1>
            <p className="text-xs text-[#696a6d]">
              分别测量「阅读词汇量」与「听力词汇量」，自动对标雅思/四六级分数并生成防过载背词计划
            </p>
          </div>
        </div>
      </div>

      {phase === "lobby" && (
        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
          <section className="glass-panel rounded-[30px] p-6 sm:p-7">
            <h2 className="text-base font-semibold text-[#101113]">1. 选择评测轨道</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTrack("reading")}
                className={`rounded-2xl border p-4 text-left transition ${
                  track === "reading"
                    ? "border-[#0066d6] bg-[#0066d6]/[0.08] shadow-2xs"
                    : "border-black/[0.08] bg-white/75 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#101113]">
                  <BookOpen className="h-4 w-4 text-[#0066d6]" /> 阅读词汇量（看词辨义）
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#696a6d]">
                  看英文单词选中文释义，覆盖 Band 1–6 六个频段，快速摸清阅读真实底子。
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTrack("listening")}
                className={`rounded-2xl border p-4 text-left transition ${
                  track === "listening"
                    ? "border-violet-600 bg-violet-500/[0.08] shadow-2xs"
                    : "border-black/[0.08] bg-white/75 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#101113]">
                  <Headphones className="h-4 w-4 text-violet-600" /> 听力词汇量（听音辨义）
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#696a6d]">
                  隐藏英文拼写，只听发音选释义，专治“看得懂却听不出”的哑巴词汇盲区！
                </p>
              </button>
            </div>

            <h2 className="mt-6 text-base font-semibold text-[#101113]">
              2. 选择题量精度{" "}
              <span className="ml-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                直连全站分级大纲词池 · 每次随机不重样
              </span>
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {(
                [
                  { n: 24, title: "24 题极速测", sub: "约 1.5 分钟 · 6 阶每阶 4 词" },
                  { n: 36, title: "36 题标准测", sub: "约 2.5 分钟 · 6 阶每阶 6 词" },
                  { n: 60, title: "60 题精准测", sub: "约 4 分钟 · 6 阶每阶 10 词" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.n}
                  type="button"
                  onClick={() => setLength(opt.n)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    length === opt.n
                      ? "border-[#1d1d1f] bg-[#1d1d1f] text-white"
                      : "border-black/[0.08] bg-white/75 text-[#101113] hover:bg-white"
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.title}</div>
                  <div className={`mt-0.5 text-[11px] ${length === opt.n ? "text-white/75" : "text-[#696a6d]"}`}>
                    {opt.sub}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={loadingTest}
              onClick={startTest}
              className="glass-btn-dark mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-white disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {loadingTest
                ? "正在从全站 6 阶大纲词库抽题…"
                : `开始 ${track === "reading" ? "阅读" : "听力"}词汇量评测（${length} 题）`}
            </button>
            {poolSize > 0 && (
              <p className="mt-2 text-center text-[11px] text-emerald-700">
                动态分层词池已就绪：共 {poolSize.toLocaleString()} 个去重分级真词
              </p>
            )}

            <p className="mt-3 text-center text-[11px] text-[#8e8e93]">
              提示：不认识的词请直接点「以上都不认识」（快捷键 5），避免瞎猜导致估算偏高。
            </p>
          </section>

          {/* IELTS Reference & Local History */}
          <aside className="space-y-4">
            <div className="glass-panel rounded-[26px] p-5">
              <h3 className="text-sm font-semibold text-[#101113]">词汇量 ↔ 雅思/考试对照参考</h3>
              <div className="mt-3 space-y-2 text-xs">
                {[
                  { words: "3,500–4,500", band: "雅思 5.5–6.0", exam: "CET-4 稳过" },
                  { words: "5,200–6,500", band: "雅思 6.5", exam: "CET-6 / 考研达标" },
                  { words: "6,800–8,200", band: "雅思 7.0", exam: "考研高分 / 留学主力" },
                  { words: "8,500–10,000+", band: "雅思 7.5–8.5", exam: "托福 100+ / 经济学人" },
                ].map((row) => (
                  <div
                    key={row.words}
                    className="glass-subcard flex items-center justify-between rounded-xl px-3.5 py-2.5"
                  >
                    <span className="font-mono font-semibold text-[#101113]">{row.words}</span>
                    <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-medium text-[#0055b8]">
                      {row.band}
                    </span>
                    <span className="text-[#696a6d]">{row.exam}</span>
                  </div>
                ))}
              </div>
            </div>

            {history.length > 0 && (
              <div className="glass-panel rounded-[26px] p-5">
                <h3 className="text-sm font-semibold text-[#101113]">我的历史评测记录</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {history.slice(0, 5).map((h, i) => (
                    <li
                      key={i}
                      className="glass-subcard flex items-center justify-between rounded-xl px-3.5 py-2"
                    >
                      <div>
                        <span className="font-semibold text-[#101113]">
                          {h.track === "reading" ? "阅读" : "听力"} · {h.estimatedWords.toLocaleString()} 词
                        </span>
                        <p className="text-[10px] text-[#8e8e93]">{h.date}</p>
                      </div>
                      <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-semibold text-emerald-700">
                        约雅思 {h.ieltsBand}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {phase === "testing" && current && (
        <section className="glass-panel mx-auto max-w-2xl rounded-[32px] p-6 sm:p-8">
          <div className="flex items-center justify-between text-xs text-[#696a6d]">
            <span>
              第 <strong className="text-[#101113]">{idx + 1}</strong> / {items.length} 题 ·{" "}
              <span className="rounded-full bg-black/[0.05] px-2 py-0.5 font-medium text-[#101113]">
                {VOCAB_BAND_META[current.band].name}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPhase("lobby")}
              className="text-[#696a6d] underline hover:text-[#101113]"
            >
              退出重选
            </button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <div
              className="h-full rounded-full bg-[#0066d6] transition-all"
              style={{ width: `${Math.round(((idx + 1) / items.length) * 100)}%` }}
            />
          </div>

          <div className="mt-6 rounded-[26px] border border-white/70 bg-white/70 p-7 text-center">
            {track === "reading" ? (
              <>
                <h2 className="font-en-display text-4xl font-bold tracking-tight text-[#101113]">
                  {current.word}
                </h2>
                <p className="mt-1.5 text-sm text-[#696a6d]">{current.phonetic}</p>
                <button
                  type="button"
                  onClick={() => speakWord(current.word, { accent: "en-US", rate: 0.95 })}
                  className="glass-pill mt-4 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 听发音 (F2)
                </button>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/12 text-violet-600">
                  <Headphones className="h-8 w-8" />
                </div>
                <p className="mt-3 text-base font-semibold text-[#101113]">
                  请根据听到的英文发音，选出对应中文释义
                </p>
                <button
                  type="button"
                  onClick={() => speakWord(current.word, { accent: "en-US", rate: 0.92 })}
                  className="glass-pill mt-4 inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-medium text-[#101113]"
                >
                  <Volume2 className="h-4 w-4 text-violet-600" /> 重播发音 (F2)
                </button>
              </>
            )}
          </div>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {options.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="rounded-2xl border border-black/[0.08] bg-white/85 p-4 text-left text-sm font-medium text-[#101113] transition hover:border-[#0066d6] hover:bg-white"
              >
                <span className="mr-2 font-mono text-xs text-[#8e8e93]">{i + 1}.</span>
                {opt}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleAnswer(null)}
            className="mt-3 h-11 w-full rounded-2xl border border-dashed border-black/[0.15] bg-black/[0.025] text-xs font-medium text-[#696a6d] transition hover:bg-black/[0.05] hover:text-[#101113]"
          >
            [5] 以上都没有 / 不认识这个词（不猜更准确）
          </button>
        </section>
      )}

      {phase === "result" && estimate && (
        <div className="space-y-6">
          {/* Result Hero */}
          <section className="glass-panel rounded-[32px] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {track === "reading" ? "阅读词汇量评测完成" : "听力词汇量评测完成"}
                </span>
                <div className="mt-3 flex items-baseline gap-3">
                  <strong className="font-mono text-5xl font-bold tracking-tight text-[#101113]">
                    {estimate.estimatedWords.toLocaleString()}
                  </strong>
                  <span className="text-sm text-[#696a6d]">预估词汇量</span>
                </div>
                <p className="mt-2 text-sm text-[#52525b]">
                  对标水平：<strong className="text-[#0055b8]">雅思约 {estimate.ieltsBand}</strong> ·{" "}
                  {estimate.examMatch}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTrack(track === "reading" ? "listening" : "reading");
                    setPhase("lobby");
                  }}
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                >
                  再测{track === "reading" ? "听力" : "阅读"}词汇量
                </button>
                <button
                  type="button"
                  onClick={startTest}
                  className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 再测一次
                </button>
              </div>
            </div>

            {/* 6-Band Mastery Bar Breakdown */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {estimate.bandScores.map((b) => (
                <div key={b.band} className="glass-subcard rounded-2xl p-3.5">
                  <p className="text-[11px] font-medium text-[#696a6d]">
                    Band {b.band}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#8e8e93]">{VOCAB_BAND_META[b.band].level}</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07]">
                    <div
                      className={`h-full rounded-full ${
                        b.rate >= 75
                          ? "bg-emerald-500"
                          : b.rate >= 45
                          ? "bg-amber-500"
                          : "bg-red-500"
                      }`}
                      style={{ width: `${b.rate}%` }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-xs font-semibold text-[#101113]">
                    {b.rate}% <span className="font-normal text-[#8e8e93]">({b.correct}/{b.total})</span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Smart Study Plan Generator (modeled on /main/solution) */}
          <section className="glass-panel rounded-[32px] p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-[#0066d6]" />
              <h2 className="text-lg font-semibold text-[#101113]">
                基于当前水平的智能备考方案生成器
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#696a6d]">
              系统已自动代入你刚测出的 <strong>{currentBaseVocab.toLocaleString()}</strong> 词汇量，结合艾宾浩斯复习负荷实时测算每日任务。
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#696a6d]">目标词汇量</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[5500, 7000, 8500, 10000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTargetWords(v)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        targetWords === v
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.09]"
                      }`}
                    >
                      {v.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-[#696a6d]">
                  <Calendar className="h-3.5 w-3.5" /> 期望新学完成日期
                </label>
                <input
                  type="date"
                  value={finishDate}
                  onChange={(e) => setFinishDate(e.target.value)}
                  className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-xs outline-none"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-[#696a6d]">
                  <Calendar className="h-3.5 w-3.5" /> 目标考试日期
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="glass-input mt-1.5 h-10 w-full rounded-xl px-3 text-xs outline-none"
                />
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="glass-subcard rounded-2xl p-4">
                <p className="text-[11px] text-[#696a6d]">需补齐词汇缺口</p>
                <strong className="mt-1 block font-mono text-xl font-bold text-[#101113]">
                  +{plan.gapWords.toLocaleString()} 词
                </strong>
                <p className="mt-0.5 text-[10px] text-[#8e8e93]">新学周期 {plan.learnDays} 天</p>
              </div>
              <div className="glass-subcard rounded-2xl p-4">
                <p className="text-[11px] text-[#696a6d]">建议每日新学</p>
                <strong className="mt-1 block font-mono text-xl font-bold text-[#0055b8]">
                  {plan.dailyNew} 词/天
                </strong>
                <p className="mt-0.5 text-[10px] text-[#8e8e93]">约 {Math.max(1, Math.ceil(plan.dailyNew / 30))} 章节/天</p>
              </div>
              <div className="glass-subcard rounded-2xl p-4">
                <p className="text-[11px] text-[#696a6d]">稳态每日复习</p>
                <strong className="mt-1 block font-mono text-xl font-bold text-emerald-700">
                  约 {plan.dailyReview} 词/天
                </strong>
                <p className="mt-0.5 text-[10px] text-[#8e8e93]">含 FSRS 错词回刷</p>
              </div>
              <div className="glass-subcard rounded-2xl p-4">
                <p className="text-[11px] text-[#696a6d]">预计每日总耗时</p>
                <strong className="mt-1 block font-mono text-xl font-bold text-[#101113]">
                  {plan.dailyMinutes} 分钟
                </strong>
                <p className="mt-0.5 text-[10px] text-[#8e8e93]">
                  约 {(plan.dailyMinutes / 60).toFixed(1)} 小时/天
                </p>
              </div>
            </div>

            {plan.warnings.length > 0 && (
              <div className="mt-4 space-y-2">
                {plan.warnings.map((w, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2 rounded-2xl p-3.5 text-xs ${
                      w.level === "danger"
                        ? "bg-red-500/12 text-red-700"
                        : "bg-amber-500/12 text-amber-900"
                    }`}
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{w.text}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <Link
                href="/practice?vocab=ielts-core"
                className="glass-btn-dark inline-flex h-11 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
              >
                按计划去章节听写 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/practice?mode=sentence"
                className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#101113]"
              >
                去练句子精听/挖空
              </Link>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
