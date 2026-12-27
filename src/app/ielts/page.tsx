"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Compass,
  FileEdit,
  Flame,
  Gauge,
  Headphones,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Stethoscope,
  Volume2,
} from "lucide-react";
import {
  analyzeIeltsWriting,
  computeOverallBand,
  IELTS_SPEAKING_TOPICS,
  IELTS_WRITING_PROMPTS,
  LISTENING_DIAGNOSIS_ITEMS,
  scoreIeltsRaw,
  WRITING_REVIEW_TAGS,
} from "@/lib/ielts-hub-data";
import { speakWord } from "@/lib/speech";
import { ieltsAiApi, practiceApi } from "@/lib/api-client";
import {
  exportSingleIeltsReportMarkdown,
  findCachedIeltsReportByPrompt,
  saveCachedIeltsReport,
} from "@/lib/markdown-notebook";
import { useApp } from "@/components/AppShell";
import { ConnectedSpeechText } from "@/components/ConnectedSpeechText";

const IeltsSpeakingScorer = dynamic(
  () => import("@/components/IeltsSpeakingScorer").then((m) => m.IeltsSpeakingScorer),
  { ssr: false }
);

type HubTab = "overview" | "sentences" | "writing" | "speaking";

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function IeltsCenterPage() {
  const { user } = useApp();
  const draftNamespace = user ? `u${user.id}` : "guest";
  const [tab, setTab] = useState<HubTab>("overview");

  // --- Tab Sentences: Live Unique Sentence Explorer inside /ielts ---
  const [ieltsTopics, setIeltsTopics] = useState<
    { id: string; name: string; tagline: string; count: number }[]
  >([]);
  const [selectedIeltsTopic, setSelectedIeltsTopic] = useState<string>("all");
  const [sentSearch, setSentSearch] = useState<string>("");
  const [sentItems, setSentItems] = useState<any[]>([]);
  const [sentTotal, setSentTotal] = useState<number>(13749);
  const [sentPoolTotal, setSentPoolTotal] = useState<number>(13749);
  const [sentLoading, setSentLoading] = useState<boolean>(false);
  const [showIeltsConnectedSpeech, setShowIeltsConnectedSpeech] = useState<boolean>(false);

  useEffect(() => {
    practiceApi
      .getSentenceTopics()
      .then((res) => {
        setIeltsTopics(res.data?.topics || []);
        if (typeof res.data?.total_unique_sentences === "number") {
          setSentPoolTotal(res.data.total_unique_sentences);
          setSentTotal((prev) => (prev === 13749 ? res.data.total_unique_sentences : prev));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab !== "sentences") return;
    let alive = true;
    setSentLoading(true);
    const t = setTimeout(() => {
      practiceApi
        .getSentences({
          topic: selectedIeltsTopic,
          q: sentSearch.trim() || undefined,
          mode: "random",
          limit: 24,
        })
        .then((res) => {
          if (!alive) return;
          setSentItems(res.data?.items || []);
          setSentTotal(res.data?.total_sentences || 0);
        })
        .catch(() => {})
        .finally(() => {
          if (alive) setSentLoading(false);
        });
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [tab, selectedIeltsTopic, sentSearch]);

  // --- Tab 1: Official Band Score Calculator ---
  const [listenCorrect, setListenCorrect] = useState<number>(28);
  const [readCorrect, setReadCorrect] = useState<number>(30);
  const [readType, setReadType] = useState<"reading_a" | "reading_g">("reading_a");
  const [writeTarget, setWriteTarget] = useState<number>(6.5);
  const [speakTarget, setSpeakTarget] = useState<number>(6.5);

  const listenBand = scoreIeltsRaw(listenCorrect, "listening");
  const readBand = scoreIeltsRaw(readCorrect, readType);
  const overallBand = computeOverallBand(listenBand, readBand, writeTarget, speakTarget);

  // --- Tab 2: IELTS Writing Simulator ---
  const [promptId, setPromptId] = useState<string>(IELTS_WRITING_PROMPTS[0].id);
  const activePrompt =
    IELTS_WRITING_PROMPTS.find((p) => p.id === promptId) || IELTS_WRITING_PROMPTS[0];
  const [essay, setEssay] = useState<string>("");
  const [writeSecondsLeft, setWriteSecondsLeft] = useState<number>(
    IELTS_WRITING_PROMPTS[0].recommendedMinutes * 60
  );
  const [writeTimerRunning, setWriteTimerRunning] = useState<boolean>(false);
  const [showOutline, setShowOutline] = useState<boolean>(false);
  const [checkedDiag, setCheckedDiag] = useState<boolean>(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [aiGrading, setAiGrading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>("");
  const [aiReview, setAiReview] = useState<{
    overall_band: number;
    criteria: {
      tr: { band: number; label: string; comment: string };
      cc: { band: number; label: string; comment: string };
      lr: { band: number; label: string; comment: string };
      gra: { band: number; label: string; comment: string };
    };
    strengths: string[];
    corrections: { original: string; improved: string; issue: string; category: string }[];
    upgraded_paragraph: string;
    action_plan: string[];
    model?: string;
  } | null>(null);
  const [aiRemainingQuota, setAiRemainingQuota] = useState<number | null>(null);

  // Load saved draft per prompt & user namespace (never overwrites new prompt with stale essay)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const nsKey = `haohao_ielts_essay_${draftNamespace}_${promptId}`;
    const legacyKey = `haohao_ielts_essay_${promptId}`;
    const saved =
      localStorage.getItem(nsKey) ??
      (draftNamespace === "guest" ? localStorage.getItem(legacyKey) : null) ??
      "";
    setEssay(saved);
    setWriteSecondsLeft(activePrompt.recommendedMinutes * 60);
    setWriteTimerRunning(false);
    setCheckedDiag(false);
    setSelectedTags([]);
    const cachedReport = findCachedIeltsReportByPrompt(promptId);
    setAiReview(
      cachedReport
        ? {
            overall_band: cachedReport.overall_band,
            criteria: cachedReport.criteria,
            strengths: cachedReport.strengths,
            corrections: cachedReport.corrections,
            upgraded_paragraph: cachedReport.upgraded_paragraph,
            action_plan: cachedReport.action_plan,
            model: cachedReport.model,
          }
        : null
    );
    setAiError("");
  }, [promptId, draftNamespace, activePrompt.recommendedMinutes]);

  const handleAiGradeWriting = async () => {
    setAiError("");
    if (!user) {
      setAiError("登录后即可使用 AI 考官四维逐句精批（下方免费本地诊断无需登录）");
      return;
    }
    if (essay.trim().length < 40) {
      setAiError("请至少写满 40 个字符再提交考官精批");
      return;
    }
    setCheckedDiag(true);
    setAiGrading(true);
    try {
      const res = await ieltsAiApi.gradeWriting({
        task: activePrompt.task,
        prompt: activePrompt.prompt,
        essay: essay.trim(),
        tags: selectedTags,
      });
      setAiReview(res.data);
      saveCachedIeltsReport({
        promptId,
        task: activePrompt.task,
        promptTitle: activePrompt.title,
        prompt: activePrompt.prompt,
        essay: essay.trim(),
        overall_band: res.data.overall_band,
        criteria: res.data.criteria,
        strengths: res.data.strengths,
        corrections: res.data.corrections,
        upgraded_paragraph: res.data.upgraded_paragraph,
        action_plan: res.data.action_plan,
        model: res.data.model,
      });
      if (typeof res.meta?.remaining_quota === "number") {
        setAiRemainingQuota(res.meta.remaining_quota);
      }
    } catch (err: any) {
      setAiError(err?.message || "考官精批失败，请稍后重试");
    } finally {
      setAiGrading(false);
    }
  };

  const handleEssayChange = (nextVal: string) => {
    setEssay(nextVal);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`haohao_ielts_essay_${draftNamespace}_${promptId}`, nextVal);
      } catch {}
    }
    if (
      !writeTimerRunning &&
      nextVal.length > 0 &&
      writeSecondsLeft === activePrompt.recommendedMinutes * 60
    ) {
      setWriteTimerRunning(true);
    }
  };

  useEffect(() => {
    if (!writeTimerRunning) return;
    const id = setInterval(() => {
      setWriteSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [writeTimerRunning]);

  const writingDiag = useMemo(
    () => analyzeIeltsWriting(essay, activePrompt.minWords, activePrompt.keyVocab),
    [essay, activePrompt.minWords, activePrompt.keyVocab]
  );

  // --- Tab 3: IELTS Speaking Simulator (Prep/Speak Timer + Browser Mic Recorder) ---
  const [speakId, setSpeakId] = useState<string>(IELTS_SPEAKING_TOPICS[0].id);
  const activeTopic =
    IELTS_SPEAKING_TOPICS.find((t) => t.id === speakId) || IELTS_SPEAKING_TOPICS[0];
  const [speakStage, setSpeakStage] = useState<"idle" | "prep" | "speaking">("idle");
  const [speakSecondsLeft, setSpeakSecondsLeft] = useState<number>(60);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [showIdeas, setShowIdeas] = useState<boolean>(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (speakStage === "idle") return;
    const id = setInterval(() => {
      setSpeakSecondsLeft((s) => {
        if (s <= 1) {
          if (speakStage === "prep") {
            setSpeakStage("speaking");
            return 120;
          }
          setSpeakStage("idle");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [speakStage]);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setMicError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicError("当前浏览器不支持网页录音，建议在最新版 Chrome / Edge 或 HTTPS 环境下使用，或直接使用倒计时自练。");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
      if (speakStage === "idle") {
        setSpeakStage("speaking");
        setSpeakSecondsLeft(activeTopic.part === "Part 2" ? 120 : 60);
      }
    } catch {
      setMicError("未获取到麦克风权限（浏览器非 HTTPS 或已拒绝权限），你仍可直接用倒计时和参考思路进行开口模拟！");
    }
  };

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
    };
  }, []);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#52525b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回首页
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#101113] sm:text-2xl">
              雅思（IELTS）一站式备考中心
            </h1>
            <p className="text-xs text-[#696a6d]">
              聚合全站 6 大雅思工具 + 官方 A/G 算分器 + Task 1/2 机考写作模拟 + Part 1–3 口语题卡录音
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
            {(
              [
                { id: "overview", label: "总览 & 算分", icon: Calculator },
                { id: "sentences", label: `精听句库 (${sentPoolTotal.toLocaleString()})`, icon: Headphones },
                { id: "writing", label: `写作模拟 (${IELTS_WRITING_PROMPTS.length}套)`, icon: FileEdit },
                { id: "speaking", label: `口语题卡 (${IELTS_SPEAKING_TOPICS.length}套)`, icon: Mic },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition ${
                    tab === item.id ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#0066d6]" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <Link
            href="/guides"
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
          >
            <BookMarked className="h-3.5 w-3.5 text-[#0066d6]" /> 看备考方法文档
          </Link>
        </div>
      </div>

      {/* ================= TAB 1: OVERVIEW + SCORE CALCULATOR + DIAGNOSIS ================= */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* 6-Card Symmetric 3x2 Portal of All Existing IELTS Tools */}
          <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                href: "/vocabulary/ielts-high",
                badge: "10,922 词 · 365 章",
                title: "雅思 IELTS 全量词库",
                desc: "按章顺序背词、听写、FSRS 闪卡与词源典故全覆盖",
                icon: BookOpen,
                tone: "bg-[#0066d6]/12 text-[#0055b8]",
              },
              {
                href: "/practice?mode=sentence",
                badge: `${sentPoolTotal.toLocaleString()} 句 + 168 精选句`,
                title: "雅思整句精听 & 语义挖空",
                desc: "4 类语义挖空（答案/转折/同替/限定）+ 缩写与数字容错判分 + 标记精听",
                icon: PenTool,
                tone: "bg-violet-500/12 text-violet-700",
              },
              {
                href: "/answer-prediction",
                badge: "26 题 · Part 1–4",
                title: "听力答案词预判训练",
                desc: "听录音前用 6 大语法锁死规则多选预判词性与单复数",
                icon: Compass,
                tone: "bg-emerald-500/12 text-emerald-800",
              },
              {
                href: "/synonym-match",
                badge: "72 组 · 6 大场景",
                title: "高频同义替换库 & 速配测",
                desc: "题面表达 ↔ 录音替换瞬间映射，攻克换词听不出痛点",
                icon: ArrowLeftRight,
                tone: "bg-amber-500/15 text-amber-900",
              },
              {
                href: "/practice?source=ielts_num",
                badge: "60 题 Section 1",
                title: "数字 / 单位 / 序数 / 英美拼写",
                desc: "专治 21=twenty-one、50%=50 per cent、colour=color 丢分",
                icon: Headphones,
                tone: "bg-rose-500/12 text-rose-700",
              },
              {
                href: "/vocab-test",
                badge: "20,949 动态分级词池",
                title: "双轨词汇量 & 机考 WPM 测速",
                desc: "测出阅读/听力双词汇量自动对标雅思分数，防过载排期",
                icon: Gauge,
                tone: "bg-black/[0.06] text-[#52525b]",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="glass-card group flex flex-col justify-between rounded-[24px] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${card.tone}`}
                    >
                      <Icon className="h-3.5 w-3.5" /> {card.badge}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-[#0066d6]" />
                  </div>
                  <div className="mt-3">
                    <h2 className="text-base font-semibold text-[#101113]">{card.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#696a6d]">{card.desc}</p>
                  </div>
                </Link>
              );
            })}
          </section>

          {/* Official IELTS A/G Band Score Calculator */}
          <section className="glass-panel rounded-[30px] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-[#0066d6]" />
                <div>
                  <h2 className="text-base font-semibold text-[#101113]">
                    雅思听读 A/G 类官方 40 题算分器 &amp; 总分进位计算
                  </h2>
                  <p className="text-[11px] text-[#696a6d]">
                    拖动答对题数实时换算 Band 分数（总分按官方 0.25 进 0.5 / 0.75 进 1.0 规则自动取整）
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setReadType("reading_a")}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    readType === "reading_a" ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                  }`}
                >
                  学术类 (A类)
                </button>
                <button
                  type="button"
                  onClick={() => setReadType("reading_g")}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    readType === "reading_g" ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                  }`}
                >
                  培训类 (G类)
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Listening */}
                <div className="glass-subcard rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#52525b]">听力答对题数（0–40）</span>
                    <strong className="font-mono text-base text-[#0055b8]">
                      {listenCorrect} 题 → {listenBand.toFixed(1)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={listenCorrect}
                    onChange={(e) => setListenCorrect(Number(e.target.value))}
                    className="mt-3 w-full accent-[#0066d6]"
                  />
                </div>

                {/* Reading */}
                <div className="glass-subcard rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#52525b]">
                      {readType === "reading_a" ? "A类阅读" : "G类阅读"}答对题数（0–40）
                    </span>
                    <strong className="font-mono text-base text-emerald-700">
                      {readCorrect} 题 → {readBand.toFixed(1)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={readCorrect}
                    onChange={(e) => setReadCorrect(Number(e.target.value))}
                    className="mt-3 w-full accent-emerald-600"
                  />
                </div>

                {/* Writing */}
                <div className="glass-subcard rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#52525b]">写作预估 / 目标分</span>
                    <strong className="font-mono text-base text-[#101113]">
                      {writeTarget.toFixed(1)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={9}
                    step={0.5}
                    value={writeTarget}
                    onChange={(e) => setWriteTarget(Number(e.target.value))}
                    className="mt-3 w-full accent-violet-600"
                  />
                </div>

                {/* Speaking */}
                <div className="glass-subcard rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#52525b]">口语预估 / 目标分</span>
                    <strong className="font-mono text-base text-[#101113]">
                      {speakTarget.toFixed(1)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={9}
                    step={0.5}
                    value={speakTarget}
                    onChange={(e) => setSpeakTarget(Number(e.target.value))}
                    className="mt-3 w-full accent-amber-600"
                  />
                </div>
              </div>

              {/* Overall Result Card */}
              <div className="flex flex-col items-center justify-center rounded-[24px] border border-[#0066d6]/25 bg-[#0066d6]/[0.06] p-6 text-center">
                <span className="text-xs font-semibold text-[#0055b8]">雅思总分预估（Overall Band）</span>
                <strong className="mt-2 font-mono text-5xl font-bold tracking-tight text-[#101113]">
                  {overallBand.toFixed(1)}
                </strong>
                <p className="mt-2 text-xs text-[#52525b]">
                  均分 {((listenBand + readBand + writeTarget + speakTarget) / 4).toFixed(2)} · 听{" "}
                  {listenBand.toFixed(1)} / 读 {readBand.toFixed(1)} / 写 {writeTarget.toFixed(1)} / 口{" "}
                  {speakTarget.toFixed(1)}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab("writing")}
                    className="glass-btn-dark inline-flex h-9 items-center gap-1 rounded-full px-4 text-xs font-medium text-white"
                  >
                    去练写作模拟
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("speaking")}
                    className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-4 text-xs font-medium text-[#101113]"
                  >
                    去练口语题卡
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Listening 5-Dimension Diagnosis Checklist */}
          <section className="glass-panel rounded-[30px] p-6 sm:p-7">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-semibold text-[#101113]">
                雅思听力 5 维错因诊断与对症提分处方
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#696a6d]">
              对照你最近一套真题的错题类型，直接点右侧处方按钮进入对应专项强化：
            </p>
            <div className="mt-4 space-y-2.5">
              {LISTENING_DIAGNOSIS_ITEMS.map((item, idx) => (
                <div
                  key={item.id}
                  className="glass-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#101113]">
                      {idx + 1}. {item.title}
                    </p>
                    <p className="mt-1 text-xs text-[#696a6d]">常见症状：{item.symptom}</p>
                    <p className="mt-0.5 text-xs text-emerald-700">提分处方：{item.fixAction}</p>
                  </div>
                  <Link
                    href={item.href}
                    className="glass-pill-blue inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-4 text-xs font-semibold text-[#1759a8]"
                  >
                    {item.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================= TAB: 12,463-SENTENCE IELTS EXPLORER ================= */}
      {tab === "sentences" && (
        <section className="glass-panel rounded-[30px] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#101113]">
                全库去重精听双语句库（当前匹配{" "}
                <span className="font-mono text-[#0055b8]">{sentTotal.toLocaleString()}</span> 句）
              </h2>
              <p className="mt-0.5 text-xs text-[#696a6d]">
                点击任意句子立刻听英音/美音朗读，也可按 11 大主题或关键词检索，一键进入整句默写与语义挖空
              </p>
            </div>
            <Link
              href="/practice?mode=sentence"
              className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white"
            >
              <PenTool className="h-3.5 w-3.5" /> 进入整句精听 / 自定义贴文断句 →
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              value={sentSearch}
              onChange={(e) => setSentSearch(e.target.value)}
              placeholder="搜索任意英文词或中文场景（如 climate / university / 价格 / 交通）…"
              className="glass-input h-10 flex-1 min-w-[220px] rounded-full px-4 text-xs outline-none"
            />
            <button
              type="button"
              onClick={() => setShowIeltsConnectedSpeech((v) => !v)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition ${
                showIeltsConnectedSpeech
                  ? "bg-[#0066d6] text-white"
                  : "glass-pill text-[#0055b8]"
              }`}
              title="开启后自动标注辅元连读 ‿、吞音失爆 () 与功能词弱读"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showIeltsConnectedSpeech ? "连读/弱读标音：开" : "连读/弱读标音"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSentLoading(true);
                practiceApi
                  .getSentences({
                    topic: selectedIeltsTopic,
                    q: sentSearch.trim() || undefined,
                    mode: "random",
                    limit: 24,
                  })
                  .then((r) => {
                    setSentItems(r.data?.items || []);
                    setSentTotal(r.data?.total_sentences || 0);
                  })
                  .finally(() => setSentLoading(false));
              }}
              className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 换一批 24 句
            </button>
          </div>

          {ieltsTopics.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ieltsTopics.map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setSelectedIeltsTopic(tp.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selectedIeltsTopic === tp.id
                      ? "bg-[#1d1d1f] text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {tp.name} ({tp.count.toLocaleString()})
                </button>
              ))}
            </div>
          )}

          {sentLoading ? (
            <p className="py-12 text-center text-xs text-[#696a6d]">正在加载双语句库…</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {sentItems.map((item) => (
                <div key={item.id} className="glass-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-en-display text-[11px] font-semibold text-[#0055b8]">
                      {item.word} {item.phonetic}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakWord(item.example, { accent: "en-GB", rate: 0.95 })}
                      className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] text-[#0066d6]"
                    >
                      <Volume2 className="h-3 w-3" /> 英音朗读
                    </button>
                  </div>
                  {showIeltsConnectedSpeech ? (
                    <div className="mt-2">
                      <ConnectedSpeechText
                        sentence={item.example}
                        accent="en-GB"
                        rate={0.92}
                        showLegend={false}
                      />
                    </div>
                  ) : (
                    <p className="mt-2 font-en-display text-sm font-medium leading-relaxed text-[#101113]">
                      {item.example}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#696a6d]">{item.example_cn}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ================= TAB 2: IELTS WRITING SIMULATOR (TASK 1 & TASK 2) ================= */}
      {tab === "writing" && (
        <div className="grid gap-6 lg:grid-cols-[310px_minmax(0,1fr)]">
          {/* Prompt Picker Sidebar */}
          <aside className="space-y-3">
            <div className="glass-panel rounded-[26px] p-4">
              <p className="text-xs font-semibold text-[#696a6d]">
                高频机考写作题库（{IELTS_WRITING_PROMPTS.length} 套）
              </p>
              <div className="mt-3 space-y-2">
                {IELTS_WRITING_PROMPTS.map((p) => {
                  const active = p.id === activePrompt.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPromptId(p.id)}
                      className={`w-full rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-[#0066d6] bg-[#0066d6]/[0.08] shadow-2xs"
                          : "border-black/[0.07] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="rounded-full bg-[#0066d6]/12 px-2 py-0.5 font-semibold text-[#0055b8]">
                          {p.task}
                        </span>
                        <span className="text-[#8e8e93]">{p.category}</span>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-[#101113]">{p.title}</p>
                      <p className="mt-0.5 text-[10px] text-[#696a6d]">
                        最低 {p.minWords} 词 · 建议 {p.recommendedMinutes} 分钟
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main Writing Workspace */}
          <section className="space-y-4">
            <div className="glass-panel rounded-[28px] p-6">
              {/* Timer + Word Count Top HUD */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#0066d6]/12 px-3 py-1 text-xs font-semibold text-[#0055b8]">
                    {activePrompt.task} · {activePrompt.title}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                      writingDiag.wordCount >= activePrompt.minWords
                        ? "bg-emerald-500/15 text-emerald-700"
                        : "bg-amber-500/15 text-amber-900"
                    }`}
                  >
                    字数 {writingDiag.wordCount} / {activePrompt.minWords}+
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 font-mono font-semibold text-[#101113]">
                    <Clock className="h-3.5 w-3.5 text-[#0066d6]" />
                    {formatClock(writeSecondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setWriteTimerRunning((r) => !r)}
                    className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium"
                  >
                    {writeTimerRunning ? (
                      <>
                        <Pause className="h-3 w-3" /> 暂停
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> 开始计时
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWriteTimerRunning(false);
                      setWriteSecondsLeft(activePrompt.recommendedMinutes * 60);
                    }}
                    className="glass-pill inline-flex h-8 items-center rounded-full px-2.5"
                    title="重置倒计时"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Question Prompt */}
              <div className="mt-4 rounded-2xl border border-white/75 bg-white/75 p-4 font-en-display text-sm leading-relaxed text-[#101113]">
                {activePrompt.prompt}
              </div>

              {/* Key Vocab Chips + Toggle Outline */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#696a6d]">高分加分词伙：</span>
                  {activePrompt.keyVocab.map((kv) => {
                    const used = writingDiag.targetVocabHits.includes(kv);
                    return (
                      <button
                        key={kv}
                        type="button"
                        onClick={() => speakWord(kv)}
                        className={`rounded-full px-2.5 py-0.5 font-en-display text-[11px] font-medium transition ${
                          used
                            ? "bg-emerald-500/15 text-emerald-700"
                            : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.09]"
                        }`}
                        title="点击朗读"
                      >
                        {used ? "✓ " : ""}
                        {kv}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowOutline((v) => !v)}
                  className="text-xs font-medium text-[#0066d6] hover:underline"
                >
                  {showOutline ? "隐藏 4 段提纲思路" : "查看 4 段高分提纲"}
                </button>
              </div>

              {showOutline && (
                <ul className="mt-3 space-y-1.5 rounded-2xl border border-[#0066d6]/20 bg-[#0066d6]/[0.05] p-4 text-xs text-[#52525b]">
                  {activePrompt.outline.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}

              {/* Essay Textarea */}
              <textarea
                rows={12}
                value={essay}
                onChange={(e) => handleEssayChange(e.target.value)}
                spellCheck={false}
                placeholder={`在此撰写你的 ${activePrompt.task} 作文（草稿自动保存，按双回车分段，建议至少 ${activePrompt.minWords} 词）…`}
                className="mt-4 w-full rounded-2xl border border-black/[0.12] bg-white/85 p-4 font-en-display text-[15px] leading-relaxed outline-none focus:border-[#0066d6]"
              />

              {/* Self-Review Tags + Diagnostic Submit */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#696a6d]">自检问题标签：</span>
                  {WRITING_REVIEW_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedTags((prev) =>
                            prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "bg-amber-600 text-white"
                            : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.09]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!essay.trim()}
                    onClick={() => setCheckedDiag(true)}
                    className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-[#101113] disabled:opacity-45"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> 免费结构诊断
                  </button>
                  <button
                    type="button"
                    disabled={!essay.trim() || aiGrading}
                    onClick={handleAiGradeWriting}
                    className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white disabled:opacity-45"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiGrading ? "考官逐句批改中…" : "AI 考官逐句精批"}
                  </button>
                </div>
              </div>

              {aiError && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
                  <span>{aiError}</span>
                  {!user && (
                    <Link
                      href="/login?next=/ielts"
                      className="font-semibold text-[#0066d6] underline underline-offset-2"
                    >
                      去登录
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* AI Examiner 4-Dimension Report */}
            {aiReview && (
              <div className="glass-panel space-y-5 rounded-[28px] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-base font-semibold text-[#101113]">
                      <Sparkles className="h-4 w-4 text-[#0066d6]" />
                      AI 雅思官方四维精批报告
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#696a6d]">
                      按 TR/TA、CC、LR、GRA 四项评分标准生成
                      {aiRemainingQuota !== null ? ` · 今日剩余 AI 次数 ${aiRemainingQuota}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const saved =
                          findCachedIeltsReportByPrompt(promptId) ||
                          saveCachedIeltsReport({
                            promptId,
                            task: activePrompt.task,
                            promptTitle: activePrompt.title,
                            prompt: activePrompt.prompt,
                            essay: essay.trim(),
                            overall_band: aiReview.overall_band,
                            criteria: aiReview.criteria,
                            strengths: aiReview.strengths,
                            corrections: aiReview.corrections,
                            upgraded_paragraph: aiReview.upgraded_paragraph,
                            action_plan: aiReview.action_plan,
                            model: aiReview.model,
                          });
                        exportSingleIeltsReportMarkdown(saved);
                      }}
                      className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#101113]"
                    >
                      导出 .md 笔记
                    </button>
                    <div className="rounded-2xl bg-[#0066d6]/12 px-4 py-2 text-center">
                      <span className="block text-[10px] font-medium text-[#0055b8]">预估总分</span>
                      <strong className="font-mono text-2xl font-bold text-[#0055b8]">
                        Band {aiReview.overall_band.toFixed(1)}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* 4 Official Criteria Cards */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      aiReview.criteria.tr,
                      aiReview.criteria.cc,
                      aiReview.criteria.lr,
                      aiReview.criteria.gra,
                    ] as const
                  ).map((c) => (
                    <div key={c.label} className="glass-subcard rounded-2xl p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#101113]">{c.label}</span>
                        <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-mono text-xs font-bold text-[#0055b8]">
                          {c.band.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#52525b]">{c.comment}</p>
                    </div>
                  ))}
                </div>

                {/* Sentence-by-sentence Redline Corrections */}
                {aiReview.corrections.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-[#101113]">逐句纠错与高分替换</h4>
                    {aiReview.corrections.map((item, idx) => (
                      <div key={idx} className="glass-subcard space-y-1.5 rounded-2xl p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            {item.category}
                          </span>
                        </div>
                        <p className="font-en-display text-[13px] text-red-700 line-through decoration-red-400/80">
                          {item.original}
                        </p>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-en-display text-[13.5px] font-medium text-emerald-800">
                            {item.improved}
                          </p>
                          <button
                            type="button"
                            onClick={() => speakWord(item.improved, { accent: "en-GB" })}
                            className="glass-pill inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0066d6]"
                            title="朗读升格句"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#696a6d]">{item.issue}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Band 7.5+ Rewritten Paragraph */}
                {aiReview.upgraded_paragraph && (
                  <div className="rounded-2xl border border-[#0066d6]/20 bg-[#0066d6]/[0.05] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#0055b8]">Band 7.5+ 核心段落升格示范</h4>
                      <button
                        type="button"
                        onClick={() => speakWord(aiReview.upgraded_paragraph, { accent: "en-GB" })}
                        className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#0055b8]"
                      >
                        <Volume2 className="h-3 w-3" /> 听英音示范
                      </button>
                    </div>
                    <p className="mt-2 font-en-display text-[13.5px] leading-relaxed text-[#101113]">
                      {aiReview.upgraded_paragraph}
                    </p>
                  </div>
                )}

                {/* Strengths & Action Plan */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {aiReview.strengths.length > 0 && (
                    <div className="glass-subcard rounded-2xl p-4 text-xs">
                      <p className="font-semibold text-emerald-700">亮点肯定</p>
                      <ul className="mt-2 space-y-1 text-[#52525b]">
                        {aiReview.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiReview.action_plan.length > 0 && (
                    <div className="glass-subcard rounded-2xl p-4 text-xs">
                      <p className="font-semibold text-[#0055b8]">下一步提分重点</p>
                      <ul className="mt-2 space-y-1 text-[#52525b]">
                        {aiReview.action_plan.map((a, i) => (
                          <li key={i}>• {a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Instant Local Writing Diagnostic Card */}
            {checkedDiag && (
              <div className="glass-panel rounded-[26px] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#101113]">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    本地四维写作诊断报告
                  </h3>
                  <span className="rounded-full bg-[#0066d6]/12 px-3 py-1 font-mono text-xs font-semibold text-[#0055b8]">
                    结构参考分：{writingDiag.estimatedBandHint}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="glass-subcard rounded-2xl p-3 text-center">
                    <p className="text-[11px] text-[#696a6d]">总词数 / 段落</p>
                    <strong className="mt-1 block font-mono text-base text-[#101113]">
                      {writingDiag.wordCount} 词 · {writingDiag.paragraphCount} 段
                    </strong>
                  </div>
                  <div className="glass-subcard rounded-2xl p-3 text-center">
                    <p className="text-[11px] text-[#696a6d]">平均句长</p>
                    <strong className="mt-1 block font-mono text-base text-[#101113]">
                      {writingDiag.avgSentenceLen} 词/句
                    </strong>
                  </div>
                  <div className="glass-subcard rounded-2xl p-3 text-center">
                    <p className="text-[11px] text-[#696a6d]">词汇多样性</p>
                    <strong className="mt-1 block font-mono text-base text-emerald-700">
                      {writingDiag.lexicalDiversity}%
                    </strong>
                  </div>
                  <div className="glass-subcard rounded-2xl p-3 text-center">
                    <p className="text-[11px] text-[#696a6d]">命中衔接词</p>
                    <strong className="mt-1 block font-mono text-base text-[#0055b8]">
                      {writingDiag.linkingHits.length} 个
                    </strong>
                  </div>
                </div>

                <ul className="mt-4 space-y-1.5 text-xs text-[#52525b]">
                  {writingDiag.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066d6]" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= TAB 3: IELTS SPEAKING SIMULATOR (PART 1-3) ================= */}
      {tab === "speaking" && (
        <div className="grid gap-6 lg:grid-cols-[310px_minmax(0,1fr)]">
          <aside className="glass-panel h-fit rounded-[26px] p-4">
            <p className="text-xs font-semibold text-[#696a6d]">
              当季高频口语题卡（{IELTS_SPEAKING_TOPICS.length} 套）
            </p>
            <div className="mt-3 space-y-2">
              {IELTS_SPEAKING_TOPICS.map((t) => {
                const active = t.id === activeTopic.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      stopRecording();
                      setSpeakId(t.id);
                      setSpeakStage("idle");
                      setSpeakSecondsLeft(t.part === "Part 2" ? 60 : 45);
                      setAudioUrl(null);
                      setMicError(null);
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-violet-600 bg-violet-500/[0.08] shadow-2xs"
                        : "border-black/[0.07] bg-white/70 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="rounded-full bg-violet-500/12 px-2 py-0.5 font-semibold text-violet-700">
                        {t.part}
                      </span>
                      <span className="text-[#8e8e93]">{t.category}</span>
                    </div>
                    <p className="mt-1.5 font-en-display text-xs font-semibold text-[#101113]">
                      {t.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="space-y-4">
            <div className="glass-panel rounded-[28px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-violet-500/12 px-3 py-1 text-xs font-semibold text-violet-700">
                  {activeTopic.part} · {activeTopic.category}
                </span>

                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono font-semibold ${
                      speakStage === "speaking"
                        ? "bg-rose-500/15 text-rose-700"
                        : speakStage === "prep"
                        ? "bg-amber-500/15 text-amber-900"
                        : "bg-black/[0.05] text-[#101113]"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {speakStage === "prep"
                      ? `准备倒计时 ${formatClock(speakSecondsLeft)}`
                      : speakStage === "speaking"
                      ? `作答计时 ${formatClock(speakSecondsLeft)}`
                      : activeTopic.part === "Part 2"
                      ? "1 分钟准备 + 2 分钟陈述"
                      : "即时问答模拟"}
                  </span>
                </div>
              </div>

              {/* Cue Card Box */}
              <div className="mt-4 rounded-[24px] border border-white/75 bg-white/75 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-en-display text-lg font-bold text-[#101113]">
                    {activeTopic.prompt}
                  </h2>
                  <button
                    type="button"
                    onClick={() => speakWord(activeTopic.prompt, { accent: "en-GB", rate: 0.95 })}
                    className="glass-pill inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs text-[#0066d6]"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> 考官读题
                  </button>
                </div>
                <p className="mt-3 text-xs font-medium text-[#696a6d]">
                  {activeTopic.part === "Part 2" ? "You should say:" : "常见追问 / 答题提示:"}
                </p>
                <ul className="mt-2 space-y-1.5 font-en-display text-sm text-[#52525b]">
                  {activeTopic.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Timer & Browser Mic Controls */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {activeTopic.part === "Part 2" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpeakStage("prep");
                      setSpeakSecondsLeft(60);
                    }}
                    className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-[#101113]"
                  >
                    <Flame className="h-3.5 w-3.5 text-amber-600" /> 开始 1 分钟准备倒计时
                  </button>
                )}

                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="glass-btn-dark inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold text-white"
                  >
                    <Mic className="h-4 w-4 text-rose-400" /> 开始录音作答
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-rose-600 px-6 text-xs font-semibold text-white"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" /> 停止录音并生成回放
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowIdeas((v) => !v)}
                  className="ml-auto text-xs font-medium text-[#0066d6] hover:underline"
                >
                  {showIdeas ? "先隐藏参考思路（纯盲说）" : "显示 6 分 / 7.5 分思路对比"}
                </button>
              </div>

              {micError && (
                <p className="mt-3 rounded-2xl bg-amber-500/12 px-4 py-2.5 text-xs text-amber-900">
                  {micError}
                </p>
              )}

              {audioUrl && (
                <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4">
                  <p className="mb-2 text-xs font-semibold text-emerald-700">
                    本轮作答录音已就绪（回听自查流利度、停顿与时态）：
                  </p>
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}
            </div>

            {/* Real-Time Speech Transcription, WPM Fluency & Collocation Scorer */}
            <IeltsSpeakingScorer
              topicId={activeTopic.id}
              part={activeTopic.part}
              collocations={activeTopic.usefulCollocations}
            />

            {/* Band 6 vs Band 7.5 Ideas & Useful Collocations */}
            {showIdeas && (
              <div className="glass-panel rounded-[26px] p-6">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="glass-subcard rounded-2xl p-4">
                    <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#52525b]">
                      Band 6.0 基础达标思路
                    </span>
                    <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                      {activeTopic.band6Idea}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-violet-500/25 bg-violet-500/[0.06] p-4">
                    <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Band 7.5+ 高阶提分思路
                    </span>
                    <p className="mt-2 text-xs leading-relaxed text-[#101113]">
                      {activeTopic.band75Idea}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#101113]">地道加分词伙（点击听发音）：</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeTopic.usefulCollocations.map((col) => (
                      <button
                        key={col.phrase}
                        type="button"
                        onClick={() => speakWord(col.phrase)}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs"
                      >
                        <Volume2 className="h-3 w-3 text-[#0066d6]" />
                        <strong className="font-en-display text-[#101113]">{col.phrase}</strong>
                        <span className="text-[#696a6d]">· {col.meaning}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {activeTopic.followUps && activeTopic.followUps.length > 0 && (
                  <div className="mt-4 border-t border-black/[0.06] pt-3">
                    <p className="text-xs font-semibold text-[#101113]">Part 3 延伸追问练习：</p>
                    <ul className="mt-1.5 space-y-1 font-en-display text-xs text-[#52525b]">
                      {activeTopic.followUps.map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
