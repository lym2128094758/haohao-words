"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlignLeft,
  BookOpen,
  CheckSquare,
  Download,
  FileText,
  FolderPlus,
  Headphones,
  Languages,
  Layers,
  ListOrdered,
  Loader2,
  PenTool,
  Printer,
  ScrollText,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { personalVocabApi, vocabApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import {
  exportWordListAnkiTsv,
  exportWordListCsv,
  openPrintableDictationSheet,
} from "@/lib/word-export";
import { useToast } from "@/components/ToastProvider";
import { useApp } from "@/components/AppShell";
import { GlassSelect } from "@/components/GlassSelect";
import type { PanelTab, QuickCardWord } from "@/components/WordAiMemoryPanel";
import { AudioWalkmanPlayer, WalkmanWord } from "@/components/AudioWalkmanPlayer";
import { READER_HANDOFF_KEY, saveCustomArticleHistory } from "@/lib/daily-goal";
import {
  READER_CATEGORIES,
  READER_PASSAGES,
  ReaderCategoryId,
  ReaderPassage,
} from "@/lib/reader-passages";

const WordAiMemoryPanel = dynamic(
  () => import("@/components/WordAiMemoryPanel").then((m) => m.WordAiMemoryPanel),
  { ssr: false }
);

const SyntaxDissectionWorkbench = dynamic(
  () => import("@/components/SyntaxDissectionWorkbench").then((m) => m.SyntaxDissectionWorkbench),
  {
    ssr: false,
    loading: () => (
      <div className="glass-subcard mt-4 rounded-2xl p-8 text-center text-xs text-[#696a6d]">
        正在加载 54 句外刊长难句逐层解剖台…
      </div>
    ),
  }
);

type ExamTierId = "cet4" | "cet6" | "ielts" | "gre";

const TIER_META: Record<
  ExamTierId,
  {
    label: string;
    short: string;
    chip: string;
    activeChip: string;
    highlight: string;
    activeHighlight: string;
    badge: string;
  }
> = {
  cet4: {
    label: "四级核心",
    short: "四级",
    chip: "bg-emerald-500/12 text-emerald-800 border-emerald-500/25",
    activeChip: "bg-emerald-600 text-white border-emerald-600",
    highlight: "bg-emerald-500/14 text-emerald-900 hover:bg-emerald-500/25",
    activeHighlight: "bg-emerald-600 text-white shadow-xs",
    badge: "bg-emerald-500/14 text-emerald-800",
  },
  cet6: {
    label: "六级 / 考研",
    short: "六级/考研",
    chip: "bg-[#0066d6]/10 text-[#0055b8] border-[#0066d6]/25",
    activeChip: "bg-[#0066d6] text-white border-[#0066d6]",
    highlight: "bg-[#0066d6]/12 text-[#0055b8] hover:bg-[#0066d6]/22",
    activeHighlight: "bg-[#0066d6] text-white shadow-xs",
    badge: "bg-[#0066d6]/12 text-[#0055b8]",
  },
  ielts: {
    label: "雅思 / 托福",
    short: "雅思/托福",
    chip: "bg-violet-500/12 text-violet-800 border-violet-500/25",
    activeChip: "bg-violet-600 text-white border-violet-600",
    highlight: "bg-violet-500/14 text-violet-900 hover:bg-violet-500/25",
    activeHighlight: "bg-violet-600 text-white shadow-xs",
    badge: "bg-violet-500/14 text-violet-800",
  },
  gre: {
    label: "GRE / 专八高阶",
    short: "GRE高阶",
    chip: "bg-rose-500/12 text-rose-800 border-rose-500/25",
    activeChip: "bg-rose-600 text-white border-rose-600",
    highlight: "bg-rose-500/14 text-rose-900 hover:bg-rose-500/25",
    activeHighlight: "bg-rose-600 text-white shadow-xs",
    badge: "bg-rose-500/14 text-rose-800",
  },
};

const ALL_TIERS: ExamTierId[] = ["cet4", "cet6", "ielts", "gre"];

const DIFFICULTY_LEVELS = [
  { value: "0", label: "全部词汇（仅过滤基础虚词）" },
  { value: "1000", label: "过滤初高中超高频前 1000 词" },
  { value: "2000", label: "过滤四级前 2000 词（推荐）" },
  { value: "4000", label: "仅保留六级/考研/雅思进阶难词" },
  { value: "7000", label: "仅保留 GRE / 外刊高阶稀有词" },
];

export default function ArticleReaderPage() {
  const toast = useToast();
  const router = useRouter();
  const { user } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<"all" | ReaderCategoryId>("all");
  const [activePassageId, setActivePassageId] = useState<string | null>(READER_PASSAGES[0].id);
  const [text, setText] = useState(READER_PASSAGES[0].text);
  const [minRank, setMinRank] = useState("1000");
  const [excludeMastered, setExcludeMastered] = useState(true);
  const [loading, setLoading] = useState(false);

  const [viewMode, setViewMode] = useState<"article" | "sentences" | "syntax">("article");
  const [showTranslation, setShowTranslation] = useState(false);
  const [enabledTiers, setEnabledTiers] = useState<Set<ExamTierId>>(new Set(ALL_TIERS));

  const [result, setResult] = useState<{
    total_tokens: number;
    extracted_count: number;
    tier_counts?: Record<ExamTierId, number>;
    extracted_words: any[];
    segments: { text: string; lemma?: string; exam_tier?: ExamTierId }[];
    sentences?: {
      id: number;
      text: string;
      hard_word_count: number;
      segments: { text: string; lemma?: string; exam_tier?: ExamTierId }[];
    }[];
  } | null>(null);

  const [selectedLemmas, setSelectedLemmas] = useState<Set<string>>(new Set());
  const [activeLemma, setActiveLemma] = useState<string | null>(null);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [targetVocabId, setTargetVocabId] = useState("");
  const [importing, setImporting] = useState(false);

  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab | undefined>(undefined);
  const [walkmanMode, setWalkmanMode] = useState<"closed" | "words" | "sentences">("closed");

  const activePassage: ReaderPassage | null = useMemo(
    () => READER_PASSAGES.find((p) => p.id === activePassageId) || null,
    [activePassageId]
  );

  const visiblePassages = useMemo(
    () =>
      selectedCategory === "all"
        ? READER_PASSAGES
        : READER_PASSAGES.filter((p) => p.category === selectedCategory),
    [selectedCategory]
  );

  useEffect(() => {
    if (!user) return;
    personalVocabApi
      .list()
      .then((r) => {
        const list = r.data || [];
        setPersonalVocabs(list);
        if (list[0]?.id) setTargetVocabId(list[0].id);
      })
      .catch(() => {});
  }, [user]);

  const runExtract = async (overrideText?: string, overrideMinRank?: string) => {
    const src = (overrideText ?? text).trim();
    if (!src) {
      toast.error("请先选择一篇精读文章或粘贴英文原文");
      return;
    }
    setLoading(true);
    try {
      const res = await vocabApi.extractArticleWords({
        text: src,
        exclude_mastered: excludeMastered,
        min_coca_rank: Number(overrideMinRank ?? minRank),
      });
      setResult(res.data);
      const allLemmas = new Set<string>(
        (res.data.extracted_words || []).map((w: any) => w.word.toLowerCase())
      );
      setSelectedLemmas(allLemmas);
      setActiveLemma(res.data.extracted_words?.[0]?.word?.toLowerCase() || null);
    } catch (e: any) {
      toast.error(e?.message || "提取生词失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runExtract(READER_PASSAGES[0].text, "1000");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCuratedPassage = (p: ReaderPassage) => {
    setActivePassageId(p.id);
    setText(p.text);
    setShowTranslation(false);
    runExtract(p.text);
  };

  const wordByLemma = useMemo(() => {
    const m = new Map<string, any>();
    for (const w of result?.extracted_words || []) {
      m.set(w.word.toLowerCase(), w);
    }
    return m;
  }, [result]);

  const filteredExtractedWords = useMemo(() => {
    return (result?.extracted_words || []).filter((w) => {
      const tier = (w.exam_tier || "cet6") as ExamTierId;
      return enabledTiers.has(tier);
    });
  }, [result, enabledTiers]);

  const selectedWordList = useMemo(() => {
    return filteredExtractedWords.filter((w) => selectedLemmas.has(w.word.toLowerCase()));
  }, [filteredExtractedWords, selectedLemmas]);

  const toggleTier = (tier: ExamTierId) => {
    setEnabledTiers((prev) => {
      const next = new Set(prev);
      if (next.has(tier) && next.size > 1) next.delete(tier);
      else next.add(tier);
      return next;
    });
  };

  const toggleLemma = (lemma: string) => {
    setSelectedLemmas((prev) => {
      const next = new Set(prev);
      if (next.has(lemma)) next.delete(lemma);
      else next.add(lemma);
      return next;
    });
  };

  const sendTextToSentenceListening = (rawEnglish: string) => {
    const clean = rawEnglish.trim();
    if (!clean) return;
    const estCount = clean
      .split(/(?<=[.!?])\s+|\r?\n+/)
      .filter((s) => s.trim().split(/\s+/).length >= 3).length;
    saveCustomArticleHistory(clean, Math.max(1, estCount));
    try {
      sessionStorage.setItem(
        READER_HANDOFF_KEY,
        JSON.stringify({ text: clean, savedAt: Date.now() })
      );
    } catch {}
    router.push("/practice?mode=sentence&source=custom");
  };

  const handleBatchImportToPersonal = async () => {
    if (!user) {
      toast.info("请先登录后将提取生词存入个人词库");
      router.push("/login?next=/reader");
      return;
    }
    if (!selectedWordList.length) {
      toast.error("请至少勾选 1 个生词");
      return;
    }
    setImporting(true);
    try {
      let vocabId = targetVocabId;
      if (!vocabId) {
        const created = await personalVocabApi.create(
          `外刊精读生词 ${new Date().toISOString().slice(5, 10)}`,
          "从外刊/真题文章一键提取的重点生词"
        );
        vocabId = created.data.id;
        setTargetVocabId(vocabId);
      }
      const res = await personalVocabApi.importStructured(
        vocabId,
        selectedWordList.map((w) => ({
          word: w.word,
          phonetic: w.phonetic || "",
          meaning: w.meaning || "",
          example: w.example || "",
        })),
        true
      );
      toast.success(
        res.data.skipped_duplicates > 0
          ? `已导入 ${res.data.imported} 词（自动跳过 ${res.data.skipped_duplicates} 个已存在词）`
          : `已成功导入 ${res.data.imported} 个生词到自建词库！`
      );
    } catch {
      toast.error("导入失败，请稍后重试");
    } finally {
      setImporting(false);
    }
  };

  // Zero-login guest-ready handoff straight into /practice!
  const handleStartDictation = () => {
    if (!selectedWordList.length) {
      toast.error("请至少勾选 1 个生词");
      return;
    }
    try {
      sessionStorage.setItem(
        "haohao_practice_custom_words_handoff",
        JSON.stringify({
          label: activePassage
            ? `外刊精读听写 · ${activePassage.titleCn}（${selectedWordList.length} 词）`
            : `外刊精读提取生词听写（${selectedWordList.length} 词）`,
          words: selectedWordList.map((w) => ({
            id: w.word_id,
            word: w.word,
            phonetic: w.phonetic || "",
            meaning: w.meaning || "",
            example: w.example || "",
            example_cn: w.example_cn || "",
            vocabulary_id: w.vocabulary_id || "",
          })),
        })
      );
    } catch {}
    router.push("/practice?source=handoff");
  };

  const openInspector = (w: any, tab: PanelTab) => {
    setPanelTab(tab);
    setPanelWord({
      id: w.word_id,
      word: w.word,
      phonetic: w.phonetic,
      pos: w.pos,
      meaning: w.meaning,
      example: w.example,
      example_cn: w.example_cn,
      vocabulary_id: w.vocabulary_id,
      vocabulary_name: w.vocabulary_name || "外刊精读",
      source: "public",
    });
  };

  const walkmanItems: WalkmanWord[] = useMemo(() => {
    if (walkmanMode === "sentences") {
      return (result?.sentences || []).map((s) => ({
        id: s.id,
        word: s.text,
        meaning: activePassage ? `${activePassage.titleCn} · 第 ${s.id} 句` : `精读第 ${s.id} 句`,
      }));
    }
    return selectedWordList;
  }, [walkmanMode, result, selectedWordList, activePassage]);

  const tierCounts = result?.tier_counts || { cet4: 0, cet6: 0, ielts: 0, gre: 0 };

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      {/* Header + 18-Article Categorized Curated Library + Custom Paste Box */}
      <section className="glass-panel rounded-[30px] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[#101113]">
              <FileText className="h-5 w-5 text-[#0066d6]" /> 外刊与真题分级精读工作台
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#696a6d]">
              内置 <strong>18 篇多段双语外刊/真题精读文章</strong>（经济学人、Nature、雅思、考研、HBR、AI 论文），支持粘贴任意英文原文，按
              <strong> 四级 / 六级考研 / 雅思托福 / GRE </strong>
              四色分级着色，支持逐句真人朗读、整篇随身听与一键送入精听。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {READER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  selectedCategory === cat.id
                    ? "glass-btn-dark text-white"
                    : "glass-pill text-[#52525b]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categorized 18-Passage Selector Strip */}
        <div className="mt-4 grid max-h-44 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePassages.map((p) => {
            const active = activePassageId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectCuratedPassage(p)}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? "border-[#0066d6] bg-[#0066d6]/[0.08] shadow-xs"
                    : "border-black/[0.06] bg-white/60 hover:bg-white/90"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                  <span className="rounded-full bg-black/[0.06] px-2 py-0.5 font-medium text-[#52525b]">
                    {p.categoryLabel}
                  </span>
                  <span className="font-mono text-[#696a6d]">{p.level}</span>
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs font-semibold text-[#101113]">
                  {p.titleCn}
                </p>
                <p className="mt-0.5 line-clamp-1 font-en-display text-[11px] text-[#696a6d]">
                  {p.title}
                </p>
              </button>
            );
          })}
        </div>

        {/* Editable / Paste Custom Article Box */}
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActivePassageId(null);
          }}
          rows={5}
          placeholder="可直接点击上方 18 篇精读文章，或在此粘贴任意英文原文（最多 16,000 字符）…"
          className="glass-input mt-4 w-full rounded-2xl p-4 font-en-display text-sm leading-relaxed outline-none"
        />

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-60">
              <GlassSelect
                ariaLabel="词汇难度过滤门槛"
                variant="default"
                value={minRank}
                onChange={(v) => {
                  setMinRank(v);
                  runExtract(text, v);
                }}
                options={DIFFICULTY_LEVELS}
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#52525b]">
              <input
                type="checkbox"
                checked={excludeMastered}
                onChange={(e) => setExcludeMastered(e.target.checked)}
                className="h-4 w-4 accent-[#0066d6]"
              />
              自动排除我已掌握的词
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result?.sentences && result.sentences.length > 0 && (
              <button
                type="button"
                onClick={() => setWalkmanMode("sentences")}
                className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
              >
                <Headphones className="h-4 w-4 text-emerald-600" /> 整篇句子磨耳朵
              </button>
            )}
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => sendTextToSentenceListening(text)}
              className="glass-pill-blue inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#1759a8] disabled:opacity-45"
            >
              <Headphones className="h-4 w-4" /> 送去逐句精听
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runExtract()}
              className="glass-btn-dark inline-flex h-10 items-center gap-2 rounded-full px-6 text-xs font-medium text-white disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              分级着色与提取
            </button>
          </div>
        </div>
      </section>

      {/* Dual-Pane Graded Reader + Extracted Vocabulary Action List */}
      {result && (
        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {/* Left: 4-Tier Color-Coded Interactive Reader & Sentence Breakdown */}
          <div className="glass-panel rounded-[28px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#101113]">
                  {activePassage ? activePassage.titleCn : "交互式分级着色精读"}
                </h2>
                <p className="text-[11px] text-[#696a6d]">
                  全文 {result.total_tokens} 词 · 共 {result.sentences?.length || 0} 句 · 筛出{" "}
                  <strong className="text-[#0066d6]">{result.extracted_count}</strong> 个分级生词
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode("article")}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium transition ${
                    viewMode === "article" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
                  }`}
                >
                  <AlignLeft className="h-3.5 w-3.5" /> 全文着色
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("sentences")}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium transition ${
                    viewMode === "sentences" ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" /> 逐句精听 ({result.sentences?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("syntax")}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition ${
                    viewMode === "syntax"
                      ? "bg-[#0066d6] text-white shadow-xs"
                      : "glass-pill-blue text-[#1759a8]"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" /> 长难句解剖台 (54句)
                </button>
                {activePassage && (
                  <button
                    type="button"
                    onClick={() => setShowTranslation((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium transition ${
                      showTranslation
                        ? "bg-amber-500/18 text-amber-900"
                        : "glass-pill text-[#52525b]"
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5" /> {showTranslation ? "隐藏译文" : "参考译文"}
                  </button>
                )}
              </div>
            </div>

            {/* Interactive 4-Tier Exam Color Legend & Filter Pills */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#8e8e93]">分级着色过滤：</span>
              {ALL_TIERS.map((tier) => {
                const meta = TIER_META[tier];
                const enabled = enabledTiers.has(tier);
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => toggleTier(tier)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                      enabled ? meta.activeChip : "border-black/[0.08] bg-black/[0.03] text-[#a1a1aa]"
                    }`}
                  >
                    <span>{meta.short}</span>
                    <span className="font-mono text-[10px] opacity-90">{tierCounts[tier] || 0}</span>
                  </button>
                );
              })}
            </div>

            {/* Mode A / B / C */}
            {viewMode === "syntax" ? (
              <SyntaxDissectionWorkbench
                activePassageId={activePassageId}
                onSendToListening={sendTextToSentenceListening}
              />
            ) : viewMode === "article" ? (
              <div className="mt-4 space-y-4">
                <div className="whitespace-pre-wrap font-en-display text-[16px] leading-[1.95] text-[#1d1d1f]">
                  {result.segments.map((seg, idx) => {
                    if (!seg.lemma) return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                    const tier = (seg.exam_tier || "cet6") as ExamTierId;
                    if (!enabledTiers.has(tier)) {
                      return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
                    }
                    const meta = TIER_META[tier];
                    const isActive = activeLemma === seg.lemma;
                    const wObj = wordByLemma.get(seg.lemma);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setActiveLemma(seg.lemma!);
                          if (wObj) speakWord(wObj.word);
                        }}
                        title={
                          wObj
                            ? `[${meta.short}] ${wObj.word} ${wObj.phonetic}：${wObj.meaning}`
                            : seg.text
                        }
                        className={`inline rounded-md px-1 py-0.5 font-semibold transition ${
                          isActive ? meta.activeHighlight : meta.highlight
                        }`}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </div>

                {showTranslation && activePassage && (
                  <div className="glass-subcard space-y-2.5 rounded-2xl p-4 text-xs leading-relaxed text-[#3f3f46]">
                    <p className="flex items-center gap-1.5 font-semibold text-[#101113]">
                      <BookOpen className="h-3.5 w-3.5 text-amber-700" /> 参考中文译文与考点提炼
                    </p>
                    <p className="whitespace-pre-wrap">{activePassage.translation}</p>
                    <p className="border-t border-black/[0.06] pt-2 text-[11px] font-medium text-[#0055b8]">
                      {activePassage.takeaway}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Mode B: Sentence-by-Sentence Interactive Listening & Breakdown */
              <div className="mt-4 max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
                {(result.sentences || []).map((sent) => (
                  <div key={sent.id} className="glass-subcard rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#696a6d]">
                      <span className="font-mono font-semibold text-[#101113]">
                        第 {sent.id} 句 · 含 {sent.hard_word_count} 个分级生词
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakWord(sent.text, { accent: "en-GB", rate: 1.0 })}
                          className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#101113]"
                        >
                          <Volume2 className="h-3 w-3 text-[#0066d6]" /> 朗读
                        </button>
                        <button
                          type="button"
                          onClick={() => speakWord(sent.text, { accent: "en-GB", rate: 0.75 })}
                          className="glass-pill inline-flex h-7 items-center rounded-full px-2 font-mono text-[10.5px] font-medium text-[#52525b]"
                        >
                          0.75x
                        </button>
                        <button
                          type="button"
                          onClick={() => sendTextToSentenceListening(sent.text)}
                          className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1759a8]"
                        >
                          <Headphones className="h-3 w-3" /> 精听此句
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 font-en-display text-[15px] leading-relaxed text-[#1d1d1f]">
                      {sent.segments.map((seg, i) => {
                        if (!seg.lemma) return <React.Fragment key={i}>{seg.text}</React.Fragment>;
                        const tier = (seg.exam_tier || "cet6") as ExamTierId;
                        if (!enabledTiers.has(tier)) {
                          return <React.Fragment key={i}>{seg.text}</React.Fragment>;
                        }
                        const meta = TIER_META[tier];
                        const isActive = activeLemma === seg.lemma;
                        const wObj = wordByLemma.get(seg.lemma);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setActiveLemma(seg.lemma!);
                              if (wObj) speakWord(wObj.word);
                            }}
                            className={`inline rounded px-1 py-0.5 font-semibold transition ${
                              isActive ? meta.activeHighlight : meta.highlight
                            }`}
                          >
                            {seg.text}
                          </button>
                        );
                      })}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Active Word Mini Spotlight Bar */}
            {activeLemma && wordByLemma.get(activeLemma) && (
              <div className="glass-subcard mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                {(() => {
                  const w = wordByLemma.get(activeLemma)!;
                  const tier = (w.exam_tier || "cet6") as ExamTierId;
                  const meta = TIER_META[tier];
                  return (
                    <>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <strong className="font-en-display text-lg text-[#101113]">
                            {w.word}
                          </strong>
                          <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {w.coca_rank && (
                            <span className="rounded-full bg-black/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                              COCA #{w.coca_rank}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#52525b]">
                          {formatWordMeaning(w.pos, w.meaning)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openInspector(w, "etymology")}
                          className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#7c3aed]"
                        >
                          <ScrollText className="h-3.5 w-3.5" /> 词源
                        </button>
                        <button
                          type="button"
                          onClick={() => openInspector(w, "basic_memory")}
                          className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> 速记卡
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Right: Tier-Filtered Word List & Batch Action Toolbar */}
          <div className="glass-panel rounded-[28px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101113]">
                分级生词清单（已选 {selectedWordList.length} / {filteredExtractedWords.length}）
              </h2>
              <button
                type="button"
                onClick={() => {
                  const allFilteredSelected = filteredExtractedWords.every((w) =>
                    selectedLemmas.has(w.word.toLowerCase())
                  );
                  if (allFilteredSelected) {
                    setSelectedLemmas(new Set());
                  } else {
                    setSelectedLemmas(
                      new Set(filteredExtractedWords.map((w) => w.word.toLowerCase()))
                    );
                  }
                }}
                className="text-xs font-medium text-[#0066d6] hover:underline"
              >
                {filteredExtractedWords.every((w) => selectedLemmas.has(w.word.toLowerCase()))
                  ? "取消全选"
                  : "全选当前分级"}
              </button>
            </div>

            {selectedWordList.length > 0 && (
              <div className="mt-3 space-y-2.5 rounded-2xl bg-black/[0.035] p-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWalkmanMode("words")}
                    className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                  >
                    <Headphones className="h-3.5 w-3.5" /> 生词磨耳朵
                  </button>
                  <button
                    type="button"
                    onClick={handleStartDictation}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#bd541d] px-3 text-xs font-medium text-white"
                  >
                    <PenTool className="h-3.5 w-3.5" /> 听写选中词
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPrintableDictationSheet(
                        selectedWordList.map((w) => ({
                          word: w.word,
                          phonetic: w.phonetic,
                          meaning: w.meaning,
                        })),
                        activePassage?.titleCn || "外刊精读生词"
                      )
                    }
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Printer className="h-3.5 w-3.5" /> A4 默写纸
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportWordListAnkiTsv(
                        selectedWordList.map((w) => ({
                          word: w.word,
                          phonetic: w.phonetic,
                          meaning: w.meaning,
                          example: w.example,
                          tag: "article-reader",
                        })),
                        activePassage?.titleCn || "外刊生词"
                      );
                      toast.success("已导出 Anki .tsv 文件");
                    }}
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Download className="h-3.5 w-3.5" /> Anki
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportWordListCsv(
                        selectedWordList.map((w) => ({
                          word: w.word,
                          phonetic: w.phonetic,
                          meaning: w.meaning,
                          example: w.example,
                          tag: w.vocabulary_name,
                        })),
                        activePassage?.titleCn || "外刊生词"
                      );
                      toast.success("已导出 CSV 表格");
                    }}
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium"
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                </div>

                {/* Batch import to Personal Vocab */}
                <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-2.5">
                  {personalVocabs.length > 0 && (
                    <div className="min-w-[160px] flex-1">
                      <GlassSelect
                        ariaLabel="导入目标自建词库"
                        variant="default"
                        value={targetVocabId}
                        onChange={setTargetVocabId}
                        options={personalVocabs.map((v) => ({
                          value: v.id,
                          label: v.name,
                          badge: `${v.word_count} 词`,
                        }))}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleBatchImportToPersonal}
                    className="glass-btn-dark inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    {importing ? "正在导入…" : "智能去重导入自建词库"}
                  </button>
                </div>
              </div>
            )}

            {/* Word Cards */}
            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {filteredExtractedWords.length ? (
                filteredExtractedWords.map((w) => {
                  const lemma = w.word.toLowerCase();
                  const checked = selectedLemmas.has(lemma);
                  const tier = (w.exam_tier || "cet6") as ExamTierId;
                  const meta = TIER_META[tier];
                  return (
                    <div
                      key={lemma}
                      className={`glass-subcard flex items-start justify-between gap-2.5 rounded-2xl p-3 transition ${
                        activeLemma === lemma ? "ring-1 ring-[#0066d6]" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleLemma(lemma)}
                        className="mt-0.5 shrink-0 text-[#696a6d] hover:text-[#0066d6]"
                        aria-label={`勾选 ${w.word}`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-[#0066d6]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => {
                          setActiveLemma(lemma);
                          speakWord(w.word);
                        }}
                      >
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <strong className="font-en-display text-sm text-[#101113]">
                            {w.word}
                          </strong>
                          <span className="text-[11px] text-[#696a6d]">{w.phonetic}</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                            {meta.short}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#52525b]">
                          {formatWordMeaning(w.pos, w.meaning)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openInspector(w, "etymology")}
                          title="查看词源"
                          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#7c3aed]"
                        >
                          <ScrollText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => speakWord(w.word)}
                          title="朗读"
                          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-10 text-center text-xs text-[#8e8e93]">
                  当前难度与分级过滤下未发现生词，试试放宽词频门槛或点亮上方分级标签！
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        initialTab={panelTab}
        onClose={() => setPanelWord(null)}
        jumpHref={panelWord ? `/search?q=${encodeURIComponent(panelWord.word)}` : undefined}
      />

      <AudioWalkmanPlayer
        open={walkmanMode !== "closed"}
        title={
          walkmanMode === "sentences"
            ? `${activePassage?.titleCn || "外刊原文"} · 逐句随身听`
            : `${activePassage?.titleCn || "外刊精读"} · 提取生词`
        }
        words={walkmanItems}
        onClose={() => setWalkmanMode("closed")}
      />
    </main>
  );
}
