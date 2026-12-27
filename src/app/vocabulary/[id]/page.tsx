"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownAZ,
  ArrowLeft,
  Bookmark,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  LayoutGrid,
  LayoutList,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PenTool,
  Play,
  RotateCw,
  Rows3,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  SquareStack,
  Volume2,
  X,
} from "lucide-react";
import { flashcardsApi, personalVocabApi, streamAiMemory, studyToolsApi, vocabApi } from "@/lib/api-client";
import { useApp } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { RichMarkdown } from "@/components/RichMarkdown";
import { GlassCollectionPicker, GlassSelect } from "@/components/GlassSelect";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";
import { HandwritingModal } from "@/components/HandwritingModal";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";
import { OfflineCacheButton } from "@/components/OfflineCacheButton";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";
import {
  FlashcardItem,
  FsrsUserSettings,
  QueueSummary,
  RecallMode,
  SwipeFlashcardDeck,
} from "@/components/SwipeFlashcardDeck";
import { getSpeechPrefs, speakWord, stopSpeaking } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";

function speak(text: string) {
  speakWord(text);
}

const STATUS_LABELS: Record<string, { text: string; cls: string }> = {
  unlearned: { text: "未学习", cls: "bg-[#f4f4f5] text-[#52525b]" },
  learning: { text: "学习中", cls: "bg-[#e0edfc] text-[#195899]" },
  mastered: { text: "已掌握", cls: "bg-[#dcfce7] text-[#166534]" },
};

const SORT_OPTIONS = [
  { id: "default", label: "默认顺序", desc: "按词书原编排顺序" },
  { id: "az", label: "A → Z 正序", desc: "按字母表从 A 到 Z" },
  { id: "za", label: "Z → A 倒序", desc: "按字母表从 Z 到 A" },
  { id: "random", label: "随机乱序", desc: "稳定翻页乱序，可重新洗牌" },
  { id: "freq", label: "高频优先", desc: "按 COCA 语料真实词频排序" },
  { id: "len_asc", label: "短词 → 长词", desc: "按单词字母长度升序" },
  { id: "len_desc", label: "长词 → 短词", desc: "专攻长难词与派生词" },
  { id: "suffix", label: "后缀聚类", desc: "按词尾倒拼聚类（-tion/-ous 等）" },
  { id: "status_asc", label: "未学优先", desc: "未学习 → 学习中 → 已掌握" },
  { id: "status_desc", label: "已掌握优先", desc: "已掌握词排在最前" },
] as const;

type SortMode = (typeof SORT_OPTIONS)[number]["id"];
type LayoutMode = "list" | "grid" | "compact" | "cards";
type GridColsMode = "auto" | "2" | "3" | "4" | "5" | "6";

const LAYOUT_OPTIONS: { id: LayoutMode; label: string; icon: React.ComponentType<any> }[] = [
  { id: "list", label: "列表", icon: LayoutList },
  { id: "grid", label: "网格", icon: LayoutGrid },
  { id: "compact", label: "紧凑词表", icon: Rows3 },
  { id: "cards", label: "记忆闪卡", icon: SquareStack },
];

const GRID_COL_CLASSES: Record<GridColsMode, string> = {
  auto: "[grid-template-columns:repeat(auto-fill,minmax(225px,1fr))]",
  "2": "grid-cols-1 sm:grid-cols-2",
  "3": "grid-cols-1 sm:grid-cols-2 md:grid-cols-3",
  "4": "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
  "5": "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5",
  "6": "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function VocabularyDetailInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const vocabId = String(params?.id || "cet4-core");
  const urlQ = (searchParams.get("q") || "").trim();
  const urlWordId = Number(searchParams.get("wordId") || 0) || null;
  const { openSettingsModal } = useApp();
  const toast = useToast();

  const [books, setBooks] = useState<any[]>([]);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [book, setBook] = useState<any>(null);
  const [words, setWords] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [aiCard, setAiCard] = useState<any>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false);
  const [memoryPanelTab, setMemoryPanelTab] = useState<"basic_memory" | "context" | "dictionary">(
    "basic_memory"
  );
  const [handwritingOpen, setHandwritingOpen] = useState(false);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  const [sort, setSort] = useState<SortMode>("default");
  const [layout, setLayout] = useState<LayoutMode>("list");
  const [gridCols, setGridCols] = useState<GridColsMode>("auto");
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);
  const [pageSize, setPageSize] = useState<number>(30);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  const [randomSeed, setRandomSeed] = useState<number>(2026);
  const [letter, setLetter] = useState<string>("");
  const [showAlphaBar, setShowAlphaBar] = useState(false);
  const [showMoreTools, setShowMoreTools] = useState(false);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 30,
    total_filtered: 0,
    total_pages: 1,
  });

  const [filter, setFilter] = useState<"all" | "unlearned" | "learning" | "mastered">("all");
  const [searchInput, setSearchInput] = useState(urlQ);
  const [searchQuery, setSearchQuery] = useState(urlQ);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(urlWordId);
  const [loadingPage, setLoadingPage] = useState(true);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const prevVocabKeyRef = useRef<string>(`${vocabId}::${urlQ}::${urlWordId ?? ""}`);
  const deepLinkOpenedRef = useRef(false);

  // Flashcard mode state (backed by real FSRS queue)
  const [cardRecallMode, setCardRecallMode] = useState<RecallMode>("en2zh");
  const [fsrsQueueItems, setFsrsQueueItems] = useState<FlashcardItem[]>([]);
  const [fsrsSummary, setFsrsSummary] = useState<QueueSummary | null>(null);
  const [fsrsSettings, setFsrsSettings] = useState<FsrsUserSettings>({
    request_retention: 0.9,
    daily_new_limit: 20,
    daily_review_limit: 120,
    rating_mode: "simple",
    card_theme: "glass",
    enable_haptics: true,
    auto_play_audio: false,
  });
  const [fsrsLoading, setFsrsLoading] = useState(false);

  const loadBookFlashcards = useCallback(async () => {
    setFsrsLoading(true);
    try {
      const res = await flashcardsApi.getQueue({
        source: "public",
        vocab: vocabId,
        mode: cardRecallMode,
        limit: 25,
      });
      setFsrsQueueItems(res.data?.items || []);
      setFsrsSummary(res.data?.summary || null);
      if (res.data?.settings) setFsrsSettings(res.data.settings);
    } catch {
      toast.error("加载闪卡队列失败");
    } finally {
      setFsrsLoading(false);
    }
  }, [vocabId, cardRecallMode, toast]);

  useEffect(() => {
    if (layout === "cards") {
      loadBookFlashcards();
    }
  }, [layout, loadBookFlashcards]);

  const handleBookFsrsSettingsChange = useCallback(
    async (patch: Partial<FsrsUserSettings>) => {
      const prev = fsrsSettings;
      setFsrsSettings({ ...fsrsSettings, ...patch });
      try {
        const res = await flashcardsApi.saveSettings(patch);
        if (res.data) setFsrsSettings(res.data);
        if (
          patch.request_retention !== undefined ||
          patch.daily_new_limit !== undefined ||
          patch.daily_review_limit !== undefined
        ) {
          await loadBookFlashcards();
        }
      } catch {
        setFsrsSettings(prev);
        toast.error("保存 FSRS 设置失败");
      }
    },
    [fsrsSettings, loadBookFlashcards, toast]
  );

  useEffect(() => {
    vocabApi.getVocabularies().then((r) => setBooks(r.data || [])).catch(() => {});
    personalVocabApi.list().then((r) => setPersonalVocabs(r.data || [])).catch(() => {});
    vocabApi
      .getPagePreferences()
      .then((res) => {
        const p = res.data;
        if (p?.sort && SORT_OPTIONS.some((o) => o.id === p.sort)) setSort(p.sort as SortMode);
        if (p?.layout && ["list", "grid", "compact", "cards"].includes(p.layout)) {
          setLayout(p.layout as LayoutMode);
        }
        if (p?.gridCols && ["auto", "2", "3", "4", "5", "6"].includes(p.gridCols)) {
          setGridCols(p.gridCols as GridColsMode);
        }
        if (typeof p?.showLeftSidebar === "boolean") setShowLeftSidebar(p.showLeftSidebar);
        if (typeof p?.showRightPanel === "boolean") setShowRightPanel(p.showRightPanel);
        if (p?.pageSize && [30, 60, 100].includes(p.pageSize)) setPageSize(p.pageSize);
        if (typeof p?.hideMeaning === "boolean") setHideMeaning(p.hideMeaning);
      })
      .catch(() => {})
      .finally(() => setPrefsLoaded(true));
  }, []);

  const persistPrefs = useCallback(
    (patch: {
      sort?: string;
      layout?: string;
      pageSize?: number;
      hideMeaning?: boolean;
      gridCols?: string;
      showLeftSidebar?: boolean;
      showRightPanel?: boolean;
    }) => {
      vocabApi.savePagePreferences(patch).catch(() => {});
    },
    []
  );

  useEffect(() => {
    if (typeof window !== "undefined" && vocabId) {
      localStorage.setItem("haohao_last_vocab_id", vocabId);
    }
    const nextKey = `${vocabId}::${urlQ}::${urlWordId ?? ""}`;
    if (prevVocabKeyRef.current === nextKey) return;
    prevVocabKeyRef.current = nextKey;
    deepLinkOpenedRef.current = false;
    setPage(1);
    setFilter("all");
    setLetter("");
    setSearchInput(urlQ);
    setSearchQuery(urlQ);
    setSelectedId(urlWordId);
  }, [vocabId, urlQ, urlWordId]);

  useEffect(() => {
    if (searchInput.trim() === searchQuery) return;
    const t = window.setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(t);
  }, [searchInput, searchQuery]);

  const loadPage = useCallback(async () => {
    if (!prefsLoaded) return;
    setLoadingPage(true);
    try {
      const wRes = await vocabApi.getWords(vocabId, {
        page,
        limit: pageSize,
        status: filter,
        q: searchQuery || undefined,
        sort,
        seed: sort === "random" ? randomSeed : undefined,
        letter: letter || undefined,
      });
      setBook(wRes.data.book);
      const list = wRes.data.words || [];
      setWords(list);
      setStats(wRes.data.stats);
      if (wRes.data.pagination) setPagination(wRes.data.pagination);
      setSelectedId((prev) => {
        if (urlWordId && list.some((w: any) => w.id === urlWordId)) return urlWordId;
        if (prev && list.some((w: any) => w.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
      if (
        urlWordId &&
        !deepLinkOpenedRef.current &&
        typeof window !== "undefined" &&
        window.innerWidth < 1024 &&
        list.some((w: any) => w.id === urlWordId)
      ) {
        deepLinkOpenedRef.current = true;
        setMobileDetailOpen(true);
      }
    } catch (e: any) {
      toast.error(e?.message || "词库加载失败");
    } finally {
      setLoadingPage(false);
    }
  }, [prefsLoaded, vocabId, page, pageSize, filter, searchQuery, sort, randomSeed, letter, toast]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  useEffect(() => {
    setAiText("");
    setAiCard(null);
  }, [selectedId]);

  // Auto-play ("磨耳朵") sequential carousel across current page
  useEffect(() => {
    if (!autoPlaying || !words.length) return;
    let cancelled = false;
    let idx = Math.max(0, words.findIndex((w) => w.id === selectedId));
    let nextTimer: number | null = null;

    const playNext = () => {
      if (cancelled) return;
      if (idx >= words.length) {
        setAutoPlaying(false);
        toast.info("本页单词连播已完成");
        return;
      }
      const w = words[idx];
      setSelectedId(w.id);
      speakWord(w.word, undefined, () => {
        if (cancelled) return;
        idx += 1;
        nextTimer = window.setTimeout(playNext, 1200);
      });
    };

    playNext();
    return () => {
      cancelled = true;
      if (nextTimer) window.clearTimeout(nextTimer);
      stopSpeaking();
    };
  }, [autoPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectWord = (w: any) => {
    setSelectedId(w.id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
    if (getSpeechPrefs().autoPlayOnClick) {
      speakWord(w.word);
    }
  };

  const handleBatchStatus = async (status: "unlearned" | "learning" | "mastered") => {
    if (!words.length) return;
    const ids = words.map((w) => w.id);
    const newlyMastered =
      status === "mastered" ? words.filter((w) => w.status !== "mastered").length : 0;
    await vocabApi.updateWordsStatusBatch(ids, status);
    if (newlyMastered > 0) {
      recordLocalStudyIncrement("word", newlyMastered);
    }
    toast.success(`已将本页 ${ids.length} 个单词批量标记为「${STATUS_LABELS[status].text}」`);
    await loadPage();
  };

  const handleCollectToPersonal = async (targetVocabId: string) => {
    if (!selectedWord || !targetVocabId) return;
    try {
      const res: any = await personalVocabApi.addPublicWordToCollection(targetVocabId, selectedWord.id);
      toast.success(`已将 ${selectedWord.word} 收藏到「${res?.data?.vocab_name || "我的词库"}」`);
      personalVocabApi.list().then((r) => setPersonalVocabs(r.data || [])).catch(() => {});
    } catch (e: any) {
      toast.error(e?.message || "收藏失败");
    }
  };

  const handleCreateAndCollect = async (name: string) => {
    if (!selectedWord) return;
    try {
      const created = await personalVocabApi.create(name, "学习中收藏的自建词库");
      await handleCollectToPersonal(created.data.id);
    } catch (e: any) {
      toast.error(e?.message || "创建并收藏失败");
    }
  };

  const handleAiCard = async () => {
    if (!selectedWord) return;
    setMobileDetailOpen(false);
    setMemoryPanelTab("basic_memory");
    setMemoryPanelOpen(true);
  };

  const selectedWord = words.find((w) => w.id === selectedId) || words[0] || null;

  const setWordStatus = useCallback(
    async (wordId: number, status: "unlearned" | "learning" | "mastered") => {
      const prevWord = words.find((w) => w.id === wordId);
      const prevStatus = prevWord?.status || "unlearned";
      await vocabApi.updateWordStatus(wordId, status);
      if (status === "mastered" && prevStatus !== "mastered") {
        recordLocalStudyIncrement("word", 1);
      }
      setWords((prev) => prev.map((w) => (w.id === wordId ? { ...w, status } : w)));
      if (stats && prevStatus !== status) {
        const next = { ...stats };
        if (prevStatus === "mastered") next.mastered--;
        else if (prevStatus === "learning") next.learning--;
        else next.unlearned--;
        if (status === "mastered") next.mastered++;
        else if (status === "learning") next.learning++;
        else next.unlearned++;
        next.progress = next.total ? Math.round((next.mastered / next.total) * 100) : 0;
        setStats(next);
      }
      toast.success(`已标记为「${STATUS_LABELS[status].text}」`);
    },
    [stats, toast, words]
  );

  // Full keyboard study flow in list/grid/compact modes (↑/↓ select, Space speak, 1/2/3 mark, Enter quick-card)
  useEffect(() => {
    if (layout === "cards" || !words.length || memoryPanelOpen || handwritingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const idx = Math.max(0, words.findIndex((w) => w.id === selectedId));
      const cur = words[idx];
      if (!cur) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = words[Math.min(words.length - 1, idx + 1)];
        if (next) setSelectedId(next.id);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = words[Math.max(0, idx - 1)];
        if (prev) setSelectedId(prev.id);
      } else if (e.code === "Space") {
        e.preventDefault();
        speakWord(cur.word);
      } else if (e.key === "1") {
        setWordStatus(cur.id, "unlearned");
      } else if (e.key === "2") {
        setWordStatus(cur.id, "learning");
      } else if (e.key === "3") {
        setWordStatus(cur.id, "mastered");
      } else if (e.key === "Enter") {
        e.preventDefault();
        setMemoryPanelTab("basic_memory");
        setMemoryPanelOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [layout, words, selectedId, memoryPanelOpen, handwritingOpen, setWordStatus]);

  const toggleNewWord = async (word: any) => {
    const action = word.in_new_words ? "remove" : "add";
    await studyToolsApi.toggleNewWord(word.id, action);
    setWords((prev) =>
      prev.map((w) => (w.id === word.id ? { ...w, in_new_words: action === "add" } : w))
    );
    toast.success(action === "add" ? "已加入生词本" : "已从生词本移除");
  };

  const triggerQuickAi = async (wordId: number) => {
    setAiLoading(true);
    setAiText("");
    await streamAiMemory(wordId, "basic_memory", {
      onChunk: (delta) => setAiText((prev) => prev + delta),
      onDone: () => setAiLoading(false),
      onError: (err) => {
        setAiLoading(false);
        toast.error(err);
      },
    });
  };

  const handleSortChange = (nextSort: SortMode) => {
    setSort(nextSort);
    setPage(1);
    if (nextSort === "az" || nextSort === "za") setShowAlphaBar(true);
    persistPrefs({ sort: nextSort });
  };

  const handleReshuffle = () => {
    const nextSeed = Math.floor(Math.random() * 900000) + 1000;
    setRandomSeed(nextSeed);
    setSort("random");
    setPage(1);
    persistPrefs({ sort: "random" });
    toast.info("已重新随机洗牌当前词库");
  };

  const handleLayoutChange = (nextLayout: LayoutMode) => {
    setLayout(nextLayout);
    persistPrefs({ layout: nextLayout });
  };

  const handleGridColsChange = (nextCols: GridColsMode) => {
    setGridCols(nextCols);
    persistPrefs({ gridCols: nextCols });
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
    persistPrefs({ pageSize: nextSize });
  };

  const toggleHideMeaning = () => {
    const next = !hideMeaning;
    setHideMeaning(next);
    persistPrefs({ hideMeaning: next });
  };

  const toggleLeftSidebar = () => {
    const next = !showLeftSidebar;
    setShowLeftSidebar(next);
    persistPrefs({ showLeftSidebar: next });
  };

  const toggleRightPanel = () => {
    const next = !showRightPanel;
    setShowRightPanel(next);
    persistPrefs({ showRightPanel: next });
  };

  const currentSortMeta = SORT_OPTIONS.find((o) => o.id === sort) || SORT_OPTIONS[0];

  // Dynamic outer workspace grid adapting to window width & sidebar visibility
  const outerGridCls =
    showLeftSidebar && showRightPanel
      ? "lg:grid-cols-[232px_minmax(0,1fr)_336px] xl:grid-cols-[256px_minmax(0,1fr)_372px]"
      : showLeftSidebar && !showRightPanel
      ? "lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[256px_minmax(0,1fr)]"
      : !showLeftSidebar && showRightPanel
      ? "lg:grid-cols-[minmax(0,1fr)_336px] xl:grid-cols-[minmax(0,1fr)_372px]"
      : "grid-cols-1";

  return (
    <main
      className={`mx-auto grid w-full gap-5 px-4 pb-20 pt-5 sm:px-6 lg:gap-6 lg:px-8 2xl:px-10 ${outerGridCls}`}
    >
      {/* Mobile / Narrow Window Quick Book Switcher */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Link
          href="/"
          className="glass-pill inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 词库首页
        </Link>
        <GlassSelect
          ariaLabel="切换词库"
          value={vocabId}
          onChange={(v) => router.push(`/vocabulary/${v}`)}
          options={books.map((b) => ({
            value: b.id,
            label: b.name,
            badge: `${Number(b.total_words).toLocaleString()} 词`,
          }))}
          menuWidth={260}
          className="min-w-0 flex-1 justify-between"
        />
        {selectedWord && (
          <button
            type="button"
            onClick={() => setMobileDetailOpen(true)}
            className="glass-btn-dark inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-white"
          >
            详情 · {selectedWord.word}
          </button>
        )}
      </div>

      {/* Left Sidebar (Desktop Collapsible) */}
      {showLeftSidebar && (
        <aside className="glass-panel hidden space-y-5 rounded-[26px] p-4 lg:sticky lg:top-20 lg:block lg:self-start">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#696a6d] hover:text-[#101113]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回词库首页
          </Link>
          <div>
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#8e8e93]">
              全部公共词库 ({books.length})
            </p>
            <ul className="mt-2 max-h-[calc(100vh-240px)] space-y-1 overflow-y-auto pr-1">
              {books.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/vocabulary/${b.id}`}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] transition ${
                      b.id === vocabId
                        ? "bg-[#1d1d1f] font-medium text-white"
                        : "text-[#3f3f46] hover:bg-[#f4f4f5]"
                    }`}
                  >
                    <span className="truncate">{b.name}</span>
                    <span className="shrink-0 text-[11px] opacity-65">
                      {Number(b.total_words).toLocaleString()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#8e8e93]">
              学习工具
            </p>
            <ul className="mt-2 space-y-1">
              <li>
                <Link
                  href="/study-tools/new-words"
                  className="block rounded-xl px-3 py-2 text-[13px] text-[#3f3f46] hover:bg-[#f4f4f5]"
                >
                  生词本
                </Link>
              </li>
              <li>
                <Link
                  href="/study-tools/wrong-words"
                  className="block rounded-xl px-3 py-2 text-[13px] text-[#3f3f46] hover:bg-[#f4f4f5]"
                >
                  错词本
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="flex w-full items-center gap-1.5 rounded-xl px-3 py-2 text-left text-[13px] text-[#3f3f46] hover:bg-[#f4f4f5]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> 发音与偏好设置
                </button>
              </li>
            </ul>
          </div>
        </aside>
      )}

      {/* Center Content — Expands Fluidly With Browser Width */}
      <section className="min-w-0">
        {book && (
          <div className="glass-panel rounded-[26px] px-5 py-4 sm:px-6 sm:py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h1 className="text-xl font-semibold tracking-tight text-[#101113] sm:text-2xl">
                    {book.name}
                  </h1>
                  <span className="text-xs text-[#696a6d]">{book.subtitle}</span>
                </div>
                {stats && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#696a6d]">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.07]">
                        <div
                          className="h-full rounded-full bg-[#111318] transition-all"
                          style={{ width: `${stats.progress}%` }}
                        />
                      </div>
                      <strong className="font-semibold text-[#111318]">{stats.progress}%</strong>
                    </div>
                    <span>
                      已掌握 <strong className="text-[#059669]">{stats.mastered.toLocaleString()}</strong> /{" "}
                      {stats.total.toLocaleString()}
                    </span>
                    <span>
                      学习中 <strong className="text-[#0066d6]">{stats.learning.toLocaleString()}</strong>
                    </span>
                    <span>
                      未学 <strong className="text-[#3f3f46]">{stats.unlearned.toLocaleString()}</strong>
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleLeftSidebar}
                  title={showLeftSidebar ? "收起左侧词库栏" : "展开左侧词库栏"}
                  className="glass-pill hidden h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46] lg:inline-flex"
                >
                  {showLeftSidebar ? (
                    <PanelLeftClose className="h-3.5 w-3.5" />
                  ) : (
                    <PanelLeftOpen className="h-3.5 w-3.5" />
                  )}
                  词库栏
                </button>
                <button
                  type="button"
                  onClick={toggleRightPanel}
                  title={showRightPanel ? "收起右侧详情栏" : "展开右侧详情栏"}
                  className="glass-pill hidden h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46] lg:inline-flex"
                >
                  {showRightPanel ? (
                    <PanelRightClose className="h-3.5 w-3.5" />
                  ) : (
                    <PanelRightOpen className="h-3.5 w-3.5" />
                  )}
                  详情栏
                </button>
                <Link
                  href={`/flashcards?source=public&vocab=${book.id}`}
                  className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#005bb8]"
                >
                  <SquareStack className="h-3.5 w-3.5" />
                  闪卡记忆
                </Link>
                <Link
                  href={`/practice?vocab=${book.id}`}
                  className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  开始练习
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Active Search Query Notice (e.g. jumped from /search) */}
        {searchQuery && (
          <div className="glass-pill-blue mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2 text-xs text-[#1759a8]">
            <span>
              当前已筛选关键词「<strong>{searchQuery}</strong>」（命中{" "}
              {pagination.total_filtered.toLocaleString()} 词）
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearchQuery("");
                router.replace(`/vocabulary/${vocabId}`, { scroll: false });
              }}
              className="rounded-full bg-white/90 px-3 py-1 font-medium text-[#1759a8] hover:bg-white"
            >
              查看全部词条
            </button>
          </div>
        )}

        {/* Unified Clean Control Bar (Search + Status + Sort + View + Collapsible Tools) */}
        <div className="glass-panel mt-3 rounded-[22px] p-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e73]" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="搜当前词库单词或释义…"
                className="glass-input h-8 w-full rounded-full pl-8 pr-3 text-xs outline-none"
              />
            </div>

            {/* Status Segmented Filter */}
            <div className="inline-flex items-center rounded-full bg-black/[0.045] p-0.5 text-[11px]">
              {(["all", "unlearned", "learning", "mastered"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setFilter(key);
                    setPage(1);
                  }}
                  className={`rounded-full px-2.5 py-1 font-medium transition ${
                    filter === key
                      ? "bg-white/95 text-[#111318] shadow-xs"
                      : "text-[#696a6d] hover:text-[#111318]"
                  }`}
                >
                  {key === "all" ? "全部" : STATUS_LABELS[key].text}
                </button>
              ))}
            </div>

            {/* Sort Dropdown (All 10 modes cleanly inside GlassSelect) */}
            <GlassSelect
              ariaLabel="排列顺序"
              value={sort}
              onChange={(v) => handleSortChange(v as SortMode)}
              icon={<ArrowDownAZ className="h-3.5 w-3.5" />}
              options={SORT_OPTIONS.map((opt) => ({
                value: opt.id,
                label: opt.label,
                description: opt.desc,
              }))}
              menuWidth={260}
            />

            {/* Layout Segmented Control */}
            <div
              className="inline-flex items-center rounded-full bg-black/[0.045] p-0.5"
              role="group"
              aria-label="排版视图"
            >
              {LAYOUT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => handleLayoutChange(opt.id)}
                    className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition ${
                      active
                        ? "bg-white/95 text-[#101113] shadow-xs"
                        : "text-[#696a6d] hover:text-[#101113]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Hide/Show Meaning */}
            <button
              type="button"
              onClick={toggleHideMeaning}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition ${
                hideMeaning ? "glass-pill-blue text-[#1759a8]" : "glass-pill text-[#3f3f46]"
              }`}
              title={hideMeaning ? "点击显示释义" : "背诵模式：隐藏释义"}
            >
              {hideMeaning ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{hideMeaning ? "显释义" : "隐释义"}</span>
            </button>

            {words.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlaying(false);
                    setWalkmanOpen(true);
                  }}
                  title="打开本页随身听（单词 + 真人例句连播 + 锁屏线控）"
                  className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#1759a8]"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">随身听</span>
                </button>
                <OfflineCacheButton
                  packId={`vocab-${vocabId}-p${page}-${sort}`}
                  title={`${book?.name || vocabId} · 第 ${page} 页`}
                  href={`/vocabulary/${encodeURIComponent(vocabId)}`}
                  items={words.map((w) => ({
                    word: w.word,
                    meaning: w.meaning || "",
                    example: w.example || "",
                  }))}
                  maxItems={Math.min(words.length, 60)}
                  extraDataUrls={(() => {
                    const sp = new URLSearchParams();
                    sp.set("page", String(page));
                    sp.set("limit", String(pageSize));
                    if (filter) sp.set("status", filter);
                    if (searchQuery) sp.set("q", searchQuery);
                    if (sort) sp.set("sort", sort);
                    if (sort === "random") sp.set("seed", String(randomSeed));
                    if (letter) sp.set("letter", letter);
                    return [`/api/vocabularies/${encodeURIComponent(vocabId)}/words?${sp.toString()}`];
                  })()}
                  compact
                  label="离线缓存"
                />
                <button
                  type="button"
                  onClick={() => {
                    const unmastered = words.filter((w) => w.status !== "mastered");
                    if (!unmastered.length) {
                      toast.info("本页单词已全部掌握，可以翻下一页继续！");
                      return;
                    }
                    try {
                      sessionStorage.setItem(
                        "haohao_practice_custom_words_handoff",
                        JSON.stringify({
                          label: `${book?.name || "当前词库"} · 第 ${page} 页未掌握（${unmastered.length} 词）`,
                          words: unmastered.map((w) => ({
                            id: w.id,
                            word: w.word,
                            phonetic: w.phonetic || "",
                            meaning: w.meaning || "",
                            example: w.example || "",
                            example_cn: w.example_cn || "",
                          })),
                        })
                      );
                    } catch {}
                    router.push("/practice?source=handoff");
                  }}
                  title="只把本页尚未掌握的单词一键送去听写"
                  className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#101113]"
                >
                  <PenTool className="h-3.5 w-3.5 text-[#0066d6]" />
                  <span className="hidden xl:inline">练本页未掌握</span>
                </button>
              </>
            )}

            {autoPlaying && (
              <button
                type="button"
                onClick={() => setAutoPlaying(false)}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#bd541d] px-3 text-xs font-medium text-white shadow-xs"
              >
                <Pause className="h-3.5 w-3.5" /> 停止连播
              </button>
            )}

            {/* Collapsible More Tools */}
            <button
              type="button"
              onClick={() => setShowMoreTools((v) => !v)}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
                showMoreTools || letter
                  ? "glass-btn-dark text-white"
                  : "glass-pill text-[#3f3f46]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              更多工具
            </button>
          </div>

          {/* Collapsible Secondary Tools Drawer (Zero visual clutter by default!) */}
          {showMoreTools && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {sort === "random" && (
                  <button
                    type="button"
                    onClick={handleReshuffle}
                    className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> 重新洗牌
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAutoPlaying((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
                    autoPlaying
                      ? "bg-[#bd541d] text-white"
                      : "border border-orange-200/70 bg-orange-50/75 text-[#bd541d] hover:bg-orange-100/80"
                  }`}
                >
                  {autoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlaying ? "停止连播" : "磨耳朵连播"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowAlphaBar((v) => !v)}
                  className={`h-8 rounded-full px-3 text-xs font-medium transition ${
                    showAlphaBar || letter
                      ? "glass-btn-dark text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {letter ? `首字母 ${letter.toUpperCase()}` : "A–Z 索引"}
                </button>

                {layout === "grid" && (
                  <GlassSelect
                    ariaLabel="网格列数"
                    variant="blue"
                    value={gridCols}
                    onChange={(v) => handleGridColsChange(v as GridColsMode)}
                    options={[
                      { value: "auto", label: "随窗口自适应列数" },
                      { value: "2", label: "最多 2 列" },
                      { value: "3", label: "最多 3 列" },
                      { value: "4", label: "最多 4 列" },
                      { value: "5", label: "最多 5 列" },
                      { value: "6", label: "最多 6 列" },
                    ]}
                    menuWidth={190}
                  />
                )}

                <GlassSelect
                  ariaLabel="每页显示数量"
                  value={String(pageSize)}
                  onChange={(v) => handlePageSizeChange(Number(v))}
                  options={[
                    { value: "30", label: "30 词/页" },
                    { value: "60", label: "60 词/页" },
                    { value: "100", label: "100 词/页" },
                  ]}
                  menuWidth={140}
                />
              </div>

              {words.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleBatchStatus("mastered")}
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-500/20"
                  >
                    <CheckCheck className="h-3 w-3" /> 本页全掌握
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchStatus("learning")}
                    className="h-7 rounded-full bg-sky-500/12 px-2.5 text-[11px] font-medium text-[#1759a8] hover:bg-sky-500/20"
                  >
                    本页全学习中
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchStatus("unlearned")}
                    className="h-7 rounded-full bg-black/[0.05] px-2.5 text-[11px] font-medium text-[#52525b] hover:bg-black/[0.09]"
                  >
                    重置本页
                  </button>
                </div>
              )}
            </div>
          )}

          {/* A-Z Quick Filter Bar */}
          {showAlphaBar && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-black/[0.06] pt-2.5">
              <button
                type="button"
                onClick={() => {
                  setLetter("");
                  setPage(1);
                }}
                className={`h-6 rounded-md px-2 text-[11px] font-medium ${
                  letter === ""
                    ? "glass-btn-dark text-white"
                    : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                }`}
              >
                全部
              </button>
              {ALPHABET.map((ch) => {
                const lower = ch.toLowerCase();
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setLetter(lower);
                      setPage(1);
                    }}
                    className={`h-6 w-6 rounded-md text-[11px] font-medium transition ${
                      letter === lower
                        ? "glass-btn-blue text-white"
                        : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Pagination + Subtle Keyboard Hint */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#696a6d]">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              共 <strong className="text-[#111318]">{pagination.total_filtered.toLocaleString()}</strong> 词 ·{" "}
              {currentSortMeta.label}
              {letter ? ` · ${letter.toUpperCase()}` : ""} · 第 {pagination.page}/{pagination.total_pages} 页
            </span>
            <span className="hidden text-[11px] text-[#8e8e93] xl:inline">
              · 快捷键：↑↓ 切词 · 空格朗读 · 1/2/3 标状态 · Enter 速记卡
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="glass-pill inline-flex h-7 items-center gap-0.5 rounded-full px-2.5 text-xs text-[#101113] disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> 上一页
            </button>
            <button
              type="button"
              disabled={page >= pagination.total_pages}
              onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
              className="glass-pill inline-flex h-7 items-center gap-0.5 rounded-full px-2.5 text-xs text-[#101113] disabled:opacity-35"
            >
              下一页 <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Word Content Area — 4 Window-Adaptive Layout Views */}
        <div className="mt-3">
          {loadingPage ? (
            <p className="py-12 text-center text-sm text-[#696a6d]">
              正在按「{currentSortMeta.label}」加载词条…
            </p>
          ) : !words.length ? (
            <p className="py-12 text-center text-sm text-[#696a6d]">当前筛选条件下暂无单词</p>
          ) : layout === "cards" ? (
            /* 4. Upgraded Swipeable FSRS Flashcard Mode */
            <div className="space-y-4">
              <div className="glass-panel flex flex-wrap items-center justify-between gap-2.5 rounded-[22px] px-4 py-3">
                <div className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.045] p-1">
                  {(
                    [
                      { id: "en2zh", label: "英译中" },
                      { id: "zh2en", label: "中译英" },
                      { id: "audio", label: "听音辨词" },
                      { id: "cloze", label: "例句填空" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCardRecallMode(m.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        cardRecallMode === m.id
                          ? "bg-white text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                          : "text-[#52525b] hover:text-[#101113]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <Link
                  href={`/flashcards?source=public&vocab=${encodeURIComponent(vocabId)}&mode=${cardRecallMode}`}
                  className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-medium text-[#005bb8]"
                >
                  全屏专注闪卡 →
                </Link>
              </div>

              <SwipeFlashcardDeck
                items={fsrsQueueItems}
                summary={fsrsSummary}
                settings={fsrsSettings}
                mode={cardRecallMode}
                loading={fsrsLoading}
                compact
                onSettingsChange={handleBookFsrsSettingsChange}
                onReloadQueue={loadBookFlashcards}
                onWordStatusUpdated={(wid, st) => {
                  setWords((prev) => prev.map((w) => (w.id === wid ? { ...w, status: st } : w)));
                }}
              />
            </div>
          ) : layout === "compact" ? (
            /* 3. Fluid Compact Table View */
            <div className="glass-panel overflow-x-auto rounded-[24px]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ededee] bg-[#fafafa] text-[#696a6d]">
                    <th className="px-3.5 py-2.5 font-medium">单词</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell">音标</th>
                    <th className="px-3 py-2.5 font-medium">释义</th>
                    <th className="hidden px-3 py-2.5 font-medium xl:table-cell">例句</th>
                    <th className="px-3 py-2.5 text-right font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {words.map((w) => {
                    const active = selectedWord?.id === w.id;
                    const st = STATUS_LABELS[w.status] || STATUS_LABELS.unlearned;
                    return (
                      <tr
                        key={w.id}
                        onClick={() => handleSelectWord(w)}
                        className={`cursor-pointer border-b border-[#f4f4f5] transition last:border-b-0 ${
                          active ? "bg-[#f2f8fb]" : "hover:bg-[#fafafa]"
                        }`}
                      >
                        <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-[#101113]">
                          <div className="flex items-center gap-1.5">
                            <span>{w.word}</span>
                            {sort === "freq" && w.coca_rank && (
                              <span className="rounded bg-[#f4f4f5] px-1.5 py-0.5 text-[10px] font-normal text-[#696a6d]">
                                #{w.coca_rank}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-3 py-2.5 text-[#696a6d] sm:table-cell">
                          {w.phonetic}
                        </td>
                        <td className="px-3 py-2.5 text-[#52525b]">
                          {hideMeaning ? "••••••" : formatWordMeaning(w.pos, w.meaning)}
                        </td>
                        <td className="hidden max-w-xs truncate px-3 py-2.5 text-[#8e8e93] xl:table-cell 2xl:max-w-md">
                          {w.example}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${st.cls}`}>
                              {st.text}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speak(w.word);
                              }}
                              className="rounded-full p-1 text-[#52525b] hover:bg-[#e5e5e6]"
                              aria-label={`朗读 ${w.word}`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : layout === "grid" ? (
            /* 2. Auto-Responsive Multi-column Grid View */
            <div className={`grid gap-3 ${GRID_COL_CLASSES[gridCols]}`}>
              {words.map((w) => {
                const active = selectedWord?.id === w.id;
                const st = STATUS_LABELS[w.status] || STATUS_LABELS.unlearned;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      handleSelectWord(w);
                      if (!showRightPanel) setShowRightPanel(true);
                    }}
                    className={`glass-card flex flex-col justify-between rounded-[22px] p-4 text-left ${
                      active
                        ? "ring-2 ring-[#007aff]/45 !bg-white/85"
                        : ""
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-semibold text-[#101113]">{w.word}</span>
                          {sort === "freq" && w.coca_rank && (
                            <span className="rounded bg-[#f5f5f7] px-1.5 py-0.5 text-[10px] text-[#696a6d]">
                              COCA #{w.coca_rank}
                            </span>
                          )}
                        </div>
                        {w.phonetic && (
                          <p className="mt-0.5 text-[11px] text-[#696a6d]">{w.phonetic}</p>
                        )}
                      </div>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          speak(w.word);
                        }}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e5e5e6]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[#52525b]">
                      {hideMeaning ? "••••••（点击查看释义）" : formatWordMeaning(w.pos, w.meaning)}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className={`rounded-full px-2 py-0.5 font-medium ${st.cls}`}>
                        {st.text}
                      </span>
                      <span className="text-[#8e8e93]">{w.word.length} 字母</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* 1. Classic Single-Column List View */
            <div className="space-y-2">
              {words.map((w) => {
                const active = selectedWord?.id === w.id;
                const st = STATUS_LABELS[w.status] || STATUS_LABELS.unlearned;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleSelectWord(w)}
                    className={`glass-card flex w-full items-center justify-between gap-4 rounded-[22px] p-4 text-left ${
                      active
                        ? "ring-2 ring-[#007aff]/45 !bg-white/85"
                        : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-semibold text-[#101113]">{w.word}</span>
                        {w.phonetic && <span className="text-xs text-[#696a6d]">{w.phonetic}</span>}
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${st.cls}`}>
                          {st.text}
                        </span>
                        {sort === "freq" && w.coca_rank && (
                          <span className="rounded-full bg-[#fcf7f1] px-2 py-0.5 text-[10px] font-medium text-[#bd541d]">
                            COCA #{w.coca_rank}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#52525b]">
                        {hideMeaning ? "••••••（点击查看详情与释义）" : formatWordMeaning(w.pos, w.meaning)}
                      </p>
                      {w.example && (
                        <p className="mt-1 truncate text-[11px] text-[#8e8e93]">{w.example}</p>
                      )}
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        speak(w.word);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.stopPropagation();
                          speak(w.word);
                        }
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e5e5e6]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Pagination */}
        {pagination.total_pages > 1 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage(1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="rounded-full border border-[#e5e5e6] bg-white px-3 py-1.5 text-xs disabled:opacity-40"
            >
              首页
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="rounded-full border border-[#e5e5e6] bg-white px-4 py-1.5 text-xs disabled:opacity-40"
            >
              上一页
            </button>
            <span className="px-2 text-xs text-[#696a6d]">
              {pagination.page} / {pagination.total_pages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.total_pages}
              onClick={() => {
                setPage((p) => Math.min(pagination.total_pages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="rounded-full border border-[#e5e5e6] bg-white px-4 py-1.5 text-xs disabled:opacity-40"
            >
              下一页
            </button>
            <button
              type="button"
              disabled={page >= pagination.total_pages}
              onClick={() => {
                setPage(pagination.total_pages);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="rounded-full border border-[#e5e5e6] bg-white px-3 py-1.5 text-xs disabled:opacity-40"
            >
              末页
            </button>
          </div>
        )}
      </section>

      {/* Right Word Detail Panel (Desktop Sticky Collapsible) */}
      {showRightPanel && (
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          {selectedWord ? (
            <div className="glass-panel max-h-[calc(100vh-100px)] overflow-y-auto rounded-[28px] p-6">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#696a6d]">
                <span>当前选中 · {selectedWord.category || book?.level}</span>
                {selectedWord.coca_rank && (
                  <span className="rounded bg-[#f5f5f7] px-1.5 py-0.5 text-[10px]">
                    COCA 词频 #{selectedWord.coca_rank}
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setHandwritingOpen(true)}
                  title="点击进入四线三格手写 / 抄写模式"
                  className="text-left text-2xl font-semibold tracking-tight text-[#101113] transition hover:text-[#0066d6]"
                >
                  {selectedWord.word}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHandwritingOpen(true)}
                    title="打开手写 / 抄写板"
                    className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#3f3f46]"
                  >
                    <PenTool className="h-3 w-3" /> 抄写
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleNewWord(selectedWord)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                      selectedWord.in_new_words
                        ? "bg-[#fef3c7] text-[#b45309]"
                        : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {selectedWord.in_new_words ? "已在生词本" : "生词本"}
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#696a6d]">
                {selectedWord.phonetic} {formatWordMeaning(selectedWord.pos, selectedWord.meaning)}
              </p>

              {selectedWord.example && (
                <div className="mt-4 rounded-2xl bg-[#f5f5f7] p-4">
                  <p className="text-xs leading-relaxed text-[#101113]">“{selectedWord.example}”</p>
                  {selectedWord.example_cn && (
                    <p className="mt-1.5 text-xs text-[#696a6d]">{selectedWord.example_cn}</p>
                  )}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => speak(selectedWord.word)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1d1d1f] text-xs font-medium text-white hover:opacity-90"
                >
                  <Volume2 className="h-3.5 w-3.5" /> 播放发音
                </button>
                <button
                  type="button"
                  onClick={handleAiCard}
                  className="glass-pill-blue inline-flex h-10 items-center justify-center gap-1 rounded-full px-3.5 text-xs font-medium text-[#1759a8]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> 速记卡
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDetailOpen(false);
                    setMemoryPanelTab("context");
                    setMemoryPanelOpen(true);
                  }}
                  className="glass-pill inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#101113]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#0066d6]" />
                  语境实战
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#696a6d]">收藏到自建词库</span>
                <GlassCollectionPicker
                  collections={personalVocabs}
                  onSelect={(vocabId) => handleCollectToPersonal(vocabId)}
                  onCreateAndSelect={(name) => handleCreateAndCollect(name)}
                  label="选择或新建词库"
                  variant="blue"
                  align="right"
                />
              </div>

              {aiCard && (
                <div className="mt-4 rounded-2xl border border-[#3c8bf4]/30 bg-[#f2f8fb] p-4 text-xs leading-relaxed text-[#1d1d1f]">
                  <p className="font-semibold text-[#3079d7]">✦ AI 速记卡 · {aiCard.word}</p>
                  <p className="mt-1">{aiCard.summary}</p>
                  <p className="mt-1.5 text-[#3f3f46]">记忆法：{aiCard.mnemonic}</p>
                </div>
              )}

              <div className="mt-5 border-t border-[#ededee] pt-4">
                <p className="text-[11px] font-medium text-[#696a6d]">标记掌握度</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(["unlearned", "learning", "mastered"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setWordStatus(selectedWord.id, st)}
                      className={`inline-flex h-9 items-center justify-center gap-1 rounded-xl text-xs font-medium transition ${
                        selectedWord.status === st
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                      }`}
                    >
                      {st === "mastered" && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {STATUS_LABELS[st].text}
                    </button>
                  ))}
                </div>
              </div>

              {selectedWord.mnemonic ? (
                <div className="mt-4 border-t border-[#ededee] pt-4">
                  <p className="text-[11px] font-medium text-[#bd541d]">词根 / 记忆口诀</p>
                  <p className="mt-1.5 rounded-xl bg-[#fcf7f1] px-3 py-2 text-xs leading-relaxed text-[#3f3f46]">
                    {selectedWord.mnemonic}
                  </p>
                </div>
              ) : null}

              {selectedWord.roots?.length ? (
                <div className="mt-4 border-t border-[#ededee] pt-4">
                  <p className="text-[11px] font-medium text-[#696a6d]">词根词缀</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#3f3f46]">
                    {selectedWord.roots.map((r: any, i: number) => (
                      <li key={i}>
                        <strong>{r.part}</strong>：{r.meaning}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {selectedWord.collocations?.length ? (
                <div className="mt-4 border-t border-[#ededee] pt-4">
                  <p className="text-[11px] font-medium text-[#696a6d]">高频搭配</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#3f3f46]">
                    {selectedWord.collocations.slice(0, 4).map((c: any, i: number) => (
                      <li key={i}>
                        <strong>{c.phrase}</strong>：{c.meaning}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {aiText && (
                <div className="mt-4 rounded-2xl border border-[#e47a36]/25 bg-[#fcf7f1] p-4 text-xs leading-relaxed text-[#1d1d1f]">
                  <RichMarkdown content={aiText} />
                </div>
              )}

              <button
                type="button"
                onClick={handleAiCard}
                className="mt-4 block w-full text-center text-xs font-medium text-[#0066d6] hover:underline"
              >
                展开全能速记卡（词根词缀 · 语境实战 · 词典例句） →
              </button>
            </div>
          ) : null}
        </aside>
      )}

      {/* Narrow Screen / Mobile Word Detail Slide-over Drawer (< lg) */}
      {mobileDetailOpen && selectedWord && (
        <div
          className="fixed inset-0 z-[180] flex justify-end bg-slate-900/30 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileDetailOpen(false)}
        >
          <div
            className="glass-drawer flex h-full w-full max-w-md flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ededee] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#696a6d]">
                  当前选中 · {selectedWord.category || book?.level}
                </p>
                <h2 className="truncate text-xl font-bold tracking-tight text-[#101113]">
                  {selectedWord.word}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                aria-label="关闭单词详情"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#696a6d] hover:bg-[#f4f4f5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs leading-relaxed text-[#696a6d]">
                  {selectedWord.phonetic} {formatWordMeaning(selectedWord.pos, selectedWord.meaning)}
                </p>
                <button
                  type="button"
                  onClick={() => toggleNewWord(selectedWord)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                    selectedWord.in_new_words
                      ? "bg-[#fef3c7] text-[#b45309]"
                      : "bg-[#f4f4f5] text-[#52525b]"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {selectedWord.in_new_words ? "已在生词本" : "生词本"}
                </button>
              </div>

              {selectedWord.example && (
                <div className="mt-4 rounded-2xl bg-[#f5f5f7] p-4">
                  <p className="text-xs leading-relaxed text-[#101113]">“{selectedWord.example}”</p>
                  {selectedWord.example_cn && (
                    <p className="mt-1.5 text-xs text-[#696a6d]">{selectedWord.example_cn}</p>
                  )}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => speak(selectedWord.word)}
                  className="glass-btn-dark inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-white"
                >
                  <Volume2 className="h-3.5 w-3.5" /> 播放发音
                </button>
                <button
                  type="button"
                  onClick={handleAiCard}
                  className="glass-pill-blue inline-flex h-10 items-center justify-center gap-1 rounded-full px-3.5 text-xs font-medium text-[#1759a8]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> 速记卡
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDetailOpen(false);
                    setMemoryPanelTab("context");
                    setMemoryPanelOpen(true);
                  }}
                  className="glass-pill inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#101113]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#0066d6]" />
                  语境实战
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#696a6d]">收藏到自建词库</span>
                <GlassCollectionPicker
                  collections={personalVocabs}
                  onSelect={(vocabId) => handleCollectToPersonal(vocabId)}
                  onCreateAndSelect={(name) => handleCreateAndCollect(name)}
                  label="选择或新建词库"
                  variant="blue"
                  align="right"
                />
              </div>

              {aiCard && (
                <div className="mt-4 rounded-2xl border border-[#3c8bf4]/30 bg-[#f2f8fb] p-4 text-xs leading-relaxed text-[#1d1d1f]">
                  <p className="font-semibold text-[#3079d7]">✦ AI 速记卡 · {aiCard.word}</p>
                  <p className="mt-1">{aiCard.summary}</p>
                  <p className="mt-1.5 text-[#3f3f46]">记忆法：{aiCard.mnemonic}</p>
                </div>
              )}

              <div className="mt-5 border-t border-[#ededee] pt-4">
                <p className="text-[11px] font-medium text-[#696a6d]">标记掌握度</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(["unlearned", "learning", "mastered"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setWordStatus(selectedWord.id, st)}
                      className={`inline-flex h-9 items-center justify-center gap-1 rounded-xl text-xs font-medium ${
                        selectedWord.status === st
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-[#f4f4f5] text-[#52525b]"
                      }`}
                    >
                      {st === "mastered" && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {STATUS_LABELS[st].text}
                    </button>
                  ))}
                </div>
              </div>

              {selectedWord.mnemonic ? (
                <div className="mt-4 border-t border-[#ededee] pt-4">
                  <p className="text-[11px] font-medium text-[#bd541d]">词根 / 记忆口诀</p>
                  <p className="mt-1.5 rounded-xl bg-[#fcf7f1] px-3 py-2 text-xs leading-relaxed text-[#3f3f46]">
                    {selectedWord.mnemonic}
                  </p>
                </div>
              ) : null}

              {selectedWord.collocations?.length ? (
                <div className="mt-4 border-t border-[#ededee] pt-4">
                  <p className="text-[11px] font-medium text-[#696a6d]">高频搭配</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#3f3f46]">
                    {selectedWord.collocations.slice(0, 4).map((c: any, i: number) => (
                      <li key={i}>
                        <strong>{c.phrase}</strong>：{c.meaning}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {aiText && (
                <div className="mt-4 rounded-2xl border border-[#e47a36]/25 bg-[#fcf7f1] p-4 text-xs leading-relaxed text-[#1d1d1f]">
                  <RichMarkdown content={aiText} />
                </div>
              )}

              <button
                type="button"
                onClick={handleAiCard}
                className="mt-4 block w-full text-center text-xs font-medium text-[#0066d6] hover:underline"
              >
                展开全能速记卡（词根词缀 · 语境实战 · 词典例句） →
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Full AI Quick-Card & Memory Slide-over Panel (with Prev/Next across page) */}
      <WordAiMemoryPanel
        open={memoryPanelOpen && Boolean(selectedWord)}
        word={
          selectedWord
            ? ({
                ...selectedWord,
                source: "public",
                vocabulary_id: vocabId,
                vocabulary_name: book?.name,
              } as QuickCardWord)
            : null
        }
        initialTab={memoryPanelTab}
        wordsList={words.map((w) => ({
          ...w,
          source: "public" as const,
          vocabulary_id: vocabId,
          vocabulary_name: book?.name,
        }))}
        currentIndex={selectedWord ? words.findIndex((w) => w.id === selectedWord.id) : -1}
        onSelectWord={(w) => {
          if (typeof w.id === "number") setSelectedId(w.id);
        }}
        onClose={() => setMemoryPanelOpen(false)}
        personalVocabs={personalVocabs}
        onSaveToPersonal={(vid) => handleCollectToPersonal(vid)}
        onCreateAndSavePersonal={(name) => handleCreateAndCollect(name)}
        onToggleNewWord={(w) => {
          const found = words.find((item) => item.id === w.id);
          if (found) toggleNewWord(found);
        }}
        onUpdateStatus={(w, st) => {
          if (typeof w.id === "number") setWordStatus(w.id, st);
        }}
      />

      {/* Interactive Handwriting & Copy Practice Modal */}
      <HandwritingModal
        open={handwritingOpen && Boolean(selectedWord)}
        word={selectedWord?.word || ""}
        phonetic={selectedWord?.phonetic}
        meaning={selectedWord?.meaning}
        onClose={() => setHandwritingOpen(false)}
      />

      {/* Floating Walkman Player (Words + Neural Example Sentences + MediaSession) */}
      <AudioWalkmanPlayer
        open={walkmanOpen}
        title={`${book?.name || "词库"} · 第 ${page} 页`}
        words={words}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}

export default function VocabularyDetailPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">词库加载中…</div>}>
      <VocabularyDetailInner />
    </Suspense>
  );
}
