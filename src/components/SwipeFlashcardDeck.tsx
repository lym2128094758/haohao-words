"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  Eye,
  Headphones,
  HelpCircle,
  Keyboard,
  Lightbulb,
  Moon,
  MoreHorizontal,
  PenTool,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Undo2,
  Vibrate,
  Volume2,
  X,
} from "lucide-react";
import { flashcardsApi, personalVocabApi, studyToolsApi } from "@/lib/api-client";
import { formatWordMeaning } from "@/lib/format";
import { preloadWordAudio, speakWord } from "@/lib/speech";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";
import { useToast } from "./ToastProvider";
import { QuickCardWord, WordAiMemoryPanel } from "./WordAiMemoryPanel";
import { HandwritingModal } from "./HandwritingModal";

export type RecallMode = "en2zh" | "zh2en" | "audio" | "cloze";
export type FsrsRatingName = "Again" | "Hard" | "Good" | "Easy";

export interface FlashcardIntervalPreview {
  due_at: string;
  scheduled_days: number;
  label: string;
}

export interface FlashcardHintItem {
  level: number;
  title: string;
  content: string;
}

export interface FlashcardItem {
  card_id: string;
  source_kind: "public" | "personal";
  word_id: number | null;
  personal_word_id: string | null;
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  example_cn: string;
  mnemonic: string;
  vocabulary_id: string;
  vocabulary_name: string;
  mode: RecallMode;
  queue_bucket: "relearning" | "due" | "new" | "review_extra";
  is_new: boolean;
  is_due: boolean;
  word_status: "unlearned" | "learning" | "mastered";
  in_new_words: boolean;
  cloze_sentence: string | null;
  hints: FlashcardHintItem[];
  fsrs_state: {
    due: string;
    stability: number;
    difficulty: number;
    scheduled_days: number;
    learning_steps: number;
    reps: number;
    lapses: number;
    state: number;
    last_review?: string | null;
  } | null;
  fsrs_state_label: string;
  retrievability: number | null;
  intervals: Record<FsrsRatingName, FlashcardIntervalPreview>;
}

export interface FsrsUserSettings {
  request_retention: number;
  daily_new_limit: number;
  daily_review_limit: number;
  rating_mode: "simple" | "pro";
  card_theme: "glass" | "dark";
  enable_haptics: boolean;
  auto_play_audio: boolean;
}

export interface QueueSummary {
  due_total: number;
  relearning_total: number;
  new_today_done: number;
  new_today_limit: number;
  reviewed_today_done: number;
  reviewed_today_limit: number;
  remaining_new_quota: number;
  algorithm_version: string;
  request_retention: number;
}

interface UndoEntry {
  card: FlashcardItem;
  logId: string;
  rating: FsrsRatingName;
  hintLevel: number;
  wasFlipped: boolean;
}

type SwipePhase = "idle" | "dragging" | "returning" | "committing" | "exiting";

export interface SwipeFlashcardDeckProps {
  items: FlashcardItem[];
  summary?: QueueSummary | null;
  settings: FsrsUserSettings;
  mode: RecallMode;
  loading?: boolean;
  compact?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onSettingsChange: (patch: Partial<FsrsUserSettings>) => Promise<void> | void;
  onReloadQueue: () => Promise<void> | void;
  onWordStatusUpdated?: (wordId: number, status: "unlearned" | "learning" | "mastered") => void;
  onReviewed?: (info: {
    card: FlashcardItem;
    rating: FsrsRatingName;
    intervalLabel: string;
  }) => void;
  onUndone?: (card: FlashcardItem) => void;
}

const MODE_LABELS: Record<RecallMode, { label: string; frontHint: string }> = {
  en2zh: { label: "英译中", frontHint: "看英文回忆中文释义 · 点击卡片翻面" },
  zh2en: { label: "中译英", frontHint: "看中文回忆英文表达 · 点击卡片翻面" },
  audio: { label: "听音辨词", frontHint: "听发音回忆拼写与释义 · 点击卡片翻面" },
  cloze: { label: "例句填空", frontHint: "结合语境回忆空缺词 · 点击卡片翻面" },
};

const BUCKET_BADGE: Record<string, { text: string; lightCls: string; darkCls: string }> = {
  relearning: {
    text: "遗忘重学",
    lightCls: "bg-orange-500/12 text-orange-700 border-orange-500/20",
    darkCls: "bg-orange-500/20 text-orange-300 border-orange-400/25",
  },
  due: {
    text: "今日到期",
    lightCls: "bg-blue-500/12 text-blue-700 border-blue-500/20",
    darkCls: "bg-blue-500/20 text-blue-300 border-blue-400/25",
  },
  new: {
    text: "新卡片",
    lightCls: "bg-emerald-500/12 text-emerald-700 border-emerald-500/20",
    darkCls: "bg-emerald-500/20 text-emerald-300 border-emerald-400/25",
  },
  review_extra: {
    text: "提前巩固",
    lightCls: "bg-purple-500/12 text-purple-700 border-purple-500/20",
    darkCls: "bg-purple-500/20 text-purple-300 border-purple-400/25",
  },
};

function createReviewEventId(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `rev_${Date.now()}_${hex}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function SwipeFlashcardDeck({
  items,
  summary,
  settings,
  mode,
  loading = false,
  compact = false,
  emptyTitle = "当前队列已全部完成",
  emptyDescription = "今日到期复习与本组新词已清空，可切换其他词库、方向或继续加载新一组卡片。",
  onSettingsChange,
  onReloadQueue,
  onWordStatusUpdated,
  onReviewed,
  onUndone,
}: SwipeFlashcardDeckProps) {
  const toast = useToast();

  // Queue state managed locally so reviewed cards exit smoothly and Undo restores exact order
  const [queue, setQueue] = useState<FlashcardItem[]>(items);
  const [totalInitial, setTotalInitial] = useState<number>(items.length);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [sessionStats, setSessionStats] = useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
    independent: 0,
    hintAssisted: 0,
  });

  // Active card interaction state
  const [isFlipped, setIsFlipped] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [phase, setPhase] = useState<SwipePhase>("idle");
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);
  const [submitError, setSubmitError] = useState<{
    message: string;
    rating: FsrsRatingName;
    eventId: string;
  } | null>(null);
  const [undoing, setUndoing] = useState(false);

  // Popovers & auxiliary modals (reusing existing WordAiMemoryPanel & HandwritingModal!)
  const [menuOpen, setMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false);
  const [memoryInitialTab, setMemoryInitialTab] = useState<"basic_memory" | "etymology">(
    "basic_memory"
  );
  const [handwritingOpen, setHandwritingOpen] = useState(false);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Refs for gesture physics & timing
  const cardSurfaceRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const cardShownAtRef = useRef<number>(Date.now());
  const pendingEventIdRef = useRef<string | null>(null);
  const commitLockRef = useRef<boolean>(false);

  const gestureRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    lock: "none" | "horizontal" | "vertical";
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    lock: "none",
    moved: false,
  });

  // Sync queue when parent passes fresh items
  const itemsSignature = useMemo(
    () => `${mode}::${items.map((i) => i.card_id).join(",")}`,
    [items, mode]
  );

  useEffect(() => {
    setQueue(items);
    setTotalInitial(items.length);
    setCompletedCount(0);
    setUndoStack([]);
    setSessionStats({
      again: 0,
      hard: 0,
      good: 0,
      easy: 0,
      independent: 0,
      hintAssisted: 0,
    });
    setIsFlipped(false);
    setHintLevel(0);
    setPhase("idle");
    setDragOffset({ x: 0, y: 0 });
    setExitDirection(null);
    setSubmitError(null);
    commitLockRef.current = false;
    pendingEventIdRef.current = null;
    cardShownAtRef.current = Date.now();
  }, [itemsSignature, items]);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  // Load personal vocabularies lazily when quick-card panel opens
  useEffect(() => {
    if (!memoryPanelOpen || personalVocabs.length > 0) return;
    personalVocabApi
      .list()
      .then((res) => setPersonalVocabs(res.data || []))
      .catch(() => {});
  }, [memoryPanelOpen, personalVocabs.length]);

  // Close More popover on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [menuOpen]);

  const activeCard = queue[0] || null;
  const nextCard1 = queue[1] || null;
  const nextCard2 = queue[2] || null;

  // Reset response timer, preload next card audio (word + example), & auto-play audio in audio mode
  useEffect(() => {
    if (!activeCard) return;
    cardShownAtRef.current = Date.now();
    pendingEventIdRef.current = null;
    if (nextCard1?.word) preloadWordAudio(nextCard1.word);
    if (nextCard1?.example) preloadWordAudio(nextCard1.example);
    if (mode === "audio") {
      speakWord(activeCard.word);
    }
  }, [activeCard?.card_id, mode, nextCard1?.word, nextCard1?.example]);

  // Auto-play audio on flip if setting enabled
  useEffect(() => {
    if (isFlipped && activeCard && settings.auto_play_audio) {
      speakWord(activeCard.word);
    }
  }, [isFlipped, activeCard?.card_id, settings.auto_play_audio]);

  const triggerHaptic = useCallback(
    (pattern: number | number[]) => {
      if (!settings.enable_haptics) return;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(pattern);
        } catch {}
      }
    },
    [settings.enable_haptics]
  );

  const handleFlip = useCallback(() => {
    if (!activeCard || phase !== "idle") return;
    setIsFlipped((f) => !f);
    triggerHaptic(8);
  }, [activeCard, phase, triggerHaptic]);

  const handleSpeak = useCallback(() => {
    if (!activeCard) return;
    speakWord(activeCard.word);
  }, [activeCard]);

  const handleRevealHint = useCallback(() => {
    if (!activeCard || isFlipped) return;
    const maxLevel = activeCard.hints?.length || 0;
    if (maxLevel === 0) return;
    setHintLevel((lvl) => {
      if (lvl >= maxLevel) return lvl;
      return lvl + 1;
    });
  }, [activeCard, isFlipped]);

  const handleToggleNewWord = useCallback(async () => {
    if (!activeCard || !activeCard.word_id) return;
    const action = activeCard.in_new_words ? "remove" : "add";
    try {
      await studyToolsApi.toggleNewWord(activeCard.word_id, action);
      const nextFlag = action === "add";
      setQueue((prev) =>
        prev.map((c) => (c.card_id === activeCard.card_id ? { ...c, in_new_words: nextFlag } : c))
      );
      toast.success(nextFlag ? `已加入生词本：${activeCard.word}` : `已移出生词本：${activeCard.word}`);
    } catch {
      toast.error("操作生词本失败");
    }
  }, [activeCard, toast]);

  const commitRating = useCallback(
    async (
      rating: FsrsRatingName,
      direction?: "left" | "right",
      retryEventId?: string
    ) => {
      if (!activeCard) return;
      if (commitLockRef.current && !retryEventId) return;

      commitLockRef.current = true;
      setSubmitError(null);
      setPhase("committing");

      const dir: "left" | "right" =
        direction || (rating === "Again" || rating === "Hard" ? "left" : "right");
      const eventId = retryEventId || pendingEventIdRef.current || createReviewEventId();
      pendingEventIdRef.current = eventId;
      const responseMs = Math.max(0, Date.now() - cardShownAtRef.current);
      const snapshotCard = activeCard;
      const snapshotHint = hintLevel;
      const snapshotFlipped = isFlipped;

      triggerHaptic(rating === "Again" ? [14, 24, 14] : 12);

      // Kick off smooth exit animation concurrently with persistence
      setExitDirection(dir);
      setPhase("exiting");

      const animDelay = reducedMotion ? 0 : 210;
      const animPromise = new Promise<void>((resolve) => setTimeout(resolve, animDelay));

      try {
        const [res] = await Promise.all([
          flashcardsApi.submitReview({
            review_event_id: eventId,
            card_id: snapshotCard.card_id,
            word_id: snapshotCard.word_id,
            personal_word_id: snapshotCard.personal_word_id,
            word: snapshotCard.word,
            vocabulary_id: snapshotCard.vocabulary_id,
            mode,
            rating,
            hint_level: snapshotHint,
            response_ms: responseMs,
          }),
          animPromise,
        ]);

        const data = res.data;
        setUndoStack((prev) => [
          ...prev.slice(-29),
          {
            card: snapshotCard,
            logId: data.log_id,
            rating,
            hintLevel: snapshotHint,
            wasFlipped: snapshotFlipped,
          },
        ]);

        setSessionStats((prev) => ({
          again: prev.again + (rating === "Again" ? 1 : 0),
          hard: prev.hard + (rating === "Hard" ? 1 : 0),
          good: prev.good + (rating === "Good" ? 1 : 0),
          easy: prev.easy + (rating === "Easy" ? 1 : 0),
          independent: prev.independent + (snapshotHint === 0 ? 1 : 0),
          hintAssisted: prev.hintAssisted + (snapshotHint > 0 ? 1 : 0),
        }));

        recordLocalStudyIncrement("word", 1);
        setCompletedCount((c) => c + 1);
        setQueue((prev) => prev.slice(1));
        setIsFlipped(false);
        setHintLevel(0);
        setDragOffset({ x: 0, y: 0 });
        setExitDirection(null);
        setPhase("idle");
        pendingEventIdRef.current = null;
        commitLockRef.current = false;

        if (snapshotCard.word_id && data.word_status) {
          onWordStatusUpdated?.(snapshotCard.word_id, data.word_status);
        }
        onReviewed?.({
          card: snapshotCard,
          rating,
          intervalLabel: data.interval_label || "",
        });
      } catch (err: any) {
        // Network / server failure: cleanly return card to center with retry option, zero data loss!
        await animPromise;
        setExitDirection(null);
        setDragOffset({ x: 0, y: 0 });
        setPhase("idle");
        commitLockRef.current = false;
        const msg = err?.message || "评分提交失败，请检查网络后重试";
        setSubmitError({ message: msg, rating, eventId });
        toast.error(msg);
      }
    },
    [
      activeCard,
      hintLevel,
      isFlipped,
      mode,
      onReviewed,
      onWordStatusUpdated,
      reducedMotion,
      toast,
      triggerHaptic,
    ]
  );

  const handleUndo = useCallback(async () => {
    if (undoStack.length === 0 || undoing || commitLockRef.current) return;
    const last = undoStack[undoStack.length - 1];
    setUndoing(true);
    try {
      const res = await flashcardsApi.undoReview(last.logId);
      const data = res.data;
      const restoredCard: FlashcardItem = {
        ...last.card,
        fsrs_state: data.restored_state ?? null,
        fsrs_state_label: data.restored_state_label || "新卡片",
        retrievability: data.restored_retrievability ?? null,
        intervals: data.restored_intervals || last.card.intervals,
      };
      setUndoStack((prev) => prev.slice(0, -1));
      setCompletedCount((c) => Math.max(0, c - 1));
      setSessionStats((prev) => ({
        again: Math.max(0, prev.again - (last.rating === "Again" ? 1 : 0)),
        hard: Math.max(0, prev.hard - (last.rating === "Hard" ? 1 : 0)),
        good: Math.max(0, prev.good - (last.rating === "Good" ? 1 : 0)),
        easy: Math.max(0, prev.easy - (last.rating === "Easy" ? 1 : 0)),
        independent: Math.max(0, prev.independent - (last.hintLevel === 0 ? 1 : 0)),
        hintAssisted: Math.max(0, prev.hintAssisted - (last.hintLevel > 0 ? 1 : 0)),
      }));
      setQueue((prev) => [restoredCard, ...prev]);
      setIsFlipped(false);
      setHintLevel(last.hintLevel);
      setDragOffset({ x: 0, y: 0 });
      setExitDirection(null);
      setPhase("idle");
      setSubmitError(null);
      triggerHaptic(10);
      onUndone?.(restoredCard);
      toast.info(`已撤销「${restoredCard.word}」的评分并恢复状态`);
    } catch (err: any) {
      toast.error(err?.message || "撤销失败");
    } finally {
      setUndoing(false);
    }
  }, [undoStack, undoing, toast, triggerHaptic, onUndone]);

  // Pointer gesture handlers (strict state machine, multi-touch safe, vertical scroll lock)
  const resetGestureToIdle = useCallback(() => {
    gestureRef.current.pointerId = null;
    gestureRef.current.lock = "none";
    gestureRef.current.moved = false;
    setDragOffset({ x: 0, y: 0 });
    setPhase("returning");
    window.setTimeout(
      () => {
        setPhase((curr) => (curr === "returning" ? "idle" : curr));
      },
      reducedMotion ? 0 : 230
    );
  }, [reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeCard || phase !== "idle" || commitLockRef.current) return;
    if (!e.isPrimary) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    // Ignore drags started on inner buttons / controls / links
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest("[data-no-drag='true']")) return;

    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      lock: "none",
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.pointerId === null || e.pointerId !== g.pointerId) return;
    if (commitLockRef.current) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (g.lock === "none") {
      if (absX < 8 && absY < 8) return;
      if (absY > absX * 1.15) {
        // Vertical scroll intent -> abort horizontal swipe so page scrolls cleanly
        g.lock = "vertical";
        g.pointerId = null;
        return;
      }
      g.lock = "horizontal";
      g.moved = true;
      setPhase("dragging");
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }

    if (g.lock === "horizontal") {
      const nowT = performance.now();
      const dt = Math.max(1, nowT - g.lastTime);
      const instVelocity = ((e.clientX - g.lastX) / dt) * 1000;
      g.velocityX = g.velocityX * 0.4 + instVelocity * 0.6;
      g.lastX = e.clientX;
      g.lastTime = nowT;
      setDragOffset({ x: dx, y: dy * 0.14 });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.pointerId === null || e.pointerId !== g.pointerId) return;

    const dx = e.clientX - g.startX;
    const wasMoved = g.moved;
    const velocityX = g.velocityX;
    g.pointerId = null;
    g.lock = "none";
    g.moved = false;

    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (!wasMoved) {
      // Pure tap -> Flip card (never submits a rating!)
      handleFlip();
      return;
    }

    const cardWidth = cardSurfaceRef.current?.offsetWidth || 360;
    const distThreshold = cardWidth * 0.3;
    const passesDistance = Math.abs(dx) >= distThreshold;
    const passesFlick = Math.abs(velocityX) >= 800 && Math.abs(dx) >= 48;

    if (passesDistance || passesFlick) {
      const isRight = dx > 0;
      commitRating(isRight ? "Good" : "Again", isRight ? "right" : "left");
    } else {
      resetGestureToIdle();
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (g.pointerId === null || e.pointerId !== g.pointerId) return;
    resetGestureToIdle();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (memoryPanelOpen || handwritingOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === " ") {
        e.preventDefault();
        handleFlip();
      } else if (e.key === "ArrowLeft" || e.key === "1") {
        e.preventDefault();
        commitRating("Again", "left");
      } else if (e.key === "2") {
        e.preventDefault();
        commitRating("Hard", "left");
      } else if (e.key === "ArrowRight" || e.key === "3") {
        e.preventDefault();
        commitRating("Good", "right");
      } else if (e.key === "4") {
        e.preventDefault();
        commitRating("Easy", "right");
      } else if (e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === "a" || e.key.toLowerCase() === "p") {
        e.preventDefault();
        handleSpeak();
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        handleRevealHint();
      } else if (e.key === "Enter" && activeCard) {
        e.preventDefault();
        setMemoryPanelOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeCard,
    commitRating,
    handwritingOpen,
    handleFlip,
    handleRevealHint,
    handleSpeak,
    handleUndo,
    memoryPanelOpen,
  ]);

  // Real-time visual intent ratios for card tilt, stack reveal & bottom orange/green highlights
  const cardWidthEst = cardSurfaceRef.current?.offsetWidth || 400;
  const swipeRatio =
    phase === "dragging"
      ? clamp(Math.abs(dragOffset.x) / (cardWidthEst * 0.3), 0, 1)
      : phase === "exiting"
      ? 1
      : 0;
  const swipeDir: "left" | "right" | null =
    phase === "exiting"
      ? exitDirection
      : phase === "dragging" && Math.abs(dragOffset.x) > 10
      ? dragOffset.x > 0
        ? "right"
        : "left"
      : null;

  const isDark = settings.card_theme === "dark";
  const currentStep = Math.min(totalInitial, completedCount + (activeCard ? 1 : 0));

  // Compute active card CSS transform
  let activeCardTransform = "translate3d(0px, 0px, 0px) rotate(0deg)";
  let activeCardOpacity = 1;
  let activeCardTransition = "none";

  if (phase === "dragging") {
    const rot = clamp((dragOffset.x / cardWidthEst) * 18, -15, 15);
    activeCardTransform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0px) rotate(${rot}deg)`;
    activeCardTransition = "none";
  } else if (phase === "returning") {
    activeCardTransform = "translate3d(0px, 0px, 0px) rotate(0deg)";
    activeCardTransition = reducedMotion
      ? "none"
      : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
  } else if (phase === "exiting") {
    const dirMult = exitDirection === "right" ? 1 : -1;
    activeCardTransform = `translate3d(${dirMult * 125}%, ${dragOffset.y}px, 0px) rotate(${dirMult * 17}deg)`;
    activeCardOpacity = 0;
    activeCardTransition = reducedMotion
      ? "none"
      : "transform 220ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease-out";
  }

  // Stacked background cards scale up dynamically as front card moves away
  const next1Scale = 0.96 + swipeRatio * 0.04;
  const next1Y = 12 - swipeRatio * 12;
  const next2Scale = 0.92 + swipeRatio * 0.04;
  const next2Y = 24 - swipeRatio * 12;

  const quickCardWord: QuickCardWord | null = activeCard
    ? {
        id: activeCard.word_id ?? activeCard.personal_word_id ?? undefined,
        word: activeCard.word,
        phonetic: activeCard.phonetic,
        pos: activeCard.pos,
        meaning: activeCard.meaning,
        example: activeCard.example,
        example_cn: activeCard.example_cn,
        vocabulary_id: activeCard.vocabulary_id,
        vocabulary_name: activeCard.vocabulary_name,
        source: activeCard.source_kind,
        status: activeCard.word_status,
        in_new_words: activeCard.in_new_words,
      }
    : null;

  // Render helper for card front content (strictly zero answer leakage!)
  const renderFrontContent = (card: FlashcardItem, isPreview: boolean) => {
    const bucketMeta = BUCKET_BADGE[card.queue_bucket] || BUCKET_BADGE.new;
    const textPrimary = isDark ? "text-white" : "text-[#101113]";
    const textMuted = isDark ? "text-zinc-400" : "text-[#6e6e73]";

    return (
      <div className="flex h-full flex-col justify-between p-6 sm:p-8">
        {/* Top subtle metadata bar */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-medium ${
                isDark ? bucketMeta.darkCls : bucketMeta.lightCls
              }`}
            >
              {bucketMeta.text}
            </span>
            <span
              className={`max-w-[160px] truncate rounded-full px-2.5 py-0.5 ${
                isDark ? "bg-white/[0.08] text-zinc-300" : "bg-black/[0.045] text-[#52525b]"
              }`}
            >
              {card.vocabulary_name}
            </span>
          </div>

          {!isPreview && (
            <div className="flex items-center gap-1.5">
              {card.retrievability !== null && (
                <span
                  title="FSRS 算法当前记忆提取率估算"
                  className={`hidden rounded-full px-2 py-0.5 font-mono text-[10px] sm:inline-block ${
                    isDark ? "bg-white/[0.07] text-zinc-300" : "bg-black/[0.04] text-[#6e6e73]"
                  }`}
                >
                  R {Math.round(card.retrievability * 100)}%
                </span>
              )}
              {card.word_id && (
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleNewWord();
                  }}
                  title={card.in_new_words ? "移出生词本" : "加入生词本"}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition ${
                    card.in_new_words
                      ? "bg-amber-500/20 text-amber-500"
                      : isDark
                      ? "bg-white/[0.07] text-zinc-400 hover:bg-white/[0.14] hover:text-white"
                      : "bg-black/[0.045] text-[#6e6e73] hover:bg-black/[0.09] hover:text-[#101113]"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" fill={card.in_new_words ? "currentColor" : "none"} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center primary prompt */}
        <div className="my-auto flex flex-col items-center justify-center py-4 text-center">
          {mode === "en2zh" && (
            <>
              <h2
                className={`break-words text-3xl font-semibold tracking-tight sm:text-4xl md:text-[42px] md:leading-[1.18] ${textPrimary}`}
              >
                {card.word}
              </h2>
              {card.phonetic && (
                <p className={`mt-2.5 text-sm font-normal ${textMuted}`}>{card.phonetic}</p>
              )}
            </>
          )}

          {mode === "zh2en" && (
            <>
              <p
                className={`max-w-[92%] break-words text-2xl font-semibold leading-snug tracking-tight sm:text-3xl ${textPrimary}`}
              >
                {formatWordMeaning(card.pos, card.meaning)}
              </p>
              {card.example_cn && (
                <p className={`mt-3 max-w-md text-xs leading-relaxed ${textMuted}`}>
                  语境：{card.example_cn}
                </p>
              )}
            </>
          )}

          {mode === "audio" && (
            <div className="flex flex-col items-center">
              <button
                type="button"
                data-no-drag="true"
                onClick={(e) => {
                  e.stopPropagation();
                  speakWord(card.word);
                }}
                className={`group inline-flex h-20 w-20 items-center justify-center rounded-full transition active:scale-95 ${
                  isDark
                    ? "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15"
                    : "bg-[#007aff]/10 text-[#0066d6] ring-1 ring-[#007aff]/20 hover:bg-[#007aff]/15"
                }`}
                aria-label="播放单词发音"
              >
                <Headphones className="h-8 w-8 transition group-hover:scale-105" />
              </button>
              <p className={`mt-4 text-sm font-medium ${textPrimary}`}>点击耳机按钮重听发音</p>
              <p className={`mt-1 text-xs ${textMuted}`}>回忆英文拼写与中文释义，再翻面自测</p>
            </div>
          )}

          {mode === "cloze" && (
            <div className="max-w-lg space-y-3">
              {card.cloze_sentence ? (
                <p className={`text-xl font-medium leading-relaxed sm:text-2xl ${textPrimary}`}>
                  {card.cloze_sentence}
                </p>
              ) : (
                <p className={`text-xl font-medium leading-relaxed sm:text-2xl ${textPrimary}`}>
                  请回忆对应的英文表达：
                  <span className="mt-2 block text-2xl font-semibold">
                    {formatWordMeaning(card.pos, card.meaning)}
                  </span>
                </p>
              )}
              {card.cloze_sentence && (
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  释义线索：{formatWordMeaning(card.pos, card.meaning)}
                </p>
              )}
            </div>
          )}

          {/* Progressive layered hints (only on active card) */}
          {!isPreview && hintLevel > 0 && card.hints?.length > 0 && (
            <div
              data-no-drag="true"
              className={`mt-5 w-full max-w-md space-y-1.5 rounded-2xl border p-3 text-left text-xs ${
                isDark
                  ? "border-amber-400/20 bg-amber-500/10 text-amber-100"
                  : "border-amber-500/20 bg-amber-50/85 text-amber-950"
              }`}
            >
              {card.hints.slice(0, hintLevel).map((h) => (
                <div key={h.level} className="leading-relaxed">
                  <span className="font-semibold opacity-80">{h.title}：</span>
                  <span>{h.content}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom hint trigger + tap cue */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          {!isPreview && card.hints?.length > 0 ? (
            <button
              type="button"
              data-no-drag="true"
              disabled={hintLevel >= card.hints.length}
              onClick={(e) => {
                e.stopPropagation();
                handleRevealHint();
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition disabled:opacity-45 ${
                isDark
                  ? "bg-white/[0.08] text-amber-300 hover:bg-white/[0.14]"
                  : "bg-amber-500/10 text-amber-700 hover:bg-amber-500/18"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {hintLevel >= card.hints.length
                ? `已看全部提示 (${hintLevel}/${card.hints.length})`
                : `分级提示 (${hintLevel}/${card.hints.length})`}
            </button>
          ) : (
            <span />
          )}

          <span className={`inline-flex items-center gap-1 ${textMuted}`}>
            <RotateCw className="h-3 w-3" />
            <span className="hidden sm:inline">{MODE_LABELS[mode].frontHint}</span>
            <span className="sm:hidden">点击翻面</span>
          </span>
        </div>
      </div>
    );
  };

  // Render helper for card back content (complete answer + context + AI quick-card & handwriting entry)
  const renderBackContent = (card: FlashcardItem) => {
    const textPrimary = isDark ? "text-white" : "text-[#101113]";
    const textSecondary = isDark ? "text-zinc-200" : "text-[#3f3f46]";
    const textMuted = isDark ? "text-zinc-400" : "text-[#6e6e73]";

    return (
      <div className="flex h-full flex-col justify-between p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`rounded-full px-2.5 py-0.5 font-medium ${
              isDark ? "bg-white/[0.09] text-zinc-300" : "bg-black/[0.05] text-[#52525b]"
            }`}
          >
            答案解析 · {card.fsrs_state_label}
          </span>
          {card.fsrs_state && card.fsrs_state.reps > 0 ? (
            <span className={`font-mono text-[10px] ${textMuted}`}>
              稳定性 {card.fsrs_state.stability.toFixed(1)}天 · 复习 {card.fsrs_state.reps}次
              {card.fsrs_state.lapses > 0 ? ` · 遗忘 ${card.fsrs_state.lapses}次` : ""}
            </span>
          ) : (
            <span className={`text-[10px] ${textMuted}`}>首次学习 · FSRS 将自动排期</span>
          )}
        </div>

        <div
          data-no-drag="true"
          className="no-scrollbar my-auto max-h-[260px] overflow-y-auto py-3 text-center"
        >
          <div className="flex items-center justify-center gap-2">
            <h2 className={`break-words text-3xl font-semibold tracking-tight sm:text-4xl ${textPrimary}`}>
              {card.word}
            </h2>
            <button
              type="button"
              data-no-drag="true"
              onClick={(e) => {
                e.stopPropagation();
                speakWord(card.word);
              }}
              aria-label="播放发音"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                isDark
                  ? "bg-white/10 text-zinc-200 hover:bg-white/20"
                  : "bg-black/[0.05] text-[#1d1d1f] hover:bg-black/[0.1]"
              }`}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          {card.phonetic && <p className={`mt-1 text-xs ${textMuted}`}>{card.phonetic}</p>}

          <p className={`mt-3 text-base font-medium leading-relaxed sm:text-lg ${textSecondary}`}>
            {formatWordMeaning(card.pos, card.meaning)}
          </p>

          {card.example && (
            <div
              className={`mx-auto mt-4 max-w-lg rounded-2xl px-4 py-3 text-left text-xs leading-relaxed ${
                isDark ? "bg-white/[0.06] text-zinc-200" : "bg-black/[0.035] text-[#3f3f46]"
              }`}
            >
              <p className="font-medium">“{card.example}”</p>
              {card.example_cn && <p className={`mt-1 ${textMuted}`}>{card.example_cn}</p>}
            </div>
          )}

          {card.mnemonic && (
            <p
              className={`mx-auto mt-3 max-w-lg rounded-xl px-3.5 py-2 text-left text-xs ${
                isDark ? "bg-amber-500/15 text-amber-200" : "bg-amber-50 text-amber-900"
              }`}
            >
              助记口诀：{card.mnemonic}
            </p>
          )}
        </div>

        {/* Bottom quick tools */}
        <div
          data-no-drag="true"
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
          style={{ borderColor: isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.07)" }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMemoryInitialTab("basic_memory");
                setMemoryPanelOpen(true);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
                isDark
                  ? "bg-blue-500/20 text-blue-200 hover:bg-blue-500/30"
                  : "glass-pill-blue text-[#005bb8]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> 全能速记卡
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMemoryInitialTab("etymology");
                setMemoryPanelOpen(true);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
                isDark
                  ? "bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                  : "glass-pill text-[#92400e]"
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" /> 看词源
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setHandwritingOpen(true);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition ${
                isDark
                  ? "bg-white/[0.09] text-zinc-200 hover:bg-white/[0.15]"
                  : "glass-pill text-[#3f3f46]"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" /> 手写抄写
            </button>
          </div>
          <span className={`text-[11px] ${textMuted}`}>← 左滑忘记 · 右滑记住 →</span>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-[640px] flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#007aff]/20 border-t-[#007aff]" />
        <p className="text-sm text-[#6e6e73]">正在按 FSRS 记忆调度生成闪卡队列…</p>
      </div>
    );
  }

  return (
    <div className={`mx-auto w-full ${compact ? "max-w-[600px]" : "max-w-[660px]"} select-none`}>
      {/* Error Recovery Banner */}
      {submitError && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-500/25 bg-red-50/90 px-4 py-2.5 text-xs text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{submitError.message}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                commitRating(
                  submitError.rating,
                  submitError.rating === "Again" ? "left" : "right",
                  submitError.eventId
                )
              }
              className="rounded-full bg-red-600 px-3 py-1 font-medium text-white hover:bg-red-700"
            >
              重试提交
            </button>
            <button
              type="button"
              onClick={() => setSubmitError(null)}
              className="rounded-full px-2 py-1 text-red-600 hover:bg-red-100"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {/* Card Stack Stage OR Session Completion */}
      {!activeCard ? (
        <div
          className={`rounded-[32px] p-8 text-center sm:p-10 ${
            isDark ? "flashcard-surface-dark text-white" : "glass-panel text-[#101113]"
          }`}
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
              isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-500/12 text-emerald-600"
            }`}
          >
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-xl font-semibold">
            {completedCount > 0 ? `本组 ${completedCount} 张闪卡已完成` : emptyTitle}
          </h3>
          <p className={`mx-auto mt-2 max-w-md text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-[#6e6e73]"}`}>
            {completedCount > 0
              ? "每张卡片的 FSRS 稳定性、难度与下次到期时间已实时落盘保存。"
              : emptyDescription}
          </p>

          {completedCount > 0 && (
            <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className={`rounded-2xl p-3 ${isDark ? "bg-white/[0.06]" : "glass-subcard"}`}>
                <p className="text-[11px] text-orange-500">忘记 Again</p>
                <strong className="mt-1 block text-lg tabular-nums">{sessionStats.again}</strong>
              </div>
              <div className={`rounded-2xl p-3 ${isDark ? "bg-white/[0.06]" : "glass-subcard"}`}>
                <p className="text-[11px] text-amber-500">困难 Hard</p>
                <strong className="mt-1 block text-lg tabular-nums">{sessionStats.hard}</strong>
              </div>
              <div className={`rounded-2xl p-3 ${isDark ? "bg-white/[0.06]" : "glass-subcard"}`}>
                <p className="text-[11px] text-emerald-500">记住 Good</p>
                <strong className="mt-1 block text-lg tabular-nums">{sessionStats.good}</strong>
              </div>
              <div className={`rounded-2xl p-3 ${isDark ? "bg-white/[0.06]" : "glass-subcard"}`}>
                <p className="text-[11px] text-blue-500">简单 Easy</p>
                <strong className="mt-1 block text-lg tabular-nums">{sessionStats.easy}</strong>
              </div>
            </div>
          )}

          {completedCount > 0 && (
            <p className={`mt-4 text-xs ${isDark ? "text-zinc-400" : "text-[#6e6e73]"}`}>
              独立回忆 {sessionStats.independent} 张 · 借助分级提示 {sessionStats.hintAssisted} 张
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onReloadQueue()}
              className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> 加载下一组卡片
            </button>
            {undoStack.length > 0 && (
              <button
                type="button"
                disabled={undoing}
                onClick={handleUndo}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition ${
                  isDark ? "bg-white/10 text-white hover:bg-white/15" : "glass-pill text-[#101113]"
                }`}
              >
                <Undo2 className="h-3.5 w-3.5" /> 撤销上一张
              </button>
            )}
            <Link
              href="/statistics"
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition ${
                isDark ? "bg-white/10 text-white hover:bg-white/15" : "glass-pill text-[#101113]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> 查看 FSRS 记忆曲线
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Multi-layer Stacked Card Stage */}
          <div
            className="relative mx-auto w-full touch-pan-y"
            style={{ height: compact ? "350px" : "396px" }}
          >
            {/* Stack Layer 2 (Back-most depth card) */}
            {nextCard2 && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-[32px] ${
                  isDark ? "flashcard-surface-dark opacity-55" : "flashcard-surface-light opacity-60"
                }`}
                style={{
                  transform: `translate3d(0px, ${next2Y}px, 0px) scale(${next2Scale})`,
                  transition:
                    phase === "dragging" || reducedMotion
                      ? "none"
                      : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                  zIndex: 1,
                }}
              />
            )}

            {/* Stack Layer 1 (Real next card peeking underneath, scaling up as front card leaves!) */}
            {nextCard1 && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[32px] ${
                  isDark ? "flashcard-surface-dark opacity-85" : "flashcard-surface-light opacity-90"
                }`}
                style={{
                  transform: `translate3d(0px, ${next1Y}px, 0px) scale(${next1Scale})`,
                  transition:
                    phase === "dragging" || reducedMotion
                      ? "none"
                      : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                  zIndex: 2,
                }}
              >
                {renderFrontContent(nextCard1, true)}
              </div>
            )}

            {/* Active Draggable + Flippable Top Card */}
            <div
              ref={cardSurfaceRef}
              role="region"
              aria-label={`当前闪卡：${activeCard.word}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              className="flashcard-perspective absolute inset-0 cursor-grab active:cursor-grabbing"
              style={{
                transform: activeCardTransform,
                opacity: activeCardOpacity,
                transition: activeCardTransition,
                zIndex: 10,
                touchAction: "pan-y",
              }}
            >
              {/* Directional Swipe Intent Overlay Stamp (color + icon + text) */}
              {swipeDir && swipeRatio > 0.14 && (
                <div
                  className={`pointer-events-none absolute top-5 z-30 flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md ${
                    swipeDir === "right"
                      ? "left-5 border-emerald-400/50 bg-emerald-500/90 text-white"
                      : "right-5 border-orange-400/50 bg-orange-500/90 text-white"
                  }`}
                  style={{ opacity: clamp(swipeRatio * 1.25, 0, 1) }}
                >
                  {swipeDir === "right" ? (
                    <>
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      记住 · {activeCard.intervals.Good.label}
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5 stroke-[2.5]" />
                      忘记 · {activeCard.intervals.Again.label}
                    </>
                  )}
                </div>
              )}

              <div className={`flashcard-inner ${isFlipped ? "is-flipped" : ""}`}>
                {/* Front Face */}
                <div
                  className={`flashcard-face overflow-hidden rounded-[32px] ${
                    isDark ? "flashcard-surface-dark" : "flashcard-surface-light"
                  }`}
                  style={{
                    boxShadow:
                      swipeDir === "right" && swipeRatio > 0.2
                        ? `0 24px 54px rgba(22, 163, 74, ${0.15 + swipeRatio * 0.2}), inset 0 0 0 1.5px rgba(34, 197, 94, ${0.35 + swipeRatio * 0.5})`
                        : swipeDir === "left" && swipeRatio > 0.2
                        ? `0 24px 54px rgba(234, 88, 12, ${0.15 + swipeRatio * 0.2}), inset 0 0 0 1.5px rgba(249, 115, 22, ${0.35 + swipeRatio * 0.5})`
                        : undefined,
                  }}
                >
                  {renderFrontContent(activeCard, false)}
                </div>

                {/* Back Face */}
                <div
                  className={`flashcard-face flashcard-face-back overflow-hidden rounded-[32px] ${
                    isDark ? "flashcard-surface-dark" : "flashcard-surface-light"
                  }`}
                  style={{
                    boxShadow:
                      swipeDir === "right" && swipeRatio > 0.2
                        ? `0 24px 54px rgba(22, 163, 74, ${0.15 + swipeRatio * 0.2}), inset 0 0 0 1.5px rgba(34, 197, 94, ${0.35 + swipeRatio * 0.5})`
                        : swipeDir === "left" && swipeRatio > 0.2
                        ? `0 24px 54px rgba(234, 88, 12, ${0.15 + swipeRatio * 0.2}), inset 0 0 0 1.5px rgba(249, 115, 22, ${0.35 + swipeRatio * 0.5})`
                        : undefined,
                  }}
                >
                  {renderBackContent(activeCard)}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Control Bar — matches reference simplicity + supports Pro 4-rating mode */}
          <div className="mt-8">
            {settings.rating_mode === "pro" ? (
              <div className="space-y-3">
                {/* 4-Rating FSRS Row with exact next intervals */}
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      {
                        rating: "Again" as FsrsRatingName,
                        label: "重来",
                        keyHint: "1",
                        dir: "left" as const,
                        cls: "border-orange-500/25 bg-orange-500/10 text-orange-700 hover:bg-orange-500 hover:text-white",
                      },
                      {
                        rating: "Hard" as FsrsRatingName,
                        label: "困难",
                        keyHint: "2",
                        dir: "left" as const,
                        cls: "border-amber-500/25 bg-amber-500/10 text-amber-700 hover:bg-amber-500 hover:text-white",
                      },
                      {
                        rating: "Good" as FsrsRatingName,
                        label: "记住",
                        keyHint: "3",
                        dir: "right" as const,
                        cls: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-600 hover:text-white",
                      },
                      {
                        rating: "Easy" as FsrsRatingName,
                        label: "简单",
                        keyHint: "4",
                        dir: "right" as const,
                        cls: "border-blue-500/25 bg-blue-500/10 text-blue-700 hover:bg-blue-600 hover:text-white",
                      },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.rating}
                      type="button"
                      disabled={phase !== "idle"}
                      onClick={() => commitRating(btn.rating, btn.dir)}
                      className={`flex flex-col items-center justify-center rounded-2xl border py-2.5 text-xs font-semibold backdrop-blur-md transition active:scale-95 disabled:opacity-45 ${btn.cls}`}
                    >
                      <span>{btn.label}</span>
                      <span className="mt-0.5 text-[10px] font-normal opacity-80">
                        {activeCard.intervals[btn.rating]?.label || "—"}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Secondary row: Progress, Flip, Undo, Audio, More */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#6e6e73]">
                      {currentStep}/{totalInitial}
                    </span>
                    {undoStack.length > 0 && (
                      <button
                        type="button"
                        disabled={undoing}
                        onClick={handleUndo}
                        title="撤销上一张评分 (Z)"
                        className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#3f3f46] hover:text-[#101113] disabled:opacity-40"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> 撤销
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleFlip}
                    className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-[#101113]"
                  >
                    <RotateCw className="h-3.5 w-3.5" /> {isFlipped ? "翻回正面" : "翻面"}
                  </button>

                  <div className="relative flex items-center gap-1.5" ref={menuRef}>
                    <button
                      type="button"
                      onClick={handleSpeak}
                      title="播放发音 (A)"
                      aria-label="播放发音"
                      className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#101113]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuOpen((o) => !o)}
                      title="更多设置与 FSRS 参数"
                      aria-label="更多设置"
                      className="glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#101113]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                    {menuOpen && renderMorePopover()}
                  </div>
                </div>
              </div>
            ) : (
              /* Simple 2-Button Reference Bar: [4/16]   (×) [翻面] (✓)   (🔊) (•••) */
              <div className="flex items-center justify-between gap-1.5 px-0.5 sm:gap-2 sm:px-1">
                {/* Left: Progress + optional Undo */}
                <div className="flex min-w-0 shrink-0 items-center gap-1 sm:min-w-[76px] sm:gap-1.5">
                  <span className="font-mono text-xs font-medium tabular-nums text-[#52525b] sm:text-sm">
                    {currentStep}/{totalInitial}
                  </span>
                  {undoStack.length > 0 && (
                    <button
                      type="button"
                      disabled={undoing}
                      onClick={handleUndo}
                      title="撤销上一张评分 (Z)"
                      aria-label="撤销上一张"
                      className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113] disabled:opacity-40 sm:h-8 sm:w-8"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Center: × (Again) · 翻面 · ✓ (Good) with live swipe highlight! */}
                <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                  <button
                    type="button"
                    disabled={phase !== "idle"}
                    onClick={() => commitRating("Again", "left")}
                    title={`忘记 Again · 下次 ${activeCard.intervals.Again.label} (← 或 1)`}
                    aria-label="忘记"
                    className="group relative inline-flex h-11 w-11 items-center justify-center rounded-full border transition-all active:scale-95 disabled:opacity-50 sm:h-12 sm:w-12"
                    style={{
                      background:
                        swipeDir === "left"
                          ? `rgba(234, 88, 12, ${0.18 + swipeRatio * 0.82})`
                          : "rgba(255, 255, 255, 0.78)",
                      borderColor:
                        swipeDir === "left"
                          ? `rgba(234, 88, 12, ${0.4 + swipeRatio * 0.6})`
                          : "rgba(15, 23, 42, 0.12)",
                      color: swipeDir === "left" && swipeRatio > 0.35 ? "#ffffff" : "#ea580c",
                      transform:
                        swipeDir === "left" ? `scale(${1 + swipeRatio * 0.14})` : undefined,
                      boxShadow:
                        swipeDir === "left"
                          ? `0 8px 24px rgba(234, 88, 12, ${0.2 + swipeRatio * 0.35})`
                          : "0 4px 12px rgba(15, 23, 42, 0.06)",
                    }}
                  >
                    <X className="h-5 w-5 stroke-[2.2]" />
                    <span className="pointer-events-none absolute -bottom-5 whitespace-nowrap text-[10px] font-medium text-[#8e8e93] opacity-90">
                      {activeCard.intervals.Again.label}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFlip}
                    title="翻面查看答案 (Space)"
                    className={`inline-flex h-11 min-w-[74px] items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition active:scale-95 sm:h-12 sm:min-w-[92px] sm:px-5 ${
                      isDark
                        ? "border border-white/15 bg-[#27272a] text-white shadow-md hover:bg-[#323236]"
                        : "glass-pill text-[#101113]"
                    }`}
                  >
                    {isFlipped ? "正面" : "翻面"}
                  </button>

                  <button
                    type="button"
                    disabled={phase !== "idle"}
                    onClick={() => commitRating("Good", "right")}
                    title={`记住 Good · 下次 ${activeCard.intervals.Good.label} (→ 或 3)`}
                    aria-label="记住"
                    className="group relative inline-flex h-11 w-11 items-center justify-center rounded-full border transition-all active:scale-95 disabled:opacity-50 sm:h-12 sm:w-12"
                    style={{
                      background:
                        swipeDir === "right"
                          ? `rgba(22, 163, 74, ${0.18 + swipeRatio * 0.82})`
                          : "rgba(255, 255, 255, 0.78)",
                      borderColor:
                        swipeDir === "right"
                          ? `rgba(22, 163, 74, ${0.4 + swipeRatio * 0.6})`
                          : "rgba(15, 23, 42, 0.12)",
                      color: swipeDir === "right" && swipeRatio > 0.35 ? "#ffffff" : "#16a34a",
                      transform:
                        swipeDir === "right" ? `scale(${1 + swipeRatio * 0.14})` : undefined,
                      boxShadow:
                        swipeDir === "right"
                          ? `0 8px 24px rgba(22, 163, 74, ${0.2 + swipeRatio * 0.35})`
                          : "0 4px 12px rgba(15, 23, 42, 0.06)",
                    }}
                  >
                    <Check className="h-5 w-5 stroke-[2.2]" />
                    <span className="pointer-events-none absolute -bottom-5 whitespace-nowrap text-[10px] font-medium text-[#8e8e93] opacity-90">
                      {activeCard.intervals.Good.label}
                    </span>
                  </button>
                </div>

                {/* Right: Audio + More menu */}
                <div className="relative flex min-w-0 shrink-0 items-center justify-end gap-1 sm:min-w-[76px] sm:gap-1.5" ref={menuRef}>
                  <button
                    type="button"
                    onClick={handleSpeak}
                    title="播放英文发音 (A)"
                    aria-label="播放发音"
                    className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#27272a] hover:text-[#101113] sm:h-10 sm:w-10"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    title="更多选项与 FSRS 设置"
                    aria-label="更多选项"
                    className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#27272a] hover:text-[#101113] sm:h-10 sm:w-10"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                  {menuOpen && renderMorePopover()}
                </div>
              </div>
            )}

            {/* Subtle Footer Cue */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#8e8e93]">
              <span>
                FSRS 算法：{summary?.algorithm_version || "ts-fsrs@6.0.1"} · 目标留存{" "}
                {Math.round(settings.request_retention * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setShortcutsOpen((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-[#101113]"
              >
                <Keyboard className="h-3.5 w-3.5" /> 快捷键说明
              </button>
            </div>

            {shortcutsOpen && (
              <div className="glass-subcard mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 rounded-2xl px-4 py-2.5 text-[11px] text-[#52525b]">
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">Space</kbd> 翻面</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">← / 1</kbd> 忘记</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">2</kbd> 困难</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">→ / 3</kbd> 记住</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">4</kbd> 简单</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">Z</kbd> 撤销</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">A</kbd> 朗读</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">H</kbd> 分级提示</span>
                <span><kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono">Enter</kbd> 全能速记卡</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Reused WordAiMemoryPanel Drawer */}
      <WordAiMemoryPanel
        open={memoryPanelOpen && Boolean(quickCardWord)}
        word={quickCardWord}
        initialTab={memoryInitialTab}
        onClose={() => setMemoryPanelOpen(false)}
        personalVocabs={personalVocabs}
        onSaveToPersonal={async (vocabId, w) => {
          if (!w.id || typeof w.id !== "number") return;
          try {
            await personalVocabApi.addPublicWordToCollection(vocabId, w.id);
            toast.success("已收藏到自建词库");
          } catch {
            toast.error("收藏失败");
          }
        }}
        onToggleNewWord={activeCard?.word_id ? () => handleToggleNewWord() : undefined}
        jumpHref={
          activeCard?.word_id && activeCard.vocabulary_id
            ? `/vocabulary/${encodeURIComponent(activeCard.vocabulary_id)}?wordId=${activeCard.word_id}&q=${encodeURIComponent(activeCard.word)}`
            : undefined
        }
      />

      {/* Reused HandwritingModal */}
      {activeCard && (
        <HandwritingModal
          open={handwritingOpen}
          word={activeCard.word}
          phonetic={activeCard.phonetic}
          meaning={formatWordMeaning(activeCard.pos, activeCard.meaning)}
          onClose={() => setHandwritingOpen(false)}
        />
      )}
    </div>
  );

  function renderMorePopover() {
    return (
      <div className="glass-popover animate-glass-pop absolute bottom-12 right-0 z-50 w-[276px] space-y-3.5 rounded-[24px] p-4 text-xs text-[#101113]">
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
          <span className="flex items-center gap-1.5 font-semibold">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0066d6]" /> 闪卡与 FSRS 设置
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="rounded-full p-1 text-[#6e6e73] hover:bg-black/[0.05]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Rating Mode: Simple 2-key vs Pro 4-key */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-[#6e6e73]">评分按键模式</p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: "simple", label: "极简 2 键 (× / ✓)" },
              { id: "pro", label: "专业 4 键 FSRS" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSettingsChange({ rating_mode: opt.id as "simple" | "pro" })}
                className={`rounded-xl px-2.5 py-2 text-[11px] font-medium transition ${
                  settings.rating_mode === opt.id
                    ? "bg-[#1d1d1f] text-white"
                    : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Card Theme: Apple Liquid Glass vs Matte Dark */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-[#6e6e73]">卡片外观</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSettingsChange({ card_theme: "glass" })}
              className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium transition ${
                settings.card_theme === "glass"
                  ? "bg-[#1d1d1f] text-white"
                  : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> 液态玻璃
            </button>
            <button
              type="button"
              onClick={() => onSettingsChange({ card_theme: "dark" })}
              className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium transition ${
                settings.card_theme === "dark"
                  ? "bg-[#1d1d1f] text-white"
                  : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> 深邃专注
            </button>
          </div>
        </div>

        {/* Target Retention */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#6e6e73]">FSRS 目标留存率</span>
            <span className="font-mono font-semibold text-[#0066d6]">
              {Math.round(settings.request_retention * 100)}%
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {[0.85, 0.9, 0.93, 0.95].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onSettingsChange({ request_retention: r })}
                className={`rounded-lg py-1.5 font-mono text-[11px] font-medium transition ${
                  Math.abs(settings.request_retention - r) < 0.005
                    ? "bg-[#007aff] text-white"
                    : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
                }`}
              >
                {Math.round(r * 100)}%
              </button>
            ))}
          </div>
        </div>

        {/* Daily New Limit */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#6e6e73]">每日新词上限</span>
            <span className="font-mono font-semibold">{settings.daily_new_limit} 词</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {[10, 20, 40, 60].map((lim) => (
              <button
                key={lim}
                type="button"
                onClick={() => onSettingsChange({ daily_new_limit: lim })}
                className={`rounded-lg py-1.5 font-mono text-[11px] font-medium transition ${
                  settings.daily_new_limit === lim
                    ? "bg-[#1d1d1f] text-white"
                    : "bg-black/[0.045] text-[#3f3f46] hover:bg-black/[0.08]"
                }`}
              >
                {lim}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-2 border-t border-black/[0.06] pt-2.5 text-[11px]">
          <label className="flex cursor-pointer items-center justify-between">
            <span className="flex items-center gap-1.5 text-[#3f3f46]">
              <Vibrate className="h-3.5 w-3.5" /> 触觉反馈（移动端）
            </span>
            <input
              type="checkbox"
              checked={settings.enable_haptics}
              onChange={(e) => onSettingsChange({ enable_haptics: e.target.checked })}
              className="h-4 w-4 accent-[#1d1d1f]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between">
            <span className="flex items-center gap-1.5 text-[#3f3f46]">
              <Volume2 className="h-3.5 w-3.5" /> 翻面自动播放发音
            </span>
            <input
              type="checkbox"
              checked={settings.auto_play_audio}
              onChange={(e) => onSettingsChange({ auto_play_audio: e.target.checked })}
              className="h-4 w-4 accent-[#1d1d1f]"
            />
          </label>
        </div>

        {/* Quick actions for active card */}
        {activeCard && (
          <div className="grid grid-cols-3 gap-1.5 border-t border-black/[0.06] pt-2.5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setMemoryInitialTab("basic_memory");
                setMemoryPanelOpen(true);
              }}
              className="glass-pill-blue inline-flex h-8 items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-[#005bb8]"
            >
              <Sparkles className="h-3.5 w-3.5" /> 速记卡
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setMemoryInitialTab("etymology");
                setMemoryPanelOpen(true);
              }}
              className="glass-pill inline-flex h-8 items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-[#92400e]"
            >
              <ScrollText className="h-3.5 w-3.5" /> 看词源
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setHandwritingOpen(true);
              }}
              className="glass-pill inline-flex h-8 items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-[#3f3f46]"
            >
              <PenTool className="h-3.5 w-3.5" /> 抄写
            </button>
          </div>
        )}
      </div>
    );
  }
}
