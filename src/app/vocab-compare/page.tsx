"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GitCompareArrows,
  Headphones,
  PenTool,
  Printer,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { vocabApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import {
  exportWordListAnkiTsv,
  exportWordListCsv,
  openPrintableDictationSheet,
} from "@/lib/word-export";
import { useToast } from "@/components/ToastProvider";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";

const COMPARE_PRESETS = [
  { label: "高考 → 四级", bases: ["highschool-core"], target: "cet4-core" },
  { label: "四级 → 六级", bases: ["cet4-core"], target: "cet6-core" },
  { label: "四六级 → 考研", bases: ["cet4-core", "cet6-core"], target: "kaoyan-core" },
  { label: "四六级 → 雅思", bases: ["cet4-core", "cet6-core"], target: "ielts-high" },
  { label: "六级 → 托福", bases: ["cet6-core"], target: "toefl-academic" },
  { label: "托福+雅思 → GRE", bases: ["toefl-academic", "ielts-high"], target: "gre-core" },
  { label: "四级 → 牛津5000", bases: ["cet4-core"], target: "oxford-5000" },
];

function VocabCompareInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const toast = useToast();

  const [bases, setBases] = useState<string[]>(() => {
    const raw = sp.get("bases");
    if (raw) {
      const arr = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (arr.length) return arr;
    }
    return ["cet4-core", "cet6-core"];
  });
  const [target, setTarget] = useState<string>(() => sp.get("target") || "ielts-high");
  const [includeMastered, setIncludeMastered] = useState<boolean>(true);
  const [filter, setFilter] = useState<"delta" | "overlap" | "all">("delta");
  const [sort, setSort] = useState<"coca" | "default" | "az">("coca");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [markingOverlap, setMarkingOverlap] = useState(false);
  const [walkmanOpen, setWalkmanOpen] = useState(false);
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const fetchCompare = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vocabApi.compareVocabularies({
        bases,
        target,
        includeMastered,
        filter,
        sort,
        q: searchQuery,
        page,
        limit: 36,
      });
      setData(res.data);
    } catch (err: any) {
      toast.error(err?.message || "词库对比加载失败");
    } finally {
      setLoading(false);
    }
  }, [bases, target, includeMastered, filter, sort, searchQuery, page, toast]);

  useEffect(() => {
    fetchCompare();
  }, [fetchCompare]);

  const toggleBaseBook = (bookId: string) => {
    setBases((prev) => {
      if (prev.includes(bookId)) {
        return prev.filter((id) => id !== bookId);
      }
      if (prev.length >= 4) {
        toast.info("最多同时选择 4 本已掌握基底词书");
        return prev;
      }
      return [...prev, bookId];
    });
    setPage(1);
  };

  const applyPreset = (p: (typeof COMPARE_PRESETS)[number]) => {
    setBases(p.bases);
    setTarget(p.target);
    setFilter("delta");
    setPage(1);
  };

  const handleSwap = () => {
    if (!bases.length) return;
    const firstBase = bases[0];
    setBases([target]);
    setTarget(firstBase);
    setPage(1);
  };

  const words: any[] = data?.words || [];
  const metrics = data?.metrics || null;
  const books: any[] = data?.books || [];
  const targetBook = data?.target_book || null;
  const pagination = data?.pagination || { page: 1, total_pages: 1, total: 0 };

  const handleLaunchDictation = () => {
    if (!words.length) {
      toast.info("当前筛选下暂无词条");
      return;
    }
    const labelPrefix =
      filter === "delta"
        ? `纯增量生词 · ${targetBook?.name || target}`
        : filter === "overlap"
        ? `重合词速检 · ${targetBook?.name || target}`
        : `${targetBook?.name || target}`;
    const payload = {
      label: `${labelPrefix}（第 ${pagination.page} 页 · ${words.length} 词）`,
      words: words.map((w) => ({
        id: w.id,
        word: w.word,
        phonetic: w.phonetic || "",
        meaning: w.meaning || "",
        example: w.example || "",
        example_cn: w.example_cn || "",
      })),
    };
    try {
      sessionStorage.setItem("haohao_practice_custom_words_handoff", JSON.stringify(payload));
    } catch {}
    router.push("/practice?source=handoff");
  };

  const handleBatchMarkOverlapMastered = async () => {
    const overlapIds = words
      .filter((w) => w.in_base && w.status !== "mastered")
      .map((w) => Number(w.id))
      .filter((id) => Number.isFinite(id));
    if (!overlapIds.length) {
      toast.info("本页重合词均已标记为已掌握");
      return;
    }
    setMarkingOverlap(true);
    try {
      await vocabApi.updateWordsStatusBatch(overlapIds, "mastered");
      toast.success(`已将本页 ${overlapIds.length} 个重合词一键标为「已掌握」`);
      await fetchCompare();
    } catch (err: any) {
      toast.error(err?.message || "请先登录后再批量同步掌握状态");
    } finally {
      setMarkingOverlap(false);
    }
  };

  const navWords: QuickCardWord[] = words.map((w) => ({
    id: w.id,
    word: w.word,
    phonetic: w.phonetic,
    meaning: w.meaning,
    example: w.example,
    example_cn: w.example_cn,
    status: w.status || "unlearned",
    source: "public",
    vocabulary_id: targetBook?.id || target,
    vocabulary_name: targetBook?.name || target,
  }));

  const exportTitle = `${targetBook?.name || target}-${
    filter === "delta" ? "纯增量生词" : filter === "overlap" ? "重合词" : "全部"
  }-P${pagination.page}`;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 pb-20 pt-5 sm:px-6 lg:px-8">
      {/* Header & Quick Exam Upgrade Presets */}
      <section className="glass-panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0066d6]/12 px-3 py-1 text-[11px] font-semibold text-[#0055b8]">
              <GitCompareArrows className="h-3.5 w-3.5" /> 词库交集查重 &amp; 纯增量引擎
            </span>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-[#101113] sm:text-3xl">
              词库对比与纯增量生词提取
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#696a6d] sm:text-sm">
              剔除你已经背过的词库与已掌握单词，一眼看清目标考试还剩多少「纯增量生词」，直接听写或磨耳朵，不浪费一分钟重复背熟词。
            </p>
          </div>
          <Link
            href={`/vocabulary/${target}`}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#0066d6]" /> 打开目标词书
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* One-Click Upgrade Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-[#8e8e93]">常见进阶路线：</span>
          {COMPARE_PRESETS.map((p) => {
            const active =
              p.target === target &&
              p.bases.length === bases.length &&
              p.bases.every((id) => bases.includes(id));
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Dual Selector: Known Baseline(s) vs Target Book */}
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_auto_1fr] lg:items-start">
          {/* Left: Known Baseline Multi-Select */}
          <div className="glass-subcard rounded-[22px] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#101113]">
                ① 已学 / 已知基底词库（可多选，最多 4 本）
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#52525b]">
                <input
                  type="checkbox"
                  checked={includeMastered}
                  onChange={(e) => {
                    setIncludeMastered(e.target.checked);
                    setPage(1);
                  }}
                  className="h-3.5 w-3.5 rounded accent-[#0066d6]"
                />
                叠加我已掌握词
                {data?.is_logged_in ? (
                  <span className="font-mono text-[#059669]">
                    ({data.total_user_mastered || 0})
                  </span>
                ) : (
                  <span className="text-[#8e8e93]">(登录后生效)</span>
                )}
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {books.map((bk) => {
                const selected = bases.includes(bk.id);
                const isTarget = bk.id === target;
                return (
                  <button
                    key={bk.id}
                    type="button"
                    disabled={isTarget}
                    onClick={() => toggleBaseBook(bk.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      selected
                        ? "bg-emerald-600 text-white shadow-xs"
                        : isTarget
                        ? "cursor-not-allowed bg-black/[0.03] text-[#a1a1aa] line-through"
                        : "glass-pill text-[#52525b] hover:text-[#101113]"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    <span>{bk.level}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Swap Button */}
          <div className="flex items-center justify-center lg:pt-8">
            <button
              type="button"
              onClick={handleSwap}
              title="对调基底与目标词库"
              className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right: Target Exam Book Selector */}
          <div className="glass-subcard rounded-[22px] p-4">
            <p className="text-xs font-semibold text-[#101113]">② 目标冲刺词库</p>
            <select
              value={target}
              onChange={(e) => {
                const nextTarget = e.target.value;
                setTarget(nextTarget);
                setBases((prev) => prev.filter((id) => id !== nextTarget));
                setPage(1);
              }}
              className="glass-input mt-2.5 h-10 w-full rounded-2xl px-3.5 text-xs font-medium outline-none"
            >
              {books.map((bk) => (
                <option key={bk.id} value={bk.id}>
                  {bk.name}（{bk.total_words.toLocaleString()} 词）
                </option>
              ))}
            </select>
            {targetBook && (
              <p className="mt-2 text-[11px] text-[#696a6d]">
                当前按{" "}
                <strong>{sort === "coca" ? "COCA 真实语料高频优先" : sort === "az" ? "A–Z 字母序" : "原书顺序"}</strong>{" "}
                排列，让你优先攻克最常考的增量生词。
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Visual Coverage Bar & 4 KPI Metrics */}
      {metrics && (
        <section className="glass-panel rounded-[28px] p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#696a6d]">目标词书总词量</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#101113]">
                {metrics.target_total.toLocaleString()}
              </p>
              <p className="mt-0.5 text-[11px] text-[#8e8e93]">
                基底去重池 {metrics.base_union_total.toLocaleString()} 词
              </p>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-emerald-700">已覆盖重合词（免重背）</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-600">
                {metrics.overlap_count.toLocaleString()}{" "}
                <span className="text-sm font-semibold">({metrics.overlap_pct}%)</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#8e8e93]">
                已在基底词库 / 已掌握中出现
              </p>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#0055b8]">纯增量生词（真正要背）</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0066d6]">
                {metrics.delta_count.toLocaleString()}{" "}
                <span className="text-sm font-semibold">({metrics.delta_pct}%)</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#8e8e93]">
                聚焦差集，大幅压缩备考战线
              </p>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-violet-700">按每日 30 词节省周期</p>
              <p className="mt-1 font-mono text-2xl font-bold text-violet-700">
                省 {metrics.days_saved} 天
              </p>
              <p className="mt-0.5 text-[11px] text-[#8e8e93]">
                {metrics.estimated_days_full} 天 → 仅需 {metrics.estimated_days_delta} 天
              </p>
            </div>
          </div>

          {/* Two-Tone Visual Overlap Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-medium">
              <span className="text-emerald-700">
                已覆盖重合 {metrics.overlap_pct}%（{metrics.overlap_count.toLocaleString()} 词）
              </span>
              <span className="text-[#0066d6]">
                纯增量生词 {metrics.delta_pct}%（{metrics.delta_count.toLocaleString()} 词）
              </span>
            </div>
            <div className="mt-1.5 flex h-3.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                style={{ width: `${metrics.overlap_pct}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-[#0066d6] to-indigo-500 transition-all duration-500"
                style={{ width: `${metrics.delta_pct}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Filter Toolbar + Direct Practice / Walkman / Export Actions */}
      <section className="glass-panel rounded-[28px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "delta", label: `纯增量生词 (${metrics?.delta_count ?? 0})` },
                { id: "overlap", label: `已覆盖重合词 (${metrics?.overlap_count ?? 0})` },
                { id: "all", label: `目标全部 (${metrics?.target_total ?? 0})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  filter === tab.id ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="筛选词条或释义…"
                className="glass-input h-9 w-44 rounded-full pl-8 pr-3 text-xs outline-none sm:w-52"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as any);
                setPage(1);
              }}
              className="glass-input h-9 rounded-full px-3 text-xs outline-none"
            >
              <option value="coca">高频优先 (COCA)</option>
              <option value="default">原书顺序</option>
              <option value="az">字母 A–Z</option>
            </select>
          </div>
        </div>

        {/* One-Click Action Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-3.5">
          <button
            type="button"
            disabled={!words.length}
            onClick={handleLaunchDictation}
            className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white disabled:opacity-45"
          >
            <PenTool className="h-3.5 w-3.5" />
            听写本页{filter === "delta" ? "纯增量词" : "词条"}（{words.length} 词）
          </button>
          <button
            type="button"
            disabled={!words.length}
            onClick={() => setWalkmanOpen(true)}
            className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#1759a8] disabled:opacity-45"
          >
            <Headphones className="h-3.5 w-3.5" /> 本页磨耳朵连播
          </button>
          {filter === "overlap" && data?.is_logged_in && (
            <button
              type="button"
              disabled={markingOverlap || !words.length}
              onClick={handleBatchMarkOverlapMastered}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600/12 px-3.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-600/20 disabled:opacity-45"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {markingOverlap ? "标记中…" : "将本页重合词标为已掌握"}
            </button>
          )}
          <button
            type="button"
            disabled={!words.length}
            onClick={() =>
              openPrintableDictationSheet(
                words.map((w) => ({
                  word: w.word,
                  phonetic: w.phonetic,
                  meaning: w.meaning,
                })),
                exportTitle
              )
            }
            className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium disabled:opacity-45"
          >
            <Printer className="h-3.5 w-3.5" /> A4 默写纸
          </button>
          <button
            type="button"
            disabled={!words.length}
            onClick={() => {
              exportWordListAnkiTsv(
                words.map((w) => ({
                  word: w.word,
                  phonetic: w.phonetic,
                  meaning: w.meaning,
                  example: w.example,
                  tag: exportTitle,
                })),
                exportTitle
              );
              toast.success(`已导出本页 ${words.length} 词为 Anki .tsv`);
            }}
            className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" /> Anki
          </button>
          <button
            type="button"
            disabled={!words.length}
            onClick={() => {
              exportWordListCsv(
                words.map((w) => ({
                  word: w.word,
                  phonetic: w.phonetic,
                  meaning: w.meaning,
                  example: w.example,
                  tag: exportTitle,
                })),
                exportTitle
              );
              toast.success(`已导出本页 ${words.length} 词为 CSV`);
            }}
            className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>

        {/* Word Grid */}
        {loading ? (
          <p className="py-12 text-center text-sm text-[#696a6d]">正在计算词库交集与差集…</p>
        ) : !words.length ? (
          <p className="py-12 text-center text-sm text-[#696a6d]">
            当前筛选条件下暂无词条，可切换基底词库或清空搜索关键词。
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {words.map((w) => (
              <article
                key={w.id}
                className="glass-card flex flex-col justify-between rounded-[22px] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <strong className="font-en-display text-lg font-bold text-[#101113]">
                          {w.word}
                        </strong>
                        {w.phonetic && (
                          <span className="font-mono text-[11px] text-[#696a6d]">
                            {w.phonetic}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {w.in_base ? (
                          <span className="rounded-full bg-emerald-500/14 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            基底已覆盖
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#0066d6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0055b8]">
                            纯增量生词
                          </span>
                        )}
                        {w.coca_rank && (
                          <span className="rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                            COCA #{w.coca_rank}
                          </span>
                        )}
                        {w.status === "mastered" && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                            已掌握
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakWord(w.word)}
                        aria-label={`朗读 ${w.word}`}
                        className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPanelWord(navWords.find((nw) => nw.id === w.id) || null)
                        }
                        title="词源与速记卡"
                        className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1759a8]"
                      >
                        <Sparkles className="h-3 w-3" /> 速记
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#3f3f46]">
                    {formatWordMeaning(w.pos, w.meaning)}
                  </p>
                  {w.example && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#8e8e93]">
                      {w.example}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.total_pages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-black/[0.06] pt-4 text-xs">
            <span className="text-[#696a6d]">
              第 <strong>{pagination.page}</strong> / {pagination.total_pages} 页 · 共{" "}
              {pagination.total.toLocaleString()} 词
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> 上一页
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium disabled:opacity-40"
              >
                下一页 <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        wordsList={navWords}
        currentIndex={panelWord ? navWords.findIndex((nw) => nw.id === panelWord.id) : -1}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        onUpdateStatus={async (w, status) => {
          if (!w.id) return;
          await vocabApi.updateWordStatus(Number(w.id), status);
          setData((prev: any) =>
            prev
              ? {
                  ...prev,
                  words: prev.words.map((item: any) =>
                    item.id === w.id ? { ...item, status } : item
                  ),
                }
              : prev
          );
          setPanelWord((prev) => (prev && prev.id === w.id ? { ...prev, status } : prev));
        }}
      />

      <AudioWalkmanPlayer
        open={walkmanOpen}
        title={`${targetBook?.name || target} · ${filter === "delta" ? "纯增量生词" : "对比词单"}`}
        words={words}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}

export default function VocabComparePage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">加载词库对比引擎…</div>}>
      <VocabCompareInner />
    </Suspense>
  );
}
