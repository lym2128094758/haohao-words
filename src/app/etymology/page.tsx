"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Compass,
  Layers,
  Loader2,
  ScrollText,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  Volume2,
} from "lucide-react";
import { etymologyApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { useApp } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { EtymologyCardData, EtymologyCardView } from "@/components/EtymologyCardView";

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
};

function EtymologyMuseumInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { openSettingsModal } = useApp();

  const initialWordParam = (searchParams.get("word") || "").trim();
  const initialTabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<"explore" | "lineages" | "bookmarks">(
    initialTabParam === "lineages"
      ? "lineages"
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
  const [bookmarks, setBookmarks] = useState<any[]>([]);

  const [searchInput, setSearchInput] = useState(initialWordParam);
  const [activeEntry, setActiveEntry] = useState<EtymologyCardData | null>(null);
  const [activeDateBadge, setActiveDateBadge] = useState<string | undefined>(undefined);
  const [activeMeta, setActiveMeta] = useState<{
    in_bookmarks: boolean;
    word_id: number | null;
    in_new_words: boolean;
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
        setActiveMeta({
          in_bookmarks: Boolean(d.in_bookmarks),
          word_id: d.word_id ?? null,
          in_new_words: Boolean(d.in_new_words),
        });
        setSearchInput(d.entry.word);
        router.replace(`/etymology?word=${encodeURIComponent(d.entry.word)}`, { scroll: false });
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
        setBookmarks(d.bookmarks || []);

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

  const dark = theme === "editorial";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Top Museum Navigation & Universal Etymology Search */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#101113] sm:text-2xl">
              <ScrollText className="h-6 w-6 text-[#b45309]" /> 词源博物馆
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#6e6e73]">
              把每个英文词当作一件人类文明切片——读懂反差典故、词义漂移时间轴与跨语言同源脉络，不再死记硬背。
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
              placeholder="输入任意英文单词考证身世（如 alcohol / salary / quarantine / spontaneous）…"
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

        {/* 3 Museum View Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5">
          <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] p-1">
            {[
              { id: "explore" as const, label: "今日一词 · 词源卡", icon: ScrollText },
              { id: "lineages" as const, label: `文明一脉 (${lineages.length})`, icon: Compass },
              { id: "bookmarks" as const, label: `记忆本 (${bookmarks.length})`, icon: Bookmark },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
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
              结合词典史料与 AI 词源考证引擎实时编撰，完成后自动永久缓存
            </p>
          </div>
        ) : activeEntry ? (
          <EtymologyCardView
            entry={activeEntry}
            dateBadge={activeDateBadge}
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
        /* Civilizational Lineages View — Inspired by Screenshot #8 */
        <div className="space-y-4">
          {lineages.map((lin) => {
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
                  <span className={`font-mono text-xs ${dark ? "text-[#7e7b68]" : "text-[#8e8e93]"}`}>
                    {lin.items?.length || 0} 词
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {(lin.items || []).map((item: any) => (
                    <button
                      key={item.word}
                      type="button"
                      onClick={() => lookupWord(item.word, false)}
                      title={item.hook}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs transition active:scale-[0.98] ${
                        dark
                          ? "border-[#323426] bg-[#212319] text-[#f5f0e1] hover:border-[#d4a34c] hover:bg-[#2a2c1f]"
                          : "glass-pill text-[#101113] hover:border-[#007aff]/40"
                      }`}
                    >
                      <strong className="font-editorial text-[13.5px]">
                        {item.word}
                      </strong>
                      <span className={dark ? "text-[#b8b3a0]" : "text-[#52525b]"}>
                        {item.meaning.split("；")[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Personal Etymology Bookmarks ("记忆本") — Book-Excerpt Style */
        <div className="space-y-3">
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
                去逛文明一脉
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
                        className={`font-editorial text-2xl font-bold ${dark ? "text-[#f7f3e6]" : "text-[#101113]"}`}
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
