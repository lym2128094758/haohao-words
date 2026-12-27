"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Download,
  Flame,
  Headphones,
  Keyboard,
  Lightbulb,
  Link2,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  ALL_COLLOCATIONS,
  COLLOCATION_TRACKS,
  CollocationItem,
  CollocationTrackId,
} from "@/lib/collocations-data";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";
import {
  exportWordListAnkiTsv,
  exportWordListEudicCsv,
  exportWordListMaiMemoTxt,
} from "@/lib/word-export";
import { READER_HANDOFF_KEY, saveCustomArticleHistory } from "@/lib/daily-goal";
import { useToast } from "@/components/ToastProvider";
import { OfflineCacheButton } from "@/components/OfflineCacheButton";
import type { WalkmanWord } from "@/components/AudioWalkmanPlayer";

const AudioWalkmanPlayer = dynamic(
  () => import("@/components/AudioWalkmanPlayer").then((m) => m.AudioWalkmanPlayer),
  { ssr: false }
);

const STORAGE_KEY = "haohao_collocations_progress_v1";

type LabMode = "cloze" | "dictation" | "browse";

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
    // ignore storage quota errors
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

function normalizeAns(s: string): string {
  return String(s || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export default function CollocationsLabPage() {
  const router = useRouter();
  const toast = useToast();

  const [selectedTrack, setSelectedTrack] = useState<"all" | CollocationTrackId>("all");
  const [mode, setMode] = useState<LabMode>("cloze");
  const [progress, setProgress] = useState<ProgressState>({ mastered: [], wrong: [] });

  // Browse filters
  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unmastered" | "wrong">("all");
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  // Quiz / Dictation session state
  const [roundSize, setRoundSize] = useState<number>(12);
  const [deck, setDeck] = useState<CollocationItem[]>([]);
  const [cursor, setCursor] = useState<number>(0);
  const [options, setOptions] = useState<string[]>([]);
  const [chosenOpt, setChosenOpt] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState<string>("");
  const [dictationResult, setDictationResult] = useState<"correct" | "wrong" | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [sessionStats, setSessionStats] = useState<{ correct: number; wrong: number }>({
    correct: 0,
    wrong: 0,
  });
  const [roundDone, setRoundDone] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const masteredSet = useMemo(() => new Set(progress.mastered), [progress.mastered]);
  const wrongSet = useMemo(() => new Set(progress.wrong), [progress.wrong]);

  const trackPool = useMemo(
    () =>
      selectedTrack === "all"
        ? ALL_COLLOCATIONS
        : ALL_COLLOCATIONS.filter((c) => c.track === selectedTrack),
    [selectedTrack]
  );

  const trackMetaMap = useMemo(
    () => new Map(COLLOCATION_TRACKS.map((t) => [t.id, t])),
    []
  );

  const startRound = useCallback(
    (poolOverride?: CollocationItem[], sizeOverride?: number) => {
      const src = poolOverride || trackPool;
      const size = Math.min(sizeOverride || roundSize, src.length);
      // Prioritize previously wrong -> unmastered -> mastered
      const wrongs = shuffle(src.filter((c) => wrongSet.has(c.id)));
      const unmastered = shuffle(src.filter((c) => !wrongSet.has(c.id) && !masteredSet.has(c.id)));
      const mastered = shuffle(src.filter((c) => masteredSet.has(c.id) && !wrongSet.has(c.id)));
      const chosen = [...wrongs, ...unmastered, ...mastered].slice(0, size);
      setDeck(chosen);
      setCursor(0);
      setChosenOpt(null);
      setTypedInput("");
      setDictationResult(null);
      setSessionStats({ correct: 0, wrong: 0 });
      setRoundDone(false);
    },
    [trackPool, roundSize, wrongSet, masteredSet]
  );

  // Initialize deck when track or mode changes into cloze/dictation
  useEffect(() => {
    if (mode !== "browse") {
      startRound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrack, mode]);

  const currentItem: CollocationItem | null = deck[cursor] || null;

  // Build shuffled 4 choices for current cloze question
  useEffect(() => {
    if (!currentItem) {
      setOptions([]);
      return;
    }
    setOptions(shuffle([currentItem.blanked, ...currentItem.distractors]));
    setChosenOpt(null);
    setTypedInput("");
    setDictationResult(null);
    if (mode === "dictation") {
      setTimeout(() => {
        speakWord(currentItem.example, { accent: "en-GB", rate: 0.95 });
        inputRef.current?.focus();
      }, 150);
    }
  }, [currentItem, mode]);

  const markOutcome = useCallback((id: string, ok: boolean) => {
    setProgress((prev) => {
      const mSet = new Set(prev.mastered);
      const wSet = new Set(prev.wrong);
      if (ok) {
        mSet.add(id);
        wSet.delete(id);
      } else {
        wSet.add(id);
        mSet.delete(id);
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
  }, []);

  const handleSelectOption = useCallback(
    (opt: string) => {
      if (!currentItem || chosenOpt !== null) return;
      setChosenOpt(opt);
      const ok = opt === currentItem.blanked;
      markOutcome(currentItem.id, ok);
      speakWord(currentItem.example, { accent: "en-GB", rate: 1.0 });
    },
    [currentItem, chosenOpt, markOutcome]
  );

  const handleSubmitDictation = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!currentItem || dictationResult !== null) return;
      const ans = normalizeAns(typedInput);
      if (!ans) return;
      const ok =
        ans === normalizeAns(currentItem.blanked) ||
        ans === normalizeAns(currentItem.phrase);
      setDictationResult(ok ? "correct" : "wrong");
      markOutcome(currentItem.id, ok);
      if (!ok) {
        speakWord(currentItem.phrase, { accent: "en-GB", rate: 0.9 });
      }
    },
    [currentItem, dictationResult, typedInput, markOutcome]
  );

  const handleNext = useCallback(() => {
    if (cursor + 1 >= deck.length) {
      setRoundDone(true);
    } else {
      setCursor((c) => c + 1);
    }
  }, [cursor, deck.length]);

  // Keyboard shortcuts (1-4 select choice, Enter next) in Cloze mode
  useEffect(() => {
    if (mode !== "cloze" || roundDone || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (chosenOpt === null && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (options[idx]) {
          e.preventDefault();
          handleSelectOption(options[idx]);
        }
      } else if (chosenOpt !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, roundDone, currentItem, chosenOpt, options, handleSelectOption, handleNext]);

  const browseList = useMemo(() => {
    let list = trackPool;
    if (statusFilter === "unmastered") {
      list = list.filter((c) => !masteredSet.has(c.id));
    } else if (statusFilter === "wrong") {
      list = list.filter((c) => wrongSet.has(c.id));
    }
    const q = searchQ.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (c) =>
          c.phrase.toLowerCase().includes(q) ||
          c.meaningCn.toLowerCase().includes(q) ||
          c.example.toLowerCase().includes(q) ||
          c.examTip.toLowerCase().includes(q)
      );
    }
    return list;
  }, [trackPool, statusFilter, searchQ, masteredSet, wrongSet]);

  const toggleMasteredManual = (id: string) => {
    setProgress((prev) => {
      const mSet = new Set(prev.mastered);
      const wSet = new Set(prev.wrong);
      if (mSet.has(id)) {
        mSet.delete(id);
      } else {
        mSet.add(id);
        wSet.delete(id);
      }
      const next = { mastered: Array.from(mSet), wrong: Array.from(wSet) };
      saveProgress(next);
      return next;
    });
  };

  const walkmanWords: WalkmanWord[] = useMemo(
    () =>
      browseList.slice(0, 60).map((c, idx) => ({
        id: idx + 1,
        word: c.phrase,
        phonetic: c.level,
        meaning: c.meaningCn,
        example: c.example,
        example_cn: c.exampleCn,
      })),
    [browseList]
  );

  const sendTrackToSentenceListening = () => {
    const sample = browseList.slice(0, 20);
    if (!sample.length) return;
    const text = sample.map((c) => c.example).join("\n");
    const trackName =
      selectedTrack === "all"
        ? "高频搭配精选 20 句"
        : `${trackMetaMap.get(selectedTrack)?.name || "搭配"} · 20 句`;
    saveCustomArticleHistory(text, sample.length, trackName);
    if (typeof window !== "undefined") {
      localStorage.setItem(READER_HANDOFF_KEY, text);
    }
    toast.success(`已将 ${sample.length} 条搭配真题例句送入精听模式`);
    router.push("/practice?mode=sentence&source=handoff");
  };

  const currentTrackLabel =
    selectedTrack === "all"
      ? "全站 210 组高频搭配"
      : trackMetaMap.get(selectedTrack)?.name || "高频搭配";

  const exportItems = useMemo(
    () =>
      browseList.map((c) => ({
        word: c.phrase,
        phonetic: `[${c.level}]`,
        meaning: `${c.meaningCn}（${c.examTip}）`,
        example: `${c.example} ${c.exampleCn}`,
        tag: trackMetaMap.get(c.track)?.short || "搭配",
      })),
    [browseList, trackMetaMap]
  );

  return (
    <main className="mx-auto w-full max-w-[1380px] space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0066d6]/12 px-3 py-1 text-[11px] font-semibold text-[#0055b8]">
              <Link2 className="h-3.5 w-3.5" /> COLLOCATION LAB · 210 组真题高频固定搭配
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#101113] sm:text-3xl">
              高频动词短语与学术固定搭配实战
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525b] sm:text-sm">
              专攻完形介词陷阱、学术写作地道动宾搭配、一词多义动词短语与雅思听口场景。每组均配真实考场双语例句、干扰项辨析与 Neural TTS 真声朗读。
            </p>
          </div>

          {/* Mastery KPI Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-[#101113]">
                {progress.mastered.length}
                <span className="text-xs font-normal text-[#8e8e93]"> / {ALL_COLLOCATIONS.length}</span>
              </p>
              <p className="text-[10.5px] text-[#696a6d]">已掌握搭配</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-rose-600">{progress.wrong.length}</p>
              <p className="text-[10.5px] text-[#696a6d]">待攻克陷阱</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-amber-600">
                <Flame className="h-4 w-4" /> {streak}
              </p>
              <p className="text-[10.5px] text-[#696a6d]">当前连对</p>
            </div>
          </div>
        </div>

        {/* 6 Exam Track Selector */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedTrack("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedTrack === "all"
                ? "glass-btn-dark text-white"
                : "glass-pill text-[#52525b] hover:text-[#101113]"
            }`}
          >
            全部赛道 ({ALL_COLLOCATIONS.length})
          </button>
          {COLLOCATION_TRACKS.map((tr) => {
            const count = ALL_COLLOCATIONS.filter((c) => c.track === tr.id).length;
            const done = ALL_COLLOCATIONS.filter(
              (c) => c.track === tr.id && masteredSet.has(c.id)
            ).length;
            const active = selectedTrack === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => setSelectedTrack(tr.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#0066d6] text-white shadow-xs"
                    : "glass-pill text-[#3f3f46] hover:text-[#101113]"
                }`}
              >
                <span>{tr.name}</span>
                <span className={`font-mono text-[10.5px] ${active ? "text-white/85" : "text-[#8e8e93]"}`}>
                  {done}/{count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mode Switcher + Quick Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("cloze")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "cloze" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 语境挖空选配（4选1）
            </button>
            <button
              type="button"
              onClick={() => setMode("dictation")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "dictation" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" /> 听音拼写搭配
            </button>
            <button
              type="button"
              onClick={() => setMode("browse")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "browse" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> 全量词典检索 ({trackPool.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWalkmanOpen(true)}
              className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]"
            >
              <Headphones className="h-3.5 w-3.5" /> 本组磨耳朵连播
            </button>
            <OfflineCacheButton
              packId={`collocations-${selectedTrack}`}
              title={`高频搭配 · ${currentTrackLabel}`}
              href="/collocations"
              items={trackPool.map((c) => ({
                word: c.phrase,
                meaning: c.meaningCn,
                example: c.example,
              }))}
              accent="en-GB"
              includeExamples
              maxItems={35}
              label="离线缓存本组"
            />
            <button
              type="button"
              onClick={sendTrackToSentenceListening}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 送去整句精听
            </button>
          </div>
        </div>
      </section>

      {/* ==================== MODE 1 & MODE 2: INTERACTIVE TRAINING ==================== */}
      {mode !== "browse" && (
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          {roundDone ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#101113]">本轮搭配特训完成！</h2>
              <p className="mt-1 text-xs text-[#696a6d]">
                {currentTrackLabel} · 共 {deck.length} 组 · 正确{" "}
                <strong className="text-emerald-700">{sessionStats.correct}</strong> · 踩坑{" "}
                <strong className="text-rose-600">{sessionStats.wrong}</strong>（正确率{" "}
                {deck.length ? Math.round((sessionStats.correct / deck.length) * 100) : 0}%）
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startRound()}
                  className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 再来一轮（优先易错未掌握）
                </button>
                <button
                  type="button"
                  onClick={() => setMode("browse")}
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#101113]"
                >
                  浏览全部 {trackPool.length} 组
                </button>
              </div>
            </div>
          ) : currentItem ? (
            <div className="mx-auto max-w-3xl space-y-6">
              {/* Top Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#1d1d1f] px-3 py-0.5 font-mono text-[11px] font-semibold text-white">
                    {cursor + 1} / {deck.length}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      trackMetaMap.get(currentItem.track)?.badgeCls || "bg-black/[0.06]"
                    }`}
                  >
                    {trackMetaMap.get(currentItem.track)?.name}
                  </span>
                  <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] text-[#52525b]">
                    {currentItem.level}
                  </span>
                  {wrongSet.has(currentItem.id) && (
                    <span className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700">
                      曾错陷阱
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={roundSize}
                    onChange={(e) => {
                      const nextSize = Number(e.target.value);
                      setRoundSize(nextSize);
                      startRound(trackPool, nextSize);
                    }}
                    className="h-8 rounded-full border border-black/[0.08] bg-white/80 px-3 text-[11px] text-[#3f3f46] outline-none"
                  >
                    <option value={10}>每轮 10 题</option>
                    <option value={12}>每轮 12 题</option>
                    <option value={20}>每轮 20 题</option>
                    <option value={35}>整组 35 题</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => speakWord(currentItem.example, { accent: "en-GB", rate: 1.0 })}
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 听整句
                  </button>
                  <button
                    type="button"
                    onClick={() => speakWord(currentItem.example, { accent: "en-GB", rate: 0.75 })}
                    className="glass-pill inline-flex h-8 items-center rounded-full px-2.5 font-mono text-[10.5px] text-[#52525b]"
                  >
                    0.75x
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                <div
                  className="h-full rounded-full bg-[#0066d6] transition-all duration-300"
                  style={{ width: `${((cursor + 1) / Math.max(1, deck.length)) * 100}%` }}
                />
              </div>

              {/* Prompt Card */}
              <div className="glass-subcard space-y-3 rounded-3xl p-5 sm:p-7">
                <p className="text-xs font-medium text-[#696a6d]">
                  目标中文搭配：<strong className="text-[#101113]">{currentItem.meaningCn}</strong>
                </p>
                <p className="font-en-display text-lg leading-relaxed text-[#101113] sm:text-[22px]">
                  {(() => {
                    const revealed =
                      mode === "cloze" ? chosenOpt !== null : dictationResult !== null;
                    const parts = currentItem.promptTemplate.split("___");
                    return (
                      <>
                        {parts[0]}
                        <span
                          className={`mx-1 inline-block min-w-[78px] rounded-xl border-b-2 px-3 py-0.5 text-center font-bold transition ${
                            revealed
                              ? "border-emerald-600 bg-emerald-500/15 text-emerald-900"
                              : "border-[#0066d6] bg-[#0066d6]/10 text-[#0055b8]"
                          }`}
                        >
                          {revealed ? currentItem.blanked : "______"}
                        </span>
                        {parts[1]}
                      </>
                    );
                  })()}
                </p>
                <p className="text-xs text-[#52525b] sm:text-[13.5px]">{currentItem.exampleCn}</p>
              </div>

              {/* Mode 1: 4-Choice Trap Selector */}
              {mode === "cloze" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {options.map((opt, idx) => {
                    const isCorrect = opt === currentItem.blanked;
                    const isPicked = chosenOpt === opt;
                    let cls =
                      "border-black/[0.08] bg-white/80 hover:border-[#0066d6]/50 hover:bg-white text-[#101113]";
                    if (chosenOpt !== null) {
                      if (isCorrect) {
                        cls =
                          "border-emerald-600 bg-emerald-500/12 text-emerald-950 ring-1 ring-emerald-500/30";
                      } else if (isPicked && !isCorrect) {
                        cls = "border-rose-500 bg-rose-500/12 text-rose-900";
                      } else {
                        cls = "border-black/[0.05] bg-black/[0.02] text-[#a1a1aa]";
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={chosenOpt !== null}
                        onClick={() => handleSelectOption(opt)}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition ${cls}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/[0.06] font-mono text-[11px] font-semibold">
                            {idx + 1}
                          </span>
                          <span className="font-en-display text-base font-semibold">{opt}</span>
                        </div>
                        {chosenOpt !== null && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                        {chosenOpt !== null && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Mode 2: Audio Dictation Input */
                <form onSubmit={handleSubmitDictation} className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={inputRef}
                      value={typedInput}
                      disabled={dictationResult !== null}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder={`听音填写空缺词（可填 "${currentItem.blanked.slice(0, 1)}..." 或完整搭配）`}
                      className="h-12 min-w-0 flex-1 rounded-2xl border border-black/[0.12] bg-white/90 px-4 font-en-display text-base outline-none focus:border-[#0066d6] disabled:bg-black/[0.03]"
                    />
                    {dictationResult === null ? (
                      <button
                        type="submit"
                        disabled={!typedInput.trim()}
                        className="glass-btn-dark h-12 rounded-2xl px-6 text-xs font-semibold text-white disabled:opacity-45"
                      >
                        提交核对
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="glass-btn-dark h-12 rounded-2xl px-6 text-xs font-semibold text-white"
                      >
                        下一题 →
                      </button>
                    )}
                  </div>
                  {dictationResult === null && (
                    <div className="flex items-center justify-between text-[11px] text-[#8e8e93]">
                      <span>提示：完整搭配共 {currentItem.phrase.split(" ").length} 个词，空缺处为 {currentItem.blanked.length} 字符</span>
                      <button
                        type="button"
                        onClick={() => speakWord(currentItem.phrase, { accent: "en-GB", rate: 0.85 })}
                        className="font-medium text-[#0066d6] hover:underline"
                      >
                        单听搭配发音
                      </button>
                    </div>
                  )}
                </form>
              )}

              {/* Instant Explanation & Exam Trap Card */}
              {(chosenOpt !== null || dictationResult !== null) && (
                <div className="glass-subcard space-y-3 rounded-2xl border border-[#0066d6]/20 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-en-display text-lg font-bold text-[#101113]">
                        {currentItem.phrase}
                      </span>
                      <span className="text-xs font-medium text-[#0055b8]">
                        {currentItem.meaningCn}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakWord(currentItem.phrase, { accent: "en-GB" })}
                        className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px]"
                      >
                        <Volume2 className="h-3 w-3 text-[#0066d6]" /> 读搭配
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="glass-btn-dark inline-flex h-9 items-center gap-1 rounded-full px-5 text-xs font-semibold text-white"
                    >
                      {cursor + 1 >= deck.length ? "查看本轮战报" : "下一题 (Enter) →"}
                    </button>
                  </div>

                  <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>考场陷阱辨析：</strong>
                      {currentItem.examTip}
                    </span>
                  </p>
                </div>
              )}

              {mode === "cloze" && chosenOpt === null && (
                <p className="text-center text-[11px] text-[#8e8e93]">
                  快捷键：按键盘 <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">1</kbd>–
                  <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">4</kbd> 速选，
                  <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">Enter</kbd> 进入下一题
                </p>
              )}
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== MODE 3: FULL 210 COLLOCATION DICTIONARY & EXPORT ==================== */}
      {mode === "browse" && (
        <section className="glass-panel space-y-4 rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="搜英文搭配、中文释义或陷阱口诀（如 adhere / 平衡）"
                className="h-10 w-full rounded-full border border-black/[0.08] bg-white/85 pl-10 pr-4 text-xs outline-none focus:border-[#0066d6]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "全部"],
                  ["unmastered", "未掌握"],
                  ["wrong", "曾错陷阱"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition ${
                    statusFilter === id
                      ? "bg-[#1d1d1f] text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  exportWordListAnkiTsv(exportItems, currentTrackLabel);
                  toast.success(`已导出 ${exportItems.length} 组搭配为 Anki .tsv`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> Anki
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListEudicCsv(exportItems, currentTrackLabel);
                  toast.success(`已导出 ${exportItems.length} 组搭配为欧路 CSV`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> 欧路
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListMaiMemoTxt(exportItems, currentTrackLabel);
                  toast.success(`已导出 ${exportItems.length} 组搭配为墨墨分章 TXT`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> 墨墨
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#696a6d]">
            当前展示 <strong className="text-[#101113]">{browseList.length}</strong> 组真题高频搭配
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {browseList.map((item) => {
              const mastered = masteredSet.has(item.id);
              const wrong = wrongSet.has(item.id);
              const meta = trackMetaMap.get(item.track);
              return (
                <article
                  key={item.id}
                  className="glass-subcard flex flex-col justify-between gap-2.5 rounded-2xl p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="font-en-display text-base font-bold text-[#101113]">
                          {item.phrase}
                        </strong>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta?.badgeCls || ""}`}>
                          {meta?.short}
                        </span>
                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-[#52525b]">
                          {item.level}
                        </span>
                        {wrong && (
                          <span className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            易错
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakWord(item.phrase, { accent: "en-GB" })}
                          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                          title="朗读搭配"
                        >
                          <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMasteredManual(item.id)}
                          className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-medium transition ${
                            mastered
                              ? "bg-emerald-500/15 text-emerald-800"
                              : "bg-black/[0.05] text-[#696a6d] hover:bg-black/[0.09]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" /> {mastered ? "已掌握" : "标掌握"}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs font-semibold text-[#0055b8]">{item.meaningCn}</p>
                    <p
                      onClick={() => speakWord(item.example, { accent: "en-GB" })}
                      className="cursor-pointer font-en-display text-[13px] leading-relaxed text-[#27272a] hover:text-[#0055b8]"
                      title="点击朗读整句"
                    >
                      {item.example}
                    </p>
                    <p className="text-[11.5px] text-[#696a6d]">{item.exampleCn}</p>
                  </div>

                  <p className="rounded-xl bg-amber-500/[0.09] px-3 py-1.5 text-[11px] leading-relaxed text-amber-950">
                    <strong>陷阱提示：</strong>
                    {item.examTip}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {walkmanOpen && (
        <AudioWalkmanPlayer
          open={walkmanOpen}
          words={walkmanWords}
          title={`高频搭配磨耳朵 · ${currentTrackLabel}`}
          onClose={() => setWalkmanOpen(false)}
        />
      )}
    </main>
  );
}
