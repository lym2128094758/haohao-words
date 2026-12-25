"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Download,
  FileText,
  FolderPlus,
  Headphones,
  Loader2,
  PenTool,
  Printer,
  ScrollText,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { personalVocabApi, studyToolsApi, vocabApi } from "@/lib/api-client";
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
import { PanelTab, QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";
import { READER_HANDOFF_KEY, saveCustomArticleHistory } from "@/lib/daily-goal";

const SAMPLE_PASSAGES: { id: string; label: string; text: string }[] = [
  {
    id: "economist",
    label: "经济学人 · 科技韧性",
    text: `In an era of relentless algorithmic acceleration, institutional resilience depends less on rigid blueprints and more on adaptive curiosity. Analysts often diagnose stagnation as a purely technical bottleneck, yet historical precedents suggest that cognitive inertia and bureaucratic complacency are far more insidious culprits. Organizations that cultivate candid dissent tend to navigate ambiguity with remarkable agility, turning volatile disruptions into catalysts for enduring innovation.`,
  },
  {
    id: "kaoyan",
    label: "考研真题风格 · 学术阅读",
    text: `Critics contend that the proliferation of standardized metrics has inadvertently eroded intellectual autonomy across contemporary universities. When scholarly prestige is reduced to quantifiable citations, researchers face subtle incentives to abandon speculative inquiry in favor of incremental consensus. Nevertheless, empirical studies demonstrate that serendipity and interdisciplinary collaboration remain indispensable drivers of paradigm shifts.`,
  },
  {
    id: "ai_paper",
    label: "AI 论文摘要 · 推理与幻觉",
    text: `Large language models exhibit emergent capabilities in multi-step reasoning, yet their tendency to fabricate plausible falsehoods undermines reliability in high-stakes domains. To mitigate hallucination without sacrificing fluency, we introduce a lightweight verification scaffold that decouples retrieval grounding from generative synthesis. Comprehensive evaluations confirm substantial gains in factual fidelity and calibration across diverse benchmarks.`,
  },
  {
    id: "ielts_marine",
    label: "雅思阅读 · 海洋生态修复",
    text: `Coastal seagrass meadows sequester carbon far more rapidly than terrestrial forests while shielding vulnerable shorelines from storm erosion. However, sediment runoff and unregulated coastal dredging have decimated these underwater habitats across temperate latitudes. Coordinated conservation policies that reconcile local fisheries with strict water-quality thresholds are now yielding encouraging ecological recovery.`,
  },
  {
    id: "nature_neuro",
    label: "Nature 科普 · 成人神经可塑性",
    text: `For decades, neuroscientists assumed that cortical architecture became largely immutable after adolescence. Longitudinal neuroimaging has overturned that orthodoxy, demonstrating that deliberate acquisition of complex motor or linguistic skills continues to remodel synaptic pathways well into late adulthood. Consistent cognitive challenge therefore acts as a pragmatic buffer against age-related decline.`,
  },
  {
    id: "hbr_strategy",
    label: "商业评论 · 供应链与韧性",
    text: `Hyper-optimized global supply chains delivered unprecedented cost savings during tranquil decades, yet single-source dependencies left entire industries exposed to abrupt geopolitical or climatic shocks. Forward-looking executives are recalibrating procurement footprints by diversifying regional suppliers, maintaining strategic inventory buffers, and embedding real-time telemetry across logistics hubs.`,
  },
];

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

  const [text, setText] = useState(SAMPLE_PASSAGES[0].text);
  const [minRank, setMinRank] = useState("2000");
  const [excludeMastered, setExcludeMastered] = useState(true);
  const [loading, setLoading] = useState(false);

  const [result, setResult] = useState<{
    total_tokens: number;
    extracted_count: number;
    extracted_words: any[];
    segments: { text: string; lemma?: string }[];
  } | null>(null);

  const [selectedLemmas, setSelectedLemmas] = useState<Set<string>>(new Set());
  const [activeLemma, setActiveLemma] = useState<string | null>(null);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [targetVocabId, setTargetVocabId] = useState("");
  const [importing, setImporting] = useState(false);

  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab | undefined>(undefined);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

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

  const runExtract = async (overrideText?: string) => {
    const src = (overrideText ?? text).trim();
    if (!src) {
      toast.error("请先粘贴一段英文文章或真题阅读");
      return;
    }
    setLoading(true);
    try {
      const res = await vocabApi.extractArticleWords({
        text: src,
        exclude_mastered: excludeMastered,
        min_coca_rank: Number(minRank),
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

  // Auto-analyze default sample on mount for instant "wow" experience
  useEffect(() => {
    runExtract(SAMPLE_PASSAGES[0].text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wordByLemma = useMemo(() => {
    const m = new Map<string, any>();
    for (const w of result?.extracted_words || []) {
      m.set(w.word.toLowerCase(), w);
    }
    return m;
  }, [result]);

  const selectedWordList = useMemo(() => {
    return (result?.extracted_words || []).filter((w) =>
      selectedLemmas.has(w.word.toLowerCase())
    );
  }, [result, selectedLemmas]);

  const toggleLemma = (lemma: string) => {
    setSelectedLemmas((prev) => {
      const next = new Set(prev);
      if (next.has(lemma)) next.delete(lemma);
      else next.add(lemma);
      return next;
    });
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
      const importLines = selectedWordList
        .map((w) => `${w.word},${w.phonetic || ""},${(w.meaning || "").replace(/,/g, "；")}`)
        .join("\n");
      const res = await personalVocabApi.importText(vocabId, importLines);
      toast.success(
        `已成功导入 ${res.data?.imported ?? selectedWordList.length} 个生词到自建词库！`
      );
    } catch {
      toast.error("导入失败，请稍后重试");
    } finally {
      setImporting(false);
    }
  };

  const handleStartDictation = async () => {
    if (!selectedWordList.length) {
      toast.error("请至少勾选 1 个生词");
      return;
    }
    if (!user) {
      toast.info("请先登录后发起自定义生词专项听写");
      router.push("/login?next=/reader");
      return;
    }
    try {
      await studyToolsApi.saveWrongDraft({
        words: selectedWordList.map((w) => ({
          id: w.word_id,
          word: w.word,
          phonetic: w.phonetic,
          meaning: w.meaning,
          vocabulary_id: w.vocabulary_id,
        })),
        mode: "dictation",
        current_index: 0,
        progress_num: 0,
      });
      router.push("/practice?source=wrong_draft");
    } catch {
      toast.error("创建专项听写失败");
    }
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

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      {/* Header & Paste Box */}
      <section className="glass-panel rounded-[30px] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[#101113]">
              <FileText className="h-5 w-5 text-[#0066d6]" /> 外刊 / 真题文章一键提取生词
            </h1>
            <p className="mt-1 text-xs text-[#696a6d]">
              粘贴任意英文文章、考研/雅思阅读或论文摘要，自动按 COCA 词频与你的已掌握词表标出高价值生词，支持点词看词源、连播磨耳朵、导出 A4 默写纸与一键开听写。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLE_PASSAGES.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setText(sp.text);
                  runExtract(sp.text);
                }}
                className="glass-pill rounded-full px-3 py-1 text-[11px] font-medium text-[#52525b] hover:text-[#101113]"
              >
                示例：{sp.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="在此粘贴任意英文段落（最多 16,000 字符）…"
          className="glass-input mt-4 w-full rounded-2xl p-4 font-en-display text-sm leading-relaxed outline-none"
        />

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-60">
              <GlassSelect
                ariaLabel="词汇难度过滤门槛"
                variant="default"
                value={minRank}
                onChange={(v) => setMinRank(v)}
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
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => {
                const clean = text.trim();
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
              }}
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
              智能提取本篇生词
            </button>
          </div>
        </div>
      </section>

      {/* Dual-Pane Annotated Reader + Extracted Vocabulary Action List */}
      {result && (
        <section className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
          {/* Left: Highlighted Interactive Article */}
          <div className="glass-panel rounded-[28px] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#101113]">交互式精读高亮原文</h2>
                <p className="text-[11px] text-[#696a6d]">
                  全文 {result.total_tokens} 词 · 筛出{" "}
                  <strong className="text-[#0066d6]">{result.extracted_count}</strong> 个高价值生词（点击任意高亮词发音并查看释义/词源）
                </p>
              </div>
            </div>

            <div className="mt-4 whitespace-pre-wrap font-en-display text-[16px] leading-[1.95] text-[#1d1d1f]">
              {result.segments.map((seg, idx) => {
                if (!seg.lemma) return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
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
                    title={wObj ? `${wObj.word} ${wObj.phonetic}：${wObj.meaning}` : seg.text}
                    className={`inline rounded-md px-1 py-0.5 font-semibold transition ${
                      isActive
                        ? "bg-[#0066d6] text-white shadow-xs"
                        : "bg-[#0066d6]/12 text-[#0055b8] hover:bg-[#0066d6]/22"
                    }`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>

            {/* Active Word Mini Spotlight Bar */}
            {activeLemma && wordByLemma.get(activeLemma) && (
              <div className="glass-subcard mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                {(() => {
                  const w = wordByLemma.get(activeLemma)!;
                  return (
                    <>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <strong className="font-en-display text-lg text-[#101113]">
                            {w.word}
                          </strong>
                          <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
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

          {/* Right: Extracted Word List & Batch Action Toolbar */}
          <div className="glass-panel rounded-[28px] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101113]">
                提取生词清单（已选 {selectedWordList.length} / {result.extracted_count}）
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (selectedLemmas.size === result.extracted_words.length) {
                    setSelectedLemmas(new Set());
                  } else {
                    setSelectedLemmas(
                      new Set(result.extracted_words.map((w) => w.word.toLowerCase()))
                    );
                  }
                }}
                className="text-xs font-medium text-[#0066d6] hover:underline"
              >
                {selectedLemmas.size === result.extracted_words.length ? "取消全选" : "全选"}
              </button>
            </div>

            {/* Action Pills: Walkman, Dictation, Print A4, Anki, CSV, Import */}
            {selectedWordList.length > 0 && (
              <div className="mt-3 space-y-2.5 rounded-2xl bg-black/[0.035] p-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWalkmanOpen(true)}
                    className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                  >
                    <Headphones className="h-3.5 w-3.5" /> 磨耳朵连播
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
                        "外刊精读生词"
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
                        "外刊生词"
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
                        "外刊生词"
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
                    {importing ? "正在导入…" : "批量导入自建词库"}
                  </button>
                </div>
              </div>
            )}

            {/* Word Cards */}
            <div className="mt-3 max-h-[480px] space-y-2 overflow-y-auto pr-1">
              {result.extracted_words.length ? (
                result.extracted_words.map((w) => {
                  const lemma = w.word.toLowerCase();
                  const checked = selectedLemmas.has(lemma);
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
                          <span className="rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[10px] text-[#52525b]">
                            {w.vocabulary_name}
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
                  当前难度门槛下未发现生词，试试把过滤门槛调低一点！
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
        open={walkmanOpen}
        title="外刊精读提取生词"
        words={selectedWordList}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}
