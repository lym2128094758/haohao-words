"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Compass,
  Layers,
  Loader2,
  Network,
  Puzzle,
  RefreshCw,
  ScrollText,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  Volume2,
} from "lucide-react";
import { etymologyApi } from "@/lib/api-client";
import {
  downloadStudyNotebookMarkdown,
  saveCachedEtymologyNote,
} from "@/lib/markdown-notebook";
import { speakWord } from "@/lib/speech";
import { useApp } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EtymologyCardData, EtymologyCardView } from "@/components/EtymologyCardView";

const RootGraphExplorer = dynamic(() => import("@/components/RootGraphExplorer"), {
  ssr: false,
  loading: () => (
    <div className="glass-panel rounded-[26px] py-16 text-center text-xs text-[#696a6d]">
      正在加载交互式词根辐射图谱…
    </div>
  ),
});

const MorphemeBuilderLab = dynamic(() => import("@/components/MorphemeBuilderLab"), {
  ssr: false,
  loading: () => (
    <div className="glass-panel rounded-[26px] py-16 text-center text-xs text-[#696a6d]">
      正在加载 120 词词素拼装实验室…
    </div>
  ),
});

const THEME_STORAGE_KEY = "haohao_etymology_theme_v1";

const LINEAGE_PILL_COLORS: Record<string, { dark: string; light: string }> = {
  blue: {
    dark: "bg-[#1e324a] text-[#9cc4f5]",
    light: "bg-blue-500/12 text-blue-800",
  },
  emerald: {
    dark: "bg-[#1a4338] text-[#86e6c5]",
    light: "bg-emerald-500/12 text-emerald-800",
  },
  purple: {
    dark: "bg-[#3d2545] text-[#deb5f0]",
    light: "bg-purple-500/12 text-purple-800",
  },
  amber: {
    dark: "bg-[#40371c] text-[#e8cf87]",
    light: "bg-amber-500/15 text-amber-900",
  },
  rose: {
    dark: "bg-[#5a261c] text-[#f7b19f]",
    light: "bg-rose-500/12 text-rose-800",
  },
  crimson: {
    dark: "bg-[#4a1e24] text-[#f6a5b0]",
    light: "bg-red-500/12 text-red-800",
  },
  cyan: {
    dark: "bg-[#163944] text-[#8be1f2]",
    light: "bg-cyan-500/12 text-cyan-800",
  },
  orange: {
    dark: "bg-[#492c17] text-[#f4be89]",
    light: "bg-orange-500/12 text-orange-800",
  },
  indigo: {
    dark: "bg-[#252a4c] text-[#b4bdf8]",
    light: "bg-indigo-500/12 text-indigo-800",
  },
  slate: {
    dark: "bg-[#282d35] text-[#c9d3e0]",
    light: "bg-slate-500/12 text-slate-800",
  },
};

function EtymologyMuseumInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { openSettingsModal } = useApp();

  const initialWordParam = (searchParams.get("word") || "").trim();
  const initialTabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<
    "explore" | "graph" | "builder" | "lineages" | "vocab" | "bookmarks"
  >(
    initialTabParam === "graph"
      ? "graph"
      : initialTabParam === "builder"
      ? "builder"
      : initialTabParam === "lineages"
      ? "lineages"
      : initialTabParam === "vocab"
      ? "vocab"
      : initialTabParam === "bookmarks"
      ? "bookmarks"
      : "explore"
  );

  const [theme, setTheme] = useState<"editorial" | "glass">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "glass" || saved === "editorial") return saved;
    }
    return "editorial";
  });

  const [museumLoading, setMuseumLoading] = useState(true);
  const [dailyInfo, setDailyInfo] = useState<{
    date_label: string;
    entry: EtymologyCardData;
    in_bookmarks: boolean;
    word_id: number | null;
    in_new_words: boolean;
  } | null>(null);
  const [lineages, setLineages] = useState<any[]>([]);
  const [curatedCount, setCuratedCount] = useState<number>(106);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [aiArchive, setAiArchive] = useState<any[]>([]);
  const [vocabPicks, setVocabPicks] = useState<any[]>([]);
  const [vocabBooks, setVocabBooks] = useState<any[]>([]);
  const [selectedBook, setSelectedBook] = useState<string>("auto");
  const [newWordsCount, setNewWordsCount] = useState<number>(0);
  const [refreshingVocab, setRefreshingVocab] = useState(false);

  // Lineage view filters
  const [activeLineageId, setActiveLineageId] = useState<string>("all");
  const [lineageQuery, setLineageQuery] = useState<string>("");

  const [searchInput, setSearchInput] = useState(initialWordParam);
  const [activeEntry, setActiveEntry] = useState<EtymologyCardData | null>(null);
  const [activeDateBadge, setActiveDateBadge] = useState<string | undefined>(undefined);
  const [activeMeta, setActiveMeta] = useState<{
    in_bookmarks: boolean;
    word_id: number | null;
    in_new_words: boolean;
    quota_notice?: string;
  }>({ in_bookmarks: false, word_id: null, in_new_words: false });
  const [lookingUp, setLookingUp] = useState(false);

  const handleThemeChange = (next: "editorial" | "glass") => {
    setTheme(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {}
    }
  };

  const lookupWord = useCallback(
    async (wordText: string, forceRefresh = false) => {
      const clean = wordText.trim();
      if (!clean) return;
      setLookingUp(true);
      setActiveTab("explore");
      setActiveDateBadge(undefined);
      try {
        const res = await etymologyApi.lookup({ word: clean, force_refresh: forceRefresh });
        const d = res.data;
        setActiveEntry(d.entry);
        if (d.entry?.word) {
          saveCachedEtymologyNote({
            word: d.entry.word,
            phonetic: d.entry.phonetic,
            meaning: d.entry.meaning,
            hook: d.entry.hook,
            narrative: d.entry.narrative,
            morphemes: d.entry.morphemes,
            bookmarked: Boolean(d.in_bookmarks),
          });
        }
        setActiveMeta({
          in_bookmarks: Boolean(d.in_bookmarks),
          word_id: d.word_id ?? null,
          in_new_words: Boolean(d.in_new_words),
          quota_notice: d.quota_notice,
        });
        setSearchInput(d.entry.word);
        router.replace(`/etymology?word=${encodeURIComponent(d.entry.word)}`, { scroll: false });

        // If it's a freshly generated non-curated AI entry, add it to the local aiArchive right away
        if (d.entry && d.entry.source_type !== "curated") {
          setAiArchive((prev) => {
            const exists = prev.some(
              (x) => x.word.toLowerCase() === String(d.entry.word).toLowerCase()
            );
            if (exists) return prev;
            return [
              {
                word: d.entry.word,
                phonetic: d.entry.phonetic || "",
                meaning: d.entry.meaning || "",
                hook: d.entry.hook || "",
                tags: d.entry.tags || [],
                generated_at: d.entry.generated_at || new Date().toISOString(),
                in_bookmarks: Boolean(d.in_bookmarks),
              },
              ...prev,
            ];
          });
        }
      } catch (e: any) {
        toast.error(e?.message || "词源考证加载失败，请稍后重试");
      } finally {
        setLookingUp(false);
      }
    },
    [router, toast]
  );

  // Initial load
  useEffect(() => {
    etymologyApi
      .getMuseum()
      .then((res) => {
        const d = res.data;
        setDailyInfo(d.daily);
        setLineages(d.lineages || []);
        setCuratedCount(d.curated_count || 106);
        setBookmarks(d.bookmarks || []);
        setAiArchive(d.ai_archive || []);
        setVocabPicks(d.vocab_picks || []);
        setVocabBooks(d.vocab_books || []);
        setNewWordsCount(d.new_words_count || 0);

        if (initialWordParam) {
          lookupWord(initialWordParam, false);
        } else if (d.daily?.entry) {
          setActiveEntry(d.daily.entry);
          setActiveDateBadge(d.daily.date_label);
          setActiveMeta({
            in_bookmarks: Boolean(d.daily.in_bookmarks),
            word_id: d.daily.word_id ?? null,
            in_new_words: Boolean(d.daily.in_new_words),
          });
        }
      })
      .catch(() => {
        toast.error("词源博物馆加载失败");
      })
      .finally(() => setMuseumLoading(false));
  }, []);

  const refreshVocabPicks = async (bookId: string, randomizeSeed = false) => {
    setSelectedBook(bookId);
    setRefreshingVocab(true);
    try {
      const seed = randomizeSeed ? Math.floor(Math.random() * 900000) + 1000 : undefined;
      const res = await etymologyApi.getMuseum({ book: bookId, seed });
      setVocabPicks(res.data?.vocab_picks || []);
      if (Array.isArray(res.data?.ai_archive)) {
        setAiArchive(res.data.ai_archive);
      }
    } catch {
      toast.error("刷新词库推荐失败");
    } finally {
      setRefreshingVocab(false);
    }
  };

  const handleRandomCurated = () => {
    const allWords = lineages.flatMap((l) => l.items || []);
    if (allWords.length === 0) return;
    const candidates = allWords.filter(
      (w: any) => w.word.toLowerCase() !== activeEntry?.word?.toLowerCase()
    );
    const pick =
      candidates[Math.floor(Math.random() * candidates.length)] || allWords[0];
    if (pick?.word) lookupWord(pick.word, false);
  };

  const handleRemoveBookmarkFromList = async (wordText: string) => {
    try {
      const res = await etymologyApi.removeBookmark(wordText);
      setBookmarks(res.data?.bookmarks || []);
      if (activeEntry?.word?.toLowerCase() === wordText.toLowerCase()) {
        setActiveMeta((m) => ({ ...m, in_bookmarks: false }));
      }
      toast.info(`已将「${wordText}」从记忆本移出`);
    } catch {
      toast.error("移出失败");
    }
  };

  const filteredLineages = useMemo(() => {
    const q = lineageQuery.trim().toLowerCase();
    return lineages
      .filter((lin) => activeLineageId === "all" || lin.id === activeLineageId)
      .map((lin) => {
        if (!q) return lin;
        const matched = (lin.items || []).filter(
          (item: any) =>
            String(item.word || "").toLowerCase().includes(q) ||
            String(item.meaning || "").toLowerCase().includes(q) ||
            String(item.hook || "").toLowerCase().includes(q)
        );
        return { ...lin, items: matched };
      })
      .filter((lin) => (lin.items || []).length > 0);
  }, [lineages, activeLineageId, lineageQuery]);

  const dark = theme === "editorial";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Top Museum Navigation & Universal Etymology Search */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#101113] sm:text-2xl">
                <ScrollText className="h-6 w-6 text-[#b45309]" /> 词源博物馆
              </h1>
              <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                馆藏精编 {curatedCount} 词 · {lineages.length || 10} 大文明脉络
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
              把每个英文词当作一件人类文明切片——读懂反差典故、词义漂移时间轴与跨语言同源脉络，同时支持全库 125,762 词 AI 实时考证。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openSettingsModal}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
              title="切换中英文字体与发音设置"
            >
              <Type className="h-3.5 w-3.5 text-[#0066d6]" /> 字体设置
            </button>
            <button
              type="button"
              onClick={handleRandomCurated}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
            >
              <Shuffle className="h-3.5 w-3.5 text-amber-600" /> 随机逛一词
            </button>
            <Link
              href="/flashcards?source=new_words"
              className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white"
            >
              <Layers className="h-3.5 w-3.5" /> 闪卡复习生词
            </Link>
          </div>
        </div>

        {/* Search any English word for live etymology */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchInput.trim()) lookupWord(searchInput.trim(), false);
          }}
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="输入任意英文单词、专业术语、缩写或中文义即可溯源（如 alcohol / bankrupt / travel / 算法）…"
              className="glass-input h-11 w-full rounded-full pl-10 pr-4 text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp || !searchInput.trim()}
            className="glass-btn-blue inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white disabled:opacity-50"
          >
            {lookingUp ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            考证词源
          </button>
        </form>

        {/* 4 Museum View Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5">
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-black/[0.045] p-1">
            {[
              { id: "explore" as const, label: "今日一词 · 词源卡", icon: ScrollText },
              { id: "graph" as const, label: "词根图谱 (36 家族)", icon: Network },
              { id: "builder" as const, label: "词素拼词闯关 (120 词)", icon: Puzzle },
              {
                id: "lineages" as const,
                label: `文明一脉 (${curatedCount} 词)`,
                icon: Compass,
              },
              {
                id: "vocab" as const,
                label: `全库考证${aiArchive.length > 0 ? ` (${aiArchive.length} 已存)` : ""}`,
                icon: BookOpen,
              },
              { id: "bookmarks" as const, label: `记忆本 (${bookmarks.length})`, icon: Bookmark },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                      : "text-[#52525b] hover:text-[#101113]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {dailyInfo && activeTab === "explore" && activeEntry?.word !== dailyInfo.entry.word && (
            <button
              type="button"
              onClick={() => {
                setActiveEntry(dailyInfo.entry);
                setActiveDateBadge(dailyInfo.date_label);
                setActiveMeta({
                  in_bookmarks: Boolean(dailyInfo.in_bookmarks),
                  word_id: dailyInfo.word_id ?? null,
                  in_new_words: Boolean(dailyInfo.in_new_words),
                });
                setSearchInput("");
                router.replace("/etymology", { scroll: false });
              }}
              className="text-xs font-medium text-[#0066d6] hover:underline"
            >
              回到今日一词（{dailyInfo.entry.word}）
            </button>
          )}
        </div>
      </section>

      {/* Main Content */}
      {museumLoading ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 text-sm text-[#6e6e73]">
          <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
          <span>正在打开词源博物馆馆藏…</span>
        </div>
      ) : activeTab === "explore" ? (
        lookingUp ? (
          <div className="glass-panel flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-[28px] p-8 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-amber-600" />
            <p className="text-sm font-semibold text-[#101113]">
              正在考证「{searchInput}」的真实词源与历史演化时间轴…
            </p>
            <p className="text-xs text-[#8e8e93]">
              结合词典史料与 AI 词源考证引擎实时编撰，完成后自动永久缓存入馆
            </p>
          </div>
        ) : activeEntry ? (
          <EtymologyCardView
            entry={activeEntry}
            dateBadge={activeDateBadge}
            quotaNotice={activeMeta.quota_notice}
            inBookmarks={activeMeta.in_bookmarks}
            inNewWords={activeMeta.in_new_words}
            wordId={activeMeta.word_id}
            theme={theme}
            onThemeChange={handleThemeChange}
            onSelectCognate={(w) => lookupWord(w, false)}
            onRefreshAi={() => lookupWord(activeEntry.word, true)}
            refreshing={lookingUp}
            onBookmarkChanged={(flag, nextList) => {
              setActiveMeta((m) => ({ ...m, in_bookmarks: flag }));
              if (Array.isArray(nextList)) setBookmarks(nextList);
            }}
            onNewWordChanged={(flag) => setActiveMeta((m) => ({ ...m, in_new_words: flag }))}
          />
        ) : null
      ) : activeTab === "lineages" ? (
        /* 10 Civilizational Lineages — 106 Curated Scholarly Entries */
        <div className="space-y-4">
          {/* Lineage Filter Bar & Local Search */}
          <div className="glass-panel space-y-3 rounded-[24px] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
                <input
                  value={lineageQuery}
                  onChange={(e) => setLineageQuery(e.target.value)}
                  placeholder={`在全部 ${curatedCount} 个精编馆藏词中按英文、中文或典故关键词筛选…`}
                  className="glass-input h-9 w-full rounded-full pl-9 pr-3 text-xs outline-none"
                />
              </div>
              <span className="text-[11px] text-[#6e6e73]">
                点击任意词卡即可展开完整典故与时间轴
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveLineageId("all")}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  activeLineageId === "all"
                    ? "bg-[#1d1d1f] text-white shadow-xs"
                    : "glass-pill text-[#52525b] hover:text-[#101113]"
                }`}
              >
                全部 {lineages.length} 脉 ({curatedCount})
              </button>
              {lineages.map((lin) => {
                const active = activeLineageId === lin.id;
                return (
                  <button
                    key={lin.id}
                    type="button"
                    onClick={() => setActiveLineageId(lin.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#1d1d1f] text-white shadow-xs"
                        : "glass-pill text-[#52525b] hover:text-[#101113]"
                    }`}
                  >
                    {lin.title.replace(/一脉$/, "")} ({lin.items?.length || 0})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredLineages.length === 0 ? (
            <div className="glass-panel rounded-[26px] p-10 text-center">
              <p className="text-sm font-semibold text-[#101113]">
                精编馆藏中未匹配到「{lineageQuery}」
              </p>
              <p className="mt-1 text-xs text-[#6e6e73]">
                没关系！点击下方按钮，AI 词源引擎可立即考证任意英文单词的真实词源并永久入馆。
              </p>
              <button
                type="button"
                onClick={() => lookupWord(lineageQuery, false)}
                className="glass-btn-blue mt-4 inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" /> 用 AI 考证「{lineageQuery}」
              </button>
            </div>
          ) : (
            filteredLineages.map((lin) => {
              const palette = LINEAGE_PILL_COLORS[lin.badgeColor] || LINEAGE_PILL_COLORS.blue;
              return (
                <section
                  key={lin.id}
                  className={`rounded-[26px] border p-5 sm:p-6 ${
                    dark
                      ? "border-[#2f3124] bg-[#181912] text-[#f2eee1] shadow-lg"
                      : "glass-panel text-[#101113]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          dark ? palette.dark : palette.light
                        }`}
                      >
                        {lin.title}
                      </span>
                      <p
                        className={`mt-2 text-xs ${
                          dark ? "text-[#a4a08c]" : "text-[#6e6e73]"
                        }`}
                      >
                        {lin.subtitle}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs ${
                        dark ? "text-[#7e7b68]" : "text-[#8e8e93]"
                      }`}
                    >
                      {lin.items?.length || 0} 词
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {(lin.items || []).map((item: any) => (
                      <button
                        key={item.word}
                        type="button"
                        onClick={() => lookupWord(item.word, false)}
                        className={`group flex flex-col items-start rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
                          dark
                            ? "border-[#2f3124] bg-[#202218] text-[#f5f0e1] hover:border-[#d4a34c] hover:bg-[#272a1e]"
                            : "glass-subcard text-[#101113] hover:border-[#007aff]/40 hover:bg-white/85"
                        }`}
                      >
                        <div className="flex w-full items-baseline justify-between gap-2">
                          <strong className="font-editorial text-[17px] font-bold tracking-tight">
                            {item.word}
                          </strong>
                          <span
                            className={`truncate text-[11px] ${
                              dark ? "text-[#a8a491]" : "text-[#6e6e73]"
                            }`}
                          >
                            {String(item.meaning || "").split("；")[0]}
                          </span>
                        </div>
                        <p
                          className={`mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed ${
                            dark ? "text-[#cbc6b4]" : "text-[#52525b]"
                          }`}
                        >
                          {item.hook}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      ) : activeTab === "vocab" ? (
        /* Universal 125,762-Word Extension: AI Archive + Book-Based Live Discovery */
        <div className="space-y-5">
          {/* Cached AI Etymology Archive */}
          {aiArchive.length > 0 && (
            <section
              className={`rounded-[26px] border p-5 sm:p-6 ${
                dark
                  ? "border-[#2f3124] bg-[#181912] text-[#f2eee1] shadow-lg"
                  : "glass-panel text-[#101113]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                      dark
                        ? "bg-[#40371c] text-[#e8cf87]"
                        : "bg-amber-500/15 text-amber-900"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" /> AI 考证拓展馆藏 ({aiArchive.length} 词)
                  </span>
                  <p className={`mt-1.5 text-xs ${dark ? "text-[#a4a08c]" : "text-[#6e6e73]"}`}>
                    你和馆友已用大模型考证过的词源都会永久沉淀在此，点击即可 0 毫秒重读。
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {aiArchive.map((item) => (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => lookupWord(item.word, false)}
                    className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                      dark
                        ? "border-[#2f3124] bg-[#202218] text-[#f5f0e1] hover:border-[#d4a34c]"
                        : "glass-subcard text-[#101113] hover:border-[#007aff]/40"
                    }`}
                  >
                    <div className="flex w-full items-baseline justify-between gap-2">
                      <strong className="font-editorial text-[17px] font-bold">{item.word}</strong>
                      <span
                        className={`truncate text-[11px] ${
                          dark ? "text-[#a8a491]" : "text-[#6e6e73]"
                        }`}
                      >
                        {String(item.meaning || "").split("；")[0]}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed ${
                        dark ? "text-[#cbc6b4]" : "text-[#52525b]"
                      }`}
                    >
                      {item.hook}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Live Vocabulary Book Picker -> 1-Click AI Etymology */}
          <section className="glass-panel rounded-[26px] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-base font-bold text-[#101113]">
                  <BookOpen className="h-4 w-4 text-[#0066d6]" /> 从全库 125,762 词随手挑词考证
                </h2>
                <p className="mt-1 text-xs text-[#6e6e73]">
                  任选一本词书或你的生词本，点击任意单词即可召唤 AI 词源考证引擎实时生成完整典故与时间轴并永久收藏。
                </p>
              </div>
              <button
                type="button"
                disabled={refreshingVocab}
                onClick={() => refreshVocabPicks(selectedBook, true)}
                className="glass-pill inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#0066d6] ${refreshingVocab ? "animate-spin" : ""}`}
                />
                换一批词
              </button>
            </div>

            {/* Book Selector Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {[
                { id: "auto", name: "智能精选（GRE/雅思/六级）" },
                { id: "new_words", name: `我的生词本 (${newWordsCount})` },
                ...vocabBooks,
              ].map((b) => {
                const active = selectedBook === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => refreshVocabPicks(b.id, false)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#1d1d1f] text-white shadow-xs"
                        : "glass-pill text-[#52525b] hover:text-[#101113]"
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
            </div>

            {refreshingVocab ? (
              <div className="flex min-h-[180px] items-center justify-center gap-2 text-xs text-[#6e6e73]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0066d6]" /> 正在抽选词库单词…
              </div>
            ) : vocabPicks.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-black/[0.03] p-8 text-center text-xs text-[#6e6e73]">
                当前词书暂无可抽选单词（若选择了生词本，可先去词库收藏几个生词）。
              </div>
            ) : (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {vocabPicks.map((item) => (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => lookupWord(item.word, false)}
                    className="glass-subcard group flex flex-col items-start rounded-2xl border border-black/[0.06] p-3.5 text-left transition hover:border-[#007aff]/40 hover:bg-white/85"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <strong className="font-editorial text-[16px] font-bold text-[#101113]">
                        {item.word}
                      </strong>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          item.has_ai_cache
                            ? "bg-emerald-500/12 text-emerald-700"
                            : "bg-black/[0.05] text-[#6e6e73]"
                        }`}
                      >
                        {item.has_ai_cache ? "已考证" : item.source_label}
                      </span>
                    </div>
                    {item.phonetic && (
                      <span className="mt-0.5 font-mono text-[11px] text-[#8e8e93]">
                        {item.phonetic}
                      </span>
                    )}
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#52525b]">
                      {item.meaning}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === "graph" ? (
        <RootGraphExplorer dark={dark} onInspectWord={(word) => lookupWord(word, false)} />
      ) : activeTab === "builder" ? (
        <MorphemeBuilderLab dark={dark} onInspectWord={(word) => lookupWord(word, false)} />
      ) : (
        /* Personal Etymology Bookmarks ("记忆本") — Book-Excerpt Style */
        <div className="space-y-3">
          {bookmarks.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-black/[0.03] px-4 py-2.5 text-xs">
              <span className="text-[#52525b]">
                共收藏 <strong>{bookmarks.length}</strong> 条词源典故 · 支持导入 Obsidian / Notion / Typora
              </span>
              <button
                type="button"
                onClick={() => {
                  const res = downloadStudyNotebookMarkdown({ etymologyBookmarks: bookmarks });
                  toast.success(`已导出 Markdown 笔记（含 ${res.sectionCounts.etymology} 条词源）：${res.filename}`);
                }}
                className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]"
              >
                导出 Markdown 笔记 (.md)
              </button>
            </div>
          )}
          {bookmarks.length === 0 ? (
            <div className="glass-panel rounded-[26px] p-10 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-[#8e8e93]" />
              <h3 className="mt-3 text-base font-semibold text-[#101113]">你的词源记忆本还是空的</h3>
              <p className="mt-1 text-xs text-[#6e6e73]">
                在「今日一词」或「文明一脉」看到让你拍案叫绝的词源故事时，点击「收进记忆本」，就能像翻书摘一样随时回味。
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("lineages")}
                className="glass-btn-dark mt-4 h-10 rounded-full px-5 text-xs font-medium text-white"
              >
                去逛 {curatedCount} 词文明一脉
              </button>
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.word}
                onClick={() => lookupWord(bm.word, false)}
                className={`cursor-pointer rounded-[24px] border p-5 transition ${
                  dark
                    ? "border-[#2f3124] bg-[#181912] text-[#f2eee1] hover:border-[#4b4e38]"
                    : "glass-card"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <strong
                        className={`font-editorial text-2xl font-bold ${
                          dark ? "text-[#f7f3e6]" : "text-[#101113]"
                        }`}
                      >
                        {bm.word}
                      </strong>
                      <span className={`text-xs ${dark ? "text-[#a8a491]" : "text-[#6e6e73]"}`}>
                        {bm.meaning}
                      </span>
                    </div>
                    <p
                      className={`mt-2.5 text-sm leading-relaxed ${
                        dark ? "text-[#e9e4d4]" : "text-[#27272a]"
                      }`}
                    >
                      {bm.hook}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakWord(bm.word);
                    }}
                    aria-label={`朗读 ${bm.word}`}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                      dark
                        ? "border-[#383a2b] bg-[#22241a] text-[#e07a5f] hover:bg-[#2d2f22]"
                        : "glass-pill text-[#0066d6]"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3.5 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveBookmarkFromList(bm.word);
                    }}
                    className={`inline-flex items-center gap-1 font-medium transition ${
                      dark
                        ? "text-[#d97757] hover:text-[#f39b7e]"
                        : "text-rose-600 hover:text-rose-700"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> 从记忆本删除
                  </button>
                  <span className={dark ? "text-[#8e8b77]" : "text-[#8e8e93]"}>
                    点击展开完整典故与时间轴 →
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}

export default function EtymologyPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-[#6e6e73]">正在进入词源博物馆…</div>
      }
    >
      <EtymologyMuseumInner />
    </Suspense>
  );
}
