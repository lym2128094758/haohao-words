"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  PenTool,
  ScrollText,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { personalVocabApi, studyToolsApi, vocabApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";
import { GlassCollectionPicker } from "@/components/GlassSelect";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";
import { HandwritingModal } from "@/components/HandwritingModal";

const STATUS_LABELS: Record<string, { text: string; cls: string }> = {
  unlearned: { text: "未学习", cls: "bg-[#f4f4f5] text-[#52525b]" },
  learning: { text: "学习中", cls: "bg-[#e0edfc] text-[#195899]" },
  mastered: { text: "已掌握", cls: "bg-[#dcfce7] text-[#166534]" },
};

function SearchInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const initialQ = sp.get("q") || "";
  const isShortcut = sp.get("shortcut") === "1";
  const toast = useToast();

  const [query, setQuery] = useState(initialQ);
  const [exactOnly, setExactOnly] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [dictEntry, setDictEntry] = useState<any | null>(null);
  const [hasExact, setHasExact] = useState(false);
  const [loading, setLoading] = useState(false);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [hiddenMap, setHiddenMap] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<string[]>([]);

  // Full Quick-Card / AI Memory Panel state
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [panelTab, setPanelTab] = useState<
    "basic_memory" | "etymology" | "context" | "dictionary" | undefined
  >(undefined);

  // Direct Handwriting Modal state
  const [handwritingWord, setHandwritingWord] = useState<QuickCardWord | null>(null);

  const shortcutHandledRef = useRef(false);
  const reqIdRef = useRef(0);

  const loadPersonalVocabs = useCallback(async () => {
    try {
      const r = await personalVocabApi.list();
      setPersonalVocabs(r.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadPersonalVocabs();
    if (typeof window !== "undefined") {
      try {
        const saved = JSON.parse(localStorage.getItem("haohao_search_history") || "[]");
        if (Array.isArray(saved)) setHistory(saved.slice(0, 10));
      } catch {}
    }
  }, [loadPersonalVocabs]);

  const recordHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean || typeof window === "undefined") return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 10);
      localStorage.setItem("haohao_search_history", JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    const urlQ = sp.get("q") || "";
    if (urlQ && urlQ !== query) {
      setQuery(urlQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setDictEntry(null);
      setHasExact(false);
      setLoading(false);
      return;
    }
    const id = ++reqIdRef.current;
    setLoading(true);
    const t = window.setTimeout(() => {
      vocabApi
        .searchWords(trimmed, 40, exactOnly)
        .then((r) => {
          if (reqIdRef.current !== id) return;
          setResults(r.data || []);
          setDictEntry(r.meta?.dictionary || null);
          setHasExact(Boolean(r.meta?.has_exact));
          if ((r.data && r.data.length > 0) || r.meta?.dictionary) {
            recordHistory(trimmed);
          }
        })
        .catch(() => {
          if (reqIdRef.current !== id) return;
          setResults([]);
          setDictEntry(null);
        })
        .finally(() => {
          if (reqIdRef.current === id) setLoading(false);
        });
    }, 220);
    return () => window.clearTimeout(t);
  }, [query, exactOnly]);

  // Build navigable list for Prev/Next inside WordAiMemoryPanel
  const exactAndPrefix = useMemo(
    () => results.filter((w) => w.match_type === "exact" || w.match_type === "prefix"),
    [results]
  );
  const looseMatches = useMemo(
    () => results.filter((w) => w.match_type !== "exact" && w.match_type !== "prefix"),
    [results]
  );
  const showTopDictCard = Boolean(dictEntry && (!hasExact || exactAndPrefix.length === 0));

  const navigableWords: QuickCardWord[] = useMemo(() => {
    const list: QuickCardWord[] = [];
    if (showTopDictCard && dictEntry) {
      list.push({
        ...dictEntry,
        source: "dictionary",
        vocabulary_name: "在线权威词典 · 专业词补全",
      });
    }
    for (const w of exactAndPrefix) list.push(w);
    for (const w of looseMatches) list.push(w);
    return list;
  }, [showTopDictCard, dictEntry, exactAndPrefix, looseMatches]);

  const panelIndex = useMemo(() => {
    if (!panelWord) return -1;
    return navigableWords.findIndex(
      (item) =>
        item.source === panelWord.source &&
        (item.id !== undefined && panelWord.id !== undefined
          ? item.id === panelWord.id
          : item.word.toLowerCase() === panelWord.word.toLowerCase())
    );
  }, [navigableWords, panelWord]);

  // Shortcut mode (?q=xxx&shortcut=1): auto-open quick-card panel
  useEffect(() => {
    if (!isShortcut || shortcutHandledRef.current || loading || !query.trim()) return;
    if (navigableWords.length > 0) {
      shortcutHandledRef.current = true;
      setPanelTab("basic_memory");
      setPanelWord(navigableWords[0]);
    }
  }, [isShortcut, loading, query, navigableWords]);

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.replace(`/search?q=${encodeURIComponent(trimmed)}`, { scroll: false });
    } else {
      router.replace("/search", { scroll: false });
    }
  };

  const toggleNewWord = async (w: QuickCardWord) => {
    if (w.source !== "public" || typeof w.id !== "number") return;
    const action = w.in_new_words ? "remove" : "add";
    await studyToolsApi.toggleNewWord(w.id, action);
    setResults((prev) =>
      prev.map((item) =>
        item.source === "public" && item.id === w.id
          ? { ...item, in_new_words: action === "add" }
          : item
      )
    );
    setPanelWord((prev) =>
      prev && prev.source === "public" && prev.id === w.id
        ? { ...prev, in_new_words: action === "add" }
        : prev
    );
    toast.success(action === "add" ? `已将 ${w.word} 加入生词本` : `已将 ${w.word} 移出生词本`);
  };

  const updateStatus = async (w: QuickCardWord, status: "unlearned" | "learning" | "mastered") => {
    try {
      if (w.source === "personal" && w.id) {
        await personalVocabApi.updateWord(String(w.id), { status });
      } else if (w.source === "public" && typeof w.id === "number") {
        await vocabApi.updateWordStatus(w.id, status);
      } else {
        return;
      }
      setResults((prev) =>
        prev.map((item) =>
          item.source === w.source && item.id === w.id ? { ...item, status } : item
        )
      );
      setPanelWord((prev) =>
        prev && prev.source === w.source && prev.id === w.id ? { ...prev, status } : prev
      );
      toast.success(`已标记为「${STATUS_LABELS[status].text}」`);
    } catch {
      toast.error("学习状态保存失败，请重试");
    }
  };

  const saveToPersonalVocab = async (vocabId: string, w: QuickCardWord) => {
    if (!vocabId) return;
    try {
      if (w.source === "public" && typeof w.id === "number") {
        await personalVocabApi.addPublicWordToCollection(vocabId, w.id);
      } else {
        await personalVocabApi.addCustomWord(vocabId, {
          word: w.word,
          phonetic: w.phonetic || "",
          meaning: w.meaning || "",
          example: w.example || "",
        });
      }
      toast.success(`已将「${w.word}」收藏到自建词库`);
      loadPersonalVocabs();
    } catch (e: any) {
      toast.error(e?.message || "收藏失败");
    }
  };

  const createAndSaveToPersonal = async (name: string, w: QuickCardWord) => {
    try {
      const created = await personalVocabApi.create(name, "查词页新建的自建词库");
      await saveToPersonalVocab(created.data.id, w);
    } catch (e: any) {
      toast.error(e?.message || "创建并收藏失败");
    }
  };

  const openPanel = (
    w: QuickCardWord,
    tab: "basic_memory" | "etymology" | "context" | "dictionary" = "basic_memory"
  ) => {
    setPanelTab(tab);
    setPanelWord(w);
  };

  const buildJumpHref = (w: QuickCardWord) => {
    if (!w.vocabulary_id) return undefined;
    if (w.source === "personal") {
      return `/my-vocabularies?vocabId=${encodeURIComponent(w.vocabulary_id)}`;
    }
    if (w.source === "public" && w.id) {
      return `/vocabulary/${encodeURIComponent(w.vocabulary_id)}?wordId=${encodeURIComponent(
        String(w.id)
      )}&q=${encodeURIComponent(w.word)}`;
    }
    return undefined;
  };

  const trimmedQ = query.trim();

  const renderWordCard = (w: any) => {
    const key = `${w.source}-${w.vocabulary_id}-${w.id}`;
    const isHidden = Boolean(hiddenMap[key]);
    const jumpHref = buildJumpHref(w);

    const st = STATUS_LABELS[w.status || "unlearned"] || STATUS_LABELS.unlearned;
    const cycleStatus = () => {
      const order: ("unlearned" | "learning" | "mastered")[] = ["unlearned", "learning", "mastered"];
      const curIdx = order.indexOf((w.status || "unlearned") as any);
      updateStatus(w, order[(curIdx + 1) % order.length]);
    };

    return (
      <div key={key} className="glass-card rounded-[24px] p-4 sm:p-5">
        {/* Top Row: Word + Phonetic + Click-to-cycle Status + Source Link + Eye Toggle */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openPanel(w, "basic_memory")}
                className="text-left text-lg font-bold tracking-tight text-[#101113] transition hover:text-[#0066d6] hover:underline"
                title="点击展开完整速记卡（词根词缀 / 语境实战 / 词典例句）"
              >
                {w.word}
              </button>
              <button
                type="button"
                onClick={() => speakWord(w.word)}
                className="glass-pill inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs text-[#52525b]"
                title="点击播放发音"
              >
                {w.phonetic && <span>{w.phonetic}</span>}
                <Volume2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={cycleStatus}
                title="点击切换掌握状态（未学习 → 学习中 → 已掌握）"
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition hover:brightness-95 ${st.cls}`}
              >
                {st.text}
              </button>
              {jumpHref && (
                <Link
                  href={jumpHref}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-medium text-[#bd541d] transition hover:bg-[#bd541d] hover:text-white"
                  title="在所属词库中定位该单词"
                >
                  <span>{w.vocabulary_name}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </Link>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHiddenMap((m) => ({ ...m, [key]: !m[key] }))}
            aria-label={isHidden ? "显示释义" : "隐藏释义"}
            title={isHidden ? "显示释义" : "隐藏释义"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8e8e93] hover:bg-black/[0.05] hover:text-[#101113]"
          >
            {isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
        </div>

        {/* Middle Row: Full-width Meaning + Example */}
        <div className="mt-2">
          {isHidden ? (
            <button
              type="button"
              onClick={() => setHiddenMap((m) => ({ ...m, [key]: false }))}
              className="glass-subcard rounded-xl px-3 py-1.5 text-xs text-[#8e8e93] hover:text-[#111318]"
            >
              释义已隐藏，点击查看
            </button>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-[#27272a]">
                {formatWordMeaning(w.pos, w.meaning)}
              </p>
              {w.example && (
                <div className="glass-subcard mt-2.5 flex items-start gap-2 rounded-2xl px-3.5 py-2 text-xs text-[#52525b]">
                  <button
                    type="button"
                    onClick={() => speakWord(w.example)}
                    title="播放例句"
                    className="mt-0.5 shrink-0 text-[#0066d6] hover:opacity-80"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="leading-relaxed text-[#3f3f46]">{w.example}</p>
                    {w.example_cn && <p className="mt-0.5 text-[11px] text-[#71717a]">{w.example_cn}</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Streamlined Calm Action Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openPanel(w, "basic_memory")}
              className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
            >
              <Sparkles className="h-3 w-3" /> 速记卡
            </button>
            <button
              type="button"
              onClick={() => openPanel(w, "etymology")}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#92400e] hover:text-[#78350f]"
            >
              <ScrollText className="h-3 w-3 text-[#b45309]" /> 查词源
            </button>
            <button
              type="button"
              onClick={() => openPanel(w, "context")}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#3f3f46]"
            >
              <Compass className="h-3 w-3 text-[#0066d6]" /> 语境实战
            </button>
            <button
              type="button"
              onClick={() => setHandwritingWord(w)}
              title="打开四线三格手写 / 抄写板"
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs text-[#52525b]"
            >
              <PenTool className="h-3 w-3" /> 抄写
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {w.source === "public" && (
              <button
                type="button"
                onClick={() => toggleNewWord(w)}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
                  w.in_new_words
                    ? "border border-amber-300/60 bg-amber-100/80 text-[#b45309] backdrop-blur-md"
                    : "glass-pill text-[#52525b] hover:text-[#b45309]"
                }`}
              >
                <Bookmark className="h-3 w-3" /> {w.in_new_words ? "已在生词本" : "生词本"}
              </button>
            )}
            <GlassCollectionPicker
              collections={personalVocabs}
              onSelect={(vocabId) => saveToPersonalVocab(vocabId, w)}
              onCreateAndSelect={(name) => createAndSaveToPersonal(name, w)}
              label="自建词库"
              align="right"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="glass-panel rounded-[32px] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#101113]">全库极速查词</h1>
            <p className="mt-1 text-xs text-[#696a6d]">
              横跨 24 本公共词库（125,762 词条）+ 自建词库 + 权威专业词典，内置词根拆解、真题语境填空与手写抄写板。
            </p>
          </div>
          <Link href="/shortcuts" className="text-xs font-medium text-[#0066d6] hover:underline">
            配置浏览器 / 快捷指令查词 →
          </Link>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmitSearch} className="relative mt-5">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            placeholder="输入英文单词、缩写、专业术语或中文释义（如 probe / URL / Kubernetes / 催化剂）…"
            className="glass-input h-12 w-full rounded-full py-3 pl-11 pr-28 text-sm outline-none sm:text-base"
          />
          {query && (
            <button
              type="button"
              aria-label="清空搜索"
              onClick={() => {
                setQuery("");
                setResults([]);
                setDictEntry(null);
                router.replace("/search", { scroll: false });
              }}
              className="absolute right-20 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8e8e93] hover:bg-black/[0.06] hover:text-[#101113]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="glass-btn-dark absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-4 text-xs font-medium text-white"
          >
            搜索
          </button>
        </form>

        {/* Match Mode Toggle + Count */}
        {trimmedQ && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#696a6d]">
            <div className="flex items-center gap-2">
              {loading ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> 正在检索词库与权威词典…
                </span>
              ) : (
                <span>
                  词库命中 <strong className="text-[#101113]">{results.length}</strong> 条
                  {dictEntry ? " · 已匹配在线权威词典" : ""}
                </span>
              )}
            </div>
            <div className="inline-flex items-center rounded-full bg-black/[0.045] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setExactOnly(false)}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  !exactOnly ? "bg-white text-[#101113] shadow-xs" : "text-[#696a6d]"
                }`}
              >
                智能联想
              </button>
              <button
                type="button"
                onClick={() => setExactOnly(true)}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  exactOnly ? "bg-white text-[#101113] shadow-xs" : "text-[#696a6d]"
                }`}
              >
                仅精确匹配
              </button>
            </div>
          </div>
        )}

        {/* Results Area */}
        <div className="mt-5 space-y-4">
          {/* 1. Authoritative Dictionary / Specialized Term Card */}
          {!loading && showTopDictCard && dictEntry && (
            <div className="rounded-[26px] border border-sky-200/75 bg-gradient-to-br from-[#edf6ff]/80 via-white/75 to-[#f3f0ff]/65 p-5 shadow-[0_14px_38px_rgba(37,99,235,0.08),inset_0_1px_0_rgba(255,255,255,0.96)] backdrop-blur-2xl backdrop-saturate-[190%]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openPanel(
                          {
                            ...dictEntry,
                            source: "dictionary",
                            vocabulary_name: "在线权威词典 · 专业词补全",
                          },
                          "basic_memory"
                        )
                      }
                      className="text-xl font-bold tracking-tight text-[#101113] hover:text-[#0066d6] hover:underline"
                    >
                      {dictEntry.word}
                    </button>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e0edfc] px-2.5 py-0.5 text-[11px] font-medium text-[#195899]">
                      <Globe2 className="h-3 w-3" /> 权威词典 / 专业术语补全
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#52525b]">
                    {dictEntry.us_phonetic && (
                      <button
                        type="button"
                        onClick={() => speakWord(dictEntry.word)}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                      >
                        美 {dictEntry.us_phonetic} <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                    {dictEntry.uk_phonetic && dictEntry.uk_phonetic !== dictEntry.us_phonetic && (
                      <button
                        type="button"
                        onClick={() => speakWord(dictEntry.word)}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                      >
                        英 {dictEntry.uk_phonetic} <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                    {!dictEntry.us_phonetic && !dictEntry.uk_phonetic && (
                      <button
                        type="button"
                        onClick={() => speakWord(dictEntry.word)}
                        className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                      >
                        <Volume2 className="h-3 w-3" /> 播放发音
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#1d1d1f]">
                {(dictEntry.senses?.length ? dictEntry.senses : [dictEntry.meaning]).map(
                  (sense: string, idx: number) => (
                    <p key={idx}>{sense}</p>
                  )
                )}
              </div>

              {dictEntry.web_trans?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#696a6d]">常用专业译法：</span>
                  {dictEntry.web_trans.map((wt: string, idx: number) => (
                    <span key={idx} className="glass-pill rounded-full px-2.5 py-0.5 text-[#3f3f46]">
                      {wt}
                    </span>
                  ))}
                </div>
              )}

              {dictEntry.example && (
                <div className="glass-subcard mt-3 flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => speakWord(dictEntry.example)}
                    className="mt-0.5 shrink-0 text-[#0066d6]"
                    title="播放例句"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <div>
                    <p className="text-[#1d1d1f]">{dictEntry.example}</p>
                    {dictEntry.example_cn && (
                      <p className="mt-0.5 text-[#696a6d]">{dictEntry.example_cn}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/45 pt-3">
                <span className="text-[11px] text-[#696a6d]">
                  24 本考试词库未精确收录该词，已自动从权威词典补全，支持完整速记卡与收藏。
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      openPanel(
                        {
                          ...dictEntry,
                          source: "dictionary",
                          vocabulary_name: "在线权威词典 · 专业词补全",
                        },
                        "basic_memory"
                      )
                    }
                    className="glass-btn-blue inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-medium text-white"
                  >
                    <Sparkles className="h-3 w-3" /> 打开全能速记卡
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPanel(
                        {
                          ...dictEntry,
                          source: "dictionary",
                          vocabulary_name: "在线权威词典 · 专业词补全",
                        },
                        "etymology"
                      )
                    }
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#92400e]"
                  >
                    <ScrollText className="h-3 w-3 text-[#b45309]" /> 查词源
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPanel(
                        {
                          ...dictEntry,
                          source: "dictionary",
                          vocabulary_name: "在线权威词典 · 专业词补全",
                        },
                        "context"
                      )
                    }
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46]"
                  >
                    <Compass className="h-3 w-3 text-[#0066d6]" /> 语境实战
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHandwritingWord({
                        word: dictEntry.word,
                        phonetic: dictEntry.phonetic,
                        meaning: dictEntry.meaning,
                      })
                    }
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#3f3f46]"
                  >
                    <PenTool className="h-3 w-3" /> 抄写
                  </button>
                  <GlassCollectionPicker
                    collections={personalVocabs}
                    onSelect={(vocabId) => saveToPersonalVocab(vocabId, dictEntry)}
                    onCreateAndSelect={(name) => createAndSaveToPersonal(name, dictEntry)}
                    label="收藏到自建词库"
                    variant="blue"
                    align="right"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. Exact & Prefix Matches */}
          {!loading && exactAndPrefix.length > 0 && (
            <div className="space-y-3">{exactAndPrefix.map(renderWordCard)}</div>
          )}

          {/* 3. Loose / Fuzzy Matches */}
          {!loading && looseMatches.length > 0 && (
            <div className="space-y-3">
              {(showTopDictCard || exactAndPrefix.length > 0) && (
                <div className="flex items-center gap-2 pt-2 text-xs text-[#8e8e93]">
                  <span className="h-px flex-1 bg-black/[0.06]" />
                  <span>
                    词库中包含「{trimmedQ}」或释义相关的扩展词条（{looseMatches.length}）
                  </span>
                  <span className="h-px flex-1 bg-black/[0.06]" />
                </div>
              )}
              {looseMatches.map(renderWordCard)}
            </div>
          )}

          {/* 4. Empty State */}
          {!loading && trimmedQ && results.length === 0 && !dictEntry && (
            <div className="glass-subcard rounded-2xl border-dashed px-6 py-12 text-center">
              <p className="text-base font-medium text-[#101113]">没有找到「{trimmedQ}」</p>
              <p className="mt-1.5 text-xs text-[#696a6d]">
                公共词库、我的词库和在线词典中都未匹配到这个词，可尝试调用 AI 速记卡补全。
              </p>
              <button
                type="button"
                onClick={() =>
                  openPanel(
                    {
                      word: trimmedQ,
                      phonetic: "",
                      meaning: "待 AI 补全",
                      source: "dictionary",
                      vocabulary_name: "AI 补全词卡",
                    },
                    "basic_memory"
                  )
                }
                className="glass-btn-dark mt-4 inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white"
              >
                <Sparkles className="h-3.5 w-3.5" /> 尝试 AI 补全速记卡
              </button>
            </div>
          )}

          {/* 5. Initial Empty Hint + Recent Search History */}
          {!trimmedQ && (
            <div className="space-y-6 py-8">
              {history.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs text-[#6e6e73]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5" /> 最近查词
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setHistory([]);
                        if (typeof window !== "undefined") localStorage.removeItem("haohao_search_history");
                      }}
                      className="text-[11px] text-[#8e8e93] hover:text-[#111318]"
                    >
                      清空历史
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {history.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          router.replace(`/search?q=${encodeURIComponent(term)}`, { scroll: false });
                        }}
                        className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1d1d1f]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-center text-xs text-[#8e8e93]">
                <p>支持考试词汇、日常英语、缩略词与专业技术术语（点击词条展开全能速记卡）</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {["probe", "resilient", "URL", "API", "Kubernetes", "OAuth", "催化剂"].map(
                    (sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          setQuery(sample);
                          router.replace(`/search?q=${encodeURIComponent(sample)}`, { scroll: false });
                        }}
                        className="glass-pill rounded-full px-3.5 py-1.5 text-xs text-[#3f3f46]"
                      >
                        {sample}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full-featured Apple Liquid Glass AI Quick-Card / Memory Panel */}
      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        initialTab={panelTab}
        wordsList={navigableWords}
        currentIndex={panelIndex}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        personalVocabs={personalVocabs}
        onSaveToPersonal={saveToPersonalVocab}
        onCreateAndSavePersonal={createAndSaveToPersonal}
        onToggleNewWord={toggleNewWord}
        onUpdateStatus={updateStatus}
        jumpHref={panelWord ? buildJumpHref(panelWord) : undefined}
      />

      {/* Direct Handwriting / Copy Practice Modal */}
      <HandwritingModal
        open={Boolean(handwritingWord)}
        word={handwritingWord?.word || ""}
        phonetic={handwritingWord?.phonetic}
        meaning={handwritingWord?.meaning}
        onClose={() => setHandwritingWord(null)}
      />
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">加载中…</div>}>
      <SearchInner />
    </Suspense>
  );
}
