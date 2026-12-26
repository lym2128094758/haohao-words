"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Puzzle,
  RotateCcw,
  ScrollText,
  Search,
  Sparkles,
  Undo2,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  MORPHEME_CHALLENGES,
  MORPHEME_GROUPS,
  MorphemeChallenge,
  MorphemeGroupId,
  MorphemeRole,
  MorphemeTile,
} from "@/lib/morpheme-builder-data";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";

interface Props {
  dark?: boolean;
  onInspectWord: (word: string) => void;
}

const STORAGE_KEY = "haohao_morpheme_builder_v1";

type BuilderMode = "assemble" | "decode" | "cheatsheet";

interface ProgressState {
  mastered: string[];
  wrong: string[];
}

interface TrayTile extends MorphemeTile {
  uid: string;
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
    // ignore quota errors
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

const ROLE_META: Record<
  MorphemeRole,
  { label: string; lightTile: string; darkTile: string; slotBorder: string }
> = {
  prefix: {
    label: "前缀",
    lightTile: "border-[#0066d6]/30 bg-[#0066d6]/10 text-[#004ea8] hover:bg-[#0066d6]/18",
    darkTile: "border-[#5d9df5]/40 bg-[#1e324a] text-[#a7ccf8] hover:bg-[#27415f]",
    slotBorder: "border-[#0066d6]/45",
  },
  root: {
    label: "词根",
    lightTile: "border-emerald-600/35 bg-emerald-500/12 text-emerald-900 hover:bg-emerald-500/20",
    darkTile: "border-emerald-400/40 bg-[#1a4338] text-[#95eccd] hover:bg-[#235749]",
    slotBorder: "border-emerald-500/50",
  },
  suffix: {
    label: "后缀",
    lightTile: "border-violet-600/35 bg-violet-500/12 text-violet-900 hover:bg-violet-500/20",
    darkTile: "border-violet-400/40 bg-[#3b2546] text-[#e1baf5] hover:bg-[#4c305a]",
    slotBorder: "border-violet-500/50",
  },
};

export default function MorphemeBuilderLab({ dark = false, onInspectWord }: Props) {
  const [selectedGroup, setSelectedGroup] = useState<"all" | MorphemeGroupId>("all");
  const [mode, setMode] = useState<BuilderMode>("assemble");
  const [showTileGloss, setShowTileGloss] = useState<boolean>(true);
  const [progress, setProgress] = useState<ProgressState>({ mastered: [], wrong: [] });
  const [searchQ, setSearchQ] = useState("");

  // Session state
  const [roundSize, setRoundSize] = useState<number>(10);
  const [deck, setDeck] = useState<MorphemeChallenge[]>([]);
  const [cursor, setCursor] = useState<number>(0);
  const [tray, setTray] = useState<TrayTile[]>([]);
  const [pickedUids, setPickedUids] = useState<string[]>([]);
  const [assembleOutcome, setAssembleOutcome] = useState<"correct" | "wrong" | null>(null);

  // Decode mode state
  const [decodeOptions, setDecodeOptions] = useState<string[]>([]);
  const [decodePicked, setDecodePicked] = useState<string | null>(null);
  const [decodeShowParts, setDecodeShowParts] = useState<boolean>(false);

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
  const groupMetaMap = useMemo(
    () => new Map(MORPHEME_GROUPS.map((g) => [g.id, g])),
    []
  );

  const groupPool = useMemo(
    () =>
      selectedGroup === "all"
        ? MORPHEME_CHALLENGES
        : MORPHEME_CHALLENGES.filter((c) => c.group === selectedGroup),
    [selectedGroup]
  );

  const startRound = useCallback(
    (poolOverride?: MorphemeChallenge[], sizeOverride?: number) => {
      const src = poolOverride || groupPool;
      const size = Math.min(sizeOverride || roundSize, src.length);
      const wrongs = shuffle(src.filter((c) => wrongSet.has(c.id)));
      const unmastered = shuffle(src.filter((c) => !wrongSet.has(c.id) && !masteredSet.has(c.id)));
      const mastered = shuffle(src.filter((c) => masteredSet.has(c.id) && !wrongSet.has(c.id)));
      setDeck([...wrongs, ...unmastered, ...mastered].slice(0, size));
      setCursor(0);
      setPickedUids([]);
      setAssembleOutcome(null);
      setDecodePicked(null);
      setDecodeShowParts(false);
      setSessionStats({ correct: 0, wrong: 0 });
      setRoundDone(false);
    },
    [groupPool, roundSize, wrongSet, masteredSet]
  );

  useEffect(() => {
    if (mode !== "cheatsheet") startRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGroup, mode]);

  const currentItem: MorphemeChallenge | null = deck[cursor] || null;

  // Prepare shuffled tray tiles & decode options whenever currentItem changes
  useEffect(() => {
    if (!currentItem) {
      setTray([]);
      setDecodeOptions([]);
      return;
    }
    const combined: TrayTile[] = [
      ...currentItem.pieces.map((p, i) => ({ ...p, uid: `p-${i}-${p.part}` })),
      ...currentItem.distractors.map((d, i) => ({ ...d, uid: `d-${i}-${d.part}` })),
    ];
    setTray(shuffle(combined));
    setPickedUids([]);
    setAssembleOutcome(null);

    const siblingPool = shuffle(
      MORPHEME_CHALLENGES.filter(
        (c) => c.id !== currentItem.id && c.meaningCn !== currentItem.meaningCn
      )
    );
    setDecodeOptions(
      shuffle([
        currentItem.meaningCn,
        siblingPool[0]?.meaningCn || "v. 撤销；取消",
        siblingPool[1]?.meaningCn || "adj. 透明的；清晰的",
        siblingPool[2]?.meaningCn || "n. 边界；期限",
      ])
    );
    setDecodePicked(null);
    setDecodeShowParts(false);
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

  const verifyAssembly = useCallback(
    (uids: string[]) => {
      if (!currentItem || assembleOutcome !== null) return;
      const pickedTiles = uids
        .map((id) => tray.find((t) => t.uid === id))
        .filter((t): t is TrayTile => Boolean(t));
      const isExact =
        pickedTiles.length === currentItem.pieces.length &&
        pickedTiles.every(
          (tile, idx) =>
            tile.part === currentItem.pieces[idx].part &&
            tile.role === currentItem.pieces[idx].role
        );
      setAssembleOutcome(isExact ? "correct" : "wrong");
      markOutcome(currentItem.id, isExact);
      speakWord(currentItem.word, { accent: "en-GB" });
    },
    [currentItem, assembleOutcome, tray, markOutcome]
  );

  const handleToggleTile = useCallback(
    (uid: string) => {
      if (!currentItem || assembleOutcome !== null) return;
      if (pickedUids.includes(uid)) {
        setPickedUids((prev) => prev.filter((x) => x !== uid));
        return;
      }
      if (pickedUids.length >= currentItem.pieces.length) return;
      const next = [...pickedUids, uid];
      setPickedUids(next);
      if (next.length === currentItem.pieces.length) {
        verifyAssembly(next);
      }
    },
    [currentItem, assembleOutcome, pickedUids, verifyAssembly]
  );

  const handlePickDecode = useCallback(
    (meaning: string) => {
      if (!currentItem || decodePicked !== null) return;
      setDecodePicked(meaning);
      setDecodeShowParts(true);
      const ok = meaning === currentItem.meaningCn;
      markOutcome(currentItem.id, ok);
      speakWord(currentItem.word, { accent: "en-GB" });
    },
    [currentItem, decodePicked, markOutcome]
  );

  const handleNext = useCallback(() => {
    if (cursor + 1 >= deck.length) setRoundDone(true);
    else setCursor((c) => c + 1);
  }, [cursor, deck.length]);

  // Keyboard shortcuts
  useEffect(() => {
    if (mode === "cheatsheet" || roundDone || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (mode === "assemble") {
        if (assembleOutcome === null) {
          if (e.key === "Backspace") {
            e.preventDefault();
            setPickedUids((prev) => prev.slice(0, -1));
            return;
          }
          const num = Number(e.key);
          if (num >= 1 && num <= tray.length) {
            e.preventDefault();
            handleToggleTile(tray[num - 1].uid);
          }
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNext();
        }
      } else if (mode === "decode") {
        if (decodePicked === null && ["1", "2", "3", "4"].includes(e.key)) {
          const opt = decodeOptions[Number(e.key) - 1];
          if (opt) {
            e.preventDefault();
            handlePickDecode(opt);
          }
        } else if (decodePicked !== null && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleNext();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    mode,
    roundDone,
    currentItem,
    assembleOutcome,
    tray,
    handleToggleTile,
    decodePicked,
    decodeOptions,
    handlePickDecode,
    handleNext,
  ]);

  const cheatsheetList = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return groupPool;
    return groupPool.filter(
      (c) =>
        c.word.toLowerCase().includes(q) ||
        c.meaningCn.toLowerCase().includes(q) ||
        c.formulaHint.toLowerCase().includes(q) ||
        c.pieces.some((p) => p.part.toLowerCase().includes(q) || p.gloss.toLowerCase().includes(q))
    );
  }, [groupPool, searchQ]);

  const panelCls = dark
    ? "border border-[#313326] bg-[#181912] text-[#f2eee1]"
    : "glass-panel text-[#101113]";
  const subCardCls = dark
    ? "border border-[#2f3124] bg-[#202218] text-[#ece8da]"
    : "glass-subcard text-[#101113]";
  const mutedText = dark ? "text-[#a8a491]" : "text-[#696a6d]";

  return (
    <div className="space-y-5">
      {/* Top Control Panel */}
      <section className={`rounded-[26px] p-5 sm:p-6 ${panelCls}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                dark ? "bg-[#2e3121] text-[#e8cf87]" : "bg-[#0066d6]/12 text-[#0055b8]"
              }`}
            >
              <Puzzle className="h-3.5 w-3.5" /> MORPHEME BUILDER · 120 高频学术词素构词实验室
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
              词根词缀深度构词拼装测验
            </h2>
            <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
              把拉丁/希腊词素当成乐高积木亲手拼装，攻克 con-→com-/cor-、sub-→sup-/sus-、mit→miss 等同化音变规律，考场遇到陌生学术词也能秒拆猜义。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={`rounded-2xl px-3.5 py-2 text-center ${subCardCls}`}>
              <p className="font-mono text-base font-bold">
                {progress.mastered.length}
                <span className={`text-xs font-normal ${mutedText}`}>
                  {" "}
                  / {MORPHEME_CHALLENGES.length}
                </span>
              </p>
              <p className={`text-[10px] ${mutedText}`}>已攻克构词</p>
            </div>
            <div className={`rounded-2xl px-3.5 py-2 text-center ${subCardCls}`}>
              <p className="flex items-center justify-center gap-1 font-mono text-base font-bold text-amber-500">
                <Flame className="h-4 w-4" /> {streak}
              </p>
              <p className={`text-[10px] ${mutedText}`}>当前连对</p>
            </div>
          </div>
        </div>

        {/* 4 Group Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedGroup("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              selectedGroup === "all"
                ? dark
                  ? "bg-[#e8cf87] text-[#181912]"
                  : "glass-btn-dark text-white"
                : dark
                ? "bg-[#25271c] text-[#c9c4b0] hover:bg-[#313326]"
                : "glass-pill text-[#52525b]"
            }`}
          >
            全部 120 词
          </button>
          {MORPHEME_GROUPS.map((g) => {
            const total = MORPHEME_CHALLENGES.filter((c) => c.group === g.id).length;
            const done = MORPHEME_CHALLENGES.filter(
              (c) => c.group === g.id && masteredSet.has(c.id)
            ).length;
            const active = selectedGroup === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroup(g.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#0066d6] text-white"
                    : dark
                    ? "bg-[#25271c] text-[#c9c4b0] hover:bg-[#313326]"
                    : "glass-pill text-[#3f3f46]"
                }`}
              >
                <span>{g.name}</span>
                <span className="font-mono text-[10.5px] opacity-80">
                  {done}/{total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mode Tabs & Hint Toggle */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3.5 ${
            dark ? "border-[#2f3124]" : "border-black/[0.06]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["assemble", "词素积木拼词闯关", Puzzle],
                ["decode", "陌生词拆解猜义 (4选1)", Sparkles],
                ["cheatsheet", "120 词构词公式速查", BookOpen],
              ] as const
            ).map(([mId, label, Icon]) => {
              const active = mode === mId;
              return (
                <button
                  key={mId}
                  type="button"
                  onClick={() => setMode(mId)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                    active
                      ? dark
                        ? "bg-[#e8cf87] text-[#181912]"
                        : "glass-btn-dark text-white"
                      : dark
                      ? "bg-[#25271c] text-[#c9c4b0]"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>

          {mode === "assemble" && (
            <button
              type="button"
              onClick={() => setShowTileGloss((v) => !v)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition ${
                dark
                  ? "border border-[#3a3c2d] bg-[#22241a] text-[#e9e4d4]"
                  : "glass-pill text-[#3f3f46]"
              }`}
            >
              {showTileGloss ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {showTileGloss ? "显示词素义（学习模式）" : "隐藏词素义（考场盲拼）"}
            </button>
          )}
        </div>
      </section>

      {/* ==================== MODE 1 & 2: INTERACTIVE FORGE / DECODER ==================== */}
      {mode !== "cheatsheet" && (
        <section className={`rounded-[26px] p-5 sm:p-8 ${panelCls}`}>
          {roundDone ? (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-xl font-bold">本轮词素构词闯关完成！</h3>
              <p className={`mt-1 text-xs ${mutedText}`}>
                本轮共 {deck.length} 词 · 一次拼对{" "}
                <strong className="text-emerald-500">{sessionStats.correct}</strong> · 需强化{" "}
                <strong className="text-rose-500">{sessionStats.wrong}</strong>（正确率{" "}
                {deck.length ? Math.round((sessionStats.correct / deck.length) * 100) : 0}%）
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startRound()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0066d6] px-6 text-xs font-semibold text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 再来一轮（优先未攻克词）
                </button>
                <button
                  type="button"
                  onClick={() => setMode("cheatsheet")}
                  className={`inline-flex h-10 items-center rounded-full px-5 text-xs font-medium ${subCardCls}`}
                >
                  浏览 120 词构词公式表
                </button>
              </div>
            </div>
          ) : currentItem ? (
            <div className="mx-auto max-w-3xl space-y-6">
              {/* Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${
                      dark ? "bg-[#e8cf87] text-[#181912]" : "bg-[#1d1d1f] text-white"
                    }`}
                  >
                    {cursor + 1} / {deck.length}
                  </span>
                  <span className="rounded-full bg-[#0066d6]/14 px-2.5 py-0.5 text-[11px] font-semibold text-[#0066d6]">
                    {groupMetaMap.get(currentItem.group)?.name}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${subCardCls}`}>
                    {currentItem.level}
                  </span>
                </div>
                <select
                  value={roundSize}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setRoundSize(n);
                    startRound(groupPool, n);
                  }}
                  className={`h-8 rounded-full border px-3 text-[11px] outline-none ${
                    dark
                      ? "border-[#383a2b] bg-[#22241a] text-[#ece8da]"
                      : "border-black/[0.08] bg-white/80 text-[#3f3f46]"
                  }`}
                >
                  <option value={10}>每轮 10 词</option>
                  <option value={15}>每轮 15 词</option>
                  <option value={30}>整组 30 词</option>
                </select>
              </div>

              {/* MODE 1: ASSEMBLY FORGE */}
              {mode === "assemble" ? (
                <>
                  {/* Target Meaning + Semantic Formula Prompt */}
                  <div className={`space-y-3 rounded-3xl p-5 text-center sm:p-7 ${subCardCls}`}>
                    <p className={`text-xs font-medium ${mutedText}`}>根据目标释义与构词逻辑拼出英文单词</p>
                    <p className="text-xl font-bold sm:text-2xl">{currentItem.meaningCn}</p>
                    <p
                      className={`inline-block rounded-full px-3.5 py-1 text-xs font-semibold ${
                        dark ? "bg-[#2f3222] text-[#e8cf87]" : "bg-amber-500/12 text-amber-900"
                      }`}
                    >
                      构词蓝图：{currentItem.formulaHint}
                    </p>

                    {/* Assembly Slots */}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                      {currentItem.pieces.map((targetPiece, idx) => {
                        const uid = pickedUids[idx];
                        const pickedTile = uid ? tray.find((t) => t.uid === uid) : null;
                        const rMeta = ROLE_META[targetPiece.role];
                        return (
                          <React.Fragment key={idx}>
                            {idx > 0 && <span className={`font-mono text-lg font-bold ${mutedText}`}>+</span>}
                            <button
                              type="button"
                              disabled={!pickedTile || assembleOutcome !== null}
                              onClick={() => pickedTile && handleToggleTile(pickedTile.uid)}
                              className={`min-w-[106px] rounded-2xl border-2 border-dashed px-4 py-3 text-center transition ${
                                pickedTile
                                  ? assembleOutcome === "correct"
                                    ? "border-emerald-500 bg-emerald-500/15"
                                    : assembleOutcome === "wrong"
                                    ? "border-rose-500 bg-rose-500/15"
                                    : `${rMeta.slotBorder} border-solid ${dark ? "bg-[#2b2e20]" : "bg-white"}`
                                  : dark
                                  ? "border-[#3f4231] bg-[#181912]/60"
                                  : "border-black/[0.14] bg-white/60"
                              }`}
                            >
                              {pickedTile ? (
                                <>
                                  <p className="font-en-display text-lg font-bold">{pickedTile.part}</p>
                                  <p className={`text-[10px] ${mutedText}`}>{ROLE_META[pickedTile.role].label}</p>
                                </>
                              ) : (
                                <>
                                  <p className={`text-xs font-semibold ${mutedText}`}>
                                    {rMeta.label}槽 #{idx + 1}
                                  </p>
                                  <p className={`text-[10px] opacity-65 ${mutedText}`}>点下方积木填入</p>
                                </>
                              )}
                            </button>
                          </React.Fragment>
                        );
                      })}

                      {pickedUids.length > 0 && assembleOutcome === null && (
                        <button
                          type="button"
                          onClick={() => setPickedUids((prev) => prev.slice(0, -1))}
                          className={`ml-1 inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs ${subCardCls}`}
                          title="撤回最后一块 (Backspace)"
                        >
                          <Undo2 className="h-3.5 w-3.5" /> 撤回
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Shuffled Morpheme Tile Tray */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className={mutedText}>
                        按顺序点击下方词素积木（或按数字键 <kbd className="font-mono">1–{tray.length}</kbd>）完成拼装：
                      </span>
                      <div className="flex items-center gap-2 text-[10.5px]">
                        <span className="text-[#0066d6]">● 前缀</span>
                        <span className="text-emerald-600">● 词根</span>
                        <span className="text-violet-600">● 后缀</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {tray.map((tile, tIdx) => {
                        const used = pickedUids.includes(tile.uid);
                        const rMeta = ROLE_META[tile.role];
                        return (
                          <button
                            key={tile.uid}
                            type="button"
                            disabled={assembleOutcome !== null}
                            onClick={() => handleToggleTile(tile.uid)}
                            className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition ${
                              used
                                ? "opacity-35 ring-1 ring-inset ring-black/10"
                                : dark
                                ? rMeta.darkTile
                                : rMeta.lightTile
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-1.5">
                                <span className="font-en-display text-base font-bold">{tile.part}</span>
                                <span className="text-[10px] opacity-75">{rMeta.label}</span>
                              </div>
                              {showTileGloss && (
                                <p className="mt-0.5 truncate text-[11px] opacity-85">{tile.gloss}</p>
                              )}
                            </div>
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/10 font-mono text-[10px] font-bold">
                              {tIdx + 1}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                /* MODE 2: UNSEEN WORD DECODER */
                <>
                  <div className={`space-y-3 rounded-3xl p-6 text-center ${subCardCls}`}>
                    <p className={`text-xs ${mutedText}`}>
                      考场阅读遇到该派生词，通过拆解词根词缀快速推导出核心含义：
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="font-en-display text-3xl font-bold">{currentItem.word}</span>
                      <button
                        type="button"
                        onClick={() => speakWord(currentItem.word, { accent: "en-GB" })}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                          dark ? "bg-[#2c2f21] text-[#e8cf87]" : "glass-pill text-[#0066d6]"
                        }`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className={`font-mono text-xs ${mutedText}`}>{currentItem.phonetic}</p>

                    {decodeShowParts ? (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                        {currentItem.pieces.map((p, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && <span className={`font-mono text-xs ${mutedText}`}>+</span>}
                            <span
                              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                dark ? ROLE_META[p.role].darkTile : ROLE_META[p.role].lightTile
                              }`}
                            >
                              {p.part}（{p.gloss}）
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDecodeShowParts(true)}
                        className="text-xs font-medium text-[#0066d6] hover:underline"
                      >
                        需要提示？点此拆开词根词缀透视 →
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {decodeOptions.map((opt, idx) => {
                      const isCorrect = opt === currentItem.meaningCn;
                      const isPicked = decodePicked === opt;
                      let cls = dark
                        ? "border-[#353729] bg-[#212319] hover:border-[#e8cf87]/60"
                        : "border-black/[0.08] bg-white/85 hover:border-[#0066d6]/50";
                      if (decodePicked !== null) {
                        if (isCorrect) {
                          cls = "border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30";
                        } else if (isPicked && !isCorrect) {
                          cls = "border-rose-500 bg-rose-500/15";
                        } else {
                          cls = "opacity-45 border-black/[0.05]";
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={decodePicked !== null}
                          onClick={() => handlePickDecode(opt)}
                          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left transition ${cls}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/10 font-mono text-[11px] font-bold">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-semibold">{opt}</span>
                          </div>
                          {decodePicked !== null && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                          {decodePicked !== null && isPicked && !isCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Result Breakdown Card */}
              {(assembleOutcome !== null || decodePicked !== null) && (
                <div className={`space-y-3 rounded-2xl border border-[#0066d6]/30 p-4 sm:p-5 ${subCardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-en-display text-2xl font-bold">{currentItem.word}</span>
                      <span className={`font-mono text-xs ${mutedText}`}>{currentItem.phonetic}</span>
                      <span className="text-xs font-semibold text-[#0066d6]">
                        {currentItem.pieces.map((p) => `${p.part}(${p.gloss})`).join(" + ")}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakWord(currentItem.word, { accent: "en-GB" })}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-[#0066d6]/12 px-3 text-[11px] font-semibold text-[#0066d6]"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> 发音
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectWord(currentItem.word)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-amber-500/15 px-3 text-[11px] font-semibold text-amber-700"
                      >
                        <ScrollText className="h-3.5 w-3.5" /> 查看词源典故卡
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex h-8 items-center rounded-full bg-[#0066d6] px-4 text-xs font-semibold text-white"
                      >
                        {cursor + 1 >= deck.length ? "查看战报" : "下一词 (Enter) →"}
                      </button>
                    </div>
                  </div>

                  <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>
                      <strong>音变与构词规律：</strong>
                      {currentItem.spellingNote}
                    </span>
                  </p>

                  <div className="space-y-0.5 text-xs">
                    <p
                      onClick={() => speakWord(currentItem.example, { accent: "en-GB" })}
                      className="cursor-pointer font-en-display text-[13.5px] leading-relaxed hover:text-[#0066d6]"
                    >
                      {currentItem.example}
                    </p>
                    <p className={mutedText}>{currentItem.exampleCn}</p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== MODE 3: 120 MORPHEME FORMULA CHEATSHEET ==================== */}
      {mode === "cheatsheet" && (
        <section className={`space-y-4 rounded-[26px] p-5 sm:p-6 ${panelCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="搜英文词、词素（如 spect / rupt / sub-）或中文义"
                className={`h-10 w-full rounded-full border pl-10 pr-4 text-xs outline-none ${
                  dark
                    ? "border-[#383a2b] bg-[#22241a] text-[#f2eee1]"
                    : "border-black/[0.08] bg-white/85 text-[#101113]"
                }`}
              />
            </div>
            <span className={`text-xs ${mutedText}`}>
              共 <strong>{cheatsheetList.length}</strong> 个构词公式 · 点击卡片展开完整词源典故
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {cheatsheetList.map((item) => {
              const mastered = masteredSet.has(item.id);
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between gap-2 rounded-2xl p-4 ${subCardCls}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <strong className="font-en-display text-lg font-bold">{item.word}</strong>
                        <span className={`font-mono text-[11px] ${mutedText}`}>{item.phonetic}</span>
                        {mastered && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                            已攻克
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakWord(item.word, { accent: "en-GB" })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0066d6]/12 text-[#0066d6]"
                          title="朗读"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectWord(item.word)}
                          className="inline-flex h-7 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 text-[10.5px] font-semibold text-amber-700"
                        >
                          典故卡 →
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {item.pieces.map((p, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && <span className={`font-mono text-[10px] ${mutedText}`}>+</span>}
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                              dark ? ROLE_META[p.role].darkTile : ROLE_META[p.role].lightTile
                            }`}
                          >
                            {p.part} ({p.gloss})
                          </span>
                        </React.Fragment>
                      ))}
                    </div>

                    <p className="text-xs font-semibold text-[#0066d6]">{item.meaningCn}</p>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{item.spellingNote}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
