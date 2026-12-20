"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clapperboard,
  Clock,
  FolderHeart,
  History,
  Loader2,
  Plus,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import {
  dramaTheaterApi,
  flashcardsApi,
  personalVocabApi,
  streamBatchStory,
  studyToolsApi,
  vocabApi,
} from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { useToast } from "@/components/ToastProvider";
import { RichMarkdown } from "@/components/RichMarkdown";
import { GlassSelect } from "@/components/GlassSelect";
import {
  InteractiveDramaCard,
  THEATER_GENRES,
  TheaterGenreId,
} from "@/components/InteractiveDramaCard";

interface CastWord {
  word: string;
  phonetic?: string;
  meaning: string;
  word_id?: number | null;
}

const LLM_PRESETS = [
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    id: "qwen",
    label: "通义千问",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
  },
  {
    id: "siliconflow",
    label: "硅基流动",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "Qwen/Qwen2.5-7B-Instruct",
  },
  {
    id: "ollama",
    label: "本地 Ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:7b",
  },
];

function AiTheaterStudioInner() {
  const sp = useSearchParams();
  const toast = useToast();

  const initialTab = sp.get("tab") === "single" ? "single" : "batch";
  const initialGenreParam = sp.get("genre") as TheaterGenreId | null;
  const initialGenre: TheaterGenreId =
    initialGenreParam && THEATER_GENRES.some((g) => g.id === initialGenreParam)
      ? initialGenreParam
      : "palace_drama";

  const [studioTab, setStudioTab] = useState<"batch" | "single">(initialTab);
  const [genre, setGenre] = useState<TheaterGenreId>(initialGenre);

  // LLM API Configuration & Connection Tester (Admin only)
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasServerAi, setHasServerAi] = useState(false);
  const [showLlmCfg, setShowLlmCfg] = useState(sp.get("config") === "1");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("deepseek-chat");
  const [maskedKey, setMaskedKey] = useState("");
  const [savingCfg, setSavingCfg] = useState(false);
  const [testingCfg, setTestingCfg] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Batch Multi-Word Story State
  const [castWords, setCastWords] = useState<CastWord[]>([]);
  const [castSearch, setCastSearch] = useState("");
  const [castCandidates, setCastCandidates] = useState<any[]>([]);
  const [loadingSource, setLoadingSource] = useState<string | null>(null);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [selectedPersonalId, setSelectedPersonalId] = useState("");

  const [storyContent, setStoryContent] = useState("");
  const [storyMeta, setStoryMeta] = useState<any>(null);
  const [streamingStory, setStreamingStory] = useState(false);
  const [savedStories, setSavedStories] = useState<any[]>([]);
  const [revealedWordMeanings, setRevealedWordMeanings] = useState<Record<string, boolean>>({});
  const storyAbortRef = useRef<AbortController | null>(null);

  // Single-Word Interactive Drama State
  const [singleQuery, setSingleQuery] = useState("");
  const [singleList, setSingleList] = useState<any[]>([]);
  const [singleSelected, setSingleSelected] = useState<any>({
    id: 1,
    word: "abandon",
    phonetic: "/əˈbændən/",
    pos: "v.",
    meaning: "放弃；遗弃；中止",
    example: "They had to abandon the plan because of the storm.",
    example_cn: "由于暴风雨，他们不得不放弃这个计划。",
  });

  // Load AI settings, personal vocabularies & saved batch stories
  useEffect(() => {
    vocabApi
      .getAiSettings()
      .then((r) => {
        if (r.data) {
          setIsAdmin(Boolean(r.data.isAdmin));
          setHasServerAi(Boolean(r.data.hasApiKey));
          setBaseUrl(r.data.baseUrl || "");
          setModel(r.data.model || "deepseek-chat");
          setMaskedKey(r.data.maskedApiKey || "");
          if (!r.data.isAdmin) setShowLlmCfg(false);
        }
      })
      .catch(() => {});

    personalVocabApi
      .list()
      .then((r) => {
        const list = r.data || [];
        setPersonalVocabs(list);
        if (list.length > 0) setSelectedPersonalId(list[0].id);
      })
      .catch(() => {});

    dramaTheaterApi
      .listBatchStories()
      .then((r) => setSavedStories(r.data || []))
      .catch(() => {});
  }, []);

  // Pre-populate cast with a few real words (new words / wrong words / cet4 fallback) on first load
  useEffect(() => {
    if (castWords.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const [nwRes, wwRes] = await Promise.all([
          studyToolsApi.getNewWords().catch(() => ({ data: [] })),
          studyToolsApi.getWrongWords().catch(() => ({ data: [] })),
        ]);
        if (cancelled) return;
        const pool: CastWord[] = [];
        const seen = new Set<string>();
        const push = (w: any) => {
          const text = String(w?.word || "").trim();
          if (!text || seen.has(text.toLowerCase())) return;
          seen.add(text.toLowerCase());
          pool.push({
            word: text,
            phonetic: w.phonetic || "",
            meaning: w.meaning || "",
            word_id: typeof w.word_id === "number" ? w.word_id : typeof w.id === "number" ? w.id : null,
          });
        };
        (nwRes.data || []).forEach(push);
        (wwRes.data || []).forEach(push);
        if (pool.length < 4) {
          const cetRes = await vocabApi
            .getWords("cet6-core", { page: 1, limit: 6, sort: "freq" })
            .catch(() => ({ data: { words: [] } }));
          (cetRes.data?.words || []).forEach(push);
        }
        if (!cancelled) setCastWords(pool.slice(0, 6));
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [castWords.length]);

  // Search words for cast addition
  useEffect(() => {
    const q = castSearch.trim();
    if (!q) {
      setCastCandidates([]);
      return;
    }
    const t = window.setTimeout(() => {
      vocabApi
        .searchWords(q)
        .then((r) => {
          const seen = new Set<string>();
          const unique = (r.data || []).filter((item: any) => {
            const lw = String(item?.word || "").trim().toLowerCase();
            if (!lw || seen.has(lw)) return false;
            seen.add(lw);
            return true;
          });
          setCastCandidates(unique.slice(0, 6));
        })
        .catch(() => {});
    }, 180);
    return () => window.clearTimeout(t);
  }, [castSearch]);

  // Search words for single-word interactive theater
  useEffect(() => {
    const t = window.setTimeout(() => {
      vocabApi
        .searchWords(singleQuery.trim())
        .then((r) => {
          const seen = new Set<string>();
          const list = (r.data || []).filter((item: any) => {
            const lw = String(item?.word || "").trim().toLowerCase();
            if (!lw || seen.has(lw)) return false;
            seen.add(lw);
            return true;
          });
          setSingleList(list);
          if (singleQuery.trim() && list.length > 0) {
            setSingleSelected(list[0]);
          }
        })
        .catch(() => {});
    }, 200);
    return () => window.clearTimeout(t);
  }, [singleQuery]);

  const importCastFromSource = async (
    kind: "new_words" | "wrong_words" | "fsrs_due" | "random_cet6" | "personal"
  ) => {
    setLoadingSource(kind);
    try {
      const next: CastWord[] = [];
      const seen = new Set<string>();
      const push = (w: any) => {
        const text = String(w?.word || "").trim();
        if (!text || seen.has(text.toLowerCase())) return;
        seen.add(text.toLowerCase());
        next.push({
          word: text,
          phonetic: w.phonetic || "",
          meaning: w.meaning || "",
          word_id: typeof w.word_id === "number" ? w.word_id : typeof w.id === "number" ? w.id : null,
        });
      };

      if (kind === "new_words") {
        const res = await studyToolsApi.getNewWords();
        (res.data || []).slice(0, 8).forEach(push);
      } else if (kind === "wrong_words") {
        const res = await studyToolsApi.getWrongWords();
        (res.data || []).slice(0, 8).forEach(push);
      } else if (kind === "fsrs_due") {
        const res = await flashcardsApi.getQueue({ source: "due", mode: "en2zh", limit: 7 });
        (res.data?.items || []).slice(0, 7).forEach(push);
      } else if (kind === "personal" && selectedPersonalId) {
        const res = await personalVocabApi.getWords(selectedPersonalId);
        (res.data || []).slice(0, 8).forEach(push);
      } else {
        const seed = Math.floor(Math.random() * 9000) + 1;
        const res = await vocabApi.getWords("cet6-core", {
          page: 1,
          limit: 6,
          sort: "random",
          seed,
        });
        (res.data?.words || []).slice(0, 6).forEach(push);
      }

      if (next.length === 0) {
        toast.info("该来源暂时没有词条，可手动搜索添加或换个词库");
      } else {
        setCastWords(next);
        toast.success(`已导入 ${next.length} 个登场词汇`);
      }
    } catch {
      toast.error("导入词表失败");
    } finally {
      setLoadingSource(null);
    }
  };

  const addWordToCast = (item: CastWord) => {
    if (castWords.length >= 10) {
      toast.info("单集串烧最多支持 10 个词汇，保持剧情紧凑好记");
      return;
    }
    if (castWords.some((w) => w.word.toLowerCase() === item.word.toLowerCase())) {
      toast.info(`「${item.word}」已在登场词表中`);
      return;
    }
    setCastWords((prev) => [...prev, item]);
    setCastSearch("");
    setCastCandidates([]);
  };

  const removeWordFromCast = (wordText: string) => {
    setCastWords((prev) => prev.filter((w) => w.word.toLowerCase() !== wordText.toLowerCase()));
  };

  const handleGenerateBatchStory = useCallback(async () => {
    if (castWords.length === 0) {
      toast.error("请先添加或导入至少 1 个单词");
      return;
    }
    storyAbortRef.current?.abort();
    const ctrl = new AbortController();
    storyAbortRef.current = ctrl;

    setStreamingStory(true);
    setStoryContent("");
    setStoryMeta(null);
    setRevealedWordMeanings({});

    await streamBatchStory(
      { words: castWords, genre },
      {
        onStart: (meta) => setStoryMeta(meta),
        onChunk: (delta) => setStoryContent((prev) => prev + delta),
        onDone: (story) => {
          setStreamingStory(false);
          if (story) {
            setStoryMeta(story);
            setSavedStories((prev) => [story, ...prev.filter((s) => s.id !== story.id)].slice(0, 20));
          }
        },
        onError: (err) => {
          setStreamingStory(false);
          toast.error(err);
        },
      },
      ctrl.signal
    );
  }, [castWords, genre, toast]);

  const handleSaveLlm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    setTestResult(null);
    try {
      const res = await vocabApi.saveAiSettings({ baseUrl, apiKey, model });
      setApiKey("");
      setMaskedKey(res.data?.maskedApiKey || "");
      toast.success("大模型 API 配置已保存！现在情景剧场与串烧短剧将由 AI 实时定制");
    } catch (err: any) {
      toast.error(err?.message || "保存配置失败");
    } finally {
      setSavingCfg(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingCfg(true);
    setTestResult(null);
    try {
      const res = await dramaTheaterApi.testAiConnection({
        baseUrl: baseUrl || undefined,
        apiKey: apiKey || undefined,
        model: model || undefined,
      });
      setTestResult({
        ok: true,
        text: `连通成功 · 模型 ${res.data.model} · 延迟 ${res.data.latency_ms}ms`,
      });
      toast.success("API 端点连通测试通过！");
    } catch (err: any) {
      setTestResult({
        ok: false,
        text: err?.message || "连通性测试失败",
      });
    } finally {
      setTestingCfg(false);
    }
  };

  const handleDeleteStory = async (id: string) => {
    try {
      await dramaTheaterApi.deleteBatchStory(id);
      setSavedStories((prev) => prev.filter((s) => s.id !== id));
      toast.info("已删除该集历史短剧");
    } catch {
      toast.error("删除失败");
    }
  };

  const activeWordsForRecap: CastWord[] =
    storyMeta?.words?.length > 0 ? storyMeta.words : castWords;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Studio Hero Header */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#101113] sm:text-2xl">
              <Clapperboard className="h-6 w-6 text-amber-600" /> AI 情景剧场
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#6e6e73]">
              把枯燥词表变成「宫廷风云 / 职场风云 / 长安穿越 / 科幻星舰」互动微短剧——支持单集多词串烧与互动台词闯关。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setShowLlmCfg((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition ${
                  hasServerAi
                    ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/15"
                    : "glass-pill-blue text-[#005bb8]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {hasServerAi ? `AI 已接入 (${model})` : "配置大模型 API"}
              </button>
            ) : hasServerAi ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 text-xs font-medium text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" /> AI 剧场引擎在线
              </span>
            ) : null}
          </div>
        </div>

        {/* Collapsible OpenAI-Compatible API Config Panel (Admin Only) */}
        {isAdmin && showLlmCfg && (
          <form
            onSubmit={handleSaveLlm}
            className="glass-subcard mt-4 space-y-3 rounded-2xl p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#101113]">
                接入任意 OpenAI 兼容大模型（DeepSeek / OpenAI / 通义千问 / Ollama 等）
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {LLM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setBaseUrl(p.baseUrl);
                      setModel(p.model);
                    }}
                    className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#3f3f46] ring-1 ring-black/[0.06] hover:bg-white hover:text-[#0066d6]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <input
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="Base URL（如 https://api.deepseek.com/v1）"
                className="glass-input h-10 rounded-xl px-3 text-xs outline-none"
              />
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={maskedKey ? `已保存 ${maskedKey}（留空保持不变）` : "粘贴 API Key（本地加密留存）"}
                className="glass-input h-10 rounded-xl px-3 text-xs outline-none"
              />
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="模型名称（如 deepseek-chat）"
                className="glass-input h-10 rounded-xl px-3 text-xs outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px]">
                {testResult ? (
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      testResult.ok ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {testResult.text}
                  </span>
                ) : (
                  <span className="text-[#8e8e93]">
                    Key 仅保存在你本机 `data/db.json`，生成后的剧本自动缓存二次秒开。
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={testingCfg}
                  onClick={handleTestConnection}
                  className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-xs font-medium text-[#101113] disabled:opacity-50"
                >
                  {testingCfg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5 text-amber-600" />
                  )}
                  测试连通性
                </button>
                <button
                  type="submit"
                  disabled={savingCfg}
                  className="glass-btn-dark inline-flex h-9 items-center gap-1 rounded-full px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  {savingCfg ? "保存中…" : "保存配置"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Two Primary Studio Modes */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
          <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] p-1">
            <button
              type="button"
              onClick={() => setStudioTab("batch")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                studioTab === "batch"
                  ? "bg-white text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                  : "text-[#52525b] hover:text-[#101113]"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5 text-amber-600" />
              多词串烧微短剧
            </button>
            <button
              type="button"
              onClick={() => setStudioTab("single")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                studioTab === "single"
                  ? "bg-white text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                  : "text-[#52525b] hover:text-[#101113]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#0066d6]" />
              单词互动小剧场
            </button>
          </div>
        </div>
      </section>

      {/* MODE 1: Multi-Word Batch Story Studio */}
      {studioTab === "batch" ? (
        <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Left Column: Cast Picker + Genre + History */}
          <aside className="space-y-4">
            <section className="glass-panel rounded-[26px] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#101113]">
                  1. 挑选本集登场词汇 ({castWords.length}/10)
                </h2>
                {castWords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCastWords([])}
                    className="text-[11px] text-[#8e8e93] hover:text-red-600"
                  >
                    清空
                  </button>
                )}
              </div>

              {/* 1-Click Source Importers */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[
                  { id: "new_words" as const, label: "生词本", icon: Bookmark },
                  { id: "wrong_words" as const, label: "错词本", icon: AlertTriangle },
                  { id: "fsrs_due" as const, label: "FSRS 到期词", icon: Clock },
                  { id: "random_cet6" as const, label: "随机抽 6 词", icon: Shuffle },
                ].map((src) => {
                  const Icon = src.icon;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      disabled={loadingSource !== null}
                      onClick={() => importCastFromSource(src.id)}
                      className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#27272a]"
                    >
                      {loadingSource === src.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Icon className="h-3 w-3 text-[#0066d6]" />
                      )}
                      {src.label}
                    </button>
                  );
                })}
              </div>

              {personalVocabs.length > 0 && (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <GlassSelect
                    ariaLabel="选择自建词库"
                    value={selectedPersonalId}
                    onChange={(v) => setSelectedPersonalId(v)}
                    options={personalVocabs.map((pv) => ({
                      value: pv.id,
                      label: pv.name,
                      badge: `${pv.word_count ?? 0} 词`,
                    }))}
                    className="min-w-0 flex-1 justify-between"
                  />
                  <button
                    type="button"
                    onClick={() => importCastFromSource("personal")}
                    className="glass-pill inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#27272a]"
                  >
                    <FolderHeart className="h-3 w-3 text-rose-500" /> 导入
                  </button>
                </div>
              )}

              {/* Search & Manual Add */}
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e73]" />
                <input
                  value={castSearch}
                  onChange={(e) => setCastSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && castSearch.trim()) {
                      e.preventDefault();
                      if (castCandidates[0]) {
                        addWordToCast({
                          word: castCandidates[0].word,
                          phonetic: castCandidates[0].phonetic,
                          meaning: castCandidates[0].meaning,
                          word_id: castCandidates[0].id,
                        });
                      } else {
                        addWordToCast({ word: castSearch.trim(), meaning: "自定义词条" });
                      }
                    }
                  }}
                  placeholder="搜索任意单词加入本集（回车添加）…"
                  className="glass-input h-9 w-full rounded-full pl-8 pr-3 text-xs outline-none"
                />
                {castCandidates.length > 0 && (
                  <div className="glass-popover absolute left-0 right-0 top-10 z-30 max-h-48 overflow-y-auto rounded-2xl p-1.5">
                    {castCandidates.map((c, idx) => (
                      <button
                        key={`${c.id || c.word}_${idx}`}
                        type="button"
                        onClick={() =>
                          addWordToCast({
                            word: c.word,
                            phonetic: c.phonetic,
                            meaning: c.meaning,
                            word_id: typeof c.id === "number" ? c.id : null,
                          })
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-black/[0.05]"
                      >
                        <div className="min-w-0">
                          <strong className="text-[#101113]">{c.word}</strong>
                          <span className="ml-1.5 truncate text-[11px] text-[#6e6e73]">
                            {String(c.meaning || "").slice(0, 22)}
                          </span>
                        </div>
                        <Plus className="h-3.5 w-3.5 shrink-0 text-[#0066d6]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Cast Word Chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {castWords.length === 0 ? (
                  <p className="w-full rounded-xl bg-black/[0.03] py-4 text-center text-xs text-[#8e8e93]">
                    点击上方按钮一键导入生词，或输入单词加入
                  </p>
                ) : (
                  castWords.map((w) => (
                    <span
                      key={w.word}
                      className="inline-flex items-center gap-1 rounded-full bg-white/85 py-1 pl-2.5 pr-1.5 text-xs font-medium text-[#101113] shadow-xs ring-1 ring-black/[0.07]"
                    >
                      <button
                        type="button"
                        onClick={() => speakWord(w.word)}
                        title={w.meaning}
                        className="hover:text-[#0066d6]"
                      >
                        {w.word}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWordFromCast(w.word)}
                        aria-label={`移除 ${w.word}`}
                        className="rounded-full p-0.5 text-[#8e8e93] hover:bg-black/[0.06] hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>

              {/* Step 2: Genre */}
              <div className="mt-5 border-t border-black/[0.06] pt-4">
                <h2 className="text-sm font-bold text-[#101113]">2. 选择剧场题材</h2>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {THEATER_GENRES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGenre(g.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        genre === g.id
                          ? "glass-btn-dark text-white"
                          : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                      }`}
                    >
                      <span>{g.emoji}</span>
                      <span>{g.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={streamingStory || castWords.length === 0}
                onClick={handleGenerateBatchStory}
                className="glass-btn-blue mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white disabled:opacity-50"
              >
                {streamingStory ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> 编剧实时执笔中…
                  </>
                ) : (
                  <>
                    <Clapperboard className="h-4 w-4" /> 一键生成 {castWords.length} 词串烧短剧
                  </>
                )}
              </button>
            </section>

            {/* Saved Episode History */}
            {savedStories.length > 0 && (
              <section className="glass-panel rounded-[26px] p-5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#101113]">
                  <History className="h-3.5 w-3.5 text-[#6e6e73]" /> 已保存剧集 ({savedStories.length})
                </h3>
                <div className="mt-2.5 max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {savedStories.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/65 px-3 py-2 text-xs hover:bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStoryContent(st.content);
                          setStoryMeta(st);
                          setRevealedWordMeanings({});
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-semibold text-[#101113]">{st.title}</p>
                        <p className="mt-0.5 text-[10px] text-[#8e8e93]">
                          {st.genre_label} · {st.words?.length || 0} 词 ·{" "}
                          {String(st.source_type || "").startsWith("llm:") ? "AI 定制" : "动态剧场"}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStory(st.id)}
                        aria-label="删除剧集"
                        className="rounded-full p-1 text-[#8e8e93] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>

          {/* Right Column: Live Streaming Story Stage + Interactive Cast Recap */}
          <section className="glass-panel flex min-h-[480px] flex-col rounded-[28px] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#101113]">
                <Sparkles className="h-4 w-4 text-amber-600" />
                <span>{storyMeta?.title || "串烧微短剧放映厅"}</span>
              </div>
              {storyMeta?.source_type && (
                <span className="rounded-full bg-black/[0.045] px-2.5 py-0.5 text-[11px] text-[#52525b]">
                  {String(storyMeta.source_type).startsWith("llm:")
                    ? `AI 实时编剧 (${String(storyMeta.source_type).replace(/^llm:/, "")})`
                    : "离线动态编剧"}
                </span>
              )}
            </div>

            {storyContent ? (
              <div className="mt-4 flex-1 space-y-5">
                <div className="rounded-2xl bg-white/65 p-5 leading-7 text-[#1d1d1f] ring-1 ring-black/[0.05]">
                  <RichMarkdown content={storyContent} />
                </div>

                {/* Interactive Cast Self-Test Bar */}
                {activeWordsForRecap.length > 0 && (
                  <div className="rounded-2xl bg-black/[0.03] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#101113]">
                        本集词汇点读自测（点击单词听发音 · 点击卡片核对中文）
                      </span>
                      <span className="text-[11px] text-[#8e8e93]">
                        共 {activeWordsForRecap.length} 词
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {activeWordsForRecap.map((w) => {
                        const revealed = Boolean(revealedWordMeanings[w.word]);
                        return (
                          <div
                            key={w.word}
                            onClick={() =>
                              setRevealedWordMeanings((prev) => ({
                                ...prev,
                                [w.word]: !prev[w.word],
                              }))
                            }
                            className="glass-card flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-1.5">
                                <strong className="text-sm text-[#101113]">{w.word}</strong>
                                {w.phonetic && (
                                  <span className="text-[11px] text-[#8e8e93]">{w.phonetic}</span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[#52525b]">
                                {revealed ? w.meaning : "点击核对中文释义…"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakWord(w.word);
                              }}
                              aria-label={`朗读 ${w.word}`}
                              className="glass-pill inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#101113]"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="my-auto flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/12 text-3xl">
                  {THEATER_GENRES.find((g) => g.id === genre)?.emoji || "🏯"}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#101113]">
                  选好左边这组词汇，一键开拍你的专属微短剧
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#6e6e73]">
                  支持一键导入生词本、错词本或今日 FSRS 到期词，把 5–8 个难词串进同一集《深宫记词传》或《星舰航行日志》里，看故事顺手记牢。
                </p>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* MODE 2: Single-Word Interactive Drama Theater */
        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="glass-panel h-fit rounded-[26px] p-5">
            <h2 className="text-sm font-bold text-[#101113]">选择要演出的目标词条</h2>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]" />
              <input
                value={singleQuery}
                onChange={(e) => setSingleQuery(e.target.value)}
                placeholder="搜任意英文单词或中文释义…"
                className="glass-input h-10 w-full rounded-full pl-9 pr-3 text-xs outline-none"
              />
            </div>

            {singleList.length > 0 && (
              <div className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1">
                {singleList.slice(0, 12).map((w, idx) => {
                  const active = singleSelected?.word?.toLowerCase() === w.word?.toLowerCase();
                  return (
                    <button
                      key={`${w.id || w.word}_${idx}`}
                      type="button"
                      onClick={() => setSingleSelected(w)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                        active
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-white/60 text-[#27272a] hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <strong className="block truncate">{w.word}</strong>
                        <span className={`block truncate text-[11px] ${active ? "text-zinc-300" : "text-[#6e6e73]"}`}>
                          {w.meaning}
                        </span>
                      </div>
                      <Volume2
                        className="h-3.5 w-3.5 shrink-0 opacity-75"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(w.word);
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          <section className="glass-panel rounded-[28px] p-5 sm:p-6">
            {singleSelected && (
              <InteractiveDramaCard
                word={singleSelected.word}
                wordId={typeof singleSelected.id === "number" ? singleSelected.id : undefined}
                phonetic={singleSelected.phonetic}
                pos={singleSelected.pos}
                meaning={singleSelected.meaning}
                example={singleSelected.example}
                exampleCn={singleSelected.example_cn}
                initialGenre={genre}
                compact
                onOpenApiSettings={() => setShowLlmCfg(true)}
              />
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default function AiMemoryPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-[#6e6e73]">正在进入 AI 情景剧场…</div>
      }
    >
      <AiTheaterStudioInner />
    </Suspense>
  );
}
