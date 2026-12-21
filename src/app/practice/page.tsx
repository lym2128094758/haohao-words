"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  History,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { personalVocabApi, practiceApi, studyToolsApi, vocabApi } from "@/lib/api-client";
import {
  getSpeechPrefs,
  preloadWordAudio,
  setSpeechPrefsLocal,
  speakWord,
  stopSpeaking,
} from "@/lib/speech";
import {
  ErrorPracticeDraft,
  gradeDictationAnswer,
  playFeedbackTone,
  prepareChapterResumeOrder,
  resolveDraftResumeIndex,
} from "@/lib/dictation-grader";
import { useToast } from "@/components/ToastProvider";
import { useApp } from "@/components/AppShell";
import { formatZhDateTime } from "@/lib/format";
import { GlassSelect } from "@/components/GlassSelect";
import { PanelTab, QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";

type SourceKind = "public" | "wrong" | "new" | "personal";
type PracticeMode = "dictation" | "listen_choice" | "spelling" | "choice";
type PublicScope = "chapter" | "random";

interface DictationConfig {
  accent: "en-US" | "en-GB";
  playSpeed: number;
  playInterval: number;
  repetitions: number; // 0 = infinite loop
  ignoreCase: boolean;
  acceptUkUs: boolean;
  ieltsNumberMode: boolean;
  autoSubmit: boolean;
  continuousMode: boolean;
  blindDictation: boolean;
  soundEffects: boolean;
  chapterSize: number;
}

const DEFAULT_CONFIG: DictationConfig = {
  accent: "en-US",
  playSpeed: 1.0,
  playInterval: 2,
  repetitions: 2,
  ignoreCase: true,
  acceptUkUs: true,
  ieltsNumberMode: false,
  autoSubmit: false,
  continuousMode: false,
  blindDictation: false,
  soundEffects: true,
  chapterSize: 30,
};

const CONFIG_STORAGE_KEY = "haohao_dictation_config_v1";

interface AnswerReviewItem {
  word_id: number;
  word: string;
  phonetic: string;
  meaning: string;
  user_answer: string;
  is_correct: boolean;
  reportOk: boolean;
  payload: any;
}

const MODE_META: { id: PracticeMode; title: string; badge: string; desc: string }[] = [
  {
    id: "dictation",
    title: "听写",
    badge: "听音拼写",
    desc: "循环播报发音，支持倍速、盲听、自动提交与连续听写",
  },
  {
    id: "listen_choice",
    title: "听音选义",
    badge: "纯听四选一",
    desc: "隐藏英文拼写，只听发音快速选出对应中文释义",
  },
  {
    id: "spelling",
    title: "默写",
    badge: "看义拼写",
    desc: "看中文释义默写英文（不自动播报单词，专注拼写记忆）",
  },
  {
    id: "choice",
    title: "看词选义",
    badge: "速测四选一",
    desc: "看英文单词快速判断中文释义，支持 1-4 键盘速选",
  },
];

function PracticeInner() {
  const searchParams = useSearchParams();
  const initialSource = (searchParams.get("source") || "public").trim();
  const initialVocab = searchParams.get("vocab") || "cet4-core";
  const toast = useToast();
  const { user } = useApp();

  // Catalog & history
  const [books, setBooks] = useState<any[]>([]);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [activeDraft, setActiveDraft] = useState<ErrorPracticeDraft | null>(null);

  // Selection state
  const [sourceKind, setSourceKind] = useState<SourceKind>(
    ["public", "wrong", "new", "personal"].includes(initialSource)
      ? (initialSource as SourceKind)
      : "public"
  );
  const [publicScope, setPublicScope] = useState<PublicScope>("chapter");
  const [selectedVocab, setSelectedVocab] = useState(initialVocab);
  const [selectedPersonalId, setSelectedPersonalId] = useState(
    initialSource === "personal" ? initialVocab : ""
  );
  const [mode, setMode] = useState<PracticeMode>("dictation");
  const [questionCount, setQuestionCount] = useState<number>(20);

  // Chapters state
  const [chaptersData, setChaptersData] = useState<any>(null);
  const [chaptersLoading, setChaptersLoading] = useState(false);
  const [chapterPrompt, setChapterPrompt] = useState<{
    chapterIndex: number;
    label: string;
    completedCount: number;
    wordCount: number;
    lastAccuracy: number | null;
  } | null>(null);

  // Dictation / Grader config
  const [cfg, setCfg] = useState<DictationConfig>(DEFAULT_CONFIG);
  const [showSettings, setShowSettings] = useState(false);

  // Active Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionLabel, setSessionLabel] = useState("");
  const [activeChapterMeta, setActiveChapterMeta] = useState<{
    vocabId: string;
    chapterIndex: number;
    chapterSize: number;
    batchKey: string;
    totalChapters: number;
  } | null>(null);
  const [isErrorDraftSession, setIsErrorDraftSession] = useState(false);

  const [words, setWords] = useState<any[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"idle" | "correct" | "wrong">("idle");
  const [lastMatchedCandidate, setLastMatchedCandidate] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [reviewItems, setReviewItems] = useState<AnswerReviewItem[]>([]);
  const [done, setDone] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [wordStartedAt, setWordStartedAt] = useState(0);
  const [revealBlindHint, setRevealBlindHint] = useState(false);

  // Audio loop & continuous dictation state
  const [audioPlayCount, setAudioPlayCount] = useState(0);
  const [continuousCountdown, setContinuousCountdown] = useState<number | null>(null);
  const [continuousPaused, setContinuousPaused] = useState(false);
  const [retryingQueue, setRetryingQueue] = useState(false);

  // Instant Etymology / Quick-Card drawer right inside Practice
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab | undefined>(undefined);

  // Refs for clean teardown & race-condition protection
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const continuousNextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTokenRef = useRef(0);
  const activeWordKeyRef = useRef("");
  const inputValueRef = useRef("");
  const feedbackRef = useRef<"idle" | "correct" | "wrong">("idle");
  const autoLaunchedDraftRef = useRef(false);

  inputValueRef.current = input;
  feedbackRef.current = feedback;

  // Cleanup all audio & timers cleanly (verified against 流程测试.md #5)
  const stopAudioLoop = useCallback(() => {
    playTokenRef.current += 1;
    if (replayTimerRef.current) {
      clearTimeout(replayTimerRef.current);
      replayTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    if (continuousNextTimerRef.current) {
      clearTimeout(continuousNextTimerRef.current);
      continuousNextTimerRef.current = null;
    }
    setContinuousCountdown(null);
    stopSpeaking();
  }, []);

  useEffect(() => {
    return () => {
      stopAudioLoop();
    };
  }, [stopAudioLoop]);

  const openWordInspector = useCallback(
    (
      item: { id?: number; word: string; phonetic?: string; meaning?: string; vocabulary_id?: string },
      tab: PanelTab
    ) => {
      stopAudioLoop();
      setPanelTab(tab);
      setPanelWord({
        id: item.id && item.id < 900000 ? item.id : undefined,
        word: item.word,
        phonetic: item.phonetic || "",
        meaning: item.meaning || "",
        vocabulary_id: item.vocabulary_id || activeChapterMeta?.vocabId,
        vocabulary_name: sessionLabel || "听写练习",
        source: item.id && item.id < 900000 ? "public" : "dictionary",
      });
    },
    [activeChapterMeta?.vocabId, sessionLabel, stopAudioLoop]
  );

  // Load saved config from localStorage + backend preferences
  useEffect(() => {
    try {
      const localRaw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (localRaw) {
        setCfg((prev) => ({ ...prev, ...JSON.parse(localRaw) }));
      } else {
        const sp = getSpeechPrefs();
        setCfg((prev) => ({ ...prev, accent: sp.accent }));
      }
    } catch {}

    vocabApi
      .getPracticePreferences()
      .then((res) => {
        const d = res.data || {};
        setCfg((prev) => ({
          ...prev,
          accent: d.accent === "en-GB" ? "en-GB" : d.accent === "en-US" ? "en-US" : prev.accent,
          playSpeed: typeof d.playSpeed === "number" ? d.playSpeed : prev.playSpeed,
          playInterval: typeof d.playInterval === "number" ? d.playInterval : prev.playInterval,
          repetitions: typeof d.repetitions === "number" ? d.repetitions : prev.repetitions,
          ignoreCase: typeof d.ignoreCase === "boolean" ? d.ignoreCase : prev.ignoreCase,
          acceptUkUs: typeof d.acceptUkUs === "boolean" ? d.acceptUkUs : prev.acceptUkUs,
          ieltsNumberMode:
            typeof d.ieltsNumberMode === "boolean" ? d.ieltsNumberMode : prev.ieltsNumberMode,
          autoSubmit: typeof d.autoSubmit === "boolean" ? d.autoSubmit : prev.autoSubmit,
          continuousMode:
            typeof d.continuousMode === "boolean" ? d.continuousMode : prev.continuousMode,
          soundEffects: typeof d.soundEffects === "boolean" ? d.soundEffects : prev.soundEffects,
          chapterSize: typeof d.chapterSize === "number" ? d.chapterSize : prev.chapterSize,
        }));
      })
      .catch(() => {});
  }, []);

  const updateCfg = useCallback((patch: Partial<DictationConfig>) => {
    setCfg((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      if (patch.accent) {
        setSpeechPrefsLocal({ accent: patch.accent });
      }
      vocabApi
        .savePracticePreferences({
          accent: next.accent,
          playSpeed: next.playSpeed,
          playInterval: next.playInterval,
          repetitions: next.repetitions,
          ignoreCase: next.ignoreCase,
          acceptUkUs: next.acceptUkUs,
          ieltsNumberMode: next.ieltsNumberMode,
          autoSubmit: next.autoSubmit,
          continuousMode: next.continuousMode,
          soundEffects: next.soundEffects,
          chapterSize: next.chapterSize,
        })
        .catch(() => {});
      return next;
    });
  }, []);

  const loadMeta = useCallback(() => {
    vocabApi.getVocabularies().then((r) => setBooks(r.data || [])).catch(() => {});
    personalVocabApi
      .list()
      .then((r) => {
        const list = r.data || [];
        setPersonalVocabs(list);
        setSelectedPersonalId((prev) => prev || list[0]?.id || "");
      })
      .catch(() => {});
    practiceApi.getHistory().then((r) => setHistory(r.data || [])).catch(() => {});
    practiceApi.getStatistics().then((r) => setSummary(r.data)).catch(() => {});
    studyToolsApi
      .getWrongDraft()
      .then((r) => setActiveDraft(r.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const loadChapters = useCallback(
    async (vocabId: string, size: number) => {
      if (!vocabId) return;
      setChaptersLoading(true);
      try {
        const res = await practiceApi.getChapters(vocabId, size);
        setChaptersData(res.data || null);
      } catch {
        setChaptersData(null);
      } finally {
        setChaptersLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (sourceKind === "public" && publicScope === "chapter" && selectedVocab) {
      loadChapters(selectedVocab, cfg.chapterSize);
    }
  }, [sourceKind, publicScope, selectedVocab, cfg.chapterSize, loadChapters]);

  const current = words[index];

  // Start a session with a given list of words
  const launchSessionWithWords = useCallback(
    async (params: {
      list: any[];
      vocabTag: string;
      label: string;
      startIndex?: number;
      chapterMeta?: {
        vocabId: string;
        chapterIndex: number;
        chapterSize: number;
        batchKey: string;
        totalChapters: number;
      } | null;
      isErrorDraft?: boolean;
      overrideMode?: PracticeMode;
    }) => {
      stopAudioLoop();
      const useMode = params.overrideMode || mode;
      if (!params.list.length) {
        toast.error("当前选定范围内暂无可练习单词");
        return;
      }
      const safeStart = Math.max(0, Math.min(params.list.length - 1, params.startIndex || 0));
      let nextSessionId = `guest_${Date.now()}`;
      if (user) {
        const sRes = await practiceApi.start(params.vocabTag, useMode, params.list.length, {
          chapter_index: params.chapterMeta?.chapterIndex ?? null,
          chapter_size: params.chapterMeta?.chapterSize ?? null,
          batch_key: params.chapterMeta?.batchKey ?? null,
        });
        nextSessionId = sRes.data.id;
      }

      if (params.overrideMode) setMode(params.overrideMode);
      setSessionId(nextSessionId);
      setSessionLabel(params.label);
      setActiveChapterMeta(params.chapterMeta || null);
      setIsErrorDraftSession(Boolean(params.isErrorDraft));
      setWords(params.list);
      setIndex(safeStart);
      setInput("");
      setFeedback("idle");
      setLastMatchedCandidate(null);
      setCorrectCount(0);
      setWrongCount(0);
      setReviewItems([]);
      setDone(false);
      setRevealBlindHint(false);
      setContinuousPaused(false);
      setStartedAt(Date.now());
      setWordStartedAt(Date.now());
    },
    [mode, stopAudioLoop, toast, user]
  );

  // Resume an active wrong-words draft
  const resumeErrorDraft = useCallback(
    async (draft: ErrorPracticeDraft, explicitIdx: number | null = null) => {
      const startIdx = resolveDraftResumeIndex(draft, draft.words.length, explicitIdx);
      const draftMode = (["dictation", "listen_choice", "spelling", "choice"].includes(
        draft.mode || ""
      )
        ? draft.mode
        : mode) as PracticeMode;

      await launchSessionWithWords({
        list: draft.words,
        vocabTag: "__wrong__",
        label: `错词专项草稿（续练第 ${startIdx + 1}/${draft.words.length} 词）`,
        startIndex: startIdx,
        isErrorDraft: true,
        overrideMode: draftMode,
      });
    },
    [launchSessionWithWords, mode]
  );

  // Auto-launch if navigated from /study-tools/wrong-words with ?source=wrong_draft
  useEffect(() => {
    if (
      initialSource === "wrong_draft" &&
      activeDraft &&
      !sessionId &&
      !autoLaunchedDraftRef.current
    ) {
      autoLaunchedDraftRef.current = true;
      resumeErrorDraft(activeDraft);
    }
  }, [initialSource, activeDraft, sessionId, resumeErrorDraft]);

  // Start a specific chapter (with resume or restart)
  const startChapterSession = useCallback(
    async (chapterIndex: number, restart = false) => {
      setChapterPrompt(null);
      if (restart) {
        await practiceApi.resetChapter(selectedVocab, chapterIndex, cfg.chapterSize).catch(() => {});
      }
      const res = await practiceApi.getChapterWords(selectedVocab, chapterIndex, cfg.chapterSize);
      const data = res.data;
      if (!data?.words?.length) {
        toast.error("该章节暂无词条");
        return;
      }

      const prep = prepareChapterResumeOrder(
        data.words,
        restart ? [] : data.completed_ids || [],
        data.last_batch_key || null
      );
      const batchKey = prep.reusedBatchKey || `ch_${selectedVocab}_${chapterIndex}_${Date.now()}`;
      const bookName = data.book?.name || selectedVocab;

      await launchSessionWithWords({
        list: prep.orderedWords,
        vocabTag: selectedVocab,
        label: `${bookName} · 第 ${chapterIndex} 章 (${data.start}–${data.end})`,
        startIndex: prep.startIndex,
        chapterMeta: {
          vocabId: selectedVocab,
          chapterIndex,
          chapterSize: cfg.chapterSize,
          batchKey,
          totalChapters: data.total_chapters || 1,
        },
      });
    },
    [selectedVocab, cfg.chapterSize, launchSessionWithWords, toast]
  );

  const handleClickChapter = (ch: any) => {
    if (ch.in_progress) {
      setChapterPrompt({
        chapterIndex: ch.chapter_index,
        label: ch.label,
        completedCount: ch.completed_count,
        wordCount: ch.word_count,
        lastAccuracy: ch.last_accuracy,
      });
    } else {
      startChapterSession(ch.chapter_index, ch.is_finished);
    }
  };

  // Start non-chapter session (random public, wrong, new, personal)
  const startSession = useCallback(async () => {
    let list: any[] = [];
    let vocabTag = selectedVocab;
    let label = "";

    if (sourceKind === "wrong") {
      const r = await studyToolsApi.getWrongWords();
      list = (r.data || []).slice(0, questionCount).map((w: any) => ({
        id: w.word_id,
        word: w.word,
        phonetic: w.phonetic,
        pos: "",
        meaning: w.meaning,
        example_cn: "",
        vocabulary_id: w.vocabulary_id,
      }));
      vocabTag = "__wrong__";
      label = "错词本专项训练";
      if (list.length) {
        await studyToolsApi.saveWrongDraft({ words: list, mode, current_index: 0, progress_num: 0 }).catch(() => {});
      }
      await launchSessionWithWords({ list, vocabTag, label, isErrorDraft: true });
      return;
    } else if (sourceKind === "new") {
      const r = await studyToolsApi.getNewWords();
      list = (r.data || []).slice(0, questionCount);
      vocabTag = "__new__";
      label = "生词本专项训练";
    } else if (sourceKind === "personal") {
      if (!selectedPersonalId) {
        toast.error("请先选择一个自建词库");
        return;
      }
      const r = await personalVocabApi.getWords(selectedPersonalId);
      list = (r.data || []).slice(0, questionCount).map((w: any, i: number) => ({
        id: 900000 + i,
        word: w.word,
        phonetic: w.phonetic,
        pos: "",
        meaning: w.meaning,
        example_cn: w.example || "",
      }));
      vocabTag = selectedPersonalId;
      const pv = personalVocabs.find((x) => x.id === selectedPersonalId);
      label = pv ? `自建词库 · ${pv.name}` : "自建词库练习";
    } else {
      const wRes = await vocabApi.getWords(selectedVocab, { mode: "practice", limit: questionCount });
      list = wRes.data.words || [];
      const bk = books.find((b) => b.id === selectedVocab);
      label = `${bk?.name || selectedVocab} · 随机抽测`;
    }

    await launchSessionWithWords({ list, vocabTag, label });
  }, [
    books,
    launchSessionWithWords,
    mode,
    personalVocabs,
    questionCount,
    selectedPersonalId,
    selectedVocab,
    sourceKind,
    toast,
  ]);

  // Deterministic 4 choices for "choice" & "listen_choice" modes
  const choiceOptions = useMemo(() => {
    if ((mode !== "choice" && mode !== "listen_choice") || !current) return [];
    const fallbackDistractors = [
      "放弃；遗弃；中止",
      "准确的；精确的",
      "缓解；减轻（压力）",
      "无处不在的；随处可见的",
      "有韧性的；能迅速恢复的",
      "模棱两可的；含糊不清的",
    ];
    const pool = words
      .filter((w) => w.word !== current.word && w.meaning !== current.meaning)
      .map((w) => w.meaning);
    for (const d of fallbackDistractors) {
      if (pool.length >= 3) break;
      if (d !== current.meaning && !pool.includes(d)) pool.push(d);
    }
    const opts = [current.meaning, ...pool.slice(0, 3)];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = (index * 7 + i * 13 + current.word.length) % (i + 1);
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }, [mode, current, words, index]);

  // Submit answer & record into reviewItems + retry queue
  const submitAnswer = useCallback(
    async (userAnswer: string, ok: boolean, matchedCandidate: string | null = null) => {
      if (!current || !sessionId || feedbackRef.current !== "idle") return;
      stopAudioLoop();
      feedbackRef.current = ok ? "correct" : "wrong";
      setFeedback(ok ? "correct" : "wrong");
      setLastMatchedCandidate(matchedCandidate);

      if (cfg.soundEffects) {
        playFeedbackTone(ok ? "correct" : "wrong");
      }

      const nextCorrect = ok ? correctCount + 1 : correctCount;
      const nextWrong = ok ? wrongCount : wrongCount + 1;
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);

      const spent = Math.max(1, Math.round((Date.now() - wordStartedAt) / 1000));
      const payload = {
        session_id: sessionId,
        word_id: current.id < 900000 ? current.id : 0,
        question_type: mode,
        user_answer: userAnswer,
        correct_answer:
          mode === "choice" || mode === "listen_choice" ? current.meaning : current.word,
        is_correct: ok,
        time_spent_seconds: spent,
        vocabulary_id: activeChapterMeta?.vocabId,
        chapter_index: activeChapterMeta?.chapterIndex ?? null,
        chapter_size: activeChapterMeta?.chapterSize ?? null,
        batch_key: activeChapterMeta?.batchKey ?? null,
        is_error_draft: isErrorDraftSession,
      };

      let reportOk = true;
      if (user && !sessionId.startsWith("guest_")) {
        try {
          await practiceApi.submit(payload);
        } catch {
          reportOk = false;
        }
      }

      setReviewItems((prev) => [
        ...prev,
        {
          word_id: current.id,
          word: current.word,
          phonetic: current.phonetic || "",
          meaning: current.meaning || "",
          user_answer: userAnswer,
          is_correct: ok,
          reportOk,
          payload,
        },
      ]);

      if (!ok && current.id < 900000 && user) {
        toast.info(`已自动加入错词本：${current.word}`);
      }
    },
    [
      activeChapterMeta,
      cfg.soundEffects,
      correctCount,
      current,
      isErrorDraftSession,
      mode,
      sessionId,
      stopAudioLoop,
      toast,
      user,
      wordStartedAt,
      wrongCount,
    ]
  );

  // Retry any failed per-word submissions cleanly
  const flushFailedSubmissions = useCallback(async () => {
    const failed = reviewItems.filter((item) => !item.reportOk);
    if (!failed.length) return;
    setRetryingQueue(true);
    try {
      const updated = [...reviewItems];
      for (let i = 0; i < updated.length; i++) {
        if (updated[i].reportOk) continue;
        try {
          await practiceApi.submit(updated[i].payload);
          updated[i] = { ...updated[i], reportOk: true };
        } catch {}
      }
      setReviewItems(updated);
      const left = updated.filter((x) => !x.reportOk).length;
      if (left === 0) toast.success("待同步答题记录已全部补传成功");
    } finally {
      setRetryingQueue(false);
    }
  }, [reviewItems, toast]);

  const handleNext = useCallback(async () => {
    stopAudioLoop();
    if (index + 1 >= words.length) {
      if (user && sessionId && !sessionId.startsWith("guest_")) {
        await flushFailedSubmissions();
        await practiceApi
          .complete({
            session_id: sessionId,
            correct_answers: correctCount,
            wrong_answers: wrongCount,
            duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
            chapter_index: activeChapterMeta?.chapterIndex ?? null,
            chapter_size: activeChapterMeta?.chapterSize ?? null,
            is_error_draft: isErrorDraftSession,
          })
          .catch(() => {});
      }
      setDone(true);
      if (user) {
        loadMeta();
        if (activeChapterMeta) {
          loadChapters(activeChapterMeta.vocabId, activeChapterMeta.chapterSize);
        }
      }
      return;
    }
    const nextIdx = index + 1;
    setIndex(nextIdx);
    setInput("");
    setFeedback("idle");
    setLastMatchedCandidate(null);
    setRevealBlindHint(false);
    setWordStartedAt(Date.now());
  }, [
    activeChapterMeta,
    correctCount,
    flushFailedSubmissions,
    index,
    isErrorDraftSession,
    loadChapters,
    loadMeta,
    sessionId,
    startedAt,
    stopAudioLoop,
    user,
    words.length,
    wrongCount,
  ]);

  // Ref wrappers so continuous timer closures always invoke latest handlers
  const submitAnswerRef = useRef(submitAnswer);
  const handleNextRef = useRef(handleNext);
  submitAnswerRef.current = submitAnswer;
  handleNextRef.current = handleNext;

  // Audio Loop Engine (verified against 流程测试.md #1-#6):
  // - 默写模式 (spelling) NEVER triggers auto-replay!
  // - 听写 / 听音选义 / 看词选义 (when dictation/listen_choice) plays at cfg.playSpeed, repeats cfg.repetitions (0 = infinite) with cfg.playInterval seconds gap
  // - Continuous Dictation Mode: once repetitions finish, counts down writing time then auto-submits and advances!
  const startAudioLoopForWord = useCallback(
    (wordText: string) => {
      stopAudioLoop();
      // Rule #4: 默写模式不触发单词自动重播
      if (mode === "spelling") return;
      // In 看词选义, play once cleanly if user didn't disable
      const isLoopMode = mode === "dictation" || mode === "listen_choice";
      const maxReps = isLoopMode ? cfg.repetitions : 1;
      const token = playTokenRef.current;
      let played = 0;

      const startContinuousCountdown = () => {
        if (!cfg.continuousMode || mode !== "dictation" || continuousPaused) return;
        let secsLeft = Math.max(2, cfg.playInterval + 2);
        setContinuousCountdown(secsLeft);
        countdownIntervalRef.current = setInterval(() => {
          if (playTokenRef.current !== token || feedbackRef.current !== "idle") {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            setContinuousCountdown(null);
            return;
          }
          secsLeft -= 1;
          if (secsLeft <= 0) {
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
              countdownIntervalRef.current = null;
            }
            setContinuousCountdown(null);
            // Auto-grade whatever the user typed (even empty -> marked wrong) and advance after brief feedback!
            const rawVal = inputValueRef.current.trim();
            const graded = gradeDictationAnswer(wordText, rawVal, {
              ignoreCase: cfg.ignoreCase,
              ieltsNumberMode: cfg.ieltsNumberMode,
              acceptUkUsVariants: cfg.acceptUkUs,
            });
            submitAnswerRef.current(rawVal || "（未作答）", graded.isCorrect, graded.matchedCandidate);
            continuousNextTimerRef.current = setTimeout(() => {
              handleNextRef.current();
            }, 1100);
          } else {
            setContinuousCountdown(secsLeft);
          }
        }, 1000);
      };

      const playOnce = () => {
        if (playTokenRef.current !== token) return;
        played += 1;
        setAudioPlayCount(played);
        speakWord(
          wordText,
          { accent: cfg.accent, rate: cfg.playSpeed },
          () => {
            if (playTokenRef.current !== token || feedbackRef.current !== "idle") return;
            const shouldRepeat = maxReps === 0 || played < maxReps;
            if (shouldRepeat) {
              replayTimerRef.current = setTimeout(() => {
                playOnce();
              }, cfg.playInterval * 1000);
            } else {
              startContinuousCountdown();
            }
          }
        );
      };

      playOnce();
    },
    [
      cfg.acceptUkUs,
      cfg.accent,
      cfg.continuousMode,
      cfg.ieltsNumberMode,
      cfg.ignoreCase,
      cfg.playInterval,
      cfg.playSpeed,
      cfg.repetitions,
      continuousPaused,
      mode,
      stopAudioLoop,
    ]
  );

  // Trigger audio loop whenever active word changes & preload next word's audio cleanly
  useEffect(() => {
    if (!sessionId || done || !current) {
      stopAudioLoop();
      return;
    }
    activeWordKeyRef.current = `${sessionId}:${index}:${current.id}:${current.word}`;
    setAudioPlayCount(0);
    if (words[index + 1]?.word) {
      preloadWordAudio(words[index + 1].word, cfg.accent);
    }
    if (feedback === "idle") {
      startAudioLoopForWord(current.word);
    }
    return () => {
      stopAudioLoop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, done, index, current?.word, mode, continuousPaused]);

  // 700ms Auto-Submit (anti-stale guard: re-verifies word key + input haven't changed!)
  useEffect(() => {
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    if (
      !cfg.autoSubmit ||
      !sessionId ||
      done ||
      !current ||
      feedback !== "idle" ||
      (mode !== "dictation" && mode !== "spelling")
    ) {
      return;
    }
    const trimmed = input.trim();
    if (!trimmed) return;

    const graded = gradeDictationAnswer(current, trimmed, {
      ignoreCase: cfg.ignoreCase,
      ieltsNumberMode: cfg.ieltsNumberMode,
      acceptUkUsVariants: cfg.acceptUkUs,
    });
    if (!graded.isCorrect) return;

    const snapshotKey = activeWordKeyRef.current;
    const snapshotInput = trimmed;

    autoSubmitTimerRef.current = setTimeout(() => {
      if (
        activeWordKeyRef.current === snapshotKey &&
        inputValueRef.current.trim() === snapshotInput &&
        feedbackRef.current === "idle"
      ) {
        submitAnswerRef.current(snapshotInput, true, graded.matchedCandidate);
        if (cfg.continuousMode) {
          continuousNextTimerRef.current = setTimeout(() => {
            handleNextRef.current();
          }, 750);
        }
      }
    }, 700);

    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
    };
  }, [
    cfg.acceptUkUs,
    cfg.autoSubmit,
    cfg.continuousMode,
    cfg.ieltsNumberMode,
    cfg.ignoreCase,
    current,
    done,
    feedback,
    input,
    mode,
    sessionId,
  ]);

  const handleSpellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || feedback !== "idle") return;
    const raw = input.trim();
    const graded = gradeDictationAnswer(current, raw, {
      ignoreCase: cfg.ignoreCase,
      ieltsNumberMode: cfg.ieltsNumberMode,
      acceptUkUsVariants: cfg.acceptUkUs,
    });
    await submitAnswer(raw, graded.isCorrect, graded.matchedCandidate);
  };

  // Keyboard shortcuts: Enter -> Next after answer; 1-4 -> choice option; Ctrl+Space / F2 -> replay audio
  useEffect(() => {
    if (!sessionId || done || !current || panelWord) return;
    const onKey = (e: KeyboardEvent) => {
      if (feedback !== "idle" && e.key === "Enter") {
        e.preventDefault();
        handleNext();
        return;
      }
      if (
        (mode === "choice" || mode === "listen_choice") &&
        feedback === "idle" &&
        ["1", "2", "3", "4"].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        const opt = choiceOptions[idx];
        if (opt) {
          e.preventDefault();
          submitAnswer(opt, opt === current.meaning);
        }
      }
      if ((e.ctrlKey && e.code === "Space") || e.key === "F2") {
        e.preventDefault();
        speakWord(current.word, { accent: cfg.accent, rate: cfg.playSpeed });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    cfg.accent,
    cfg.playSpeed,
    choiceOptions,
    current,
    done,
    feedback,
    handleNext,
    mode,
    panelWord,
    sessionId,
    submitAnswer,
  ]);

  const failedSyncCount = useMemo(
    () => reviewItems.filter((x) => !x.reportOk).length,
    [reviewItems]
  );
  const wrongReviewItems = useMemo(
    () => reviewItems.filter((x) => !x.is_correct),
    [reviewItems]
  );

  const retryWrongWordsFromSession = async () => {
    if (!wrongReviewItems.length) return;
    const list = wrongReviewItems.map((x) => ({
      id: x.word_id,
      word: x.word,
      phonetic: x.phonetic,
      meaning: x.meaning,
    }));
    await launchSessionWithWords({
      list,
      vocabTag: "__wrong__",
      label: `本轮错词即刻复刷（${list.length} 词）`,
    });
  };

  const exitSession = () => {
    stopAudioLoop();
    setSessionId(null);
    setActiveChapterMeta(null);
    setIsErrorDraftSession(false);
    loadMeta();
  };

  return (
    <main className="mx-auto grid w-full gap-6 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 2xl:px-10">
      {/* Main Practice Workspace */}
      <section className="glass-panel rounded-[32px] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#101113]">
              全能听写、默写与速测工作台
            </h1>
            <p className="mt-1 text-xs text-[#696a6d]">
              四模式切换 · 章节顺序续学 · 24 条智能判题规则（含雅思数字/单位/英美拼写互通）· 连续听写与错词草稿续练
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition ${
              showSettings
                ? "bg-[#1d1d1f] text-white"
                : "glass-pill text-[#1d1d1f] hover:bg-white/90"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" /> 听写与判题设置
          </button>
        </div>

        {/* Collapsible Apple Liquid Glass Dictation & Grader Settings Drawer */}
        {showSettings && (
          <div className="mt-4 rounded-[24px] border border-white/70 bg-white/65 p-5 shadow-xs backdrop-blur-xl">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Accent */}
              <div>
                <p className="text-[11px] font-medium text-[#696a6d]">发音口音</p>
                <div className="mt-1.5 flex gap-1.5">
                  {(
                    [
                      { v: "en-US", label: "美音 US" },
                      { v: "en-GB", label: "英音 UK" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.v}
                      type="button"
                      onClick={() => updateCfg({ accent: item.v })}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-medium transition ${
                        cfg.accent === item.v
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed */}
              <div>
                <p className="text-[11px] font-medium text-[#696a6d]">朗读倍速</p>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {[0.75, 1.0, 1.25, 1.5].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => updateCfg({ playSpeed: sp })}
                      className={`rounded-xl py-1.5 font-mono text-[11px] font-medium transition ${
                        cfg.playSpeed === sp
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Repetitions */}
              <div>
                <p className="text-[11px] font-medium text-[#696a6d]">每词重播次数</p>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {[
                    { v: 1, label: "1次" },
                    { v: 2, label: "2次" },
                    { v: 3, label: "3次" },
                    { v: 0, label: "循环" },
                  ].map((r) => (
                    <button
                      key={r.v}
                      type="button"
                      onClick={() => updateCfg({ repetitions: r.v })}
                      className={`rounded-xl py-1.5 text-[11px] font-medium transition ${
                        cfg.repetitions === r.v
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interval */}
              <div>
                <p className="text-[11px] font-medium text-[#696a6d]">重播间隔</p>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {[1, 2, 3, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => updateCfg({ playInterval: sec })}
                      className={`rounded-xl py-1.5 font-mono text-[11px] font-medium transition ${
                        cfg.playInterval === sec
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Smart Toggle Pills */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-black/[0.06] pt-3.5">
              {[
                {
                  key: "ignoreCase",
                  label: "忽略大小写",
                  hint: "Apple = apple",
                  val: cfg.ignoreCase,
                },
                {
                  key: "acceptUkUs",
                  label: "英美拼写互通",
                  hint: "colour = color",
                  val: cfg.acceptUkUs,
                },
                {
                  key: "ieltsNumberMode",
                  label: "雅思数字/单位判题",
                  hint: "21=twenty-one · 5 kg=5 kilograms",
                  val: cfg.ieltsNumberMode,
                },
                {
                  key: "autoSubmit",
                  label: "700ms 拼对自动提交",
                  hint: "防误触二次校验",
                  val: cfg.autoSubmit,
                },
                {
                  key: "continuousMode",
                  label: "连续听写自动推进",
                  hint: "播完倒计时自动下一词",
                  val: cfg.continuousMode,
                },
                {
                  key: "blindDictation",
                  label: "纯盲听模式",
                  hint: "听写时隐藏中文释义",
                  val: cfg.blindDictation,
                },
                {
                  key: "soundEffects",
                  label: "答题提示音效",
                  hint: "对/错轻音效",
                  val: cfg.soundEffects,
                },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => updateCfg({ [t.key]: !t.val } as Partial<DictationConfig>)}
                  title={t.hint}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    t.val
                      ? "border-[#0066d6]/30 bg-[#0066d6]/12 text-[#0055b8]"
                      : "border-black/[0.08] bg-white/70 text-[#52525b] hover:bg-white"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${t.val ? "bg-[#0066d6]" : "bg-[#cbd5e1]"}`}
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Guest Experience Banner */}
        {!user && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[#0066d6]/25 bg-[#0066d6]/[0.07] px-4 py-2.5 text-xs text-[#0055b8]">
            <span>
              访客体验模式：可免登录畅玩全部 24 本词库章节听写与 4 大模式；登录后自动云端保存续学进度与错词本。
            </span>
            <Link
              href="/login?next=/practice"
              className="shrink-0 rounded-full bg-[#1d1d1f] px-3.5 py-1 text-[11px] font-medium text-white"
            >
              登录同步进度
            </Link>
          </div>
        )}

        {/* Active Unfinished Error Practice Draft Banner */}
        {!sessionId && activeDraft && activeDraft.status === "active" && activeDraft.words?.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-amber-300/60 bg-amber-50/80 px-4 py-3.5 text-xs text-amber-950 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  检测到未完成的错词专项草稿（进度 {activeDraft.progress_num}/{activeDraft.words.length} 词）
                </p>
                <p className="mt-0.5 text-[11px] text-amber-800/80">
                  上次练习已自动保存，可从断点直接续练，不会重复刷已完成的词。
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resumeErrorDraft(activeDraft)}
                className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                继续上次错词练习
              </button>
              <button
                type="button"
                onClick={async () => {
                  await studyToolsApi.deleteWrongDraft().catch(() => {});
                  setActiveDraft(null);
                  toast.info("已放弃该错词草稿");
                }}
                className="rounded-full border border-amber-400/60 bg-white/80 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-white"
              >
                放弃草稿
              </button>
            </div>
          </div>
        )}

        {/* SETUP VIEW */}
        {!sessionId ? (
          <div className="mt-6 space-y-5">
            {/* 4 Modes Selector */}
            <div>
              <label className="block text-xs font-medium text-[#696a6d]">选择练习模式（4 大核心模式）</label>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                {MODE_META.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      mode === m.id
                        ? "border-[#1d1d1f] bg-[#1d1d1f]/[0.05] shadow-xs"
                        : "border-black/[0.08] bg-white/75 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#101113]">{m.title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          mode === m.id
                            ? "bg-[#1d1d1f] text-white"
                            : "bg-black/[0.05] text-[#696a6d]"
                        }`}
                      >
                        {m.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#696a6d]">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Source Selector */}
            <div>
              <label className="block text-xs font-medium text-[#696a6d]">词表来源</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: "public", label: "公共词库（24本）" },
                  { id: "wrong", label: "错词本专项" },
                  { id: "new", label: "生词本专项" },
                  { id: "personal", label: "我的自建词库" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSourceKind(s.id as SourceKind)}
                    className={`h-10 rounded-xl text-xs font-medium transition ${
                      sourceKind === s.id
                        ? "bg-[#1d1d1f] text-white shadow-xs"
                        : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Public Book + Chapter Partitioning */}
            {sourceKind === "public" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <label className="block text-xs font-medium text-[#696a6d]">选择公共词库</label>
                    <div className="mt-2">
                      <GlassSelect
                        ariaLabel="选择公共词库"
                        variant="field"
                        value={selectedVocab}
                        onChange={(v) => setSelectedVocab(v)}
                        options={books.map((b) => ({
                          value: b.id,
                          label: b.name,
                          badge: `${Number(b.total_words).toLocaleString()} 词`,
                          description: b.subtitle,
                        }))}
                      />
                    </div>
                  </div>
                  <div className="inline-flex h-11 items-center rounded-2xl bg-black/[0.045] p-1">
                    <button
                      type="button"
                      onClick={() => setPublicScope("chapter")}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                        publicScope === "chapter"
                          ? "bg-white text-[#101113] shadow-xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      按章节顺序练
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublicScope("random")}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                        publicScope === "random"
                          ? "bg-white text-[#101113] shadow-xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      全书随机抽测
                    </button>
                  </div>
                </div>

                {publicScope === "chapter" ? (
                  <div className="rounded-[24px] border border-white/70 bg-white/60 p-4 backdrop-blur-md">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-[#0066d6]" />
                        <span className="text-xs font-semibold text-[#101113]">
                          章节分区（共 {chaptersData?.total_chapters || "—"} 章 · 点击任意章即刻开练/续学）
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#696a6d]">
                        <span>每章词数：</span>
                        {[20, 30, 50].map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateCfg({ chapterSize: sz })}
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition ${
                              cfg.chapterSize === sz
                                ? "bg-[#1d1d1f] text-white"
                                : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.1]"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    {chaptersLoading ? (
                      <p className="py-8 text-center text-xs text-[#696a6d]">正在切分章节与读取续学进度…</p>
                    ) : chaptersData?.chapters?.length ? (
                      <div className="mt-3 grid max-h-[320px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                        {chaptersData.chapters.map((ch: any) => (
                          <button
                            key={ch.chapter_index}
                            type="button"
                            onClick={() => handleClickChapter(ch)}
                            className={`group rounded-2xl border p-3 text-left transition ${
                              ch.in_progress
                                ? "border-[#0066d6]/40 bg-[#0066d6]/[0.06] hover:bg-[#0066d6]/[0.11]"
                                : ch.is_finished
                                ? "border-emerald-500/35 bg-emerald-50/70 hover:bg-emerald-50"
                                : "border-black/[0.07] bg-white/80 hover:border-[#1d1d1f]/30 hover:bg-white"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-[#101113]">{ch.label}</span>
                              {ch.last_accuracy !== null && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                    ch.last_accuracy >= 80
                                      ? "bg-emerald-500/15 text-emerald-700"
                                      : "bg-amber-500/15 text-amber-700"
                                  }`}
                                >
                                  {ch.last_accuracy}%
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-[10px] text-[#8e8e93]">
                              第 {ch.range_label} 词
                            </p>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07]">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  ch.is_finished
                                    ? "bg-emerald-500"
                                    : ch.in_progress
                                    ? "bg-[#0066d6]"
                                    : "bg-[#1d1d1f]"
                                }`}
                                style={{ width: `${ch.progress_pct}%` }}
                              />
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#696a6d]">
                              <span>
                                {ch.is_finished
                                  ? `已完成 (${ch.completed_rounds || 1} 轮)`
                                  : ch.in_progress
                                  ? `续学 ${ch.completed_count}/${ch.word_count}`
                                  : `${ch.word_count} 词`}
                              </span>
                              <ChevronRight className="h-3 w-3 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="py-6 text-center text-xs text-[#8e8e93]">暂无章节数据</p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#696a6d]">每轮随机抽测题量</label>
                      <div className="mt-2 flex gap-2">
                        {[10, 20, 30, 50].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setQuestionCount(n)}
                            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                              questionCount === n
                                ? "bg-[#1d1d1f] text-white"
                                : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.1]"
                            }`}
                          >
                            {n} 题
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={startSession}
                      className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white"
                    >
                      开始随机抽测
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Personal Vocab Selector */}
            {sourceKind === "personal" && (
              <div>
                <label className="block text-xs font-medium text-[#696a6d]">选择我的自建词库</label>
                <div className="mt-2">
                  <GlassSelect
                    ariaLabel="选择我的自建词库"
                    variant="field"
                    value={selectedPersonalId}
                    onChange={(v) => setSelectedPersonalId(v)}
                    placeholder="请先创建自建词库"
                    options={personalVocabs.map((v) => ({
                      value: v.id,
                      label: v.name,
                      badge: `${v.word_count} 词`,
                    }))}
                  />
                </div>
              </div>
            )}

            {/* Start button for wrong / new / personal */}
            {sourceKind !== "public" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#696a6d]">每轮题量</label>
                  <div className="mt-2 flex gap-2">
                    {[10, 20, 30, 50].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setQuestionCount(n)}
                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                          questionCount === n
                            ? "bg-[#1d1d1f] text-white"
                            : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.1]"
                        }`}
                      >
                        {n} 题
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startSession}
                  className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white"
                >
                  开始本轮练习
                </button>
              </div>
            )}
          </div>
        ) : done ? (
          /* SESSION SUMMARY & REVIEW SHEET */
          <div className="mt-8">
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#059669]" />
              <h2 className="mt-3 text-xl font-semibold text-[#101113]">本轮练习完成</h2>
              <p className="mt-1 text-xs text-[#696a6d]">{sessionLabel}</p>
              <p className="mt-2 text-sm text-[#52525b]">
                正确 <strong className="text-emerald-700">{correctCount}</strong> 题 · 错误{" "}
                <strong className="text-red-600">{wrongCount}</strong> 题 · 正确率{" "}
                <strong className="text-[#101113]">
                  {Math.round((correctCount / Math.max(1, correctCount + wrongCount)) * 100)}%
                </strong>
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                {wrongReviewItems.length > 0 && (
                  <button
                    type="button"
                    onClick={retryWrongWordsFromSession}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#bd541d] px-5 text-xs font-medium text-white shadow-xs hover:brightness-110"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> 立刻复刷本轮 {wrongReviewItems.length} 个错词
                  </button>
                )}
                {activeChapterMeta && activeChapterMeta.chapterIndex < activeChapterMeta.totalChapters && (
                  <button
                    type="button"
                    onClick={() => startChapterSession(activeChapterMeta.chapterIndex + 1, false)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-medium text-white"
                  >
                    下一章（第 {activeChapterMeta.chapterIndex + 1} 章） →
                  </button>
                )}
                <button
                  type="button"
                  onClick={exitSession}
                  className="inline-flex h-11 items-center rounded-full border border-black/[0.1] bg-white/80 px-5 text-xs font-medium text-[#101113] hover:bg-white"
                >
                  返回章节/模式选择
                </button>
                <Link
                  href="/study-tools/wrong-words"
                  className="inline-flex h-11 items-center rounded-full border border-black/[0.1] bg-white/80 px-5 text-xs font-medium text-[#101113] hover:bg-white"
                >
                  查看错词本
                </Link>
              </div>
            </div>

            {/* Detailed Answer Sheet */}
            {reviewItems.length > 0 && (
              <div className="mt-6 rounded-[24px] border border-black/[0.06] bg-white/65 p-4">
                <p className="text-xs font-semibold text-[#101113]">本轮作答复盘（共 {reviewItems.length} 词）</p>
                <div className="mt-3 max-h-[280px] space-y-2 overflow-y-auto pr-1">
                  {reviewItems.map((it, idx) => (
                    <div
                      key={`${it.word}_${idx}`}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                        it.is_correct ? "bg-emerald-50/70" : "bg-red-50/80"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <strong className="text-[#101113]">{it.word}</strong>
                          <span className="text-[11px] text-[#696a6d]">{it.phonetic}</span>
                          {!it.is_correct && (
                            <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-700">
                              你的作答：{it.user_answer || "空"}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#52525b]">{it.meaning}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openWordInspector({ id: it.word_id, word: it.word, phonetic: it.phonetic, meaning: it.meaning }, "etymology")}
                          className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#7c3aed] hover:bg-white"
                        >
                          <ScrollText className="h-3 w-3" /> 词源
                        </button>
                        <button
                          type="button"
                          onClick={() => openWordInspector({ id: it.word_id, word: it.word, phonetic: it.phonetic, meaning: it.meaning }, "basic_memory")}
                          className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#1759a8]"
                        >
                          <Sparkles className="h-3 w-3" /> 速记卡
                        </button>
                        <button
                          type="button"
                          onClick={() => speakWord(it.word, { accent: cfg.accent, rate: cfg.playSpeed })}
                          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                          aria-label={`朗读 ${it.word}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : current ? (
          /* ACTIVE PRACTICE CARD */
          <div className="mt-6">
            {/* Session Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#696a6d]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 font-medium text-[#101113]">
                  {MODE_META.find((m) => m.id === mode)?.title}
                </span>
                <span className="truncate font-medium text-[#3f3f46]">{sessionLabel}</span>
                <span className="font-mono">
                  第 {index + 1} / {words.length} 题
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span>
                  正确 <strong className="text-emerald-700">{correctCount}</strong> · 错误{" "}
                  <strong className="text-red-600">{wrongCount}</strong>
                </span>
                {failedSyncCount > 0 && (
                  <button
                    type="button"
                    disabled={retryingQueue}
                    onClick={flushFailedSubmissions}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                  >
                    <RefreshCw className={`h-3 w-3 ${retryingQueue ? "animate-spin" : ""}`} />
                    待同步 {failedSyncCount} 条
                  </button>
                )}
                <button
                  type="button"
                  onClick={exitSession}
                  className="text-[#0066d6] hover:underline"
                >
                  退出本轮
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
              <div
                className="h-full rounded-full bg-[#1d1d1f] transition-all"
                style={{ width: `${((index + 1) / words.length) * 100}%` }}
              />
            </div>

            {/* Continuous Dictation Live Banner */}
            {cfg.continuousMode && mode === "dictation" && feedback === "idle" && (
              <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#0066d6]/[0.08] px-4 py-2 text-xs text-[#0055b8]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Headphones className="h-3.5 w-3.5" />
                  {continuousPaused
                    ? "连续听写已暂停"
                    : continuousCountdown !== null
                    ? `请抓紧拼写，${continuousCountdown} 秒后自动判题并进入下一词…`
                    : `连续听写播放中（第 ${Math.max(1, audioPlayCount)} 遍 · ${cfg.playSpeed}x）`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (continuousPaused) {
                      setContinuousPaused(false);
                    } else {
                      stopAudioLoop();
                      setContinuousPaused(true);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#101113] shadow-2xs"
                >
                  {continuousPaused ? (
                    <>
                      <Play className="h-3 w-3" /> 继续
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3" /> 暂停
                    </>
                  )}
                </button>
              </div>
            )}

            {/* MODE: CHOICE & LISTEN_CHOICE */}
            {mode === "choice" || mode === "listen_choice" ? (
              <div className="mt-5">
                <div className="rounded-[26px] border border-white/70 bg-white/65 p-7 text-center shadow-2xs backdrop-blur-md">
                  {mode === "choice" || feedback !== "idle" ? (
                    <>
                      <h2 className="font-en-display text-3xl font-semibold tracking-tight text-[#101113]">
                        {current.word}
                      </h2>
                      {current.phonetic && (
                        <p className="mt-1 text-xs text-[#696a6d]">{current.phonetic}</p>
                      )}
                    </>
                  ) : (
                    <div className="py-2">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0066d6]/12 text-[#0066d6]">
                        <Headphones className="h-7 w-7" />
                      </div>
                      <p className="mt-2.5 text-sm font-medium text-[#101113]">
                        纯听音辨义 · 请根据发音选择对应中文释义
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8e8e93]">
                        {cfg.accent === "en-GB" ? "英音" : "美音"} · {cfg.playSpeed}x · 已播放{" "}
                        {Math.max(1, audioPlayCount)} 遍
                      </p>
                    </div>
                  )}

                  <div className="mt-4 flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakWord(current.word, { accent: cfg.accent, rate: cfg.playSpeed })}
                      className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> 再听一遍 (F2)
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {choiceOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={feedback !== "idle"}
                      onClick={() => submitAnswer(opt, opt === current.meaning)}
                      className={`rounded-2xl border p-4 text-left text-sm transition ${
                        feedback !== "idle" && opt === current.meaning
                          ? "border-[#16a34a] bg-[#dcfce7] text-[#166534]"
                          : "border-black/[0.08] bg-white/80 hover:border-[#1d1d1f] hover:bg-white"
                      }`}
                    >
                      <span className="mr-2 font-mono text-xs text-[#696a6d]">
                        {["1", "2", "3", "4"][i]}.
                      </span>
                      {opt}
                    </button>
                  ))}
                </div>
                {feedback !== "idle" && (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-11 rounded-full bg-[#0066d6] px-6 text-sm font-medium text-white shadow-xs"
                    >
                      {index + 1 >= words.length ? "查看成绩" : "下一题 (Enter) →"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* MODE: DICTATION & SPELLING */
              <>
                <div className="mt-5 rounded-[26px] border border-white/70 bg-white/65 p-7 text-center shadow-2xs backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakWord(current.word, { accent: cfg.accent, rate: cfg.playSpeed })}
                      className="glass-pill inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-[#101113]"
                    >
                      <Volume2 className="h-4 w-4 text-[#0066d6]" />
                      {mode === "spelling"
                        ? "点此手动听读音（默写不自动播报）"
                        : `重播发音 (${cfg.accent === "en-GB" ? "英" : "美"} ${cfg.playSpeed}x)`}
                    </button>

                    {mode === "dictation" && cfg.blindDictation && feedback === "idle" && (
                      <button
                        type="button"
                        onClick={() => setRevealBlindHint((v) => !v)}
                        className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#52525b]"
                      >
                        {revealBlindHint ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> 隐藏释义
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" /> 偷看释义
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {mode === "dictation" && cfg.blindDictation && !revealBlindHint && feedback === "idle" ? (
                    <p className="mt-4 text-sm text-[#8e8e93]">
                      纯盲听模式已开启 · 请直接听音拼写英文（首字母提示：{current.word[0]}___，共{" "}
                      {current.word.length} 位）
                    </p>
                  ) : (
                    <>
                      <p className="mt-4 text-lg font-semibold text-[#101113]">
                        {current.pos ? `${current.pos} ` : ""}
                        {current.meaning}
                      </p>
                      {current.example_cn && (
                        <p className="mt-1 text-xs text-[#696a6d]">{current.example_cn}</p>
                      )}
                    </>
                  )}

                  {/* Active Grading Rules Indicator */}
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[10px] text-[#8e8e93]">
                    <span>{cfg.ignoreCase ? "忽略大小写" : "区分大小写"}</span>
                    <span>·</span>
                    <span>{cfg.acceptUkUs ? "英美拼写互通" : "严格拼写"}</span>
                    {cfg.ieltsNumberMode && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-[#0066d6]">雅思数字/单位智能判题已开</span>
                      </>
                    )}
                    {cfg.autoSubmit && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-emerald-700">拼对 0.7s 自动提交</span>
                      </>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSpellSubmit} className="mt-5 flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={feedback !== "idle"}
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder={
                      cfg.ieltsNumberMode
                        ? "输入英文拼写、数字或单位（支持 twenty-one/21、5 kg 等）…"
                        : "请输入英文单词拼写…"
                    }
                    className="h-12 flex-1 rounded-2xl border border-black/[0.12] bg-white/85 px-4 font-en-display text-base outline-none backdrop-blur-sm focus:border-[#0066d6]"
                  />
                  {feedback === "idle" ? (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="h-12 rounded-2xl bg-[#1d1d1f] px-6 text-sm font-medium text-white disabled:opacity-45"
                    >
                      提交
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-12 rounded-2xl bg-[#0066d6] px-6 text-sm font-medium text-white"
                    >
                      {index + 1 >= words.length ? "查看成绩" : "下一题"}
                    </button>
                  )}
                </form>
              </>
            )}

            {/* Answer Feedback Banner */}
            {feedback !== "idle" && (
              <div
                className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 text-sm ${
                  feedback === "correct"
                    ? "bg-[#dcfce7] text-[#166534]"
                    : "bg-[#fee2e2] text-[#991b1b]"
                }`}
              >
                <div className="flex items-center gap-2">
                  {feedback === "correct" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {feedback === "correct"
                      ? `回答正确！${current.word} ${current.phonetic || ""}${
                          lastMatchedCandidate &&
                          lastMatchedCandidate.toLowerCase() !== current.word.toLowerCase()
                            ? `（已认可等价拼写：${lastMatchedCandidate}）`
                            : ""
                        }`
                      : `正确答案：${current.word} ${current.phonetic || ""} — ${current.meaning}`}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openWordInspector(current, "etymology")}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-white/85 px-3 text-xs font-medium text-[#5b21b6] shadow-2xs transition hover:bg-white"
                  >
                    <ScrollText className="h-3.5 w-3.5" /> 看词源典故
                  </button>
                  <button
                    type="button"
                    onClick={() => openWordInspector(current, "basic_memory")}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-white/85 px-3 text-xs font-medium text-[#0055b8] shadow-2xs transition hover:bg-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> 开速记卡
                  </button>
                  {!cfg.soundEffects && <VolumeX className="h-3.5 w-3.5 opacity-50" />}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Practice Statistics & History Sidebar */}
      <aside className="space-y-4">
        {summary && (
          <div className="glass-panel rounded-[26px] p-5">
            <h2 className="text-sm font-semibold text-[#101113]">累计练习成绩</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="glass-subcard rounded-xl p-3">
                <p className="text-[11px] text-[#696a6d]">完成轮次</p>
                <strong className="text-lg font-semibold">{summary.total_sessions} 次</strong>
              </div>
              <div className="glass-subcard rounded-xl p-3">
                <p className="text-[11px] text-[#696a6d]">平均正确率</p>
                <strong className="text-lg font-semibold text-[#059669]">{summary.accuracy}%</strong>
              </div>
            </div>
          </div>
        )}

        <div className="glass-panel rounded-[26px] p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101113]">
            <History className="h-4 w-4" /> 最近练习记录
          </h2>
          {history.length ? (
            <ul className="mt-3 space-y-2">
              {history.slice(0, 8).map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#101113]">
                      {h.vocabulary_name}
                      {h.chapter_index ? ` · 第${h.chapter_index}章` : ""}
                    </p>
                    <p className="text-[11px] text-[#8e8e93]">
                      {formatZhDateTime(h.completed_at || h.started_at)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      h.accuracy >= 80
                        ? "bg-[#dcfce7] text-[#166534]"
                        : "bg-[#fef3c7] text-[#b45309]"
                    }`}
                  >
                    {h.accuracy}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-center text-xs text-[#8e8e93]">完成一轮练习后将自动记录在此</p>
          )}
        </div>

        {/* Pro Grader Quick Tips */}
        <div className="glass-panel rounded-[26px] p-5 text-xs text-[#52525b]">
          <p className="font-semibold text-[#101113]">智能判题与快捷键小贴士</p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed">
            <li>• 支持 <strong>连字符/空格</strong>（well-known = well known）、<strong>千位逗号</strong>（1,000 = 1000）与变音符兼容。</li>
            <li>• 开启「雅思数字/单位判题」支持 <strong>twenty-one = 21</strong>、<strong>1st = first</strong>、<strong>5 kg = 5 kilograms</strong>、<strong>50% = 50 per cent</strong>。</li>
            <li>• 快捷键：<code>F2</code> 重播发音 · <code>Enter</code> 下一题 · <code>1-4</code> 选择题快答。</li>
          </ul>
        </div>
      </aside>

      {/* Chapter Resume vs Restart Modal */}
      {chapterPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-[28px] p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-semibold text-[#101113]">
                {chapterPrompt.label} 已有未完成进度
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
              你上次已练完本章节{" "}
              <strong className="text-[#101113]">
                {chapterPrompt.completedCount} / {chapterPrompt.wordCount}
              </strong>{" "}
              词
              {chapterPrompt.lastAccuracy !== null
                ? `（阶段正确率 ${chapterPrompt.lastAccuracy}%）`
                : ""}
              。请选择继续从剩余单词顺序续学，还是清空进度从第 1 词重新开始？
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setChapterPrompt(null)}
                className="rounded-full border border-black/[0.1] bg-white/80 px-4 py-2 text-xs font-medium text-[#52525b]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => startChapterSession(chapterPrompt.chapterIndex, true)}
                className="rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
              >
                重新开始
              </button>
              <button
                type="button"
                onClick={() => startChapterSession(chapterPrompt.chapterIndex, false)}
                className="rounded-full bg-[#1d1d1f] px-5 py-2 text-xs font-medium text-white"
              >
                继续上次进度
              </button>
            </div>
          </div>
        </div>
      )}
      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        initialTab={panelTab}
        onClose={() => setPanelWord(null)}
        jumpHref={
          panelWord?.vocabulary_id && panelWord.id
            ? `/vocabulary/${panelWord.vocabulary_id}?wordId=${panelWord.id}&q=${encodeURIComponent(panelWord.word)}`
            : panelWord
            ? `/search?q=${encodeURIComponent(panelWord.word)}`
            : undefined
        }
      />
    </main>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">加载中…</div>}>
      <PracticeInner />
    </Suspense>
  );
}
