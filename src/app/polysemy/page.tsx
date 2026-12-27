"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Download,
  Flame,
  Headphones,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  ALL_POLYSEMY,
  POLYSEMY_CATEGORIES,
  PolysemyCategoryId,
  PolysemyItem,
} from "@/lib/polysemy-data";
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

const STORAGE_KEY = "haohao_polysemy_progress_v1";

type PolysemyMode = "quiz" | "compare" | "browse";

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

function highlightTargetWord(sentence: string, word: string): React.ReactNode {
  const rootStem = word.replace(/s$|ed$|ing$/i, "");
  const escaped = rootStem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return sentence;
  const re = new RegExp(`(\\b${escaped}[a-z]*\\b)`, "gi");
  const parts = sentence.split(re);
  return parts.map((p, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-md bg-[#0066d6]/14 px-1.5 py-0.5 font-bold text-[#004ea8]"
      >
        {p}
      </mark>
    ) : (
      <React.Fragment key={idx}>{p}</React.Fragment>
    )
  );
}

export default function PolysemyTrapPage() {
  const router = useRouter();
  const toast = useToast();

  const [selectedCat, setSelectedCat] = useState<"all" | PolysemyCategoryId>("all");
  const [mode, setMode] = useState<PolysemyMode>("quiz");
  const [progress, setProgress] = useState<ProgressState>({ mastered: [], wrong: [] });

  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unmastered" | "wrong">("all");
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  // Quiz state
  const [roundSize, setRoundSize] = useState<number>(12);
  const [deck, setDeck] = useState<PolysemyItem[]>([]);
  const [cursor, setCursor] = useState<number>(0);
  const [options, setOptions] = useState<{ text: string; isCommonTrap: boolean }[]>([]);
  const [chosenOpt, setChosenOpt] = useState<string | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [sessionStats, setSessionStats] = useState<{ correct: number; wrong: number }>({
    correct: 0,
    wrong: 0,
  });
  const [roundDone, setRoundDone] = useState<boolean>(false);

  // Compare mode flip index
  const [compareIdx, setCompareIdx] = useState<number>(0);
  const [compareRevealed, setCompareRevealed] = useState<boolean>(false);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const masteredSet = useMemo(() => new Set(progress.mastered), [progress.mastered]);
  const wrongSet = useMemo(() => new Set(progress.wrong), [progress.wrong]);
  const catMetaMap = useMemo(
    () => new Map(POLYSEMY_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const catPool = useMemo(
    () =>
      selectedCat === "all"
        ? ALL_POLYSEMY
        : ALL_POLYSEMY.filter((p) => p.category === selectedCat),
    [selectedCat]
  );

  const startRound = useCallback(
    (poolOverride?: PolysemyItem[], sizeOverride?: number) => {
      const src = poolOverride || catPool;
      const size = Math.min(sizeOverride || roundSize, src.length);
      const wrongs = shuffle(src.filter((p) => wrongSet.has(p.id)));
      const unmastered = shuffle(src.filter((p) => !wrongSet.has(p.id) && !masteredSet.has(p.id)));
      const mastered = shuffle(src.filter((p) => masteredSet.has(p.id) && !wrongSet.has(p.id)));
      setDeck([...wrongs, ...unmastered, ...mastered].slice(0, size));
      setCursor(0);
      setChosenOpt(null);
      setSessionStats({ correct: 0, wrong: 0 });
      setRoundDone(false);
    },
    [catPool, roundSize, wrongSet, masteredSet]
  );

  useEffect(() => {
    if (mode === "quiz") startRound();
    if (mode === "compare") {
      setCompareIdx(0);
      setCompareRevealed(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCat, mode]);

  const currentItem: PolysemyItem | null = deck[cursor] || null;

  useEffect(() => {
    if (!currentItem) {
      setOptions([]);
      return;
    }
    const cleanCommon = currentItem.commonMeaning.replace(/^[a-z./]+\s+/i, "");
    const rawOpts = [
      { text: currentItem.examMeaning, isCommonTrap: false },
      { text: cleanCommon, isCommonTrap: true },
      { text: currentItem.extraDistractors[0], isCommonTrap: false },
      { text: currentItem.extraDistractors[1], isCommonTrap: false },
    ];
    setOptions(shuffle(rawOpts));
    setChosenOpt(null);
  }, [currentItem]);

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
    (optText: string) => {
      if (!currentItem || chosenOpt !== null) return;
      setChosenOpt(optText);
      const ok = optText === currentItem.examMeaning;
      markOutcome(currentItem.id, ok);
      speakWord(currentItem.examExample, { accent: "en-GB", rate: 1.0 });
    },
    [currentItem, chosenOpt, markOutcome]
  );

  const handleNext = useCallback(() => {
    if (cursor + 1 >= deck.length) {
      setRoundDone(true);
    } else {
      setCursor((c) => c + 1);
    }
  }, [cursor, deck.length]);

  useEffect(() => {
    if (mode !== "quiz" || roundDone || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (chosenOpt === null && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (options[idx]) {
          e.preventDefault();
          handleSelectOption(options[idx].text);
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
    let list = catPool;
    if (statusFilter === "unmastered") list = list.filter((p) => !masteredSet.has(p.id));
    else if (statusFilter === "wrong") list = list.filter((p) => wrongSet.has(p.id));
    const q = searchQ.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.word.toLowerCase().includes(q) ||
          p.commonMeaning.toLowerCase().includes(q) ||
          p.examMeaning.toLowerCase().includes(q) ||
          p.examExample.toLowerCase().includes(q) ||
          p.memoryHook.toLowerCase().includes(q)
      );
    }
    return list;
  }, [catPool, statusFilter, searchQ, masteredSet, wrongSet]);

  const toggleMasteredManual = (id: string) => {
    setProgress((prev) => {
      const mSet = new Set(prev.mastered);
      const wSet = new Set(prev.wrong);
      if (mSet.has(id)) mSet.delete(id);
      else {
        mSet.add(id);
        wSet.delete(id);
      }
      const next = { mastered: Array.from(mSet), wrong: Array.from(wSet) };
      saveProgress(next);
      return next;
    });
  };

  const currentCatLabel =
    selectedCat === "all"
      ? "全站 150 组熟词僻义"
      : catMetaMap.get(selectedCat)?.name || "熟词僻义";

  const walkmanWords: WalkmanWord[] = useMemo(
    () =>
      browseList.slice(0, 60).map((p, idx) => ({
        id: idx + 1,
        word: p.word,
        phonetic: p.phonetic,
        meaning: `考场僻义(${p.examPos}) ${p.examMeaning} ｜ 常见义 ${p.commonMeaning}`,
        example: p.examExample,
        example_cn: p.examExampleCn,
      })),
    [browseList]
  );

  const sendToListening = () => {
    const sample = browseList.slice(0, 20);
    if (!sample.length) return;
    const text = sample.map((p) => p.examExample).join("\n");
    saveCustomArticleHistory(text, sample.length, `${currentCatLabel} · 真题僻义例句`);
    if (typeof window !== "undefined") {
      localStorage.setItem(READER_HANDOFF_KEY, text);
    }
    toast.success(`已将 ${sample.length} 条熟词僻义真题例句送入精听模式`);
    router.push("/practice?mode=sentence&source=handoff");
  };

  const exportItems = useMemo(
    () =>
      browseList.map((p) => ({
        word: p.word,
        phonetic: p.phonetic,
        meaning: `【僻义】${p.examPos} ${p.examMeaning}（常见义：${p.commonMeaning}）`,
        example: `${p.examExample} ${p.examExampleCn}`,
        tag: catMetaMap.get(p.category)?.short || "熟词僻义",
      })),
    [browseList, catMetaMap]
  );

  const compareItem: PolysemyItem | null = catPool[compareIdx] || catPool[0] || null;

  return (
    <main className="mx-auto w-full max-w-[1380px] space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-3 py-1 text-[11px] font-semibold text-rose-800">
              <ArrowLeftRight className="h-3.5 w-3.5" /> POLYSEMY TRAP LAB · 150 组考研/雅思/外刊熟词僻义
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#101113] sm:text-3xl">
              真题熟词僻义（一词多义陷阱）突击本
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525b] sm:text-sm">
              专治「每个词都眼熟，连起来完全看不懂」的阅读失分痛点。测验刻意放入中学旧义作为诱饵陷阱，强制大脑建立「旧义 → 考场僻义」的语义迁移路径。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-[#101113]">
                {progress.mastered.length}
                <span className="text-xs font-normal text-[#8e8e93]"> / {ALL_POLYSEMY.length}</span>
              </p>
              <p className="text-[10.5px] text-[#696a6d]">已破译僻义</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="font-mono text-lg font-bold text-rose-600">{progress.wrong.length}</p>
              <p className="text-[10.5px] text-[#696a6d]">曾踩陷阱词</p>
            </div>
            <div className="glass-subcard rounded-2xl px-4 py-2.5 text-center">
              <p className="flex items-center justify-center gap-1 font-mono text-lg font-bold text-amber-600">
                <Flame className="h-4 w-4" /> {streak}
              </p>
              <p className="text-[10.5px] text-[#696a6d]">当前连对</p>
            </div>
          </div>
        </div>

        {/* 5 Category Filters */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCat === "all" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
            }`}
          >
            全部 150 词
          </button>
          {POLYSEMY_CATEGORIES.map((cat) => {
            const total = ALL_POLYSEMY.filter((p) => p.category === cat.id).length;
            const done = ALL_POLYSEMY.filter(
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

        {/* Mode Tabs & Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("quiz")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "quiz" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 语境僻义盲测（4选1）
            </button>
            <button
              type="button"
              onClick={() => setMode("compare")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "compare" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> 旧义 vs 僻义双句对比卡
            </button>
            <button
              type="button"
              onClick={() => setMode("browse")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                mode === "browse" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> 全量 150 词检索 ({catPool.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWalkmanOpen(true)}
              className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]"
            >
              <Headphones className="h-3.5 w-3.5" /> 僻义磨耳朵连播
            </button>
            <OfflineCacheButton
              packId={`polysemy-${selectedCat}`}
              title={`熟词僻义 · ${currentCatLabel}`}
              href="/polysemy"
              items={catPool.map((p) => ({
                word: p.word,
                meaning: p.examMeaning,
                example: p.examExample,
              }))}
              accent="en-GB"
              includeExamples
              maxItems={30}
              label="离线缓存本类"
            />
            <button
              type="button"
              onClick={sendToListening}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 送去整句精听
            </button>
          </div>
        </div>
      </section>

      {/* ==================== MODE 1: CONTEXTUAL TRAP QUIZ ==================== */}
      {mode === "quiz" && (
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          {roundDone ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#101113]">本轮熟词僻义排雷完成！</h2>
              <p className="mt-1 text-xs text-[#696a6d]">
                {currentCatLabel} · 识破{" "}
                <strong className="text-emerald-700">{sessionStats.correct}</strong> 词 · 踩中旧义陷阱{" "}
                <strong className="text-rose-600">{sessionStats.wrong}</strong> 词（准确率{" "}
                {deck.length ? Math.round((sessionStats.correct / deck.length) * 100) : 0}%）
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startRound()}
                  className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 再来一轮
                </button>
                <button
                  type="button"
                  onClick={() => setMode("browse")}
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium"
                >
                  查阅完整僻义表
                </button>
              </div>
            </div>
          ) : currentItem ? (
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#1d1d1f] px-3 py-0.5 font-mono text-[11px] font-semibold text-white">
                    {cursor + 1} / {deck.length}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      catMetaMap.get(currentItem.category)?.badgeCls || ""
                    }`}
                  >
                    {catMetaMap.get(currentItem.category)?.name}
                  </span>
                  <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] text-[#52525b]">
                    {currentItem.level}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={roundSize}
                    onChange={(e) => {
                      const nextSize = Number(e.target.value);
                      setRoundSize(nextSize);
                      startRound(catPool, nextSize);
                    }}
                    className="h-8 rounded-full border border-black/[0.08] bg-white/80 px-3 text-[11px] text-[#3f3f46] outline-none"
                  >
                    <option value={10}>每轮 10 词</option>
                    <option value={12}>每轮 12 词</option>
                    <option value={20}>每轮 20 词</option>
                    <option value={30}>整类 30 词</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => speakWord(currentItem.examExample, { accent: "en-GB" })}
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 听真题句
                  </button>
                </div>
              </div>

              <div className="glass-subcard space-y-3 rounded-3xl p-5 sm:p-7">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-en-display text-2xl font-bold text-[#101113]">
                    {currentItem.word}
                  </span>
                  <span className="font-mono text-xs text-[#696a6d]">{currentItem.phonetic}</span>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    本句作 {currentItem.examPos}
                  </span>
                </div>
                <p className="font-en-display text-lg leading-relaxed text-[#1d1d1f] sm:text-[21px]">
                  {highlightTargetWord(currentItem.examExample, currentItem.word)}
                </p>
                <p className="text-[11px] text-[#8e8e93]">
                  请判断高亮词在此真题语境下的真实含义（警惕中学常见义诱饵！）
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {options.map((opt, idx) => {
                  const isCorrect = opt.text === currentItem.examMeaning;
                  const isPicked = chosenOpt === opt.text;
                  let cls =
                    "border-black/[0.08] bg-white/80 hover:border-[#0066d6]/50 hover:bg-white text-[#101113]";
                  if (chosenOpt !== null) {
                    if (isCorrect) {
                      cls = "border-emerald-600 bg-emerald-500/12 text-emerald-950 ring-1 ring-emerald-500/30";
                    } else if (isPicked && !isCorrect) {
                      cls = "border-rose-500 bg-rose-500/12 text-rose-900";
                    } else {
                      cls = "border-black/[0.05] bg-black/[0.02] text-[#a1a1aa]";
                    }
                  }
                  return (
                    <button
                      key={opt.text}
                      type="button"
                      disabled={chosenOpt !== null}
                      onClick={() => handleSelectOption(opt.text)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left transition ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/[0.06] font-mono text-[11px] font-semibold">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold">{opt.text}</span>
                      </div>
                      {chosenOpt !== null && opt.isCommonTrap && (
                        <span className="shrink-0 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          中学旧义陷阱
                        </span>
                      )}
                      {chosenOpt !== null && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      {chosenOpt !== null && isPicked && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {chosenOpt !== null && (
                <div className="glass-subcard space-y-3 rounded-2xl border border-[#0066d6]/20 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs leading-relaxed text-[#27272a]">
                      <strong className="text-[#101113]">整句译文：</strong>
                      {currentItem.examExampleCn}
                    </p>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="glass-btn-dark inline-flex h-9 shrink-0 items-center rounded-full px-5 text-xs font-semibold text-white"
                    >
                      {cursor + 1 >= deck.length ? "查看本轮战报" : "下一词 (Enter) →"}
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl bg-black/[0.03] px-3 py-2 text-xs">
                      <span className="text-[10.5px] font-semibold text-[#8e8e93]">中学常见义</span>
                      <p className="mt-0.5 font-semibold text-[#3f3f46]">{currentItem.commonMeaning}</p>
                      <p className="mt-0.5 font-en-display text-[11.5px] text-[#696a6d]">
                        {currentItem.commonExample}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-500/[0.08] px-3 py-2 text-xs">
                      <span className="text-[10.5px] font-semibold text-emerald-800">
                        考场僻义（{currentItem.examPos}）
                      </span>
                      <p className="mt-0.5 font-bold text-emerald-950">{currentItem.examMeaning}</p>
                      <p className="mt-0.5 text-[11px] text-emerald-900">真题高频得分义项</p>
                    </div>
                  </div>

                  <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>语义引申逻辑：</strong>
                      {currentItem.memoryHook}
                    </span>
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== MODE 2: SIDE-BY-SIDE COMPARE FLASHCARD ==================== */}
      {mode === "compare" && compareItem && (
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          <div className="mx-auto max-w-3xl space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-[#101113]">
                第 {compareIdx + 1} / {catPool.length} 词
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCompareIdx((i) => (i - 1 + catPool.length) % catPool.length);
                    setCompareRevealed(false);
                  }}
                  className="glass-pill h-8 rounded-full px-3.5 text-xs font-medium"
                >
                  ← 上一词
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareIdx((i) => (i + 1) % catPool.length);
                    setCompareRevealed(false);
                  }}
                  className="glass-btn-dark h-8 rounded-full px-4 text-xs font-medium text-white"
                >
                  下一词 →
                </button>
              </div>
            </div>

            <div className="glass-subcard space-y-4 rounded-3xl p-6 text-center">
              <div className="flex items-center justify-center gap-2">
                <h2 className="font-en-display text-3xl font-bold text-[#101113]">
                  {compareItem.word}
                </h2>
                <button
                  type="button"
                  onClick={() => speakWord(compareItem.word, { accent: "en-GB" })}
                  className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full"
                >
                  <Volume2 className="h-4 w-4 text-[#0066d6]" />
                </button>
              </div>
              <p className="font-mono text-xs text-[#696a6d]">{compareItem.phonetic}</p>

              <div className="grid gap-3 pt-2 text-left sm:grid-cols-2">
                <div className="rounded-2xl border border-black/[0.06] bg-white/80 p-4">
                  <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#52525b]">
                    中学熟悉旧义
                  </span>
                  <p className="mt-2 text-base font-bold text-[#1d1d1f]">
                    {compareItem.commonMeaning}
                  </p>
                  <p
                    onClick={() => speakWord(compareItem.commonExample, { accent: "en-GB" })}
                    className="mt-2 cursor-pointer font-en-display text-sm text-[#52525b] hover:text-[#0055b8]"
                  >
                    {compareItem.commonExample}
                  </p>
                </div>

                <div
                  onClick={() => setCompareRevealed(true)}
                  className="cursor-pointer rounded-2xl border border-[#0066d6]/25 bg-[#0066d6]/[0.06] p-4 transition hover:bg-[#0066d6]/[0.1]"
                >
                  <span className="rounded-full bg-[#0066d6] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                    考场高频僻义 ({compareItem.examPos})
                  </span>
                  {compareRevealed ? (
                    <>
                      <p className="mt-2 text-base font-bold text-[#004ea8]">
                        {compareItem.examMeaning}
                      </p>
                      <p
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(compareItem.examExample, { accent: "en-GB" });
                        }}
                        className="mt-2 font-en-display text-sm text-[#101113] hover:text-[#0055b8]"
                      >
                        {compareItem.examExample}
                      </p>
                      <p className="mt-1 text-xs text-[#52525b]">{compareItem.examExampleCn}</p>
                    </>
                  ) : (
                    <div className="py-6 text-center">
                      <p className="text-xs font-semibold text-[#0055b8]">
                        先在心里回忆考场僻义，点击揭晓 →
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {compareRevealed && (
                <p className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-left text-xs text-amber-950">
                  <strong>引申记忆钩子：</strong>
                  {compareItem.memoryHook}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODE 3: FULL 150 BROWSE & EXPORT ==================== */}
      {mode === "browse" && (
        <section className="glass-panel space-y-4 rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="搜单词、旧义、考场僻义（如 address / 搁置 / 升值）"
                className="h-10 w-full rounded-full border border-black/[0.08] bg-white/85 pl-10 pr-4 text-xs outline-none focus:border-[#0066d6]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "全部"],
                  ["unmastered", "未破译"],
                  ["wrong", "曾踩坑"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition ${
                    statusFilter === id ? "bg-[#1d1d1f] text-white" : "glass-pill text-[#52525b]"
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  exportWordListAnkiTsv(exportItems, currentCatLabel);
                  toast.success(`已导出 ${exportItems.length} 词为 Anki .tsv`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> Anki
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListEudicCsv(exportItems, currentCatLabel);
                  toast.success(`已导出 ${exportItems.length} 词为欧路 CSV`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> 欧路
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListMaiMemoTxt(exportItems, currentCatLabel);
                  toast.success(`已导出 ${exportItems.length} 词为墨墨分章 TXT`);
                }}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" /> 墨墨
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {browseList.map((item) => {
              const mastered = masteredSet.has(item.id);
              const meta = catMetaMap.get(item.category);
              return (
                <article
                  key={item.id}
                  className="glass-subcard flex flex-col justify-between gap-2.5 rounded-2xl p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <strong className="font-en-display text-lg font-bold text-[#101113]">
                          {item.word}
                        </strong>
                        <span className="font-mono text-[11px] text-[#696a6d]">{item.phonetic}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta?.badgeCls || ""}`}>
                          {meta?.short}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakWord(item.word, { accent: "en-GB" })}
                          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                        >
                          <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMasteredManual(item.id)}
                          className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-medium ${
                            mastered
                              ? "bg-emerald-500/15 text-emerald-800"
                              : "bg-black/[0.05] text-[#696a6d]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" /> {mastered ? "已破译" : "标掌握"}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-black/[0.05] px-2 py-0.5 text-[#696a6d] line-through">
                        旧义：{item.commonMeaning}
                      </span>
                      <span className="font-bold text-[#0055b8]">
                        僻义 ({item.examPos})：{item.examMeaning}
                      </span>
                    </div>

                    <p
                      onClick={() => speakWord(item.examExample, { accent: "en-GB" })}
                      className="cursor-pointer font-en-display text-[13px] leading-relaxed text-[#27272a] hover:text-[#0055b8]"
                    >
                      {item.examExample}
                    </p>
                    <p className="text-[11.5px] text-[#696a6d]">{item.examExampleCn}</p>
                  </div>

                  <p className="rounded-xl bg-amber-500/[0.09] px-3 py-1.5 text-[11px] text-amber-950">
                    <strong>语义迁移：</strong>
                    {item.memoryHook}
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
          title={`熟词僻义磨耳朵 · ${currentCatLabel}`}
          onClose={() => setWalkmanOpen(false)}
        />
      )}
    </main>
  );
}
