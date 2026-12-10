"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bookmark,
  Clock,
  FolderHeart,
  Headphones,
  Layers,
  RefreshCw,
  Sparkles,
  TextCursorInput,
} from "lucide-react";
import { flashcardsApi, personalVocabApi, vocabApi } from "@/lib/api-client";
import { GlassSelect } from "@/components/GlassSelect";
import {
  FlashcardItem,
  FsrsUserSettings,
  QueueSummary,
  RecallMode,
  SwipeFlashcardDeck,
} from "@/components/SwipeFlashcardDeck";
import { useToast } from "@/components/ToastProvider";

type SourceType = "due" | "public" | "new_words" | "wrong_words" | "personal";

const DEFAULT_SETTINGS: FsrsUserSettings = {
  request_retention: 0.9,
  daily_new_limit: 20,
  daily_review_limit: 120,
  rating_mode: "simple",
  card_theme: "glass",
  enable_haptics: true,
  auto_play_audio: false,
};

const SOURCE_TABS: { id: SourceType; label: string; icon: React.ComponentType<any> }[] = [
  { id: "due", label: "智能到期", icon: Clock },
  { id: "public", label: "公共词库", icon: BookOpen },
  { id: "new_words", label: "生词本", icon: Bookmark },
  { id: "wrong_words", label: "错词本", icon: AlertTriangle },
  { id: "personal", label: "自建词库", icon: FolderHeart },
];

const MODE_TABS: { id: RecallMode; label: string; short: string }[] = [
  { id: "en2zh", label: "英译中", short: "英→中" },
  { id: "zh2en", label: "中译英", short: "中→英" },
  { id: "audio", label: "听音辨词", short: "听音" },
  { id: "cloze", label: "例句填空", short: "填空" },
];

const LAST_STATE_KEY = "haohao_flashcards_last_selection_v1";

function FlashcardsWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [source, setSource] = useState<SourceType>(() => {
    const q = searchParams.get("source") as SourceType | null;
    if (q && ["due", "public", "new_words", "wrong_words", "personal"].includes(q)) return q;
    return "due";
  });
  const [vocabId, setVocabId] = useState<string>(() => searchParams.get("vocab") || "cet4-core");
  const [personalVocabId, setPersonalVocabId] = useState<string>(
    () => (searchParams.get("source") === "personal" ? searchParams.get("vocab") || "" : "")
  );
  const [mode, setMode] = useState<RecallMode>(() => {
    const m = searchParams.get("mode") as RecallMode | null;
    if (m && ["en2zh", "zh2en", "audio", "cloze"].includes(m)) return m;
    return "en2zh";
  });

  const [books, setBooks] = useState<any[]>([]);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [items, setItems] = useState<FlashcardItem[]>([]);
  const [summary, setSummary] = useState<QueueSummary | null>(null);
  const [settings, setSettings] = useState<FsrsUserSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [hydratedSelection, setHydratedSelection] = useState(false);

  // Restore last selection if URL has no explicit params (breakpoint resume!)
  useEffect(() => {
    if (
      !searchParams.get("source") &&
      !searchParams.get("vocab") &&
      !searchParams.get("mode") &&
      typeof window !== "undefined"
    ) {
      try {
        const raw = localStorage.getItem(LAST_STATE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.source) setSource(parsed.source);
          if (parsed.vocabId) setVocabId(parsed.vocabId);
          if (parsed.personalVocabId) setPersonalVocabId(parsed.personalVocabId);
          if (parsed.mode) setMode(parsed.mode);
        }
      } catch {}
    }
    setHydratedSelection(true);
  }, [searchParams]);

  // Persist selection locally
  useEffect(() => {
    if (!hydratedSelection || typeof window === "undefined") return;
    try {
      localStorage.setItem(
        LAST_STATE_KEY,
        JSON.stringify({ source, vocabId, personalVocabId, mode })
      );
    } catch {}
  }, [source, vocabId, personalVocabId, mode, hydratedSelection]);

  // Load books & personal vocabularies once
  useEffect(() => {
    Promise.all([
      vocabApi.getVocabularies().catch(() => ({ data: [] })),
      personalVocabApi.list().catch(() => ({ data: [] })),
    ]).then(([bRes, pRes]) => {
      const bList = bRes.data || [];
      const pList = pRes.data || [];
      setBooks(bList);
      setPersonalVocabs(pList);
      if (!personalVocabId && pList.length > 0) {
        setPersonalVocabId(pList[0].id);
      }
    });
  }, []);

  const loadQueue = useCallback(async () => {
    if (!hydratedSelection) return;
    setLoading(true);
    try {
      const targetVocab =
        source === "personal" ? personalVocabId || undefined : source === "public" ? vocabId : vocabId;
      const res = await flashcardsApi.getQueue({
        source,
        vocab: targetVocab,
        mode,
        limit: 25,
      });
      const data = res.data;
      setItems(data.items || []);
      setSummary(data.summary || null);
      if (data.settings) setSettings(data.settings);
    } catch (err: any) {
      toast.error(err?.message || "加载闪卡队列失败");
    } finally {
      setLoading(false);
    }
  }, [hydratedSelection, source, vocabId, personalVocabId, mode, toast]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleSettingsChange = useCallback(
    async (patch: Partial<FsrsUserSettings>) => {
      const prev = settings;
      const optimistic = { ...settings, ...patch };
      setSettings(optimistic);
      try {
        const res = await flashcardsApi.saveSettings(patch);
        if (res.data) setSettings(res.data);
        // Reload queue if scheduling-affecting params changed
        if (
          patch.request_retention !== undefined ||
          patch.daily_new_limit !== undefined ||
          patch.daily_review_limit !== undefined
        ) {
          await loadQueue();
        }
      } catch {
        setSettings(prev);
        toast.error("保存 FSRS 设置失败");
      }
    },
    [settings, loadQueue, toast]
  );

  const handleSourceChange = (next: SourceType) => {
    setSource(next);
    const sp = new URLSearchParams();
    sp.set("source", next);
    if (next === "public") sp.set("vocab", vocabId);
    if (next === "personal" && personalVocabId) sp.set("vocab", personalVocabId);
    sp.set("mode", mode);
    router.replace(`/flashcards?${sp.toString()}`, { scroll: false });
  };

  const handleModeChange = (next: RecallMode) => {
    setMode(next);
    const sp = new URLSearchParams();
    sp.set("source", source);
    if (source === "public") sp.set("vocab", vocabId);
    if (source === "personal" && personalVocabId) sp.set("vocab", personalVocabId);
    sp.set("mode", next);
    router.replace(`/flashcards?${sp.toString()}`, { scroll: false });
  };

  return (
    <main className="mx-auto w-full max-w-5xl overflow-x-clip px-4 pb-20 pt-5 sm:px-6 lg:px-8">
      {/* Compact Header & Controls */}
      <section className="glass-panel rounded-[28px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#101113] sm:text-xl">
              <Layers className="h-5 w-5 text-[#0066d6]" /> 智能记忆闪卡
            </h1>
            <p className="mt-0.5 text-xs text-[#6e6e73]">
              滑动或按键自测 · 接入真实 FSRS 间隔重复调度 · 不同回忆方向独立记录记忆曲线
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {summary && (
              <div className="glass-subcard flex items-center gap-3 rounded-full px-3.5 py-1.5 text-[11px]">
                <span className="text-[#52525b]">
                  到期 <strong className="font-mono text-[#0066d6]">{summary.due_total}</strong>
                </span>
                <span className="text-black/15">|</span>
                <span className="text-[#52525b]">
                  今日复习{" "}
                  <strong className="font-mono text-[#101113]">{summary.reviewed_today_done}</strong>
                </span>
                <span className="text-black/15">|</span>
                <span className="text-[#52525b]">
                  今日新词{" "}
                  <strong className="font-mono text-emerald-700">
                    {summary.new_today_done}/{summary.new_today_limit}
                  </strong>
                </span>
              </div>
            )}
            <Link
              href="/statistics"
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46] hover:text-[#101113]"
            >
              <BarChart3 className="h-3.5 w-3.5" /> 记忆曲线
            </Link>
          </div>
        </div>

        {/* Source & Direction Switchers */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5">
          {/* Source Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SOURCE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = source === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSourceChange(tab.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
                    active
                      ? "glass-btn-dark text-white"
                      : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08] hover:text-[#101113]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}

            {source === "public" && books.length > 0 && (
              <GlassSelect
                ariaLabel="选择公共词库"
                value={vocabId}
                onChange={(v) => setVocabId(v)}
                options={books.map((b) => ({
                  value: b.id,
                  label: b.name,
                  badge: `${Number(b.total_words).toLocaleString()} 词`,
                }))}
                menuWidth={260}
              />
            )}

            {source === "personal" && personalVocabs.length > 0 && (
              <GlassSelect
                ariaLabel="选择自建词库"
                value={personalVocabId}
                onChange={(v) => setPersonalVocabId(v)}
                options={personalVocabs.map((pv) => ({
                  value: pv.id,
                  label: pv.name,
                  badge: `${pv.word_count ?? 0} 词`,
                }))}
                menuWidth={240}
              />
            )}
          </div>

          {/* Recall Direction Segmented Control */}
          <div className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.045] p-1">
            {MODE_TABS.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeChange(m.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-white text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.09)]"
                      : "text-[#52525b] hover:text-[#101113]"
                  }`}
                >
                  <span className="hidden sm:inline">{m.label}</span>
                  <span className="sm:hidden">{m.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Swipe Card Stack */}
      <section className="mt-7">
        <SwipeFlashcardDeck
          items={items}
          summary={summary}
          settings={settings}
          mode={mode}
          loading={loading}
          emptyTitle={
            source === "new_words"
              ? "生词本暂无待复习卡片"
              : source === "wrong_words"
              ? "错词本暂无待巩固卡片"
              : source === "personal"
              ? "所选自建词库暂无单词"
              : "当前到期队列已全部完成"
          }
          emptyDescription={
            source === "new_words"
              ? "可在查词、词库或闪卡中将重点词加入生词本，即可在此用 FSRS 间隔重复记忆。"
              : source === "wrong_words"
              ? "练习中答错的词会自动收录到错词本，随时可来专项刷卡。"
              : source === "personal"
              ? "前往「我的词库」导入或添加单词后，即可开启专属闪卡。"
              : "今日到期与新词配额已清空，可切换到任意公共词库继续学习，或明日按 FSRS 提醒复习。"
          }
          onSettingsChange={handleSettingsChange}
          onReloadQueue={loadQueue}
          onReviewed={({ card }) => {
            setSummary((prev) =>
              prev
                ? {
                    ...prev,
                    reviewed_today_done: prev.reviewed_today_done + 1,
                    new_today_done: prev.new_today_done + (card.is_new ? 1 : 0),
                    due_total: card.is_due ? Math.max(0, prev.due_total - 1) : prev.due_total,
                  }
                : prev
            );
          }}
          onUndone={(card) => {
            setSummary((prev) =>
              prev
                ? {
                    ...prev,
                    reviewed_today_done: Math.max(0, prev.reviewed_today_done - 1),
                    new_today_done: Math.max(0, prev.new_today_done - (card.is_new ? 1 : 0)),
                    due_total: card.is_due ? prev.due_total + 1 : prev.due_total,
                  }
                : prev
            );
          }}
        />
      </section>
    </main>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-sm text-[#6e6e73]">正在准备 FSRS 智能闪卡…</div>
      }
    >
      <FlashcardsWorkspaceInner />
    </Suspense>
  );
}
