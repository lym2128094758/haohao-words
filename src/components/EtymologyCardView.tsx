"use client";

import React, { useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  Compass,
  Layers,
  Loader2,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Volume2,
} from "lucide-react";
import { etymologyApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { useToast } from "./ToastProvider";

export interface EtymologyCardData {
  word: string;
  phonetic: string;
  meaning: string;
  tags: string[];
  lineage_id?: string;
  lineage_label?: string;
  hook: string;
  morphemes: { part: string; gloss: string; origin: string }[];
  english_etymology: string;
  chinese_story: string;
  timeline: { era: string; form: string; sense: string; is_modern?: boolean }[];
  cognates: { word: string; meaning: string }[];
  collocations: { phrase: string; meaning: string }[];
  source_type: string;
  cached?: boolean;
  generated_at?: string;
}

export interface EtymologyCardViewProps {
  entry: EtymologyCardData;
  dateBadge?: string;
  inBookmarks?: boolean;
  inNewWords?: boolean;
  wordId?: number | null;
  theme?: "editorial" | "glass";
  onThemeChange?: (next: "editorial" | "glass") => void;
  onSelectCognate?: (word: string) => void;
  onRefreshAi?: () => void;
  refreshing?: boolean;
  onBookmarkChanged?: (inBookmarks: boolean, bookmarks?: any[]) => void;
  onNewWordChanged?: (inNewWords: boolean) => void;
  compact?: boolean;
}

function getTagStyle(tag: string, dark: boolean): string {
  if (/阿拉伯|梵语|波斯/.test(tag)) {
    return dark
      ? "bg-[#1a4338] text-[#86e6c5] border-[#296354]"
      : "bg-emerald-500/12 text-emerald-800 border-emerald-500/25";
  }
  if (/漂移|误读|酷刑|战争/.test(tag)) {
    return dark
      ? "bg-[#5a261c] text-[#f7b19f] border-[#7b3729]"
      : "bg-orange-500/12 text-orange-800 border-orange-500/25";
  }
  if (/希腊|神话|柏拉图/.test(tag)) {
    return dark
      ? "bg-[#1e324a] text-[#9cc4f5] border-[#2c4a6e]"
      : "bg-blue-500/12 text-blue-800 border-blue-500/25";
  }
  if (/罗马|法语|拉丁/.test(tag)) {
    return dark
      ? "bg-[#3d2545] text-[#deb5f0] border-[#573663]"
      : "bg-purple-500/12 text-purple-800 border-purple-500/25";
  }
  if (/人名|历史|文学/.test(tag)) {
    return dark
      ? "bg-[#40371c] text-[#e8cf87] border-[#5d5029]"
      : "bg-amber-500/15 text-amber-900 border-amber-500/25";
  }
  return dark
    ? "bg-[#2a2c22] text-[#c7c5b4] border-[#3d4032]"
    : "bg-black/[0.05] text-[#52525b] border-black/[0.08]";
}

export function EtymologyCardView({
  entry,
  dateBadge,
  inBookmarks = false,
  inNewWords = false,
  wordId = null,
  theme = "editorial",
  onThemeChange,
  onSelectCognate,
  onRefreshAi,
  refreshing = false,
  onBookmarkChanged,
  onNewWordChanged,
  compact = false,
}: EtymologyCardViewProps) {
  const toast = useToast();
  const [savingBm, setSavingBm] = useState(false);
  const [syncingFsrs, setSyncingFsrs] = useState(false);

  const dark = theme === "editorial";

  const handleToggleBookmark = async () => {
    setSavingBm(true);
    try {
      if (inBookmarks) {
        const res = await etymologyApi.removeBookmark(entry.word);
        onBookmarkChanged?.(false, res.data?.bookmarks);
        toast.info(`已将「${entry.word}」移出词源记忆本`);
      } else {
        const res = await etymologyApi.addBookmark({
          word: entry.word,
          phonetic: entry.phonetic,
          meaning: entry.meaning,
          hook: entry.hook,
          word_id: wordId,
        });
        onBookmarkChanged?.(true, res.data?.bookmarks);
        toast.success(`已收藏「${entry.word}」到词源记忆本`);
      }
    } catch (e: any) {
      toast.error(e?.message || "记忆本操作失败");
    } finally {
      setSavingBm(false);
    }
  };

  const handleSyncToFsrs = async () => {
    setSyncingFsrs(true);
    try {
      const res = await etymologyApi.addBookmark({
        word: entry.word,
        phonetic: entry.phonetic,
        meaning: entry.meaning,
        hook: entry.hook,
        word_id: wordId,
        sync_new_word: true,
      });
      onBookmarkChanged?.(true, res.data?.bookmarks);
      if (res.data?.in_new_words) {
        onNewWordChanged?.(true);
        toast.success(`已将「${entry.word}」加入记忆本与生词本（可直接进 FSRS 闪卡复习）`);
      } else {
        toast.success(`已收藏到词源记忆本（该词为拓展馆藏词，不在基础考纲生词本中）`);
      }
    } catch (e: any) {
      toast.error(e?.message || "同步失败");
    } finally {
      setSyncingFsrs(false);
    }
  };

  const sourceBadgeLabel =
    entry.source_type === "curated"
      ? "馆藏精编词源"
      : String(entry.source_type).startsWith("llm:")
      ? `AI 词源考证 (${String(entry.source_type).replace(/^llm:/, "")})`
      : "词典语源";

  return (
    <article
      className={`rounded-[28px] border transition-colors ${
        compact ? "p-5 sm:p-6" : "p-6 sm:p-8"
      } ${
        dark
          ? "border-[#313326] bg-[#181912] text-[#f2eee1] shadow-[0_24px_60px_rgba(0,0,0,0.34)]"
          : "glass-panel text-[#101113]"
      }`}
    >
      {/* Top Tags & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {dateBadge && (
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                dark
                  ? "bg-[#d97757] text-[#1a120d]"
                  : "bg-orange-500 text-white"
              }`}
            >
              今日一词 · {dateBadge}
            </span>
          )}
          {(entry.tags || []).map((tag) => (
            <span
              key={tag}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getTagStyle(
                tag,
                dark
              )}`}
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {onThemeChange && (
            <button
              type="button"
              onClick={() => onThemeChange(dark ? "glass" : "editorial")}
              title={dark ? "切换为苹果液态玻璃浅色" : "切换为馆藏暗金深色"}
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition ${
                dark
                  ? "bg-[#24261c] text-[#cfcbb8] hover:bg-[#2f3225]"
                  : "glass-pill text-[#3f3f46]"
              }`}
            >
              {dark ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
              {dark ? "浅色玻璃" : "馆藏暗金"}
            </button>
          )}
          {onRefreshAi && (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefreshAi}
              title="使用大模型深度考证并刷新词源"
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition disabled:opacity-50 ${
                dark
                  ? "bg-[#24261c] text-[#e5be73] hover:bg-[#2f3225]"
                  : "glass-pill text-[#52525b]"
              }`}
            >
              {refreshing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              AI 重讲
            </button>
          )}
        </div>
      </div>

      {/* Editorial Display Word + Audio + Meaning */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <h2
          className={`text-4xl font-bold tracking-tight sm:text-5xl ${
            dark ? "text-[#f7f3e6]" : "text-[#101113]"
          }`}
          style={{ fontFamily: 'Georgia, "Times New Roman", "Songti SC", serif' }}
        >
          {entry.word}
        </h2>
        <button
          type="button"
          onClick={() => speakWord(entry.word)}
          aria-label={`朗读 ${entry.word}`}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition active:scale-95 ${
            dark
              ? "border-[#3a3829] bg-[#24231a] text-[#e07a5f] hover:bg-[#312f23]"
              : "glass-pill text-[#0066d6]"
          }`}
        >
          <Volume2 className="h-4 w-4" />
        </button>
      </div>

      <p className={`mt-2 text-sm ${dark ? "text-[#a8a491]" : "text-[#6e6e73]"}`}>
        {entry.phonetic && <span className="font-mono">{entry.phonetic} · </span>}
        <span className={dark ? "text-[#d5d0bd]" : "text-[#27272a]"}>{entry.meaning}</span>
      </p>

      {/* Curiosities Hook — The Unforgettable 1-Line Surprise */}
      <p
        className={`mt-5 text-lg font-semibold leading-relaxed sm:text-[21px] ${
          dark ? "text-[#faf6ea]" : "text-[#101113]"
        }`}
      >
        {entry.hook}
      </p>

      {/* Morpheme Breakdown Cards */}
      {entry.morphemes?.length > 0 && (
        <div className="mt-6">
          <p className={`text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            词根拆解
          </p>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {entry.morphemes.map((m, i) => (
              <div
                key={`${m.part}_${i}`}
                className={`rounded-2xl border px-4 py-3.5 text-center ${
                  dark
                    ? "border-[#2f3124] bg-[#1f2118]"
                    : "glass-subcard border-black/[0.06]"
                }`}
              >
                <div
                  className={`text-lg font-bold ${dark ? "text-[#f5f0e1]" : "text-[#101113]"}`}
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {m.part}
                </div>
                <p className={`mt-1 text-xs leading-snug ${dark ? "text-[#d4cfc0]" : "text-[#3f3f46]"}`}>
                  {m.gloss}
                </p>
                <p className={`mt-1 text-[11px] ${dark ? "text-[#8e8b77]" : "text-[#8e8e93]"}`}>
                  {m.origin}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Original English Etymology Quote */}
      {entry.english_etymology && (
        <div className="mt-6">
          <p className={`text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            英文词源
          </p>
          <blockquote
            className={`mt-2 rounded-2xl border px-4 py-3.5 text-sm leading-relaxed ${
              dark
                ? "border-[#2c2e22] bg-[#14150f] text-[#d9d4c3]"
                : "glass-subcard text-[#3f3f46]"
            }`}
            style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
          >
            {entry.english_etymology}
          </blockquote>
        </div>
      )}

      {/* Editorial Chinese Story */}
      {entry.chinese_story && (
        <div className="mt-6">
          <p className={`text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            中文讲述
          </p>
          <p
            className={`mt-2 text-[14.5px] leading-[1.85] ${
              dark ? "text-[#e9e4d4]" : "text-[#27272a]"
            }`}
          >
            {entry.chinese_story}
          </p>
        </div>
      )}

      {/* Semantic Drift Vertical Timeline */}
      {entry.timeline?.length > 0 && (
        <div className="mt-6">
          <p className={`text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            演化过程
          </p>
          <ol className="relative mt-3 ml-2 space-y-4 border-l pl-5" style={{ borderColor: dark ? "#383a2b" : "rgba(15,23,42,0.12)" }}>
            {entry.timeline.map((step, idx) => {
              const isLast = step.is_modern || idx === entry.timeline.length - 1;
              return (
                <li key={`${step.era}_${idx}`} className="relative">
                  <span
                    className={`absolute -left-[25.5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${
                      isLast
                        ? dark
                          ? "bg-[#e07a5f] ring-[#181912]"
                          : "bg-orange-500 ring-white"
                        : dark
                        ? "bg-[#d4a34c] ring-[#181912]"
                        : "bg-amber-500 ring-white"
                    }`}
                  />
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className={`text-xs ${dark ? "text-[#a4a08c]" : "text-[#6e6e73]"}`}>
                      {step.era}
                    </span>
                    <strong
                      className={`text-base font-bold ${dark ? "text-[#f7f3e6]" : "text-[#101113]"}`}
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      {step.form}
                    </strong>
                  </div>
                  <p className={`mt-0.5 text-xs leading-relaxed ${dark ? "text-[#cbc6b4]" : "text-[#52525b]"}`}>
                    {step.sense}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Clickable Cognate Web */}
      {entry.cognates?.length > 0 && (
        <div className="mt-6">
          <p className={`flex items-center gap-1 text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            <Compass className="h-3.5 w-3.5" /> 同源 / 关联词脉（点击漫游）
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {entry.cognates.map((c) => (
              <button
                key={c.word}
                type="button"
                onClick={() => onSelectCognate?.(c.word)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition ${
                  dark
                    ? "border-[#363829] bg-[#212319] text-[#f2eee1] hover:border-[#d4a34c] hover:bg-[#2a2c1f]"
                    : "glass-pill text-[#101113] hover:border-[#007aff]/40"
                }`}
              >
                <strong style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>{c.word}</strong>
                {c.meaning && (
                  <span className={dark ? "text-[#a8a491]" : "text-[#6e6e73]"}>{c.meaning}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Speakable Collocations */}
      {entry.collocations?.length > 0 && (
        <div className="mt-6">
          <p className={`text-xs font-semibold ${dark ? "text-[#9d9984]" : "text-[#6e6e73]"}`}>
            固定搭配
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {entry.collocations.map((col, idx) => (
              <button
                key={`${col.phrase}_${idx}`}
                type="button"
                onClick={() => speakWord(col.phrase)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition active:scale-[0.98] ${
                  dark
                    ? "border-[#323426] bg-[#1f2118] text-[#f2eee1] hover:bg-[#2a2c20]"
                    : "glass-pill text-[#101113]"
                }`}
              >
                <strong style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>{col.phrase}</strong>
                <span className={dark ? "text-[#a8a491]" : "text-[#6e6e73]"}>{col.meaning}</span>
                <Volume2 className={`h-3.5 w-3.5 shrink-0 ${dark ? "text-[#e07a5f]" : "text-[#0066d6]"}`} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Footer Actions: Bookmark & Sync to FSRS */}
      <div
        className="mt-7 flex flex-wrap items-center justify-between gap-2.5 border-t pt-4"
        style={{ borderColor: dark ? "#2d2f22" : "rgba(15,23,42,0.08)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingBm}
            onClick={handleToggleBookmark}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold transition active:scale-[0.98] disabled:opacity-50 ${
              inBookmarks
                ? dark
                  ? "border border-[#474936] bg-[#24261c] text-[#d5d0bd]"
                  : "border border-emerald-500/25 bg-emerald-500/12 text-emerald-800"
                : dark
                ? "bg-[#f2ece0] text-[#181912] hover:bg-white"
                : "glass-btn-dark text-white"
            }`}
          >
            {inBookmarks ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
            {inBookmarks ? "已在记忆本" : "收进记忆本"}
          </button>

          <button
            type="button"
            disabled={syncingFsrs || inNewWords}
            onClick={handleSyncToFsrs}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition disabled:opacity-60 ${
              dark
                ? "border border-[#3a3c2c] bg-[#22241a] text-[#e5be73] hover:bg-[#2c2e22]"
                : "glass-pill-blue text-[#005bb8]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {inNewWords ? "已同步 FSRS 生词本 ✓" : "同步到 FSRS 闪卡"}
          </button>
        </div>

        <span className={`inline-flex items-center gap-1 text-[11px] ${dark ? "text-[#8e8b77]" : "text-[#8e8e93]"}`}>
          <Sparkles className="h-3 w-3" /> {sourceBadgeLabel}
          {entry.cached && entry.source_type !== "curated" ? " · 已缓存" : ""}
        </span>
      </div>
    </article>
  );
}
