"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  GraduationCap,
  HelpCircle,
  Loader2,
  Newspaper,
  PenTool,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { etymologyApi, streamUniversalAiMemory, vocabApi } from "@/lib/api-client";
import { formatWordMeaning } from "@/lib/format";
import { speakWord } from "@/lib/speech";
import { RichMarkdown } from "./RichMarkdown";
import { GlassCollectionPicker } from "./GlassSelect";
import { HandwritingModal } from "./HandwritingModal";
import { InteractiveDramaCard } from "./InteractiveDramaCard";
import { EtymologyCardView } from "./EtymologyCardView";

export interface QuickCardWord {
  id?: number | string;
  word: string;
  phonetic?: string;
  us_phonetic?: string;
  uk_phonetic?: string;
  pos?: string;
  meaning?: string;
  example?: string;
  example_cn?: string;
  vocabulary_id?: string;
  vocabulary_name?: string;
  source?: "public" | "personal" | "dictionary";
  status?: "unlearned" | "learning" | "mastered";
  in_new_words?: boolean;
  coca_rank?: number | null;
}

export type PanelTab = "basic_memory" | "etymology" | "context" | "theater" | "dictionary";

const STATUS_LABELS: Record<string, { text: string; cls: string }> = {
  unlearned: { text: "未学习", cls: "bg-[#f4f4f5] text-[#52525b]" },
  learning: { text: "学习中", cls: "bg-[#e0edfc] text-[#195899]" },
  mastered: { text: "已掌握", cls: "bg-[#dcfce7] text-[#166534]" },
};

const TAB_STORAGE_KEY = "haohao_quick_card_active_tab_v2";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Builds a regex matching the target word and common English inflections (e.g. probe/probed/probing/probes, cancel/cancelled)
function buildWordFormRegex(word: string): RegExp | null {
  const clean = word.trim();
  if (!clean) return null;
  if (/^[a-zA-Z]+$/.test(clean) && clean.length >= 3) {
    const stemNoE = clean.endsWith("e") ? clean.slice(0, -1) : clean;
    const stemNoY = clean.endsWith("y") ? clean.slice(0, -1) : clean;
    const lastChar = clean[clean.length - 1];
    const forms = [
      escapeRegExp(clean) + "(?:s|es|ed|ing|er|est)?",
      escapeRegExp(stemNoE) + "(?:ed|ing|er|est)",
      clean.endsWith("y") ? escapeRegExp(stemNoY) + "(?:ies|ied)" : "",
      /[bcdfghjklmnpqrstvwxz]/i.test(lastChar)
        ? escapeRegExp(clean + lastChar) + "(?:ed|ing|er|est)"
        : "",
    ].filter(Boolean);
    return new RegExp(`\\b(${forms.join("|")})\\b`, "i");
  }
  return new RegExp(`(${escapeRegExp(clean)})`, "i");
}

function highlightTargetWord(sentence: string, word: string): React.ReactNode {
  const re = buildWordFormRegex(word);
  if (!re) return sentence;
  const globalRe = new RegExp(re.source, "gi");
  const parts = sentence.split(globalRe);
  if (parts.length <= 1) return sentence;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-md bg-amber-200/75 px-1 py-0.5 font-semibold text-[#111318]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

interface ClozeItem {
  id: string;
  en: string;
  cn: string;
  sourceLabel: string;
  before: string;
  answer: string;
  after: string;
}

interface WordAiMemoryPanelProps {
  open: boolean;
  word: QuickCardWord | null;
  initialTab?: PanelTab;
  wordsList?: QuickCardWord[];
  currentIndex?: number;
  onSelectWord?: (word: QuickCardWord, index: number) => void;
  onClose: () => void;
  personalVocabs?: { id: string; name: string; word_count?: number }[];
  onSaveToPersonal?: (vocabId: string, word: QuickCardWord) => void | Promise<void>;
  onCreateAndSavePersonal?: (name: string, word: QuickCardWord) => void | Promise<void>;
  onToggleNewWord?: (word: QuickCardWord) => void | Promise<void>;
  onUpdateStatus?: (
    word: QuickCardWord,
    status: "unlearned" | "learning" | "mastered"
  ) => void | Promise<void>;
  jumpHref?: string;
}

export function WordAiMemoryPanel({
  open,
  word,
  initialTab,
  wordsList,
  currentIndex = -1,
  onSelectWord,
  onClose,
  personalVocabs = [],
  onSaveToPersonal,
  onCreateAndSavePersonal,
  onToggleNewWord,
  onUpdateStatus,
  jumpHref,
}: WordAiMemoryPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>("basic_memory");
  const [contentByKey, setContentByKey] = useState<Record<string, string>>({});
  const [completedByKey, setCompletedByKey] = useState<Record<string, boolean>>({});
  const [metaByKey, setMetaByKey] = useState<Record<string, any>>({});
  const [streamingKey, setStreamingKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [dictCard, setDictCard] = useState<any | null>(null);
  const [dictLoading, setDictLoading] = useState(false);
  const [compactHeader, setCompactHeader] = useState(false);
  const [handwritingOpen, setHandwritingOpen] = useState(false);

  // Museum Etymology Tab state (lazy-loaded on tab click, supports in-place cognate roaming!)
  const [etymByWord, setEtymByWord] = useState<Record<string, any>>({});
  const [etymLoading, setEtymLoading] = useState(false);
  const [etymError, setEtymError] = useState("");
  const [etymTheme, setEtymTheme] = useState<"editorial" | "glass">("editorial");
  const [roamEtymWord, setRoamEtymWord] = useState<string | null>(null);

  // Interactive Cloze Drill state (per-word reset)
  const [clozeIdx, setClozeIdx] = useState(0);
  const [clozeInput, setClozeInput] = useState("");
  const [clozeState, setClozeState] = useState<"idle" | "correct" | "wrong" | "revealed">("idle");
  const [clozeHint, setClozeHint] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (typeof window !== "undefined") {
      const savedTab = localStorage.getItem(TAB_STORAGE_KEY) as PanelTab | null;
      if (
        savedTab &&
        ["basic_memory", "etymology", "context", "theater", "dictionary"].includes(savedTab)
      ) {
        setActiveTab(savedTab);
      }
    }
  }, [open, initialTab]);

  // Lazy-load Museum Etymology when "词源演化" tab is active
  const fetchEtymology = useCallback(
    async (targetWord: QuickCardWord, forceRefresh = false) => {
      const key = targetWord.word.trim().toLowerCase();
      if (!key) return;
      if (!forceRefresh && etymByWord[key]) return;
      setEtymLoading(true);
      setEtymError("");
      try {
        const res = await etymologyApi.lookup({
          word: targetWord.word,
          word_id: targetWord.source === "public" && typeof targetWord.id === "number" ? targetWord.id : undefined,
          phonetic: targetWord.phonetic,
          meaning: targetWord.meaning,
          force_refresh: forceRefresh,
        });
        setEtymByWord((prev) => ({ ...prev, [key]: res.data }));
      } catch (e: any) {
        setEtymError(e?.message || "词源演化加载失败");
      } finally {
        setEtymLoading(false);
      }
    },
    [etymByWord]
  );

  useEffect(() => {
    setRoamEtymWord(null);
  }, [word?.word, open]);

  useEffect(() => {
    if (!open || !word || activeTab !== "etymology") return;
    if (roamEtymWord) {
      fetchEtymology({ word: roamEtymWord }, false);
    } else {
      fetchEtymology(word, false);
    }
  }, [open, word?.word, roamEtymWord, activeTab, fetchEtymology]);

  const wordIdentity = word ? `${word.source || "w"}:${word.id ?? word.word.toLowerCase()}` : "";
  const cacheKey = `${wordIdentity}::basic_memory`;

  const runStream = useCallback(
    async (targetWord: QuickCardWord, forceRefresh = false) => {
      const wId =
        targetWord.source === "public" && typeof targetWord.id === "number"
          ? targetWord.id
          : undefined;
      const key = `${targetWord.source || "w"}:${targetWord.id ?? targetWord.word.toLowerCase()}::basic_memory`;

      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setErrorMsg("");
      setStreamingKey(key);
      setCompletedByKey((prev) => ({ ...prev, [key]: false }));
      setContentByKey((prev) => ({ ...prev, [key]: "" }));

      await streamUniversalAiMemory(
        {
          wordId: wId,
          word: targetWord.word,
          phonetic: targetWord.phonetic,
          meaning: targetWord.meaning,
          example: targetWord.example,
          example_cn: targetWord.example_cn,
          storyStyle: "basic_memory",
          forceRefresh,
        },
        {
          onChunk: (delta) => {
            if (ctrl.signal.aborted) return;
            setContentByKey((prev) => ({ ...prev, [key]: (prev[key] || "") + delta }));
          },
          onDone: (payload) => {
            if (ctrl.signal.aborted) return;
            setStreamingKey((cur) => (cur === key ? null : cur));
            setCompletedByKey((prev) => ({ ...prev, [key]: true }));
            if (payload?.data?.meta) {
              setMetaByKey((prev) => ({ ...prev, [key]: payload.data.meta }));
            }
          },
          onError: (err) => {
            if (ctrl.signal.aborted) return;
            setStreamingKey((cur) => (cur === key ? null : cur));
            setErrorMsg(err || "速记卡加载失败，请重试。");
          },
        },
        ctrl.signal
      );
    },
    []
  );

  // Load enriched authoritative corpus & dictionary data whenever word changes
  useEffect(() => {
    if (!open || !word) return;
    setCompactHeader(false);
    setErrorMsg("");
    setClozeIdx(0);
    setClozeInput("");
    setClozeState("idle");
    setClozeHint(false);
    setSolvedIds([]);
    scrollBodyRef.current?.scrollTo({ top: 0 });

    let cancelled = false;
    setDictLoading(true);
    setDictCard(null);
    vocabApi
      .generateAiCard(
        word.word,
        word.source === "public" && typeof word.id === "number" ? word.id : undefined
      )
      .then((res) => {
        if (!cancelled) setDictCard(res.data || null);
      })
      .catch(() => {
        if (!cancelled) setDictCard(null);
      })
      .finally(() => {
        if (!cancelled) setDictLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, wordIdentity]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-stream Tab 1 (词根词缀) when opened if not yet completed
  useEffect(() => {
    if (!open || !word) return;
    if (activeTab !== "basic_memory") return;
    if (completedByKey[cacheKey] && contentByKey[cacheKey]?.trim()) return;
    runStream(word, false);
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, wordIdentity, activeTab]);

  // Build unique interactive Cloze Fill-in-the-Blank items from REAL corpus sentences!
  const clozeItems: ClozeItem[] = useMemo(() => {
    if (!word) return [];
    const re = buildWordFormRegex(word.word);
    if (!re) return [];

    const rawPool: { en: string; cn: string; sourceLabel: string }[] = [];
    const seen = new Set<string>();
    const addCandidate = (en?: string, cn?: string, sourceLabel = "双语例句") => {
      const clean = String(en || "").trim();
      if (!clean || clean.length < 12) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      rawPool.push({ en: clean, cn: String(cn || "").trim(), sourceLabel });
    };

    if (word.example) addCandidate(word.example, word.example_cn, "词库例句");
    for (const ex of dictCard?.examples || []) {
      addCandidate(ex.en, ex.cn, ex.source || "精选双语语境");
    }
    for (const col of dictCard?.collins || []) {
      if (col.example) addCandidate(col.example, col.example_cn || col.tran, "柯林斯双解");
    }
    for (const auth of dictCard?.auth_sents || []) {
      addCandidate(auth.en, "", auth.source || "权威外刊原声");
    }

    const items: ClozeItem[] = [];
    for (let i = 0; i < rawPool.length; i++) {
      const cand = rawPool[i];
      const m = cand.en.match(re);
      if (!m || m.index === undefined) continue;
      const answer = m[0];
      const before = cand.en.slice(0, m.index);
      const after = cand.en.slice(m.index + answer.length);
      items.push({
        id: `cloze-${i}`,
        en: cand.en,
        cn: cand.cn,
        sourceLabel: cand.sourceLabel,
        before,
        answer,
        after,
      });
      if (items.length >= 8) break;
    }
    return items;
  }, [word, dictCard]);

  const activeCloze = clozeItems[clozeIdx] || clozeItems[0] || null;

  const canNavigate = Boolean(
    wordsList && wordsList.length > 1 && onSelectWord && currentIndex >= 0
  );

  const goRelative = useCallback(
    (delta: -1 | 1) => {
      if (!canNavigate || !wordsList || !onSelectWord) return;
      const nextIdx = currentIndex + delta;
      if (nextIdx < 0 || nextIdx >= wordsList.length) return;
      onSelectWord(wordsList[nextIdx], nextIdx);
    },
    [canNavigate, wordsList, onSelectWord, currentIndex]
  );

  useEffect(() => {
    if (!open || handwritingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && canNavigate) {
        e.preventDefault();
        goRelative(-1);
      } else if (e.key === "ArrowRight" && canNavigate) {
        e.preventDefault();
        goRelative(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, handwritingOpen, onClose, canNavigate, goRelative]);

  if (!open || !word) return null;

  const currentContent = contentByKey[cacheKey] || "";
  const isStreaming = streamingKey === cacheKey;
  const currentMeta = metaByKey[cacheKey];

  const displayPhonetic =
    dictCard?.us_phonetic || word.us_phonetic || word.phonetic || dictCard?.phonetic || "";
  const displayUkPhonetic = dictCard?.uk_phonetic || word.uk_phonetic || "";
  const displayMeaning = formatWordMeaning(word.pos, word.meaning || dictCard?.meaning);
  const cocaRank = word.coca_rank ?? dictCard?.coca_rank ?? null;
  const examTags: string[] = dictCard?.exam_tags || [];

  const handleTabClick = (tab: PanelTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") localStorage.setItem(TAB_STORAGE_KEY, tab);
  };

  const handleClozeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCloze || !clozeInput.trim()) return;
    const typed = clozeInput.trim().toLowerCase();
    const expectedExact = activeCloze.answer.toLowerCase();
    const expectedBase = word.word.trim().toLowerCase();
    if (typed === expectedExact || typed === expectedBase) {
      setClozeState("correct");
      setSolvedIds((prev) => (prev.includes(activeCloze.id) ? prev : [...prev, activeCloze.id]));
      speakWord(activeCloze.en);
    } else {
      setClozeState("wrong");
    }
  };

  const switchCloze = (nextIdx: number) => {
    if (!clozeItems.length) return;
    const wrapped = (nextIdx + clozeItems.length) % clozeItems.length;
    setClozeIdx(wrapped);
    setClozeInput("");
    setClozeState("idle");
    setClozeHint(false);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[190] flex justify-end bg-slate-900/32 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`速记卡 · ${word.word}`}
          className="glass-drawer flex h-full w-full max-w-[600px] flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Bar */}
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-black/[0.06] px-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span className="text-xs font-bold tracking-[0.14em] text-[#52525b]">
                全能速记卡
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {canNavigate && wordsList && (
                <div className="mr-1 flex items-center gap-0.5 rounded-full bg-black/[0.045] px-1 py-0.5">
                  <button
                    type="button"
                    aria-label="上一个单词"
                    disabled={currentIndex <= 0}
                    onClick={() => goRelative(-1)}
                    className="grid h-7 w-7 place-items-center rounded-full text-[#1d1d1f] transition hover:bg-white/80 disabled:opacity-30"
                    title="上一个单词 (←)"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-1.5 text-[11px] font-medium tabular-nums text-[#52525b]">
                    {currentIndex + 1} / {wordsList.length}
                  </span>
                  <button
                    type="button"
                    aria-label="下一个单词"
                    disabled={currentIndex >= wordsList.length - 1}
                    onClick={() => goRelative(1)}
                    className="grid h-7 w-7 place-items-center rounded-full text-[#1d1d1f] transition hover:bg-white/80 disabled:opacity-30"
                    title="下一个单词 (→)"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭速记卡"
                className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#3f3f46]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Sticky Collapsible Word Hero Card */}
          <div className="shrink-0 px-4 pt-3">
            <article className="glass-panel rounded-[24px] px-5 py-3.5 transition-all">
              {compactHeader ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-baseline gap-2 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setHandwritingOpen(true)}
                      title="点击进入手写/抄写模式"
                      className="shrink-0 text-lg font-bold tracking-tight text-[#111318] hover:text-[#0066d6]"
                    >
                      {word.word}
                    </button>
                    {displayPhonetic && (
                      <button
                        type="button"
                        onClick={() => speakWord(word.word)}
                        className="inline-flex shrink-0 items-center gap-1 text-xs text-[#6e6e73] hover:text-[#111318]"
                      >
                        <span>{displayPhonetic}</span>
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <span className="min-w-0 truncate text-xs text-[#6e6e73]">
                      {displayMeaning}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHandwritingOpen(true)}
                    className="glass-pill inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1d1d1f]"
                  >
                    <PenTool className="h-3 w-3" /> 抄写
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHandwritingOpen(true)}
                          title="点击进入四线三格手写 / 抄写练习板"
                          className="text-left text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#111318] transition hover:text-[#0066d6]"
                        >
                          {word.word}
                        </button>
                        {displayPhonetic && (
                          <button
                            type="button"
                            onClick={() => speakWord(word.word, { accent: "en-US" })}
                            title="播放美式真人发音"
                            className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs text-[#3f3f46]"
                          >
                            <span>美 {displayPhonetic}</span>
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {displayUkPhonetic && displayUkPhonetic !== displayPhonetic && (
                          <button
                            type="button"
                            onClick={() => speakWord(word.word, { accent: "en-GB" })}
                            title="播放英式真人发音"
                            className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs text-[#52525b]"
                          >
                            <span>英 {displayUkPhonetic}</span>
                            <Volume2 className="h-3 w-3" />
                          </button>
                        )}
                        {!displayPhonetic && (
                          <button
                            type="button"
                            onClick={() => speakWord(word.word)}
                            className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs text-[#3f3f46]"
                          >
                            <Volume2 className="h-3.5 w-3.5" /> 朗读
                          </button>
                        )}
                      </div>

                      {(cocaRank || examTags.length > 0 || word.vocabulary_name) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {cocaRank && (
                            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              COCA #{cocaRank}
                            </span>
                          )}
                          {examTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] font-medium text-[#52525b]"
                            >
                              {tag}
                            </span>
                          ))}
                          {examTags.length === 0 && word.vocabulary_name && (
                            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-[#1759a8]">
                              {word.vocabulary_name}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setHandwritingOpen(true)}
                      className="glass-pill inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1d1d1f]"
                      title="打开四线三格手写板 / 键盘盲打抄写"
                    >
                      <PenTool className="h-3.5 w-3.5 text-[#0066d6]" /> 手写抄写
                    </button>
                  </div>

                  <p className="mt-2 line-clamp-3 text-[14.5px] font-medium leading-relaxed text-[#1d1d1f]">
                    {displayMeaning}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-2.5">
                    {onUpdateStatus && (word.source === "public" || word.source === "personal") ? (
                      <div className="flex items-center gap-1">
                        {(["unlearned", "learning", "mastered"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateStatus(word, st)}
                            className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition ${
                              (word.status || "unlearned") === st
                                ? "glass-btn-dark text-white"
                                : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                            }`}
                          >
                            {st === "mastered" && <CheckCircle2 className="h-3 w-3" />}
                            {STATUS_LABELS[st].text}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-[#8e8e93]">点击单词可开启手写抄写</span>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      {onToggleNewWord &&
                        word.source === "public" &&
                        typeof word.id === "number" && (
                          <button
                            type="button"
                            onClick={() => onToggleNewWord(word)}
                            className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition ${
                              word.in_new_words
                                ? "border border-amber-300/60 bg-amber-100/80 text-[#b45309]"
                                : "glass-pill text-[#52525b]"
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            {word.in_new_words ? "已在生词本" : "生词本"}
                          </button>
                        )}
                      {onSaveToPersonal && (
                        <GlassCollectionPicker
                          collections={personalVocabs}
                          onSelect={(vid) => onSaveToPersonal(vid, word)}
                          onCreateAndSelect={
                            onCreateAndSavePersonal
                              ? (name) => onCreateAndSavePersonal(name, word)
                              : undefined
                          }
                          label="收藏词库"
                          variant="blue"
                          align="right"
                        />
                      )}
                    </div>
                  </div>
                </>
              )}
            </article>
          </div>

          {/* Main 3-Tab Glass Workspace */}
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-3 pt-2.5">
            <section className="glass-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px]">
              {/* Tab Header */}
              <header className="flex shrink-0 items-center justify-between gap-2 border-b border-black/[0.05] px-4 pt-1 sm:px-5">
                <div
                  role="tablist"
                  aria-label="速记方式"
                  className="no-scrollbar flex items-center gap-4 overflow-x-auto"
                >
                  {[
                    { id: "basic_memory" as const, label: "词根词缀" },
                    { id: "etymology" as const, label: "词源演化" },
                    { id: "context" as const, label: "语境实战" },
                    { id: "theater" as const, label: "情景剧场" },
                    { id: "dictionary" as const, label: "词典例句" },
                  ].map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleTabClick(tab.id)}
                        className={`relative flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-[14px] tracking-tight outline-none transition-all ${
                          active
                            ? "font-bold text-[#111318]"
                            : "font-medium text-[#8e8e93] hover:text-[#52525b]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-amber-500 transition-all duration-200 ${
                            active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {activeTab === "basic_memory" && isStreaming && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                    生成中
                  </span>
                )}
              </header>

              {/* Scrollable Tab Content */}
              <div
                ref={scrollBodyRef}
                onScroll={(e) => {
                  const top = e.currentTarget.scrollTop;
                  if (top > 48 && !compactHeader) setCompactHeader(true);
                  else if (top < 12 && compactHeader) setCompactHeader(false);
                }}
                className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
              >
                {/* TAB 1: 词根词缀 */}
                {activeTab === "basic_memory" && (
                  <>
                    {errorMsg && !currentContent ? (
                      <div className="py-6">
                        <p className="text-sm font-medium text-[#c2410c]">{errorMsg}</p>
                        <button
                          type="button"
                          onClick={() => runStream(word, true)}
                          className="glass-btn-dark mt-4 h-10 rounded-full px-5 text-xs font-medium text-white"
                        >
                          重试
                        </button>
                      </div>
                    ) : isStreaming && !currentContent ? (
                      <div className="space-y-3 py-2">
                        <div className="h-4 w-4/5 animate-pulse rounded-full bg-black/[0.06]" />
                        <div className="h-4 w-full animate-pulse rounded-full bg-black/[0.06]" />
                        <div className="h-24 w-full animate-pulse rounded-2xl bg-black/[0.04]" />
                        <div className="h-4 w-2/3 animate-pulse rounded-full bg-black/[0.06]" />
                      </div>
                    ) : currentContent ? (
                      <>
                        <RichMarkdown content={currentContent} />
                        <div className="mt-5 flex items-center justify-between border-t border-black/[0.05] pt-3 text-xs text-[#8e8e93]">
                          <span>
                            {currentMeta?.cached ? "已命中本地缓存" : "实时解析生成"}
                            {currentMeta?.source_type ? ` · ${currentMeta.source_type}` : ""}
                          </span>
                          <button
                            type="button"
                            disabled={isStreaming}
                            onClick={() => runStream(word, true)}
                            className="inline-flex items-center gap-1 font-medium text-[#52525b] hover:text-[#111318] disabled:opacity-40"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> 刷新解析
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="py-4">
                        <p className="text-sm text-[#6e6e73]">
                          用词根词缀、同根词族、固定搭配与形近易混词把这个词彻底拆透。
                        </p>
                        <button
                          type="button"
                          onClick={() => runStream(word, false)}
                          className="glass-btn-dark mt-4 h-11 rounded-2xl px-6 text-sm font-semibold text-white"
                        >
                          生成词根词缀速记卡
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* TAB 2: 语境实战（100% 真实语料互动挖空 + 柯林斯双解 + 外刊原声 + 专业学科） */}
                {activeTab === "context" && (
                  <div className="space-y-5">
                    {dictLoading ? (
                      <div className="flex items-center gap-2 py-8 text-xs text-[#6e6e73]">
                        <Loader2 className="h-4 w-4 animate-spin text-[#0066d6]" />
                        正在加载柯林斯双解、外刊原声与真题语境填空…
                      </div>
                    ) : (
                      <>
                        {/* 1. Interactive Cloze Fill-in-the-Blank Drill */}
                        {activeCloze ? (
                          <div className="rounded-[22px] border border-sky-200/70 bg-gradient-to-br from-[#f2f8ff]/85 via-white/75 to-[#f6f3ff]/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <Compass className="h-4 w-4 text-[#0066d6]" />
                                <span className="text-xs font-bold text-[#111318]">
                                  真题语境挖空实战
                                </span>
                                <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#1759a8] ring-1 ring-sky-200/70">
                                  {activeCloze.sourceLabel}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-[#6e6e73]">
                                <span className="tabular-nums">
                                  已答对 {solvedIds.length}/{clozeItems.length}
                                </span>
                                {clozeItems.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => switchCloze(clozeIdx + 1)}
                                    className="glass-pill inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1d1d1f]"
                                  >
                                    换一句 ({clozeIdx + 1}/{clozeItems.length})
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Cloze Sentence Display */}
                            <div className="mt-3 rounded-2xl bg-white/85 p-3.5 text-[14.5px] leading-relaxed text-[#111318] shadow-[inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-black/[0.04]">
                              <span>{activeCloze.before}</span>
                              {clozeState === "correct" || clozeState === "revealed" ? (
                                <span
                                  className={`mx-1 inline-block rounded-lg px-2 py-0.5 font-bold ${
                                    clozeState === "correct"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {activeCloze.answer}
                                </span>
                              ) : (
                                <span className="mx-1 inline-block min-w-[72px] border-b-2 border-[#007aff] px-2 text-center font-mono font-semibold text-[#0066d6]">
                                  {clozeHint
                                    ? `${activeCloze.answer[0]}${"_".repeat(
                                        Math.max(2, activeCloze.answer.length - 1)
                                      )}`
                                    : "________"}
                                </span>
                              )}
                              <span>{activeCloze.after}</span>
                            </div>

                            {activeCloze.cn && (
                              <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                                释义提示：{activeCloze.cn}
                              </p>
                            )}

                            {/* Interactive Input Form */}
                            <form
                              onSubmit={handleClozeSubmit}
                              className="mt-3 flex flex-wrap items-center gap-2"
                            >
                              <input
                                value={clozeInput}
                                onChange={(e) => {
                                  setClozeInput(e.target.value);
                                  if (clozeState === "wrong") setClozeState("idle");
                                }}
                                disabled={clozeState === "correct" || clozeState === "revealed"}
                                placeholder={`填入 ${word.word}（原形或句中变形均可）…`}
                                className="glass-input h-9 min-w-[160px] flex-1 rounded-xl px-3 font-mono text-xs outline-none disabled:opacity-60"
                              />
                              {clozeState === "correct" || clozeState === "revealed" ? (
                                <button
                                  type="button"
                                  onClick={() => switchCloze(clozeIdx + 1)}
                                  className="glass-btn-blue inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-medium text-white"
                                >
                                  {clozeItems.length > 1 ? "下一句 →" : "再练一次"}
                                </button>
                              ) : (
                                <button
                                  type="submit"
                                  disabled={!clozeInput.trim()}
                                  className="glass-btn-dark h-9 rounded-xl px-4 text-xs font-medium text-white disabled:opacity-40"
                                >
                                  校验
                                </button>
                              )}
                            </form>

                            {/* Cloze Helper Controls & Feedback */}
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => speakWord(activeCloze.en)}
                                  className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[#1759a8]"
                                >
                                  <Volume2 className="h-3 w-3" /> 听原句
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setClozeHint((v) => !v)}
                                  className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[#52525b]"
                                >
                                  <HelpCircle className="h-3 w-3" /> 首字母提示
                                </button>
                                {clozeState !== "correct" && clozeState !== "revealed" ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setClozeState("revealed");
                                      setClozeInput(activeCloze.answer);
                                    }}
                                    className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[#52525b]"
                                  >
                                    <Eye className="h-3 w-3" /> 看答案
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setClozeInput("");
                                      setClozeState("idle");
                                    }}
                                    className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[#52525b]"
                                  >
                                    <RotateCcw className="h-3 w-3" /> 重填
                                  </button>
                                )}
                              </div>

                              {clozeState === "correct" && (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> 回答正确！
                                </span>
                              )}
                              {clozeState === "wrong" && (
                                <span className="inline-flex items-center gap-1 font-medium text-red-600">
                                  <XCircle className="h-3.5 w-3.5" /> 拼写不对，再试一次或点提示
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="glass-subcard rounded-2xl p-4 text-xs text-[#6e6e73]">
                            该词条暂无可挖空原句，可直接使用右上角「手写抄写」或下方搭配练习。
                          </div>
                        )}

                        {/* 2. Collins COBUILD Authentic Usage Scenarios */}
                        {dictCard?.collins?.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111318]">
                              <GraduationCap className="h-4 w-4 text-amber-600" />
                              <span>柯林斯双解真实用法场景</span>
                            </div>
                            <div className="mt-2.5 space-y-2.5">
                              {dictCard.collins.map((item: any, idx: number) => (
                                <div
                                  key={idx}
                                  className="glass-subcard rounded-2xl p-3.5 text-xs leading-relaxed"
                                >
                                  <div className="flex items-start gap-2">
                                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[10px] font-bold text-amber-800">
                                      {idx + 1}
                                    </span>
                                    <p className="font-medium text-[#111318]">
                                      {item.pos && (
                                        <span className="mr-1.5 rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#52525b]">
                                          {item.pos}
                                        </span>
                                      )}
                                      {item.tran}
                                    </p>
                                  </div>
                                  {item.example && (
                                    <div className="mt-2 flex items-start gap-2 rounded-xl bg-white/75 px-3 py-2">
                                      <button
                                        type="button"
                                        onClick={() => speakWord(item.example)}
                                        title="播放柯林斯例句"
                                        className="mt-0.5 shrink-0 text-[#0066d6] hover:opacity-80"
                                      >
                                        <Volume2 className="h-3.5 w-3.5" />
                                      </button>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-[#1d1d1f]">
                                          {highlightTargetWord(item.example, word.word)}
                                        </p>
                                        {item.example_cn && (
                                          <p className="mt-0.5 text-[11px] text-[#6e6e73]">
                                            {item.example_cn}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 3. Authentic International Press Sentences (BBC / WSJ / FORBES) */}
                        {dictCard?.auth_sents?.length > 0 && (
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111318]">
                              <Newspaper className="h-4 w-4 text-[#0066d6]" />
                              <span>权威外刊原声例句（BBC / WSJ / FORBES 等）</span>
                            </div>
                            <div className="mt-2.5 space-y-2">
                              {dictCard.auth_sents.map((s: any, idx: number) => (
                                <div
                                  key={idx}
                                  className="glass-subcard flex items-start gap-2.5 rounded-2xl p-3.5 text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => speakWord(s.en)}
                                    title="播放外刊原句"
                                    className="glass-pill mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0066d6]"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                  <div className="min-w-0 flex-1">
                                    <p className="leading-relaxed text-[#111318]">
                                      {highlightTargetWord(s.en, word.word)}
                                    </p>
                                    {s.source && (
                                      <p className="mt-1 text-[10px] font-medium text-[#8e8e93]">
                                        出处：{s.source}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 4. Specialized Academic / Technical Domain Meanings */}
                        {dictCard?.special_domains?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              跨学科专业用法
                            </p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {dictCard.special_domains.map((d: any, idx: number) => (
                                <div
                                  key={idx}
                                  className="glass-subcard rounded-xl px-3 py-2 text-xs"
                                >
                                  <span className="inline-block rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1759a8]">
                                    {d.major}
                                  </span>
                                  <p className="mt-1 text-[#27272a]">{d.meaning}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. High-Frequency Collocations Click-to-Speak */}
                        {dictCard?.collocations?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              高频搭配速练（点击短语朗读）
                            </p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {dictCard.collocations.slice(0, 6).map((c: any, idx: number) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => speakWord(c.phrase)}
                                  className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-white/80"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-[#111318]">
                                      {c.phrase}
                                    </p>
                                    <p className="truncate text-[11px] text-[#6e6e73]">
                                      {c.meaning}
                                    </p>
                                  </div>
                                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#0066d6]" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* TAB 2: 词源演化（博物馆级词源卡 + 站内同源漫游 + 追问馆长） */}
                {activeTab === "etymology" && (() => {
                  const targetEtymName = roamEtymWord || word.word;
                  const targetEtymKey = targetEtymName.toLowerCase();
                  const etymPayload = etymByWord[targetEtymKey];
                  return (
                    <div className="space-y-3">
                      {roamEtymWord && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-2 text-xs text-amber-900">
                          <span>
                            正在同源漫游：<strong className="font-editorial">{roamEtymWord}</strong>
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setRoamEtymWord(null)}
                              className="rounded-full bg-white/90 px-3 py-0.5 font-semibold text-[#101113] shadow-xs hover:bg-white"
                            >
                              ← 返回「{word.word}」
                            </button>
                            <Link
                              href={`/etymology?word=${encodeURIComponent(roamEtymWord)}`}
                              className="text-[#0066d6] hover:underline"
                            >
                              全屏打开 →
                            </Link>
                          </div>
                        </div>
                      )}

                      {etymLoading && !etymPayload ? (
                        <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 text-xs text-[#6e6e73]">
                          <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                          <span>正在考证「{targetEtymName}」的历史词源与语义漂移时间轴…</span>
                        </div>
                      ) : etymError && !etymPayload ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-700">
                          <p>{etymError}</p>
                          <button
                            type="button"
                            onClick={() =>
                              fetchEtymology(roamEtymWord ? { word: roamEtymWord } : word, true)
                            }
                            className="mt-2.5 rounded-full bg-red-600 px-3.5 py-1 font-medium text-white"
                          >
                            重试加载
                          </button>
                        </div>
                      ) : etymPayload ? (
                        <EtymologyCardView
                          entry={etymPayload.entry}
                          quotaNotice={etymPayload.quota_notice}
                          inBookmarks={Boolean(etymPayload.in_bookmarks)}
                          inNewWords={Boolean(etymPayload.in_new_words)}
                          wordId={etymPayload.word_id ?? null}
                          theme={etymTheme}
                          onThemeChange={setEtymTheme}
                          compact
                          refreshing={etymLoading}
                          onRefreshAi={() =>
                            fetchEtymology(roamEtymWord ? { word: roamEtymWord } : word, true)
                          }
                          onSelectCognate={(cogWord) => {
                            const clean = cogWord.trim();
                            if (!clean) return;
                            if (clean.toLowerCase() === word.word.toLowerCase()) {
                              setRoamEtymWord(null);
                            } else {
                              setRoamEtymWord(clean);
                            }
                          }}
                          onBookmarkChanged={(flag) => {
                            setEtymByWord((prev) =>
                              prev[targetEtymKey]
                                ? { ...prev, [targetEtymKey]: { ...prev[targetEtymKey], in_bookmarks: flag } }
                                : prev
                            );
                          }}
                          onNewWordChanged={(flag) => {
                            setEtymByWord((prev) =>
                              prev[targetEtymKey]
                                ? { ...prev, [targetEtymKey]: { ...prev[targetEtymKey], in_new_words: flag } }
                                : prev
                            );
                          }}
                        />
                      ) : null}
                    </div>
                  );
                })()}

                {/* TAB 3: 互动情景剧场（宫廷风云/职场剧/科幻星舰等 7 流派） */}
                {activeTab === "theater" && (
                  <InteractiveDramaCard
                    word={word.word}
                    wordId={word.source === "public" && typeof word.id === "number" ? word.id : undefined}
                    phonetic={displayPhonetic || word.phonetic}
                    pos={word.pos}
                    meaning={displayMeaning || word.meaning}
                    example={word.example || dictCard?.example}
                    exampleCn={word.example_cn || dictCard?.example_cn}
                  />
                )}

                {/* TAB 4: 权威词典 & 双语例句 */}
                {activeTab === "dictionary" && (
                  <div className="space-y-5">
                    {dictLoading ? (
                      <div className="flex items-center gap-2 py-8 text-xs text-[#6e6e73]">
                        <Loader2 className="h-4 w-4 animate-spin" /> 正在加载权威词典、多条真题例句与词族…
                      </div>
                    ) : dictCard ? (
                      <>
                        {dictCard.senses?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              完整词典释义
                            </p>
                            <ul className="mt-2 space-y-1.5 text-sm text-[#1d1d1f]">
                              {dictCard.senses.map((s: string, i: number) => (
                                <li key={i} className="leading-relaxed">
                                  {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {dictCard.web_trans?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              专业 / 语境译法
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {dictCard.web_trans.map((wt: string, i: number) => (
                                <span
                                  key={i}
                                  className="glass-pill rounded-full px-2.5 py-0.5 text-xs text-[#27272a]"
                                >
                                  {wt}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {dictCard.examples?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              精选双语例句（点击喇叭逐句朗读）
                            </p>
                            <div className="mt-2 space-y-2.5">
                              {dictCard.examples.map((ex: any, i: number) => (
                                <div
                                  key={i}
                                  className="glass-subcard flex items-start gap-2.5 rounded-2xl p-3.5 text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => speakWord(ex.en)}
                                    title="播放例句发音"
                                    className="glass-pill mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0066d6]"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                  <div className="min-w-0 flex-1">
                                    <p className="leading-relaxed text-[#111318]">
                                      {highlightTargetWord(ex.en, word.word)}
                                    </p>
                                    {ex.cn && <p className="mt-1 text-[#6e6e73]">{ex.cn}</p>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {dictCard.rel_words?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              同根派生词族（点击朗读）
                            </p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {dictCard.rel_words.map((rw: any, i: number) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => speakWord(rw.word)}
                                  className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/75"
                                >
                                  <div className="min-w-0">
                                    <span className="font-semibold text-[#111318]">{rw.word}</span>{" "}
                                    {rw.pos && <span className="text-[#8e8e93]">{rw.pos}</span>}
                                    <p className="truncate text-[11px] text-[#52525b]">
                                      {rw.meaning}
                                    </p>
                                  </div>
                                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#6e6e73]" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {dictCard.confusions?.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                              形近易混词对比
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {dictCard.confusions.map((c: any, i: number) => (
                                <div
                                  key={i}
                                  className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <strong className="text-[#111318]">{c.word}</strong>{" "}
                                    {c.phonetic && (
                                      <span className="text-[#6e6e73]">{c.phonetic}</span>
                                    )}
                                    <span className="ml-2 text-[#52525b]">
                                      {c.meaning || c.difference}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakWord(c.word)}
                                    className="shrink-0 rounded-full p-1 text-[#6e6e73] hover:bg-white"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="py-6 text-center text-xs text-[#8e8e93]">暂无更多词典扩展条目</p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Footer */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#8e8e93]">
              <span>语料来自柯林斯双解、权威外刊与专业词典，零套话</span>
              <div className="flex items-center gap-3">
                {jumpHref && (
                  <Link
                    href={jumpHref}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 font-medium text-[#111318] hover:text-[#0066d6]"
                  >
                    在所属词库中定位 <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
                {word.source === "public" && typeof word.id === "number" && (
                  <Link
                    href={`/ai-memory?wordId=${word.id}`}
                    onClick={onClose}
                    className="font-medium text-[#0066d6] hover:underline"
                  >
                    独立 AI 助记中心 →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Handwriting & Copy Practice Modal */}
      <HandwritingModal
        open={handwritingOpen}
        word={word.word}
        phonetic={displayPhonetic}
        meaning={displayMeaning}
        onClose={() => setHandwritingOpen(false)}
      />
    </>
  );
}
