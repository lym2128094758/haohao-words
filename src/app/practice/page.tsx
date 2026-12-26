"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
  Lightbulb,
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
import { ieltsAiApi, personalVocabApi, practiceApi, statisticsApi, studyToolsApi, vocabApi } from "@/lib/api-client";
import {
  getSpeechPrefs,
  preloadWordAudio,
  setSpeechPrefsLocal,
  speakWord,
  SpeechRuntimeState,
  stopSpeaking,
  subscribeSpeechState,
} from "@/lib/speech";
import {
  ErrorPracticeDraft,
  gradeDictationAnswer,
  playFeedbackTone,
  playKeystrokeClick,
  prepareChapterResumeOrder,
  resolveDraftResumeIndex,
} from "@/lib/dictation-grader";
import {
  assembleClozeSentence,
  buildSentenceCloze,
  CLOZE_CATEGORY_META,
  ClozeCategory,
  FAILURE_ATTRIBUTION_META,
  FailureAttribution,
  gradeSentenceDictation,
  LABEL_MASTERY_META,
  LabelMastery,
  SentenceGradeResult,
  tokenizeSentenceWords,
} from "@/lib/sentence-dictation";
import type { SentencePack } from "@/lib/sentence-curated-data";
import { useToast } from "@/components/ToastProvider";
import { useApp } from "@/components/AppShell";
import { formatZhDateTime } from "@/lib/format";
import { GlassSelect } from "@/components/GlassSelect";
import type { PanelTab, QuickCardWord } from "@/components/WordAiMemoryPanel";
import { recordLocalSpellingMistake } from "@/lib/spelling-pathology";
import type { WrongSentenceItem } from "@/components/PracticeWrongSentencesPanel";
import { ConnectedSpeechText } from "@/components/ConnectedSpeechText";
import {
  CustomSentenceHistoryItem,
  deleteCustomArticleHistory,
  loadCustomArticleHistory,
  READER_HANDOFF_KEY,
  recordLocalStudyIncrement,
  saveCustomArticleHistory,
} from "@/lib/daily-goal";

const PracticeSummarySheet = dynamic(() => import("@/components/PracticeSummarySheet"), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-xs text-[#696a6d]">正在整理本轮复盘…</p>,
});

const PracticeWrongSentencesPanel = dynamic(
  () => import("@/components/PracticeWrongSentencesPanel"),
  {
    ssr: false,
    loading: () => <p className="py-6 text-center text-xs text-[#696a6d]">正在加载精听错句本…</p>,
  }
);

const ConfusableTrainerPanel = dynamic(
  () => import("@/components/ConfusableTrainerPanel"),
  {
    ssr: false,
    loading: () => <p className="py-10 text-center text-xs text-[#696a6d]">正在加载形近易混词专练…</p>,
  }
);

const ShadowingTrainer = dynamic(() => import("@/components/ShadowingTrainer"), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-xs text-[#696a6d]">正在准备影子跟读节奏引擎…</p>,
});

const WordAiMemoryPanel = dynamic(
  () => import("@/components/WordAiMemoryPanel").then((m) => m.WordAiMemoryPanel),
  {
    ssr: false,
    loading: () => (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-[#696a6d]">
        正在展开 AI 记忆与词源百科卡片…
      </div>
    ),
  }
);

const PracticeRhythmPopover = dynamic(
  () => import("@/components/PracticeRhythmPopover").then((m) => m.PracticeRhythmPopover),
  { ssr: false }
);

const StubbornWordsDiagnosisCard = dynamic(
  () => import("@/components/StubbornWordsDiagnosisCard").then((m) => m.StubbornWordsDiagnosisCard),
  { ssr: false }
);

const GUEST_WRONG_SENTENCES_KEY = "haohao_guest_wrong_sentences_v1";

type SourceKind = "public" | "ielts_num" | "wrong" | "new" | "personal";
type PracticeMode = "dictation" | "listen_choice" | "spelling" | "choice" | "sentence" | "confusable";
type PublicScope = "chapter" | "random";
type SentenceSubMode = "recite" | "listen" | "cloze" | "label" | "shadowing";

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
  autoNextDelayMs: 0 | 500 | 900 | 1500;
  wrongReplayCount: 0 | 1 | 2;
  autoSubmitDelayMs: 350 | 700 | 1000;
  emptyEnterSkip: boolean;
  keystrokeFeedback: boolean;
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
  autoNextDelayMs: 0,
  wrongReplayCount: 1,
  autoSubmitDelayMs: 700,
  emptyEnterSkip: false,
  keystrokeFeedback: false,
};

const CONFIG_STORAGE_KEY = "haohao_dictation_config_v1";

interface AnswerReviewItem {
  word_id: number;
  word: string;
  phonetic: string;
  meaning: string;
  example?: string;
  example_cn?: string;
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
  {
    id: "sentence",
    title: "句子听默写",
    badge: "精听/挖空",
    desc: "支持看中文默写、整句听写、4类语义挖空与标记式精听",
  },
];

// 6th shortcut card in the 3x2 mode grid so the grid is completely balanced with zero empty slot!
const IELTS_NUM_QUICK_CARD = {
  title: "雅思数字/单位",
  badge: "60题专项",
  desc: "数字、序数、金额、百分比与英美拼写智能判题（21=twenty-one）",
};

function PracticeInner() {
  const searchParams = useSearchParams();
  const initialSource = (searchParams.get("source") || "public").trim();
  const initialVocab = searchParams.get("vocab") || "cet4-core";
  const initialModeParam = (searchParams.get("mode") || "").trim();
  const toast = useToast();
  const { user } = useApp();

  // Catalog & history
  const [books, setBooks] = useState<any[]>([]);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [activeDraft, setActiveDraft] = useState<ErrorPracticeDraft | null>(null);
  const [stubbornDiagnosis, setStubbornDiagnosis] = useState<any>(null);

  // Selection state
  const [sourceKind, setSourceKind] = useState<SourceKind>(
    ["public", "ielts_num", "wrong", "new", "personal"].includes(initialSource)
      ? (initialSource as SourceKind)
      : "public"
  );
  const [publicScope, setPublicScope] = useState<PublicScope>("chapter");
  const [selectedVocab, setSelectedVocab] = useState(initialVocab);
  const [selectedPersonalId, setSelectedPersonalId] = useState(
    initialSource === "personal" ? initialVocab : ""
  );
  const [mode, setMode] = useState<PracticeMode>(
    ["dictation", "listen_choice", "spelling", "choice", "sentence", "confusable"].includes(
      initialModeParam
    )
      ? (initialModeParam as PracticeMode)
      : "dictation"
  );
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [sentenceSubMode, setSentenceSubMode] = useState<SentenceSubMode>("recite");
  const [showConnectedInFeedback, setShowConnectedInFeedback] = useState<boolean>(true);
  const [sentenceSourceTab, setSentenceSourceTab] = useState<
    "topics" | "books" | "packs" | "custom" | "wrong_sentences"
  >("topics");
  const [wrongSentences, setWrongSentences] = useState<WrongSentenceItem[]>([]);
  const [speechState, setSpeechState] = useState<SpeechRuntimeState>("idle");
  const [sentenceTopics, setSentenceTopics] = useState<
    { id: string; name: string; tagline: string; count: number }[]
  >([]);
  const [totalUniqueSentences, setTotalUniqueSentences] = useState<number>(13749);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("all");
  const [topicSearchQ, setTopicSearchQ] = useState<string>("");
  const [customArticleText, setCustomArticleText] = useState<string>("");
  const [customHistory, setCustomHistory] = useState<CustomSentenceHistoryItem[]>([]);
  const [translatingCustom, setTranslatingCustom] = useState<boolean>(false);
  const [customTranslateHint, setCustomTranslateHint] = useState<string>("");
  const [sentenceBookId, setSentenceBookId] = useState<string>("ielts-high");
  const [sentenceBookScope, setSentenceBookScope] = useState<"chapter" | "random">("chapter");
  const [sentenceChapterIdx, setSentenceChapterIdx] = useState<number>(1);
  const [sentenceCount, setSentenceCount] = useState<number>(15);
  const [sentenceBookMeta, setSentenceBookMeta] = useState<{
    total_sentences: number;
    total_chapters: number;
    book_name: string;
  } | null>(null);
  const [sentenceLoading, setSentenceLoading] = useState<boolean>(false);
  const [curatedPacks, setCuratedPacks] = useState<SentencePack[]>([]);
  const [curatedPacksLoading, setCuratedPacksLoading] = useState<boolean>(false);
  const [selectedSentencePackId, setSelectedSentencePackId] = useState<string>("exam_writing");
  const [sentenceGrade, setSentenceGrade] = useState<SentenceGradeResult | null>(null);
  // Semantic Cloze & Label Listening states (inspired by idictation /essaylisten & /labellisten)
  const [clozeCategories, setClozeCategories] = useState<ClozeCategory[]>([
    "answer_expression",
    "key_constraint",
  ]);
  const [clozeAnswers, setClozeAnswers] = useState<Record<string, string>>({});
  const clozeInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [labelAttributions, setLabelAttributions] = useState<FailureAttribution[]>([]);
  const [labelSessionLog, setLabelSessionLog] = useState<
    { word: string; mastery: LabelMastery; reasons: FailureAttribution[] }[]
  >([]);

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

  useEffect(() => subscribeSpeechState(setSpeechState), []);

  // Load saved custom sentence history & consume one-shot handoff from /reader
  useEffect(() => {
    setCustomHistory(loadCustomArticleHistory());
    if (typeof window === "undefined") return;
    if (initialSource === "wrong_sentences") {
      setMode("sentence");
      setSentenceSourceTab("wrong_sentences");
      return;
    }
    if (initialSource === "custom") {
      setMode("sentence");
      setSentenceSourceTab("custom");
      try {
        const raw = sessionStorage.getItem(READER_HANDOFF_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.text) {
            setCustomArticleText(String(parsed.text));
            toast.success("已导入外刊原文，点下方按钮立即逐句精听");
          }
          sessionStorage.removeItem(READER_HANDOFF_KEY);
        }
      } catch {}
    }
  }, [initialSource, toast]);

  // Load Wrong Sentences Book (server-backed when logged in, localStorage for guests)
  const loadWrongSentences = useCallback(async () => {
    if (user) {
      try {
        const res = await studyToolsApi.getWrongSentences();
        setWrongSentences(res.data || []);
        return;
      } catch {}
    }
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(GUEST_WRONG_SENTENCES_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setWrongSentences(parsed);
      } catch {}
    }
  }, [user]);

  useEffect(() => {
    loadWrongSentences();
  }, [loadWrongSentences]);

  const recordWrongSentence = useCallback(
    async (
      item: { word: string; phonetic?: string; meaning?: string; example?: string; example_cn?: string },
      reasons: string[] = []
    ) => {
      const sentence = String(item.example || "").trim();
      if (sentence.length < 3) return;
      const payload = {
        sentence,
        translation: item.example_cn || item.meaning || "",
        word: item.word || "",
        phonetic: item.phonetic || "",
        meaning: item.meaning || "",
        reasons,
        source_mode: sentenceSubMode,
      };
      if (user) {
        try {
          const res = await studyToolsApi.saveWrongSentence(payload);
          if (res.data) {
            setWrongSentences((prev) => [
              res.data,
              ...prev.filter((x) => x.id !== res.data.id),
            ]);
          }
          return;
        } catch {}
      }
      if (typeof window !== "undefined") {
        setWrongSentences((prev) => {
          const key = sentence.toLowerCase().replace(/\s+/g, " ");
          const existing = prev.find((x) => x.sentence.toLowerCase().replace(/\s+/g, " ") === key);
          let next: WrongSentenceItem[];
          if (existing) {
            const mergedReasons = Array.from(new Set([...(existing.reasons || []), ...reasons])).slice(0, 5);
            const updated: WrongSentenceItem = {
              ...existing,
              wrong_count: (existing.wrong_count || 1) + 1,
              reasons: mergedReasons,
              last_wrong_at: new Date().toISOString(),
            };
            next = [updated, ...prev.filter((x) => x.id !== existing.id)];
          } else {
            const created: WrongSentenceItem = {
              id: `gws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              sentence,
              translation: payload.translation,
              word: payload.word,
              phonetic: payload.phonetic,
              meaning: payload.meaning,
              reasons,
              wrong_count: 1,
              last_wrong_at: new Date().toISOString(),
            };
            next = [created, ...prev].slice(0, 150);
          }
          try {
            localStorage.setItem(GUEST_WRONG_SENTENCES_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    },
    [sentenceSubMode, user]
  );

  const removeWrongSentence = useCallback(
    async (id: string) => {
      if (user && !id.startsWith("gws_")) {
        await studyToolsApi.deleteWrongSentence(id).catch(() => {});
      }
      setWrongSentences((prev) => {
        const next = prev.filter((x) => x.id !== id);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(GUEST_WRONG_SENTENCES_KEY, JSON.stringify(next));
          } catch {}
        }
        return next;
      });
      toast.success("已从精听错句本移出");
    },
    [toast, user]
  );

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
          autoNextDelayMs: [0, 500, 900, 1500].includes(d.autoNextDelayMs)
            ? d.autoNextDelayMs
            : prev.autoNextDelayMs,
          wrongReplayCount: [0, 1, 2].includes(d.wrongReplayCount)
            ? d.wrongReplayCount
            : prev.wrongReplayCount,
          autoSubmitDelayMs: [350, 700, 1000].includes(d.autoSubmitDelayMs)
            ? d.autoSubmitDelayMs
            : prev.autoSubmitDelayMs,
          emptyEnterSkip:
            typeof d.emptyEnterSkip === "boolean" ? d.emptyEnterSkip : prev.emptyEnterSkip,
          keystrokeFeedback:
            typeof d.keystrokeFeedback === "boolean"
              ? d.keystrokeFeedback
              : prev.keystrokeFeedback,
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
          autoNextDelayMs: next.autoNextDelayMs,
          wrongReplayCount: next.wrongReplayCount,
          autoSubmitDelayMs: next.autoSubmitDelayMs,
          emptyEnterSkip: next.emptyEnterSkip,
          keystrokeFeedback: next.keystrokeFeedback,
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
    statisticsApi
      .getStubbornWords()
      .then((r) => setStubbornDiagnosis(r.data || null))
      .catch(() => {});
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
      setSentenceGrade(null);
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

  // Auto-launch one-shot handoff word batches from /etymology root family or /statistics 7-day weak review
  useEffect(() => {
    if (initialSource !== "handoff" || sessionId || autoLaunchedDraftRef.current) return;
    if (typeof window === "undefined") return;
    try {
      const raw = sessionStorage.getItem("haohao_practice_custom_words_handoff");
      if (!raw) return;
      sessionStorage.removeItem("haohao_practice_custom_words_handoff");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.words) && parsed.words.length > 0) {
        autoLaunchedDraftRef.current = true;
        launchSessionWithWords({
          list: parsed.words,
          vocabTag: "__handoff__",
          label: String(parsed.label || `专项词单听写（${parsed.words.length} 词）`),
          overrideMode: "dictation",
        });
      }
    } catch {}
  }, [initialSource, sessionId, launchSessionWithWords]);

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

  // Load 11 topic pools (12,463 unique bilingual sentences)
  useEffect(() => {
    if (mode !== "sentence") return;
    let alive = true;
    practiceApi
      .getSentenceTopics()
      .then((res) => {
        if (!alive) return;
        setSentenceTopics(res.data?.topics || []);
        if (res.data?.total_unique_sentences) {
          setTotalUniqueSentences(res.data.total_unique_sentences);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [mode]);

  // Start sentence practice from the 12,463-sentence topic/search pool
  const startTopicSentenceSession = useCallback(async () => {
    setSentenceLoading(true);
    try {
      const res = await practiceApi.getSentences({
        topic: selectedTopicId,
        q: topicSearchQ.trim() || undefined,
        mode: "random",
        limit: sentenceCount,
      });
      const data = res.data;
      if (!data?.items?.length) {
        toast.error("当前主题或关键词下未找到匹配双语句，请换一个关键词试试");
        return;
      }
      setClozeAnswers({});
      setLabelAttributions([]);
      setLabelSessionLog([]);
      await launchSessionWithWords({
        list: data.items,
        vocabTag: data.vocab_id,
        label: `${data.book_name}（${data.items.length} / ${data.total_sentences} 句）`,
        overrideMode: "sentence",
      });
    } catch {
      toast.error("提取主题双语句失败，请重试");
    } finally {
      setSentenceLoading(false);
    }
  }, [launchSessionWithWords, selectedTopicId, sentenceCount, toast, topicSearchQ]);

  // AI one-click bilingual translation for pasted custom English passages
  const translateCustomArticle = useCallback(async () => {
    setCustomTranslateHint("");
    const raw = customArticleText.trim();
    if (!raw) {
      toast.error("请先粘贴一段英文原文");
      return;
    }
    if (!user) {
      setCustomTranslateHint("登录后即可一键补齐逐句中文翻译（免登录仍可直接听写/挖空）");
      return;
    }

    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const hasPipes = lines.some((l) => l.includes("|") || l.includes("｜"));
    const entries: { en: string; zh: string }[] = [];

    if (hasPipes) {
      for (const line of lines) {
        const [enRaw, cnRaw] = line.split(/[|｜]/);
        const en = (enRaw || "").trim();
        if (en.split(/\s+/).length < 3 || !/[A-Za-z]{2,}/.test(en)) continue;
        entries.push({ en, zh: (cnRaw || "").trim() });
      }
    } else {
      const normalized = raw.replace(/\r?\n+/g, " ");
      const sents = normalized
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.split(/\s+/).length >= 4 && /[A-Za-z]{2,}/.test(s));
      for (const en of sents.slice(0, 30)) {
        entries.push({ en, zh: "" });
      }
    }

    if (!entries.length) {
      toast.error("未识别出有效英文句子（每句至少 4 个英文词）");
      return;
    }

    const needIndices = entries
      .map((item, idx) => (!item.zh ? idx : -1))
      .filter((idx) => idx >= 0)
      .slice(0, 30);

    if (!needIndices.length) {
      toast.info("当前每句都已经有中文翻译啦，可以直接开始默写");
      return;
    }

    setTranslatingCustom(true);
    try {
      const res = await ieltsAiApi.translateSentences(needIndices.map((i) => entries[i].en));
      const translated = res.data?.items || [];
      needIndices.forEach((origIdx, pos) => {
        if (translated[pos]?.zh) {
          entries[origIdx].zh = translated[pos].zh;
        }
      });
      const formatted = entries
        .map((e) => (e.zh ? `${e.en} | ${e.zh}` : e.en))
        .join("\n");
      setCustomArticleText(formatted);
      setCustomHistory(saveCustomArticleHistory(formatted, entries.length));
      toast.success(
        `已补齐 ${translated.filter((x) => x.zh).length} 句中文翻译，可直接玩「看中文默写」`
      );
    } catch (err: any) {
      setCustomTranslateHint(err?.message || "逐句翻译失败，请稍后重试");
    } finally {
      setTranslatingCustom(false);
    }
  }, [customArticleText, toast, user]);

  // Auto-split ANY pasted English article / listening transcript into sentences for instant dictation!
  const startCustomArticleSession = useCallback(async () => {
    const raw = customArticleText.trim();
    if (!raw) {
      toast.error("请先粘贴一段英文文章、雅思听力原文或 TED 演讲稿");
      return;
    }
    const parsed: any[] = [];
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let idSeed = 980001;

    // Support both "English | 中文" per-line format AND raw English paragraph auto-splitting
    const hasBilingualPipes = lines.some((l) => l.includes("|") || l.includes("｜"));
    if (hasBilingualPipes) {
      for (const line of lines) {
        const [enRaw, cnRaw] = line.split(/[|｜]/);
        const en = (enRaw || "").trim();
        if (en.split(/\s+/).length < 3) continue;
        const focus =
          en
            .replace(/[^A-Za-z\s-]/g, " ")
            .split(/\s+/)
            .filter((w) => w.length >= 5)
            .sort((a, b) => b.length - a.length)[0] || en.split(/\s+/)[0];
        parsed.push({
          id: idSeed++,
          word: focus,
          phonetic: "",
          pos: "",
          meaning: (cnRaw || "").trim() || "自定义导入精听句",
          example: en,
          example_cn: (cnRaw || "").trim() || "（自定义原文导入 · 请听音精听或点击上方听示范）",
        });
      }
    } else {
      const normalized = raw.replace(/\r?\n+/g, " ");
      const sents = normalized
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.split(/\s+/).length >= 4 && /[A-Za-z]{2,}/.test(s));
      for (const en of sents.slice(0, 60)) {
        const focus =
          en
            .replace(/[^A-Za-z\s-]/g, " ")
            .split(/\s+/)
            .filter((w) => w.length >= 5)
            .sort((a, b) => b.length - a.length)[0] || en.split(/\s+/)[0];
        parsed.push({
          id: idSeed++,
          word: focus,
          phonetic: "",
          pos: "",
          meaning: "自定义原文精听",
          example: en,
          example_cn: "（自定义导入原文 · 支持整句听写、语义挖空与标记精听）",
        });
      }
    }

    if (!parsed.length) {
      toast.error("未能识别出有效英文句子（每句至少 4 个英文词）");
      return;
    }

    setCustomHistory(saveCustomArticleHistory(raw, parsed.length));
    setClozeAnswers({});
    setLabelAttributions([]);
    setLabelSessionLog([]);
    await launchSessionWithWords({
      list: parsed,
      vocabTag: "__custom_article__",
      label: `自定义导入原文自动断句（共 ${parsed.length} 句）`,
      overrideMode: "sentence",
    });
  }, [customArticleText, launchSessionWithWords, toast]);

  // Load metadata (sentence count & chapters) when browsing 24-book bilingual sentence bank
  useEffect(() => {
    if (mode !== "sentence" || sentenceSourceTab !== "books") return;
    let alive = true;
    practiceApi
      .getSentences({ vocab: sentenceBookId, mode: "chapter", chapter: 1, chapterSize: sentenceCount })
      .then((res) => {
        if (!alive) return;
        setSentenceBookMeta({
          total_sentences: res.data.total_sentences,
          total_chapters: res.data.total_chapters,
          book_name: res.data.book_name,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [mode, sentenceSourceTab, sentenceBookId, sentenceCount]);

  // Start sentence practice from ANY of the 24 full books (91,503 bilingual sentences!)
  const startBookSentenceSession = useCallback(async () => {
    setSentenceLoading(true);
    try {
      const res = await practiceApi.getSentences({
        vocab: sentenceBookId,
        mode: sentenceBookScope,
        chapter: sentenceChapterIdx,
        chapterSize: sentenceCount,
        limit: sentenceCount,
      });
      const data = res.data;
      if (!data?.items?.length) {
        toast.error("该词库当前范围内没有可用的中英双语例句");
        return;
      }
      setClozeAnswers({});
      setLabelAttributions([]);
      setLabelSessionLog([]);
      const subLabel =
        sentenceSubMode === "recite"
          ? "看中文默写句"
          : sentenceSubMode === "listen"
          ? "听音写整句"
          : sentenceSubMode === "cloze"
          ? "语义挖空听写"
          : sentenceSubMode === "label"
          ? "标记式精听"
          : "影子跟读";
      await launchSessionWithWords({
        list: data.items,
        vocabTag: sentenceBookId,
        label: `${data.book_name} · ${
          sentenceBookScope === "chapter" ? `第 ${data.chapter_index} 组例句` : "随机双语句"
        } (${subLabel})`,
        overrideMode: "sentence",
      });
    } catch {
      toast.error("加载双语例句失败，请重试");
    } finally {
      setSentenceLoading(false);
    }
  }, [
    launchSessionWithWords,
    sentenceBookId,
    sentenceBookScope,
    sentenceChapterIdx,
    sentenceCount,
    sentenceSubMode,
    toast,
  ]);

  // Lazy-load curated sentence packs only when the user opens the Packs tab
  useEffect(() => {
    if (mode !== "sentence" || sentenceSourceTab !== "packs" || curatedPacks.length > 0) return;
    let cancelled = false;
    setCuratedPacksLoading(true);
    import("@/lib/sentence-curated-data")
      .then((mod) => {
        if (cancelled) return;
        setCuratedPacks(mod.CURATED_SENTENCE_PACKS);
        if (mod.CURATED_SENTENCE_PACKS.length > 0) {
          setSelectedSentencePackId((prev) =>
            mod.CURATED_SENTENCE_PACKS.some((p) => p.id === prev)
              ? prev
              : mod.CURATED_SENTENCE_PACKS[0].id
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCuratedPacksLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, sentenceSourceTab, curatedPacks.length]);

  // Start a curated sentence dictation/recitation pack
  const startSentencePack = useCallback(
    async (packId: string) => {
      const packs =
        curatedPacks.length > 0
          ? curatedPacks
          : (await import("@/lib/sentence-curated-data")).CURATED_SENTENCE_PACKS;
      if (curatedPacks.length === 0) setCuratedPacks(packs);
      const pack = packs.find((p) => p.id === packId) || packs[0];
      if (pack.ieltsModeDefault && !cfg.ieltsNumberMode) {
        updateCfg({ ieltsNumberMode: true });
      }
      const subLabel =
        sentenceSubMode === "recite"
          ? "看中文默写句"
          : sentenceSubMode === "listen"
          ? "听音写整句"
          : sentenceSubMode === "cloze"
          ? "语义挖空听写"
          : sentenceSubMode === "label"
          ? "标记式精听"
          : "影子跟读";
      await launchSessionWithWords({
        list: pack.items,
        vocabTag: `__sentence_${pack.id}__`,
        label: `${pack.name} · ${subLabel}`,
        overrideMode: "sentence",
      });
    },
    [cfg.ieltsNumberMode, curatedPacks, launchSessionWithWords, sentenceSubMode, updateCfg]
  );

  // Start non-chapter session (random public, ielts_num, wrong, new, personal)
  const startSession = useCallback(async () => {
    let list: any[] = [];
    let vocabTag = selectedVocab;
    let label = "";

    if (sourceKind === "ielts_num") {
      if (!cfg.ieltsNumberMode) updateCfg({ ieltsNumberMode: true });
      const { IELTS_NUMBER_UNIT_DRILLS } = await import("@/lib/sentence-curated-data");
      list = IELTS_NUMBER_UNIT_DRILLS.slice(0, Math.min(questionCount, IELTS_NUMBER_UNIT_DRILLS.length));
      vocabTag = "__ielts_num__";
      label = "雅思听力数字 / 单位 / 序数专项";
      await launchSessionWithWords({ list, vocabTag, label });
      return;
    } else if (sourceKind === "wrong") {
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
    cfg.ieltsNumberMode,
    launchSessionWithWords,
    mode,
    personalVocabs,
    questionCount,
    selectedPersonalId,
    selectedVocab,
    sourceKind,
    toast,
    updateCfg,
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
          mode === "sentence"
            ? current.example || current.word
            : mode === "choice" || mode === "listen_choice"
            ? current.meaning
            : current.word,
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
          example: current.example || "",
          example_cn: current.example_cn || "",
          user_answer: userAnswer,
          is_correct: ok,
          reportOk,
          payload,
        },
      ]);

      recordLocalStudyIncrement(mode === "sentence" ? "sentence" : "word", 1);

      if (!ok && mode !== "sentence") {
        recordLocalSpellingMistake({
          word_id: current.id,
          word: current.word,
          phonetic: current.phonetic || "",
          meaning: current.meaning || "",
          vocabulary_id: activeChapterMeta?.vocabId || selectedVocab,
          typed: userAnswer,
        });
      }

      if (!ok && mode === "sentence" && current.example) {
        recordWrongSentence(current, sentenceSubMode === "label" ? [...labelAttributions] : []);
      } else if (!ok && current.id < 900000 && user) {
        toast.info(`已自动加入错词本：${current.word}`);
      }

      // Rhythm Feature 1: Auto-advance after correct answer when configured
      if (ok && cfg.autoNextDelayMs > 0 && !cfg.continuousMode) {
        if (continuousNextTimerRef.current) clearTimeout(continuousNextTimerRef.current);
        continuousNextTimerRef.current = setTimeout(() => {
          handleNextRef.current();
        }, cfg.autoNextDelayMs);
      }

      // Rhythm Feature 2: Auto-replay correct pronunciation 1–2 times on wrong answer
      if (!ok && cfg.wrongReplayCount > 0) {
        const replayToken = playTokenRef.current;
        const targetAudio =
          mode === "sentence" ? current.example || current.word : current.word;
        let replaysLeft = cfg.wrongReplayCount;
        const runWrongReplay = () => {
          if (playTokenRef.current !== replayToken || replaysLeft <= 0) return;
          replaysLeft -= 1;
          speakWord(targetAudio, { accent: cfg.accent, rate: cfg.playSpeed }, () => {
            if (playTokenRef.current !== replayToken || replaysLeft <= 0) return;
            replayTimerRef.current = setTimeout(runWrongReplay, 550);
          });
        };
        replayTimerRef.current = setTimeout(runWrongReplay, 260);
      }
    },
    [
      activeChapterMeta,
      cfg.accent,
      cfg.autoNextDelayMs,
      cfg.continuousMode,
      cfg.playSpeed,
      cfg.soundEffects,
      cfg.wrongReplayCount,
      correctCount,
      current,
      isErrorDraftSession,
      labelAttributions,
      mode,
      recordWrongSentence,
      selectedVocab,
      sentenceSubMode,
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
    setSentenceGrade(null);
    setClozeAnswers({});
    setLabelAttributions([]);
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
      // Rule #4: 默写模式 & 看中文默写句 不触发自动播报
      if (mode === "spelling" || (mode === "sentence" && sentenceSubMode === "recite")) return;
      // In 看词选义, play once cleanly if user didn't disable
      const isLoopMode =
        mode === "dictation" ||
        mode === "listen_choice" ||
        (mode === "sentence" && (sentenceSubMode === "listen" || sentenceSubMode === "cloze" || sentenceSubMode === "label"));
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
      sentenceSubMode,
      stopAudioLoop,
    ]
  );

  // Trigger audio loop whenever active word changes & preload next word's audio cleanly
  useEffect(() => {
    if (!sessionId || done || !current) {
      stopAudioLoop();
      return;
    }
    const targetAudioText =
      mode === "sentence"
        ? current.example || `Please remember the word ${current.word}.`
        : current.word;
    activeWordKeyRef.current = `${sessionId}:${index}:${current.id}:${current.word}`;
    setAudioPlayCount(0);
    // Preload next 2 items (sentences OR words) so switching to the next question plays with zero wait!
    if (mode === "sentence") {
      const next1 = words[index + 1]?.example;
      const next2 = words[index + 2]?.example;
      if (next1) preloadWordAudio(next1, cfg.accent);
      if (next2) preloadWordAudio(next2, cfg.accent);
    } else {
      if (words[index + 1]?.word) preloadWordAudio(words[index + 1].word, cfg.accent);
      if (words[index + 2]?.word) preloadWordAudio(words[index + 2].word, cfg.accent);
    }
    if (feedback === "idle" && !(mode === "sentence" && sentenceSubMode === "shadowing")) {
      startAudioLoopForWord(targetAudioText);
    }
    return () => {
      stopAudioLoop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, done, index, current?.word, mode, sentenceSubMode, continuousPaused]);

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
          }, Math.max(450, cfg.autoNextDelayMs || 750));
        }
      }
    }, cfg.autoSubmitDelayMs);

    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
    };
  }, [
    cfg.acceptUkUs,
    cfg.autoNextDelayMs,
    cfg.autoSubmit,
    cfg.autoSubmitDelayMs,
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

  const clozeSegments = useMemo(() => {
    if (mode !== "sentence" || sentenceSubMode !== "cloze" || !current) return [];
    return buildSentenceCloze(current.example || current.word, current.word, clozeCategories);
  }, [mode, sentenceSubMode, current, clozeCategories]);

  const clozeBlankIds = useMemo(
    () => clozeSegments.filter((s) => s.blank).map((s) => s.id),
    [clozeSegments]
  );

  const handleSpellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || feedback !== "idle") return;
    if (mode === "sentence") {
      const targetSent = current.example || current.word;
      const raw =
        sentenceSubMode === "cloze"
          ? assembleClozeSentence(clozeSegments, clozeAnswers)
          : input.trim();
      if (!raw && sentenceSubMode !== "cloze" && !cfg.emptyEnterSkip) {
        toast.info("请输入句子后再回车，或在「节奏微调」中开启空回车跳过");
        return;
      }
      const res = gradeSentenceDictation(targetSent, raw, {
        ignoreCase: cfg.ignoreCase,
        ieltsNumberMode: cfg.ieltsNumberMode,
        acceptUkUs: cfg.acceptUkUs,
        passThreshold: 90,
      });
      setSentenceGrade(res);
      await submitAnswer(raw || "（跳过）", res.isPass);
      return;
    }
    const raw = input.trim();
    if (!raw && !cfg.emptyEnterSkip) {
      toast.info("请输入拼写后再回车，或在「节奏微调」中开启空回车跳过");
      return;
    }
    const graded = gradeDictationAnswer(current, raw, {
      ignoreCase: cfg.ignoreCase,
      ieltsNumberMode: cfg.ieltsNumberMode,
      acceptUkUsVariants: cfg.acceptUkUs,
    });
    await submitAnswer(raw || "（跳过）", graded.isCorrect, graded.matchedCandidate);
  };

  const handleLabelMasteryPick = useCallback(
    async (mastery: LabelMastery) => {
      if (!current || feedback !== "idle") return;
      const labelText =
        mastery === "understood" ? "听懂" : mastery === "fuzzy" ? "模糊" : "茫然";
      setLabelSessionLog((prev) => [
        ...prev,
        { word: current.word, mastery, reasons: [...labelAttributions] },
      ]);
      await submitAnswer(
        `[标记精听:${labelText}${labelAttributions.length ? `/${labelAttributions.join(",")}` : ""}]`,
        mastery === "understood"
      );
    },
    [current, feedback, labelAttributions, submitAnswer]
  );

  // Helper in sentence mode: reveal & append the next missing word into the input box
  const handleRevealNextSentenceWord = () => {
    if (!current || feedback !== "idle") return;
    const targetTokens = tokenizeSentenceWords(current.example || current.word);
    const typedTokens = tokenizeSentenceWords(input);
    const nextIdx = typedTokens.length;
    if (nextIdx >= targetTokens.length) return;
    const nextTok = targetTokens[nextIdx];
    setInput((prev) => (prev.trim() ? `${prev.trim()} ${nextTok} ` : `${nextTok} `));
  };

  // Keyboard shortcuts: Enter -> Next after answer; Ctrl+Enter -> Mark mastered & skip;
  // Tab -> Reveal next sentence word; 1-4 -> choice option; Ctrl+Space / F2 -> replay; F3 -> 0.75x slow
  useEffect(() => {
    if (!sessionId || done || !current || panelWord) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (feedback === "idle" && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (user && current.id < 900000) {
          vocabApi.updateWordStatus(current.id, "mastered").catch(() => {});
        }
        toast.success(`已标为已掌握并跳过：${current.word}`);
        handleNext();
        return;
      }
      if (
        feedback === "idle" &&
        e.key === "Tab" &&
        mode === "sentence" &&
        (sentenceSubMode === "listen" || sentenceSubMode === "recite")
      ) {
        e.preventDefault();
        handleRevealNextSentenceWord();
        return;
      }
      if (
        cfg.keystrokeFeedback &&
        feedback === "idle" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        (e.key.length === 1 || e.key === "Backspace")
      ) {
        const el = document.activeElement as HTMLElement | null;
        if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
          playKeystrokeClick();
        }
      }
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
      if (
        mode === "sentence" &&
        sentenceSubMode === "label" &&
        feedback === "idle" &&
        ["1", "2", "3"].includes(e.key)
      ) {
        e.preventDefault();
        const pick: LabelMastery =
          e.key === "1" ? "understood" : e.key === "2" ? "fuzzy" : "blank";
        handleLabelMasteryPick(pick);
        return;
      }
      if ((e.ctrlKey && e.code === "Space") || e.key === "F2") {
        e.preventDefault();
        speakWord(
          mode === "sentence" ? current.example || current.word : current.word,
          { accent: cfg.accent, rate: cfg.playSpeed }
        );
      } else if (e.key === "F3") {
        e.preventDefault();
        speakWord(
          mode === "sentence" ? current.example || current.word : current.word,
          { accent: cfg.accent, rate: 0.75 }
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    cfg.accent,
    cfg.keystrokeFeedback,
    cfg.playSpeed,
    choiceOptions,
    current,
    done,
    feedback,
    handleLabelMasteryPick,
    handleNext,
    mode,
    panelWord,
    sentenceSubMode,
    sessionId,
    submitAnswer,
    toast,
    user,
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
      example: x.example || "",
      example_cn: x.example_cn || "",
    }));
    await launchSessionWithWords({
      list,
      vocabTag: mode === "sentence" ? "__wrong_sentences__" : "__wrong__",
      label:
        mode === "sentence"
          ? `本轮错句即刻复刷（${list.length} 句）`
          : `本轮错词即刻复刷（${list.length} 词）`,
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
              六大模式（含整句精听/语义挖空与雅思数字专项）· 章节顺序续学 · 24 条智能判题规则 · 错词草稿续练
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/guides"
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113] hover:bg-white/90"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#0066d6]" /> 备考方法文档
            </Link>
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
              访客体验模式：可免登录畅玩全部 24 本词库章节听写与 6 大模式；登录后自动云端保存续学进度与错词本。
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

        {/* Top Stubborn Words & Spelling Pathology Quick 5-Min Drill */}
        {!sessionId && (
          <div className="mt-5">
            <StubbornWordsDiagnosisCard
              compact
              serverDiagnosis={stubbornDiagnosis}
              onLaunchWords={(picked) => {
                launchSessionWithWords({
                  list: picked.map((w, idx) => ({
                    id: w.word_id > 0 ? w.word_id : 955000 + idx,
                    word: w.word,
                    phonetic: w.phonetic,
                    meaning: w.meaning,
                    vocabulary_id: w.vocabulary_id,
                  })),
                  vocabTag: "__stubborn__",
                  label: `5 分钟顽固错词消灭专练（Top ${picked.length} 词）`,
                  overrideMode: "dictation",
                });
              }}
            />
          </div>
        )}

        {/* SETUP VIEW */}
        {!sessionId ? (
          <div className="mt-6 space-y-5">
            {/* 6 Modes Selector (clean 3x2 grid) + Confusable Trap Trainer Toggle */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#696a6d]">
                  选择练习模式（6 大核心模式）
                </label>
                <button
                  type="button"
                  onClick={() => setMode(mode === "confusable" ? "dictation" : "confusable")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition ${
                    mode === "confusable"
                      ? "bg-[#bd541d] text-white shadow-xs"
                      : "glass-pill-blue text-[#1759a8]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {mode === "confusable" ? "返回常规词句模式" : "形近易混词防踩坑专练"}
                </button>
              </div>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
                <button
                  type="button"
                  onClick={() => {
                    setMode("dictation");
                    setSourceKind("ielts_num");
                    if (!cfg.ieltsNumberMode) updateCfg({ ieltsNumberMode: true });
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    mode === "dictation" && sourceKind === "ielts_num"
                      ? "border-[#0066d6] bg-[#0066d6]/[0.07] shadow-xs"
                      : "border-black/[0.07] bg-white/65 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-semibold text-[#101113]">
                      {IELTS_NUM_QUICK_CARD.title}
                    </strong>
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        mode === "dictation" && sourceKind === "ielts_num"
                          ? "bg-[#0066d6] text-white"
                          : "bg-black/[0.06] text-[#52525b]"
                      }`}
                    >
                      {IELTS_NUM_QUICK_CARD.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#696a6d]">
                    {IELTS_NUM_QUICK_CARD.desc}
                  </p>
                </button>
              </div>
            </div>

            {/* Confusable Words Trap Trainer OR Sentence Pack Panel OR Standard Word Sources */}
            {mode === "confusable" ? (
              <ConfusableTrainerPanel accent={cfg.accent} />
            ) : mode === "sentence" ? (
              <div className="space-y-4 rounded-[24px] border border-white/70 bg-white/60 p-5 backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#101113]">
                      句子精听与默写
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#696a6d]">
                      支持 <code>cannot=can not</code>、<code>50%=50 per cent</code>、<code>$45=45 dollars</code> 与英美拼写容错，可切换整句、语义挖空或标记精听。
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap items-center rounded-full bg-black/[0.05] p-1 text-xs">
                    {(
                      [
                        { id: "recite", label: "看中文默写句" },
                        { id: "listen", label: "听音写整句" },
                        { id: "cloze", label: "语义挖空听写" },
                        { id: "label", label: "标记式精听" },
                        { id: "shadowing", label: "影子跟读" },
                      ] as const
                    ).map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSentenceSubMode(sub.id)}
                        className={`rounded-full px-3 py-1 font-medium transition ${
                          sentenceSubMode === sub.id
                            ? "bg-white text-[#101113] shadow-2xs"
                            : "text-[#696a6d]"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4-Category Cloze Selector when sentenceSubMode === "cloze" */}
                {sentenceSubMode === "cloze" && (
                  <div className="rounded-2xl border border-[#0066d6]/20 bg-[#0066d6]/[0.05] p-3.5">
                    <p className="text-[11px] font-semibold text-[#0055b8]">
                      选择语义挖空内容（空格键跳下一空 · 空白退格回上一空）：
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {CLOZE_CATEGORY_META.map((cat) => {
                        const checked = clozeCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setClozeCategories((prev) =>
                                prev.includes(cat.id)
                                  ? prev.length > 1
                                    ? prev.filter((x) => x !== cat.id)
                                    : prev
                                  : [...prev, cat.id]
                              )
                            }
                            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                              checked
                                ? "bg-[#0066d6] text-white shadow-2xs"
                                : "bg-white/80 text-[#52525b] hover:bg-white"
                            }`}
                            title={cat.desc}
                          >
                            {checked ? "✓ " : "+ "}
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sentenceSubMode === "label" && (
                  <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-2.5 text-[11px] text-amber-900">
                    标记式精听：点击任意单词立即朗读；听完直接按键盘 <strong>1 听懂 / 2 模糊 / 3 茫然</strong>，并可勾选失分原因（词汇量不足 / 语法复杂 / 语速过快）生成精听分布报告。
                  </div>
                )}

                {sentenceSubMode === "shadowing" && (
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2.5 text-[11px] text-emerald-900">
                    影子跟读（Shadowing）：无需麦克风权限！真人英/美音逐词卡拉 OK 高亮领读 + 自动标注连读/弱读 + 留出 1.2 倍空白节奏条让你大声复述，读完自动切下一句。
                  </div>
                )}

                {/* Source Switcher: 4 Massive Sources (Topics 12,463 / 24 Books / 6 Packs / Custom Paste Infinite!) */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                  <div className="inline-flex flex-wrap rounded-full bg-black/[0.05] p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setSentenceSourceTab("topics")}
                      className={`rounded-full px-3 py-1 font-medium transition ${
                        sentenceSourceTab === "topics"
                          ? "bg-[#1d1d1f] text-white shadow-2xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      按主题选句（{totalUniqueSentences.toLocaleString()} 句）
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentenceSourceTab("books")}
                      className={`rounded-full px-3 py-1 font-medium transition ${
                        sentenceSourceTab === "books"
                          ? "bg-[#1d1d1f] text-white shadow-2xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      24 本词库按章抽句
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentenceSourceTab("packs")}
                      className={`rounded-full px-3 py-1 font-medium transition ${
                        sentenceSourceTab === "packs"
                          ? "bg-[#1d1d1f] text-white shadow-2xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      精选金句包（168 句）
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentenceSourceTab("custom")}
                      className={`rounded-full px-3 py-1 font-medium transition ${
                        sentenceSourceTab === "custom"
                          ? "bg-[#0066d6] text-white shadow-2xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      自定义贴文断句（无限）
                    </button>
                    <button
                      type="button"
                      onClick={() => setSentenceSourceTab("wrong_sentences")}
                      className={`rounded-full px-3 py-1 font-medium transition ${
                        sentenceSourceTab === "wrong_sentences"
                          ? "bg-[#bd541d] text-white shadow-2xs"
                          : "text-[#696a6d]"
                      }`}
                    >
                      错句本（{wrongSentences.length}）
                    </button>
                  </div>
                  {sentenceSourceTab === "books" && sentenceBookMeta && (
                    <span className="text-[11px] text-[#52525b]">
                      本书含 <strong className="text-[#0066d6]">{sentenceBookMeta.total_sentences.toLocaleString()}</strong> 条去重双语句 · 共{" "}
                      <strong>{sentenceBookMeta.total_chapters}</strong> 组
                    </span>
                  )}
                </div>

                {sentenceSourceTab === "topics" ? (
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <input
                        value={topicSearchQ}
                        onChange={(e) => setTopicSearchQ(e.target.value)}
                        placeholder="输入任意英文/中文关键词精准搜句（如 climate / student / 经济，留空则按所选主题随机抽）…"
                        className="glass-input h-10 flex-1 rounded-full px-4 text-xs outline-none"
                      />
                      <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-1 text-xs">
                        {[10, 15, 25, 40].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setSentenceCount(n)}
                            className={`rounded-full px-2.5 py-1 font-medium transition ${
                              sentenceCount === n ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                            }`}
                          >
                            {n}句
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {(sentenceTopics.length
                        ? sentenceTopics
                        : [
                            { id: "all", name: "全部主题随机真句", tagline: "横跨 24 本词库的全部双语例句", count: 13749 },
                            { id: "daily", name: "日常口语与生活场景", tagline: "家庭、社交、餐饮、出行高频句", count: 497 },
                            { id: "biz", name: "经济、商业与消费", tagline: "市场、物价、金融、贸易句", count: 488 },
                            { id: "law", name: "社会治理、政策与法律", tagline: "政府政策、法规、公共议题句", count: 412 },
                            { id: "work", name: "职场、面试与项目管理", tagline: "团队、薪资、合同、截止期句", count: 407 },
                            { id: "env", name: "环保、自然与气候", tagline: "能源、生态、污染、气候句", count: 386 },
                          ]
                      ).map((tp) => {
                        const active = selectedTopicId === tp.id;
                        return (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => setSelectedTopicId(tp.id)}
                            className={`rounded-2xl border p-3.5 text-left transition ${
                              active
                                ? "border-[#0066d6] bg-[#0066d6]/[0.08] shadow-2xs"
                                : "border-black/[0.07] bg-white/75 hover:bg-white"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-xs font-semibold text-[#101113]">{tp.name}</strong>
                              <span className="shrink-0 rounded-full bg-black/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0055b8]">
                                {tp.count.toLocaleString()} 句
                              </span>
                            </div>
                            <p className="mt-1 truncate text-[11px] text-[#696a6d]">{tp.tagline}</p>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={sentenceLoading}
                      onClick={startTopicSentenceSession}
                      className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white disabled:opacity-50"
                    >
                      {sentenceLoading
                        ? "正在从 12,463 句真句池抽取…"
                        : `抽取 ${sentenceCount} 句开始${
                            sentenceSubMode === "recite"
                              ? "句子默写"
                              : sentenceSubMode === "listen"
                              ? "整句精听"
                              : sentenceSubMode === "cloze"
                              ? "语义挖空听写"
                              : sentenceSubMode === "label"
                              ? "标记式精听"
                              : "影子跟读"
                          }`}
                    </button>
                  </div>
                ) : sentenceSourceTab === "wrong_sentences" ? (
                  <PracticeWrongSentencesPanel
                    items={wrongSentences}
                    accent={cfg.accent}
                    playSpeed={cfg.playSpeed}
                    isLoggedIn={Boolean(user)}
                    personalVocabs={personalVocabs}
                    subModeLabel={
                      sentenceSubMode === "recite"
                        ? "看中文默写"
                        : sentenceSubMode === "listen"
                        ? "整句精听"
                        : sentenceSubMode === "cloze"
                        ? "语义挖空"
                        : sentenceSubMode === "label"
                        ? "标记精听"
                        : "影子跟读"
                    }
                    onRemove={removeWrongSentence}
                    onSynced={() => loadMeta()}
                    onPracticeAll={async (items) => {
                      const list = items.map((s, idx) => ({
                        id: 970000 + idx,
                        word: s.word || `Sentence ${idx + 1}`,
                        phonetic: s.phonetic || "",
                        meaning: s.meaning || s.translation || "精听错句复刷",
                        example: s.sentence,
                        example_cn: s.translation || "",
                      }));
                      await launchSessionWithWords({
                        list,
                        vocabTag: "__wrong_sentences__",
                        label: `精听错句本复刷（${list.length} 句）`,
                      });
                    }}
                  />
                ) : sentenceSourceTab === "custom" ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#52525b]">
                      粘贴任意英文文章、雅思听力原文、外刊段落或 TED 演讲稿，系统会自动按标点切分成逐句精听任务（也支持每行 <code>英文句子 | 中文翻译</code> 格式导入双语默写！）。
                    </p>
                    <textarea
                      rows={5}
                      value={customArticleText}
                      onChange={(e) => setCustomArticleText(e.target.value)}
                      placeholder="例如直接粘贴整段英文新闻、雅思听力文本，或每行写：The shuttle departs every 15 minutes. | 摆渡车每 15 分钟发车一次。"
                      className="w-full rounded-2xl border border-black/[0.12] bg-white/85 p-3.5 font-en-display text-sm leading-relaxed outline-none focus:border-[#0066d6]"
                    />
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        disabled={translatingCustom || !customArticleText.trim()}
                        onClick={translateCustomArticle}
                        className="glass-pill-blue inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-medium text-[#1759a8] disabled:opacity-45"
                      >
                        <Sparkles className="h-4 w-4" />
                        {translatingCustom ? "正在补齐逐句中文翻译…" : "AI 补齐逐句中文翻译"}
                      </button>
                      <button
                        type="button"
                        onClick={startCustomArticleSession}
                        className="glass-btn-dark h-12 flex-1 rounded-full px-5 text-sm font-medium text-white"
                      >
                        自动断句并立即开始精听 / 挖空
                      </button>
                    </div>
                    {customTranslateHint && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-50/80 px-4 py-2 text-xs text-amber-900">
                        <span>{customTranslateHint}</span>
                        {!user && (
                          <Link
                            href="/login?next=%2Fpractice%3Fmode%3Dsentence%26source%3Dcustom"
                            className="font-semibold text-[#0066d6] underline underline-offset-2"
                          >
                            去登录
                          </Link>
                        )}
                      </div>
                    )}
                    {customHistory.length > 0 && (
                      <div className="space-y-2 border-t border-black/[0.06] pt-3">
                        <p className="text-[11px] font-medium text-[#696a6d]">
                          最近保存的自定义精听材料（最多 5 篇，点击加载）
                        </p>
                        <div className="space-y-1.5">
                          {customHistory.map((item) => (
                            <div
                              key={item.id}
                              className="glass-subcard flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomArticleText(item.text);
                                  toast.info(`已载入：${item.title}`);
                                }}
                                className="min-w-0 flex-1 text-left"
                              >
                                <p className="truncate font-medium text-[#101113] hover:text-[#0066d6]">
                                  {item.title}
                                </p>
                                <p className="text-[10px] text-[#8e8e93]">
                                  约 {item.sentenceCount} 句 · {formatZhDateTime(item.savedAt)}
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCustomHistory(deleteCustomArticleHistory(item.id))}
                                className="rounded-full px-2 py-1 text-[10px] text-[#8e8e93] hover:bg-black/[0.05] hover:text-red-600"
                              >
                                删除
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : sentenceSourceTab === "books" ? (
                  <div className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                      <div>
                        <label className="block text-xs font-medium text-[#696a6d]">
                          从任意公共词库提取双语例句
                        </label>
                        <div className="mt-1.5">
                          <GlassSelect
                            ariaLabel="选择双语例句词库"
                            variant="field"
                            value={sentenceBookId}
                            onChange={(v) => {
                              setSentenceBookId(v);
                              setSentenceChapterIdx(1);
                            }}
                            options={books.map((b) => ({
                              value: b.id,
                              label: b.name,
                              badge: `${Number(b.total_words).toLocaleString()} 词`,
                            }))}
                          />
                        </div>
                      </div>
                      <div className="inline-flex h-11 items-center rounded-2xl bg-black/[0.045] p-1">
                        <button
                          type="button"
                          onClick={() => setSentenceBookScope("chapter")}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                            sentenceBookScope === "chapter"
                              ? "bg-white text-[#101113] shadow-xs"
                              : "text-[#696a6d]"
                          }`}
                        >
                          按组顺序精听
                        </button>
                        <button
                          type="button"
                          onClick={() => setSentenceBookScope("random")}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                            sentenceBookScope === "random"
                              ? "bg-white text-[#101113] shadow-xs"
                              : "text-[#696a6d]"
                          }`}
                        >
                          全书随机抽句
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/75 p-3.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#696a6d]">每组句数：</span>
                        {[8, 12, 18, 25].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              setSentenceCount(n);
                              setSentenceChapterIdx(1);
                            }}
                            className={`rounded-full px-3 py-1 font-medium transition ${
                              sentenceCount === n
                                ? "bg-[#1d1d1f] text-white"
                                : "bg-black/[0.05] text-[#52525b]"
                            }`}
                          >
                            {n} 句
                          </button>
                        ))}
                      </div>

                      {sentenceBookScope === "chapter" && sentenceBookMeta && (
                        <div className="flex items-center gap-2">
                          <span className="text-[#696a6d]">选择组号：</span>
                          <button
                            type="button"
                            disabled={sentenceChapterIdx <= 1}
                            onClick={() => setSentenceChapterIdx((c) => Math.max(1, c - 1))}
                            className="glass-pill h-7 rounded-full px-2.5 disabled:opacity-40"
                          >
                            上一组
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={sentenceBookMeta.total_chapters}
                            value={sentenceChapterIdx}
                            onChange={(e) =>
                              setSentenceChapterIdx(
                                Math.max(
                                  1,
                                  Math.min(
                                    sentenceBookMeta.total_chapters,
                                    Number(e.target.value) || 1
                                  )
                                )
                              )
                            }
                            className="glass-input h-7 w-16 rounded-lg text-center font-mono text-xs outline-none"
                          />
                          <span className="text-[#8e8e93]">/ {sentenceBookMeta.total_chapters}</span>
                          <button
                            type="button"
                            disabled={sentenceChapterIdx >= sentenceBookMeta.total_chapters}
                            onClick={() =>
                              setSentenceChapterIdx((c) =>
                                Math.min(sentenceBookMeta.total_chapters, c + 1)
                              )
                            }
                            className="glass-pill h-7 rounded-full px-2.5 disabled:opacity-40"
                          >
                            下一组
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={sentenceLoading}
                      onClick={startBookSentenceSession}
                      className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white disabled:opacity-50"
                    >
                      {sentenceLoading
                        ? "正在提取双语例句…"
                        : `开始「${
                            sentenceBookMeta?.book_name ||
                            books.find((b) => b.id === sentenceBookId)?.name ||
                            "当前词库"
                          }」${
                            sentenceSubMode === "recite"
                              ? "句子默写"
                              : sentenceSubMode === "listen"
                              ? "整句精听"
                              : sentenceSubMode === "cloze"
                              ? "语义挖空听写"
                              : sentenceSubMode === "label"
                              ? "标记式精听"
                              : "影子跟读"
                          }`}
                    </button>
                  </div>
                ) : (
                  <>
                    {curatedPacksLoading || curatedPacks.length === 0 ? (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {[0, 1, 2, 3].map((k) => (
                          <div
                            key={k}
                            className="h-20 animate-pulse rounded-2xl border border-black/[0.06] bg-white/60"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {curatedPacks.map((pack) => {
                          const active = selectedSentencePackId === pack.id;
                          return (
                            <button
                              key={pack.id}
                              type="button"
                              onClick={() => setSelectedSentencePackId(pack.id)}
                              className={`rounded-2xl border p-4 text-left transition ${
                                active
                                  ? "border-[#0066d6] bg-[#0066d6]/[0.07] shadow-2xs"
                                  : "border-black/[0.08] bg-white/80 hover:bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <strong className="text-xs font-semibold text-[#101113]">{pack.name}</strong>
                                <span className="shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                                  {pack.items.length} 句
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#696a6d]">{pack.tagline}</p>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setClozeAnswers({});
                        setLabelAttributions([]);
                        setLabelSessionLog([]);
                        startSentencePack(selectedSentencePackId);
                      }}
                      className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white"
                    >
                      开始本组句子
                      {sentenceSubMode === "recite"
                        ? "看义默写"
                        : sentenceSubMode === "listen"
                        ? "整句精听"
                        : sentenceSubMode === "cloze"
                        ? "语义挖空听写"
                        : sentenceSubMode === "label"
                        ? "标记式精听"
                        : "影子跟读"}
                    </button>
                  </>
                )}
              </div>
            ) : (
            <>
            {/* Source Selector */}
            <div>
              <label className="block text-xs font-medium text-[#696a6d]">词表来源</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { id: "public", label: "公共词库 (24本)" },
                  { id: "ielts_num", label: "雅思数字/单位" },
                  { id: "wrong", label: "错词本专项" },
                  { id: "new", label: "生词本专项" },
                  { id: "personal", label: "我的自建词库" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSourceKind(s.id as SourceKind);
                      if (s.id === "ielts_num" && !cfg.ieltsNumberMode) {
                        updateCfg({ ieltsNumberMode: true });
                      }
                    }}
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

            {/* Start button for ielts_num / wrong / new / personal */}
            {sourceKind !== "public" && (
              <div className="space-y-4">
                {sourceKind === "ielts_num" && (
                  <div className="rounded-2xl border border-[#0066d6]/25 bg-[#0066d6]/[0.06] px-4 py-3 text-xs text-[#0055b8]">
                    已自动开启 <strong>雅思数字/单位/序数智能判题</strong>：支持 <code>twenty-one = 21</code>、
                    <code>1st = first</code>、<code>5 kg = 5 kilograms</code>、<code>50% = 50 per cent</code>、
                    <code>a half = 0.5</code> 与全半角兼容！
                  </div>
                )}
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
            </>
            )}
          </div>
        ) : done ? (
          /* SESSION SUMMARY & REVIEW SHEET (Lazy-loaded module) */
          <PracticeSummarySheet
            mode={mode}
            sentenceSubMode={sentenceSubMode}
            sessionLabel={sessionLabel}
            correctCount={correctCount}
            wrongCount={wrongCount}
            accent={cfg.accent}
            playSpeed={cfg.playSpeed}
            reviewItems={reviewItems}
            wrongReviewItems={wrongReviewItems}
            labelSessionLog={labelSessionLog.map((item) => ({
              sentence: item.word,
              mastery: item.mastery,
              reasons: item.reasons,
            }))}
            activeChapterMeta={
              activeChapterMeta
                ? {
                    chapterIndex: activeChapterMeta.chapterIndex,
                    totalChapters: activeChapterMeta.totalChapters,
                  }
                : null
            }
            onRetryWrong={retryWrongWordsFromSession}
            onNextChapter={(nextIdx) => startChapterSession(nextIdx, false)}
            onExit={exitSession}
            onInspectWord={(item, tab) => openWordInspector(item, tab)}
          />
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

            {/* Always-Visible Quick Dictation Control Strip (no need to open settings drawer!) */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => updateCfg({ accent: cfg.accent === "en-US" ? "en-GB" : "en-US" })}
                className="glass-pill rounded-full px-2.5 py-1 font-medium"
              >
                {cfg.accent === "en-GB" ? "英音 UK" : "美音 US"}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateCfg({
                    playSpeed:
                      cfg.playSpeed === 0.75
                        ? 1.0
                        : cfg.playSpeed === 1.0
                        ? 1.25
                        : cfg.playSpeed === 1.25
                        ? 1.5
                        : 0.75,
                  })
                }
                className="glass-pill rounded-full px-2.5 py-1 font-mono font-medium"
              >
                {cfg.playSpeed}x
              </button>
              <button
                type="button"
                onClick={() =>
                  updateCfg({
                    repetitions:
                      cfg.repetitions === 1
                        ? 2
                        : cfg.repetitions === 2
                        ? 3
                        : cfg.repetitions === 3
                        ? 0
                        : 1,
                  })
                }
                className="glass-pill rounded-full px-2.5 py-1 font-medium"
              >
                {cfg.repetitions === 0 ? "无限循环" : `重播 ×${cfg.repetitions}`}
              </button>
              {mode === "sentence" ? (
                <button
                  type="button"
                  onClick={() =>
                    setSentenceSubMode((m) =>
                      m === "recite"
                        ? "listen"
                        : m === "listen"
                        ? "cloze"
                        : m === "cloze"
                        ? "label"
                        : "recite"
                    )
                  }
                  className="glass-pill-blue rounded-full px-2.5 py-1 font-medium text-[#1759a8]"
                >
                  当前：
                  {sentenceSubMode === "recite"
                    ? "看中文默写句"
                    : sentenceSubMode === "listen"
                    ? "听音写整句"
                    : sentenceSubMode === "cloze"
                    ? "语义挖空听写"
                    : "标记式精听"}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => updateCfg({ continuousMode: !cfg.continuousMode })}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      cfg.continuousMode ? "bg-[#0066d6] text-white" : "glass-pill text-[#52525b]"
                    }`}
                  >
                    连续听写
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCfg({ autoSubmit: !cfg.autoSubmit })}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      cfg.autoSubmit ? "bg-emerald-600 text-white" : "glass-pill text-[#52525b]"
                    }`}
                  >
                    自动提交
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCfg({ blindDictation: !cfg.blindDictation })}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      cfg.blindDictation ? "bg-amber-600 text-white" : "glass-pill text-[#52525b]"
                    }`}
                  >
                    纯盲听
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => updateCfg({ ieltsNumberMode: !cfg.ieltsNumberMode })}
                className={`rounded-full px-2.5 py-1 font-medium transition ${
                  cfg.ieltsNumberMode ? "bg-[#0066d6] text-white" : "glass-pill text-[#52525b]"
                }`}
              >
                雅思数字判题
              </button>
              <button
                type="button"
                onClick={() => updateCfg({ soundEffects: !cfg.soundEffects })}
                className="glass-pill rounded-full px-2.5 py-1 font-medium text-[#52525b]"
              >
                {cfg.soundEffects ? "音效开" : "静音"}
              </button>
              <PracticeRhythmPopover
                value={{
                  autoNextDelayMs: cfg.autoNextDelayMs,
                  wrongReplayCount: cfg.wrongReplayCount,
                  autoSubmitDelayMs: cfg.autoSubmitDelayMs,
                  emptyEnterSkip: cfg.emptyEnterSkip,
                  keystrokeFeedback: cfg.keystrokeFeedback,
                  autoSubmit: cfg.autoSubmit,
                  soundEffects: cfg.soundEffects,
                }}
                onChange={(patch) => updateCfg(patch)}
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

            {/* MODE: SENTENCE DICTATION / CLOZE / LABEL LISTENING */}
            {mode === "sentence" ? (
              <>
                <div className="mt-5 rounded-[26px] border border-white/70 bg-white/65 p-6 text-center shadow-2xs backdrop-blur-md sm:p-7">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakWord(current.example || current.word, {
                          accent: cfg.accent,
                          rate: cfg.playSpeed,
                        })
                      }
                      className={`glass-pill inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-[#101113] ${
                        speechState === "playing" ? "ring-2 ring-[#0066d6]/35" : ""
                      }`}
                    >
                      <Volume2
                        className={`h-4 w-4 text-[#0066d6] ${
                          speechState === "playing" || speechState === "loading"
                            ? "animate-pulse"
                            : ""
                        }`}
                      />
                      {speechState === "loading"
                        ? "真人语音合成中…"
                        : speechState === "playing"
                        ? "真人朗读中…"
                        : sentenceSubMode === "recite"
                        ? "点此听整句示范朗读"
                        : `重播整句 (${cfg.accent === "en-GB" ? "英" : "美"} ${cfg.playSpeed}x · F2)`}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        speakWord(current.example || current.word, {
                          accent: cfg.accent,
                          rate: 0.75,
                        })
                      }
                      title="以 0.75 倍慢速精听当前句子（快捷键 F3）"
                      className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#0055b8]"
                    >
                      <Headphones className="h-3.5 w-3.5" /> 0.75x 慢读 (F3)
                    </button>

                    {feedback === "idle" &&
                      (sentenceSubMode === "recite" || sentenceSubMode === "listen") && (
                        <button
                          type="button"
                          onClick={handleRevealNextSentenceWord}
                          className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-amber-800"
                        >
                          <Lightbulb className="h-3.5 w-3.5" /> 提示下一个词
                        </button>
                      )}
                  </div>

                  <p className="mt-4 text-base font-semibold leading-relaxed text-[#101113] sm:text-lg">
                    {current.example_cn || current.meaning}
                  </p>
                  <p className="mt-1.5 text-xs text-[#696a6d]">
                    核心词提示：<strong className="font-en-display text-[#0066d6]">{current.word}</strong>{" "}
                    {current.phonetic}（{current.meaning}） · 共{" "}
                    {tokenizeSentenceWords(current.example || current.word).length} 词
                  </p>
                </div>

                {/* SUB-MODE 0: SHADOWING RHYTHM TRAINER (影子跟读) */}
                {sentenceSubMode === "shadowing" ? (
                  <ShadowingTrainer
                    sentence={current.example || current.word}
                    translation={current.example_cn || current.meaning}
                    nextSentence={words[index + 1]?.example}
                    accent={cfg.accent}
                    rate={cfg.playSpeed}
                    index={index}
                    total={words.length}
                    onCompleteSentence={() => {
                      setCorrectCount((c) => c + 1);
                      setReviewItems((prev) => [
                        ...prev,
                        {
                          word_id: current.id,
                          word: current.word,
                          phonetic: current.phonetic || "",
                          meaning: current.meaning || "",
                          example: current.example || "",
                          example_cn: current.example_cn || "",
                          user_answer: "完成跟读",
                          is_correct: true,
                          reportOk: true,
                          payload: {},
                        },
                      ]);
                      handleNext();
                    }}
                  />
                ) : sentenceSubMode === "label" ? (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-[24px] border border-black/[0.08] bg-white/80 p-5">
                      <p className="text-[11px] font-medium text-[#696a6d]">
                        点击任意单词立即朗读（听不清哪块就点哪块）：
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5 font-en-display text-lg leading-relaxed">
                        {(current.example || current.word).split(/\s+/).map((tok, wIdx) => (
                          <button
                            key={wIdx}
                            type="button"
                            onClick={() =>
                              speakWord(tok.replace(/[^A-Za-z0-9'-]/g, ""), {
                                accent: cfg.accent,
                                rate: Math.max(0.75, cfg.playSpeed - 0.1),
                              })
                            }
                            className={`rounded-xl px-2 py-0.5 transition hover:bg-[#0066d6]/12 hover:text-[#0055b8] ${
                              tok.toLowerCase().includes(current.word.toLowerCase())
                                ? "bg-[#0066d6]/10 font-semibold text-[#0055b8]"
                                : "text-[#101113]"
                            }`}
                            title="点击朗读此词"
                          >
                            {tok}
                          </button>
                        ))}
                      </div>
                    </div>

                    {feedback === "idle" ? (
                      <div className="space-y-3 rounded-[22px] border border-white/70 bg-white/65 p-4 backdrop-blur-md">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-[#696a6d]">失分原因归因（可选）：</span>
                          {FAILURE_ATTRIBUTION_META.map((tag) => {
                            const active = labelAttributions.includes(tag.id);
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                onClick={() =>
                                  setLabelAttributions((prev) =>
                                    prev.includes(tag.id)
                                      ? prev.filter((x) => x !== tag.id)
                                      : [...prev, tag.id]
                                  )
                                }
                                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                  active
                                    ? "bg-amber-600 text-white shadow-2xs"
                                    : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.09]"
                                }`}
                              >
                                {active ? "✓ " : "+ "}
                                {tag.label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {LABEL_MASTERY_META.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleLabelMasteryPick(item.id)}
                              className={`h-12 rounded-2xl text-sm font-semibold transition ${
                                item.tone === "emerald"
                                  ? "bg-emerald-600 text-white hover:brightness-110"
                                  : item.tone === "amber"
                                  ? "bg-amber-500 text-white hover:brightness-110"
                                  : "bg-red-500 text-white hover:brightness-110"
                              }`}
                            >
                              [{item.key}] {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleNext}
                          className="h-11 rounded-full bg-[#0066d6] px-7 text-sm font-medium text-white"
                        >
                          {index + 1 >= words.length ? "查看精听报告" : "下一句 (Enter) →"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : sentenceSubMode === "cloze" ? (
                  /* SUB-MODE B: SEMANTIC CLOZE DICTATION (语义挖空听写) */
                  <form onSubmit={handleSpellSubmit} className="mt-4 space-y-3">
                    <div className="rounded-[24px] border border-black/[0.1] bg-white/85 p-5 font-en-display text-base leading-[2.4] backdrop-blur-sm">
                      {clozeSegments.map((seg) => {
                        if (!seg.blank) {
                          return <span key={seg.id}>{seg.text}</span>;
                        }
                        const blankIdx = clozeBlankIds.indexOf(seg.id);
                        const val = clozeAnswers[seg.id] || "";
                        const widthCh = Math.max(6, Math.min(20, seg.text.length + 2));
                        return (
                          <input
                            key={seg.id}
                            ref={(el) => {
                              clozeInputRefs.current[seg.id] = el;
                            }}
                            value={val}
                            disabled={feedback !== "idle"}
                            autoFocus={blankIdx === 0}
                            spellCheck={false}
                            autoComplete="off"
                            style={{ width: `${widthCh}ch` }}
                            onChange={(e) =>
                              setClozeAnswers((prev) => ({ ...prev, [seg.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                              if (e.key === " " && blankIdx < clozeBlankIds.length - 1) {
                                e.preventDefault();
                                const nextId = clozeBlankIds[blankIdx + 1];
                                clozeInputRefs.current[nextId]?.focus();
                              } else if (
                                e.key === "Backspace" &&
                                !val &&
                                blankIdx > 0
                              ) {
                                e.preventDefault();
                                const prevId = clozeBlankIds[blankIdx - 1];
                                clozeInputRefs.current[prevId]?.focus();
                              } else if (e.key === "Enter" && feedback === "idle") {
                                e.preventDefault();
                                handleSpellSubmit(e);
                              }
                            }}
                            placeholder={`${seg.text[0]}${"·".repeat(Math.max(1, seg.text.length - 1))}`}
                            className="mx-1 inline-block rounded-lg border-b-2 border-[#0066d6]/70 bg-[#0066d6]/[0.06] px-2 py-0.5 text-center font-en-display text-[15px] font-medium text-[#101113] outline-none focus:border-[#0066d6] focus:bg-white"
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#696a6d]">
                        共挖空 <strong>{clozeBlankIds.length}</strong> 处 · <code>Space</code> 跳下一空 · <code>Backspace</code> 回上一空
                      </span>
                      {feedback === "idle" ? (
                        <button
                          type="submit"
                          className="h-11 rounded-full bg-[#1d1d1f] px-7 text-sm font-medium text-white"
                        >
                          提交挖空批改 (Enter)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNext}
                          className="h-11 rounded-full bg-[#0066d6] px-7 text-sm font-medium text-white"
                        >
                          {index + 1 >= words.length ? "查看成绩" : "下一句 (Enter) →"}
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  /* SUB-MODE C: FULL SENTENCE RECITE / LISTEN */
                  <form onSubmit={handleSpellSubmit} className="mt-4 space-y-3">
                    <textarea
                      rows={3}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={feedback !== "idle"}
                      autoFocus
                      spellCheck={false}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                        if (e.key === "Enter" && !e.shiftKey && feedback === "idle") {
                          e.preventDefault();
                          if (input.trim()) handleSpellSubmit(e);
                        }
                      }}
                      placeholder="输入你听到的完整英文句子，按 Enter 提交…"
                      className="w-full rounded-2xl border border-black/[0.12] bg-white/85 p-4 font-en-display text-base leading-relaxed outline-none backdrop-blur-sm focus:border-[#0066d6]"
                    />
                    <div className="flex justify-end gap-2">
                      {feedback === "idle" ? (
                        <button
                          type="submit"
                          disabled={!input.trim()}
                          className="h-11 rounded-full bg-[#1d1d1f] px-7 text-sm font-medium text-white disabled:opacity-45"
                        >
                          提交逐词批改 (Enter)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNext}
                          className="h-11 rounded-full bg-[#0066d6] px-7 text-sm font-medium text-white"
                        >
                          {index + 1 >= words.length ? "查看成绩" : "下一句 (Enter) →"}
                        </button>
                      )}
                    </div>
                  </form>
                )}

                {/* Word-by-Word Multi-Token DP Diff Grading Card */}
                {feedback !== "idle" && sentenceGrade && sentenceSubMode !== "label" && (
                  <div className="mt-4 rounded-[22px] border border-black/[0.08] bg-white/80 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#101113]">
                        逐词批改对比（命中 {sentenceGrade.correctCount} / {sentenceGrade.totalExpected} 词 · 准确度{" "}
                        <strong
                          className={
                            sentenceGrade.accuracy >= 90 ? "text-emerald-700" : "text-red-600"
                          }
                        >
                          {sentenceGrade.accuracy}%
                        </strong>
                        ）
                      </span>
                      <div className="flex items-center gap-2 text-[10px] text-[#696a6d]">
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-800">绿=正确</span>
                        <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-red-700">红=拼错</span>
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-800">橙=漏词</span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 font-en-display text-[15px] leading-relaxed">
                      {sentenceGrade.tokens.map((tok, tIdx) => {
                        if (tok.status === "correct") {
                          return (
                            <span
                              key={tIdx}
                              className="rounded-lg bg-emerald-500/12 px-2 py-0.5 font-medium text-emerald-800"
                            >
                              {tok.expected}
                            </span>
                          );
                        }
                        if (tok.status === "wrong") {
                          return (
                            <span
                              key={tIdx}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-500/12 px-2 py-0.5"
                            >
                              <del className="text-red-600">{tok.actual}</del>
                              <strong className="text-emerald-700">{tok.expected}</strong>
                            </span>
                          );
                        }
                        if (tok.status === "missing") {
                          return (
                            <span
                              key={tIdx}
                              className="rounded-lg border border-dashed border-amber-500/70 bg-amber-500/12 px-2 py-0.5 font-medium text-amber-900"
                              title="漏写词"
                            >
                              +{tok.expected}
                            </span>
                          );
                        }
                        return (
                          <del
                            key={tIdx}
                            className="rounded-lg bg-black/[0.06] px-2 py-0.5 text-[#71717a]"
                            title="多余词"
                          >
                            {tok.actual}
                          </del>
                        );
                      })}
                    </div>

                    <div className="mt-3 border-t border-black/[0.06] pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#52525b]">
                          标准原句与连读拆解：
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowConnectedInFeedback((v) => !v)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                            showConnectedInFeedback
                              ? "bg-[#0066d6]/12 text-[#0055b8]"
                              : "bg-black/[0.05] text-[#52525b]"
                          }`}
                        >
                          {showConnectedInFeedback ? "连读/弱读标音：开" : "显示连读/弱读标音"}
                        </button>
                      </div>
                      {showConnectedInFeedback ? (
                        <div className="mt-2">
                          <ConnectedSpeechText
                            sentence={current.example || current.word}
                            accent={cfg.accent}
                            rate={cfg.playSpeed}
                          />
                        </div>
                      ) : (
                        <p className="mt-1.5 font-en-display text-sm font-semibold text-[#101113]">
                          {current.example}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : mode === "choice" || mode === "listen_choice" ? (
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
            <li>• 快捷键：<code>F2</code> 重播 · <code>F3</code> 0.75x 慢读 · <code>Enter</code> 提交/下一题 · <code>Ctrl+Enter</code> 秒标熟词跳过 · <code>Tab</code> 句子提示下一词。</li>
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
