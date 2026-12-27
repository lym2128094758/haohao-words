"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Ear,
  Flame,
  Lightbulb,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  MINIMAL_PAIR_CATEGORIES,
  MINIMAL_PAIRS,
  MinimalPairCategoryId,
  MinimalPairItem,
} from "@/lib/minimal-pairs-data";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";
import { VoiceCompareRecorder } from "@/components/VoiceCompareRecorder";

const STORAGE_KEY = "haohao_minimal_pairs_progress_v1";

interface ProgressState {
  mastered: string[];
  wrong: string[];
}

function loadProgress(): ProgressState {
  if (typeof window === "undefined") return { mastered: [], wrong: [] };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
      wrong: Array.isArray(parsed.wrong) ? parsed.wrong : [],
    };
  } catch {
    return { mastered: [], wrong: [] };
  }
}

function saveProgress(next: ProgressState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanSpeechWord(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, "").trim();
}

export default function MinimalPairsPage() {
  const [selectedCat, setSelectedCat] = useState<"all" | MinimalPairCategoryId>("all");
  const [mode, setMode] = useState<"drill" | "atlas">("drill");
  const [audioUnit, setAudioUnit] = useState<"word" | "sentence">("word");
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [progress, setProgress] = useState<ProgressState>({ mastered: [], wrong: [] });
  const [searchQ, setSearchQ] = useState("");
  const [activeAtlasRecorderId, setActiveAtlasRecorderId] = useState<string | null>(null);

  // Blind-listening drill state
  const [roundSize, setRoundSize] = useState<number>(12);
  const [deck, setDeck] = useState<{ item: MinimalPairItem; answerSide: "A" | "B" }[]>([]);
  const [cursor, setCursor] = useState<number>(0);
  const [pickedSide, setPickedSide] = useState<"A" | "B" | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [sessionStats, setSessionStats] = useState<{ correct: number; wrong: number }>({
    correct: 0,
    wrong: 0,
  });
  const [roundDone, setRoundDone] = useState<boolean>(false);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const masteredSet = useMemo(() => new Set(progress.mastered), [progress.mastered]);
  const wrongSet = useMemo(() => new Set(progress.wrong), [progress.wrong]);
  const catMetaMap = useMemo(
    () => new Map(MINIMAL_PAIR_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const catPool = useMemo(
    () =>
      selectedCat === "all"
        ? MINIMAL_PAIRS
        : MINIMAL_PAIRS.filter((p) => p.category === selectedCat),
    [selectedCat]
  );

  const playTargetAudio = useCallback(
    (
      item: MinimalPairItem,
      side: "A" | "B",
      unitOverride?: "word" | "sentence",
      rate = 0.95
    ) => {
      const unit = unitOverride || audioUnit;
      // For stress_shift pairs (homographs like record n./v.), always speak carrier sentence so TTS produces exact noun vs verb stress!
      const forceSentence = item.category === "stress_shift";
      const text =
        unit === "sentence" || forceSentence
          ? side === "A"
            ? item.sentenceA
            : item.sentenceB
          : cleanSpeechWord(side === "A" ? item.wordA : item.wordB);
      speakWord(text, { accent, rate });
    },
    [audioUnit, accent]
  );

  const startRound = useCallback(
    (poolOverride?: MinimalPairItem[], sizeOverride?: number) => {
      const src = poolOverride || catPool;
      const size = Math.min(sizeOverride || roundSize, src.length);
      const wrongs = shuffle(src.filter((p) => wrongSet.has(p.id)));
      const unmastered = shuffle(src.filter((p) => !wrongSet.has(p.id) && !masteredSet.has(p.id)));
      const mastered = shuffle(src.filter((p) => masteredSet.has(p.id) && !wrongSet.has(p.id)));
      const nextDeck = [...wrongs, ...unmastered, ...mastered].slice(0, size).map((item) => ({
        item,
        answerSide: (Math.random() < 0.5 ? "A" : "B") as "A" | "B",
      }));
      setDeck(nextDeck);
      setCursor(0);
      setPickedSide(null);
      setSessionStats({ correct: 0, wrong: 0 });
      setRoundDone(false);
    },
    [catPool, roundSize, wrongSet, masteredSet]
  );

  useEffect(() => {
    if (mode === "drill") startRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCat, mode]);

  const currentCard = deck[cursor] || null;

  // Auto-play blind audio when advancing to a new pair
  useEffect(() => {
    if (mode !== "drill" || roundDone || !currentCard) return;
    const t = setTimeout(() => {
      playTargetAudio(currentCard.item, currentCard.answerSide);
    }, 180);
    return () => clearTimeout(t);
  }, [mode, roundDone, currentCard, playTargetAudio]);

  const handlePick = useCallback(
    (side: "A" | "B") => {
      if (!currentCard || pickedSide !== null) return;
      setPickedSide(side);
      const ok = side === currentCard.answerSide;
      setProgress((prev) => {
        const mSet = new Set(prev.mastered);
        const wSet = new Set(prev.wrong);
        if (ok) {
          mSet.add(currentCard.item.id);
          wSet.delete(currentCard.item.id);
        } else {
          wSet.add(currentCard.item.id);
          mSet.delete(currentCard.item.id);
        }
        const next = { mastered: Array.from(mSet), wrong: Array.from(wSet) };
        saveProgress(next);
        return next;
      });
      setSessionStats((s) => ({
        correct: s.correct + (ok ? 1 : 0),
        wrong: s.wrong + (ok ? 0 : 1),
      }));
      setStreak((s) => (ok ? s + 1 : 0));
      playFeedbackTone(ok ? "correct" : "wrong");
    },
    [currentCard, pickedSide]
  );

  const handleNext = useCallback(() => {
    if (cursor + 1 >= deck.length) setRoundDone(true);
    else {
      setCursor((c) => c + 1);
      setPickedSide(null);
    }
  }, [cursor, deck.length]);

  useEffect(() => {
    if (mode !== "drill" || roundDone || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (pickedSide === null) {
        if (e.key === "1" || e.key.toLowerCase() === "a") {
          e.preventDefault();
          handlePick("A");
        } else if (e.key === "2" || e.key.toLowerCase() === "b") {
          e.preventDefault();
          handlePick("B");
        } else if (e.key.toLowerCase() === "r") {
          e.preventDefault();
          playTargetAudio(currentCard.item, currentCard.answerSide);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, roundDone, currentCard, pickedSide, handlePick, handleNext, playTargetAudio]);

  const atlasList = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return catPool;
    return catPool.filter(
      (p) =>
        p.wordA.toLowerCase().includes(q) ||
        p.wordB.toLowerCase().includes(q) ||
        p.meaningA.toLowerCase().includes(q) ||
        p.meaningB.toLowerCase().includes(q) ||
        p.phoneticA.toLowerCase().includes(q) ||
        p.phoneticB.toLowerCase().includes(q) ||
        p.contrastLabel.toLowerCase().includes(q) ||
        p.mouthTip.toLowerCase().includes(q)
    );
  }, [catPool, searchQ]);

  return (
    <main className="mx-auto w-full max-w-[1380px] space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-800">
              <Ear className="h-3.5 w-3.5" /> PHONEMIC EAR LAB · 84 组最小对立组（168 词）
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#101113] sm:text-3xl">
              听音辨音标与最小对立组耳朵特训
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525b] sm:text-sm">
              专治中国考生最高频的 6 大听写盲区：长短元音、梅花音 /æ/ vs /e/、咬舌齿擦音 /θ/、流音 /l/ /r/、清浊尾音与名动重音移位。结合英/美真声 Neural TTS 盲听二选一与口型秘籍，彻底告别「听着一样、一拼就错」。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-[#101113]">
                {progress.mastered.length}
                <span className="text-xs font-normal text-[#8e8e93]"> / {MINIMAL_PAIRS.length}</span>
              </p>
              <p className="text-[10.5px] text-[#696a6d]">已听准对立组</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-rose-600">{progress.wrong.length}</p>
              <p className="text-[10.5px] text-[#696a6d]">听辨盲区</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-amber-600">
                <Flame className="h-4 w-4" /> {streak}
              </p>
              <p className="text-[10.5px] text-[#696a6d]">当前连对</p>
            </div>
          </div>
        </div>

        {/* 6 Blind-Spot Category Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCat === "all" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
            }`}
          >
            全部 84 组
          </button>
          {MINIMAL_PAIR_CATEGORIES.map((cat) => {
            const total = MINIMAL_PAIRS.filter((p) => p.category === cat.id).length;
            const done = MINIMAL_PAIRS.filter(
              (p) => p.category === cat.id && masteredSet.has(p.id)
            ).length;
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active ? "bg-[#0066d6] text-white shadow-xs" : "glass-pill text-[#3f3f46]"
                }`}
              >
                <span>{cat.name}</span>
                <span className={`font-mono text-[10.5px] ${active ? "text-white/85" : "text-[#8e8e93]"}`}>
                  {done}/{total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mode & Accent Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("drill")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "drill" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 盲听二选一特训
            </button>
            <button
              type="button"
              onClick={() => setMode("atlas")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "atlas" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" /> 全量 84 组音标对立图鉴
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-full bg-black/[0.05] p-0.5">
              {(["en-GB", "en-US"] as const).map((ac) => (
                <button
                  key={ac}
                  type="button"
                  onClick={() => setAccent(ac)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    accent === ac ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
                  }`}
                >
                  {ac === "en-GB" ? "英音 RP" : "美音 GA"}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-full bg-black/[0.05] p-0.5">
              {(
                [
                  ["word", "单词盲听"],
                  ["sentence", "整句语境盲听"],
                ] as const
              ).map(([u, label]) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setAudioUnit(u)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    audioUnit === u ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== MODE 1: BLIND LISTENING A/B DRILL ==================== */}
      {mode === "drill" && (
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          {roundDone ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#101113]">本轮音标盲听特训完成！</h2>
              <p className="mt-1 text-xs text-[#696a6d]">
                听准 <strong className="text-emerald-700">{sessionStats.correct}</strong> 组 · 听混{" "}
                <strong className="text-rose-600">{sessionStats.wrong}</strong> 组（辨音准确率{" "}
                {deck.length ? Math.round((sessionStats.correct / deck.length) * 100) : 0}%）
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startRound()}
                  className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 再练一轮（优先听混盲区）
                </button>
                <button
                  type="button"
                  onClick={() => setMode("atlas")}
                  className="glass-pill inline-flex h-10 items-center rounded-full px-5 text-xs font-medium"
                >
                  查看全部 84 组图鉴
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#1d1d1f] px-3 py-0.5 font-mono text-[11px] font-semibold text-white">
                    {cursor + 1} / {deck.length}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      catMetaMap.get(currentCard.item.category)?.badgeCls || ""
                    }`}
                  >
                    {catMetaMap.get(currentCard.item.category)?.name}
                  </span>
                  <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#101113]">
                    {currentCard.item.contrastLabel}
                  </span>
                </div>
                <select
                  value={roundSize}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setRoundSize(n);
                    startRound(catPool, n);
                  }}
                  className="h-8 rounded-full border border-black/[0.08] bg-white/80 px-3 text-[11px] text-[#3f3f46] outline-none"
                >
                  <option value={10}>每轮 10 组</option>
                  <option value={12}>每轮 12 组</option>
                  <option value={14}>单类全套 14 组</option>
                  <option value={25}>强化 25 组</option>
                </select>
              </div>

              {/* Central Blind Audio Console */}
              <div className="glass-subcard flex flex-col items-center gap-4 rounded-3xl p-6 text-center sm:p-8">
                <p className="text-xs font-medium text-[#696a6d]">
                  {currentCard.item.category === "stress_shift"
                    ? "请仔细听语境重音位置（前重为名词，后重为动词/形容词）"
                    : audioUnit === "sentence"
                    ? "请盲听整句，判断刚才听到的是哪一个词"
                    : "请仔细盲听目标发音，选出刚才读出的单词"}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      playTargetAudio(currentCard.item, currentCard.answerSide, undefined, 1.0)
                    }
                    className="glass-btn-dark inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold text-white shadow-md"
                  >
                    <Volume2 className="h-5 w-5" /> 播放盲听音频 (R)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playTargetAudio(currentCard.item, currentCard.answerSide, undefined, 0.72)
                    }
                    className="glass-pill inline-flex h-12 items-center gap-1.5 rounded-full px-5 font-mono text-xs font-semibold text-[#101113]"
                  >
                    0.72x 慢速辨音
                  </button>
                </div>
              </div>

              {/* A / B Choice Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                {(["A", "B"] as const).map((side) => {
                  const word = side === "A" ? currentCard.item.wordA : currentCard.item.wordB;
                  const phon =
                    side === "A" ? currentCard.item.phoneticA : currentCard.item.phoneticB;
                  const mean =
                    side === "A" ? currentCard.item.meaningA : currentCard.item.meaningB;
                  const sent =
                    side === "A" ? currentCard.item.sentenceA : currentCard.item.sentenceB;
                  const isAnswer = currentCard.answerSide === side;
                  const isPicked = pickedSide === side;

                  let cls =
                    "border-black/[0.08] bg-white/85 hover:border-[#0066d6]/60 hover:bg-white";
                  if (pickedSide !== null) {
                    if (isAnswer) {
                      cls = "border-emerald-600 bg-emerald-500/12 ring-2 ring-emerald-500/25";
                    } else if (isPicked && !isAnswer) {
                      cls = "border-rose-500 bg-rose-500/12";
                    } else {
                      cls = "border-black/[0.06] bg-white/60 opacity-80";
                    }
                  }

                  return (
                    <div
                      key={side}
                      onClick={() => pickedSide === null && handlePick(side)}
                      className={`rounded-3xl border p-5 transition ${
                        pickedSide === null ? "cursor-pointer" : ""
                      } ${cls}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.06] font-mono text-xs font-bold text-[#101113]">
                          {side === "A" ? "1" : "2"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {pickedSide !== null && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playTargetAudio(currentCard.item, side, undefined, 0.95);
                              }}
                              className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium"
                            >
                              <Volume2 className="h-3 w-3 text-[#0066d6]" /> 对比听 {side}
                            </button>
                          )}
                          {pickedSide !== null && isAnswer && (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          )}
                          {pickedSide !== null && isPicked && !isAnswer && (
                            <XCircle className="h-5 w-5 text-rose-600" />
                          )}
                        </div>
                      </div>

                      <p className="mt-3 font-en-display text-2xl font-bold text-[#101113]">
                        {word}
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#0055b8]">{phon}</p>
                      <p className="mt-1 text-xs text-[#52525b]">{mean}</p>

                      {pickedSide !== null && (
                        <p
                          onClick={(e) => {
                            e.stopPropagation();
                            speakWord(sent, { accent, rate: 0.95 });
                          }}
                          className="mt-3 cursor-pointer rounded-xl bg-black/[0.035] px-3 py-2 font-en-display text-xs leading-relaxed text-[#27272a] hover:text-[#0055b8]"
                        >
                          {sent}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Mouth Articulation Tip, Native-vs-Self A/B Recorder & Next Button */}
              {pickedSide !== null && (
                <div className="space-y-3">
                  <div className="glass-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0066d6]/20 p-4 sm:p-5">
                    <p className="flex min-w-0 flex-1 items-start gap-2 text-xs leading-relaxed text-amber-950">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        <strong>发音口型与听辨诀窍：</strong>
                        {currentCard.item.mouthTip}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="glass-btn-dark inline-flex h-10 shrink-0 items-center rounded-full px-6 text-xs font-semibold text-white"
                    >
                      {cursor + 1 >= deck.length ? "查看本轮战报" : "下一组 (Enter) →"}
                    </button>
                  </div>

                  <VoiceCompareRecorder
                    resetKey={`drill-${cursor}-${currentCard.item.id}`}
                    referenceTexts={
                      currentCard.item.category === "stress_shift" || audioUnit === "sentence"
                        ? [currentCard.item.sentenceA, currentCard.item.sentenceB]
                        : [
                            cleanSpeechWord(currentCard.item.wordA),
                            cleanSpeechWord(currentCard.item.wordB),
                          ]
                    }
                    referenceLabel={`原声 ${currentCard.item.wordA} / ${currentCard.item.wordB}`}
                    accent={accent}
                    rate={0.92}
                    compact
                  />
                </div>
              )}

              {pickedSide === null && (
                <p className="text-center text-[11px] text-[#8e8e93]">
                  快捷键：<kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">1</kbd> 选左项 ·{" "}
                  <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">2</kbd> 选右项 ·{" "}
                  <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">R</kbd> 重播盲听音频
                </p>
              )}
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== MODE 2: FULL 84 PAIRS ATLAS ==================== */}
      {mode === "atlas" && (
        <section className="glass-panel space-y-4 rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="搜单词、音标或口型要点（如 sheep / θ / 重音）"
                className="h-10 w-full rounded-full border border-black/[0.08] bg-white/85 pl-10 pr-4 text-xs outline-none focus:border-[#0066d6]"
              />
            </div>
            <span className="text-xs text-[#696a6d]">
              共 <strong className="text-[#101113]">{atlasList.length}</strong> 组最小对立组 · 点击左右按钮交替连听辨音
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {atlasList.map((item) => {
              const meta = catMetaMap.get(item.category);
              const mastered = masteredSet.has(item.id);
              return (
                <article key={item.id} className="glass-subcard space-y-2.5 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta?.badgeCls || ""}`}>
                        {meta?.short}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#101113]">
                        {item.contrastLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveAtlasRecorderId((cur) => (cur === item.id ? null : item.id))
                        }
                        className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[10px] font-semibold transition ${
                          activeAtlasRecorderId === item.id
                            ? "bg-[#0066d6] text-white"
                            : "bg-[#0066d6]/10 text-[#0055b8] hover:bg-[#0066d6]/18"
                        }`}
                      >
                        <Mic className="h-3 w-3" /> {activeAtlasRecorderId === item.id ? "收起录读" : "AB 录读对比"}
                      </button>
                      {mastered && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> 已听准
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => playTargetAudio(item, "A")}
                      className="rounded-xl border border-black/[0.07] bg-white/85 p-3 text-left transition hover:border-[#0066d6]/50 hover:bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="font-en-display text-base text-[#101113]">
                          {item.wordA}
                        </strong>
                        <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" />
                      </div>
                      <p className="font-mono text-xs text-[#0055b8]">{item.phoneticA}</p>
                      <p className="mt-0.5 text-[11px] text-[#696a6d]">{item.meaningA}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => playTargetAudio(item, "B")}
                      className="rounded-xl border border-black/[0.07] bg-white/85 p-3 text-left transition hover:border-[#0066d6]/50 hover:bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="font-en-display text-base text-[#101113]">
                          {item.wordB}
                        </strong>
                        <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" />
                      </div>
                      <p className="font-mono text-xs text-[#0055b8]">{item.phoneticB}</p>
                      <p className="mt-0.5 text-[11px] text-[#696a6d]">{item.meaningB}</p>
                    </button>
                  </div>

                  <p className="rounded-xl bg-amber-500/[0.09] px-3 py-1.5 text-[11px] text-amber-950">
                    <strong>辨音口诀：</strong>
                    {item.mouthTip}
                  </p>

                  {activeAtlasRecorderId === item.id && (
                    <VoiceCompareRecorder
                      resetKey={`atlas-${item.id}`}
                      referenceTexts={
                        item.category === "stress_shift" || audioUnit === "sentence"
                          ? [item.sentenceA, item.sentenceB]
                          : [cleanSpeechWord(item.wordA), cleanSpeechWord(item.wordB)]
                      }
                      referenceLabel={`原声 ${item.wordA} / ${item.wordB}`}
                      accent={accent}
                      rate={0.92}
                      compact
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
