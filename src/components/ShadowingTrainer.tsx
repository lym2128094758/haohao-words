"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Gauge,
  Headphones,
  Keyboard,
  Lightbulb,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { ConnectedSpeechText } from "./ConnectedSpeechText";
import { preloadWordAudio, speakWord, stopSpeaking } from "@/lib/speech";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";
import { playFeedbackTone } from "@/lib/dictation-grader";
import {
  scoreShadowingSpeech,
  ShadowingScoreResult,
} from "@/lib/speech-scorer";
import {
  SpeechRecognitionHandle,
  startBrowserSttSession,
} from "@/lib/browser-stt";
import { VoiceCompareRecorder } from "./VoiceCompareRecorder";

export interface ShadowingSentenceItem {
  id?: number | string;
  word?: string;
  example: string;
  example_cn?: string;
}

interface ShadowingTrainerProps {
  sentence: string;
  translation?: string;
  nextSentence?: string;
  accent: "en-US" | "en-GB";
  rate: number;
  index: number;
  total: number;
  onCompleteSentence: () => void;
}

export default function ShadowingTrainer({
  sentence,
  translation,
  nextSentence,
  accent,
  rate,
  index,
  total,
  onCompleteSentence,
}: ShadowingTrainerProps) {
  const [stage, setStage] = useState<"idle" | "listening" | "shadowing" | "done">("idle");
  const [paused, setPaused] = useState(false);
  const [showConnected, setShowConnected] = useState(true);
  const [gapMultiplier, setGapMultiplier] = useState<1.0 | 1.2 | 1.5>(1.2);
  const [highlightIdx, setHighlightIdx] = useState<number>(-1);
  const [shadowPct, setShadowPct] = useState<number>(0);

  // Real-time Speech Shadowing Scorer states
  const [scorerOpen, setScorerOpen] = useState(false);
  const [sttActive, setSttActive] = useState(false);
  const [sttTranscript, setSttTranscript] = useState("");
  const [sttInterim, setSttInterim] = useState("");
  const [sttError, setSttError] = useState<string | null>(null);
  const [manualInputOpen, setManualInputOpen] = useState(false);
  const [scoreResult, setScoreResult] = useState<ShadowingScoreResult | null>(null);

  const tokens = useMemo(() => sentence.trim().split(/\s+/).filter(Boolean), [sentence]);
  const rafRef = useRef<number | null>(null);
  const tokenRef = useRef(0);
  const sttRef = useRef<SpeechRecognitionHandle | null>(null);
  const sttStartRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    tokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopSpeaking();
  }, []);

  const runRound = useCallback(() => {
    clearTimers();
    const myTok = tokenRef.current;
    setPaused(false);
    setStage("listening");
    setHighlightIdx(0);
    setShadowPct(0);

    if (nextSentence) {
      preloadWordAudio(nextSentence, accent);
    }

    // Estimate audio duration (~360ms per word adjusted by playback speed) for smooth karaoke highlight
    const estListenMs = Math.max(1600, (tokens.length * 360) / Math.max(0.65, rate));
    const startedAt = performance.now();

    const tickKaraoke = (now: number) => {
      if (tokenRef.current !== myTok) return;
      const elapsed = now - startedAt;
      const ratio = Math.min(0.99, elapsed / estListenMs);
      setHighlightIdx(Math.min(tokens.length - 1, Math.floor(ratio * tokens.length)));
      if (elapsed < estListenMs * 1.4) {
        rafRef.current = requestAnimationFrame(tickKaraoke);
      }
    };
    rafRef.current = requestAnimationFrame(tickKaraoke);

    speakWord(sentence, { accent, rate }, () => {
      if (tokenRef.current !== myTok) return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setHighlightIdx(tokens.length);
      setStage("shadowing");

      const shadowMs = Math.max(2200, estListenMs * gapMultiplier);
      const shadowStart = performance.now();

      const tickShadow = (now: number) => {
        if (tokenRef.current !== myTok) return;
        const pct = Math.min(100, ((now - shadowStart) / shadowMs) * 100);
        setShadowPct(pct);
        if (pct < 100) {
          rafRef.current = requestAnimationFrame(tickShadow);
        } else {
          setStage("done");
          recordLocalStudyIncrement("sentence", 1);
          onCompleteSentence();
        }
      };
      rafRef.current = requestAnimationFrame(tickShadow);
    });
  }, [accent, clearTimers, gapMultiplier, nextSentence, onCompleteSentence, rate, sentence, tokens.length]);

  useEffect(() => {
    sttRef.current?.abort();
    sttRef.current = null;
    setSttActive(false);
    setSttTranscript("");
    setSttInterim("");
    setSttError(null);
    setScoreResult(null);
    if (!scorerOpen) {
      runRound();
    } else {
      clearTimers();
      setPaused(true);
      setStage("idle");
      speakWord(sentence, { accent, rate });
    }
    return () => {
      clearTimers();
      sttRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentence, index]);

  const evaluateTranscript = useCallback(
    (rawSpoken: string, elapsedSec?: number) => {
      const clean = rawSpoken.trim();
      if (!clean) return;
      const estSec =
        elapsedSec && elapsedSec > 0.5
          ? elapsedSec
          : Math.max(2, (clean.split(/\s+/).length / 138) * 60);
      const res = scoreShadowingSpeech(sentence, clean, estSec);
      setScoreResult(res);
      playFeedbackTone(res.overallScore >= 75 ? "correct" : "wrong");
      recordLocalStudyIncrement("sentence", 1);
    },
    [sentence]
  );

  const handleStartLiveScore = () => {
    clearTimers();
    setPaused(true);
    setStage("idle");
    setScorerOpen(true);
    setSttError(null);
    setScoreResult(null);
    setSttTranscript("");
    setSttInterim("");
    sttStartRef.current = Date.now();

    const handle = startBrowserSttSession({
      lang: accent,
      continuous: true,
      onUpdate: ({ finalText, interimText }) => {
        setSttTranscript(finalText);
        setSttInterim(interimText);
      },
      onError: (msg) => {
        setSttError(msg);
        setSttActive(false);
        setManualInputOpen(true);
      },
      onEnd: () => {
        setSttActive(false);
      },
    });
    if (handle) {
      sttRef.current = handle;
      setSttActive(true);
    } else {
      setManualInputOpen(true);
    }
  };

  const handleStopLiveScore = () => {
    sttRef.current?.stop();
    sttRef.current = null;
    setSttActive(false);
    const durSec = Math.max(1, (Date.now() - sttStartRef.current) / 1000);
    const combined = `${sttTranscript} ${sttInterim}`.trim();
    if (combined) {
      setSttTranscript(combined);
      setSttInterim("");
      evaluateTranscript(combined, durSec);
    }
  };

  const handleTogglePause = () => {
    if (paused) {
      runRound();
    } else {
      clearTimers();
      setPaused(true);
      setStage("idle");
    }
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-[24px] border border-white/75 bg-white/75 p-5 shadow-2xs backdrop-blur-md">
        {/* Stage Status Pill + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                stage === "listening"
                  ? "bg-[#0066d6]/14 text-[#0055b8]"
                  : stage === "shadowing"
                  ? "bg-emerald-500/15 text-emerald-700"
                  : "bg-black/[0.06] text-[#52525b]"
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              {paused
                ? "已暂停（点击继续重播本句）"
                : stage === "listening"
                ? "第 1 拍 · 听真人示范并看连读节奏"
                : stage === "shadowing"
                ? "第 2 拍 · 轮到你开口影子跟读！"
                : "本句完成"}
            </span>
            <span className="font-mono text-[11px] text-[#8e8e93]">
              {index + 1} / {total}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setShowConnected((v) => !v)}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium transition ${
                showConnected
                  ? "bg-[#0066d6]/12 text-[#0055b8]"
                  : "glass-pill text-[#52525b]"
              }`}
            >
              <Sparkles className="h-3 w-3" /> {showConnected ? "连读标音：开" : "连读标音：关"}
            </button>
            <div className="inline-flex rounded-full bg-black/[0.05] p-0.5">
              {([1.0, 1.2, 1.5] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setGapMultiplier(m)}
                  className={`rounded-full px-2 py-1 font-mono text-[10px] font-medium transition ${
                    gapMultiplier === m ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                  }`}
                  title="跟读空白时间倍率"
                >
                  {m}x空
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Karaoke / Connected Speech Text Display */}
        <div className="mt-4">
          {showConnected ? (
            <ConnectedSpeechText
              sentence={sentence}
              accent={accent}
              rate={rate}
              highlightIndex={stage === "listening" ? highlightIdx : -1}
              showLegend
            />
          ) : (
            <div className="flex flex-wrap gap-1.5 font-en-display text-[18px] leading-relaxed text-[#101113]">
              {tokens.map((tok, i) => (
                <span
                  key={i}
                  className={`rounded-lg px-1 transition ${
                    stage === "listening" && i === highlightIdx
                      ? "bg-[#0066d6] text-white"
                      : stage === "listening" && i < highlightIdx
                      ? "text-[#0055b8]"
                      : ""
                  }`}
                >
                  {tok}
                </span>
              ))}
            </div>
          )}

          {translation && (
            <p className="mt-3 border-t border-black/[0.05] pt-2.5 text-xs text-[#52525b]">
              {translation}
            </p>
          )}
        </div>

        {/* Shadowing Speak-Along Countdown Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-[#696a6d]">
            <span>
              {stage === "shadowing"
                ? "🎙️ 请大声模仿刚才的语音语调与连读节奏（无需麦克风权限）"
                : "听完自动留出开口跟读时间，读完自动切下一句"}
            </span>
            {stage === "shadowing" && (
              <span className="font-mono font-semibold text-emerald-700">
                {Math.round(shadowPct)}%
              </span>
            )}
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                stage === "shadowing" ? "bg-emerald-500" : "bg-[#0066d6]/40"
              }`}
              style={{
                width:
                  stage === "shadowing"
                    ? `${shadowPct}%`
                    : stage === "listening"
                    ? `${Math.min(100, ((highlightIdx + 1) / Math.max(1, tokens.length)) * 100)}%`
                    : "0%",
              }}
            />
          </div>
        </div>

        {/* Playback Action Row */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "继续跟读" : "暂停"}
          </button>
          <button
            type="button"
            onClick={runRound}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0066d6]" /> 重听本句
          </button>
          <button
            type="button"
            onClick={() => speakWord(sentence, { accent, rate: 0.75 })}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#0055b8]"
          >
            <Volume2 className="h-3.5 w-3.5" /> 0.75x 慢速拆解
          </button>
          <button
            type="button"
            onClick={() => {
              if (!scorerOpen) {
                clearTimers();
                setPaused(true);
                setStage("idle");
                setScorerOpen(true);
              } else {
                setScorerOpen(false);
              }
            }}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
              scorerOpen
                ? "bg-[#0066d6] text-white shadow-xs"
                : "glass-pill-blue text-[#1759a8]"
            }`}
          >
            <Mic className="h-3.5 w-3.5" /> {scorerOpen ? "收起发音评测" : "实时发音对齐评测"}
          </button>
          <button
            type="button"
            onClick={() => {
              clearTimers();
              recordLocalStudyIncrement("sentence", 1);
              onCompleteSentence();
            }}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#52525b]"
          >
            下一句 <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Local Studio Voice Recorder: Native vs. Self A/B Playback */}
        <div className="mt-4">
          <VoiceCompareRecorder
            resetKey={`${index}-${sentence}`}
            referenceTexts={[sentence]}
            referenceLabel="原声示范"
            accent={accent}
            rate={rate}
            compact
            onBeforeRecord={() => {
              clearTimers();
              setPaused(true);
              setStage("idle");
            }}
          />
        </div>

        {/* Real-Time Pronunciation Alignment & WPM Scorer Drawer */}
        {scorerOpen && (
          <div className="mt-5 space-y-4 border-t border-black/[0.08] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#101113]">
                  <Gauge className="h-4 w-4 text-[#0066d6]" />
                  逐词发音对齐与流利度评测（点击偏差词/漏读词即可单听纠音）
                </p>
                <p className="text-[11px] text-[#696a6d]">
                  自动标记读准词（绿）、识别偏差词（琥珀）、漏读吞音词（玫红）及 WPM 黄金流利区间
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!sttActive ? (
                  <button
                    type="button"
                    onClick={handleStartLiveScore}
                    className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                  >
                    <Mic className="h-3.5 w-3.5 text-emerald-400" /> 开口跟读评测
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopLiveScore}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rose-600 px-4 text-xs font-semibold text-white"
                  >
                    <Square className="h-3 w-3 fill-current" /> 停止并评分
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setManualInputOpen((v) => !v)}
                  className="glass-pill inline-flex h-9 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#3f3f46]"
                >
                  <Keyboard className="h-3.5 w-3.5" /> {manualInputOpen ? "隐藏转写框" : "粘贴/手输转写"}
                </button>
              </div>
            </div>

            {sttError && (
              <p className="rounded-xl bg-amber-500/12 px-3.5 py-2 text-[11.5px] leading-relaxed text-amber-900">
                {sttError}
              </p>
            )}

            {(sttActive || manualInputOpen || sttTranscript) && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    value={
                      sttActive
                        ? `${sttTranscript}${sttInterim ? ` ${sttInterim}` : ""}`.trim()
                        : sttTranscript
                    }
                    onChange={(e) => {
                      if (!sttActive) setSttTranscript(e.target.value);
                    }}
                    placeholder="开口跟读实时转写结果，或直接用输入法语音/手动输入你读出的英文句…"
                    className="h-10 min-w-0 flex-1 rounded-full border border-black/[0.1] bg-white/90 px-4 font-en-display text-xs text-[#101113] outline-none focus:border-[#0066d6]"
                  />
                  {!sttActive && (
                    <button
                      type="button"
                      disabled={!sttTranscript.trim()}
                      onClick={() => evaluateTranscript(sttTranscript)}
                      className="glass-pill-blue h-10 shrink-0 rounded-full px-4 text-xs font-semibold text-[#1759a8] disabled:opacity-40"
                    >
                      立即对齐评测
                    </button>
                  )}
                </div>
              </div>
            )}

            {scoreResult && (
              <div className="glass-subcard space-y-3.5 rounded-2xl border border-[#0066d6]/20 p-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-white/85 p-2.5 text-center">
                    <p className="font-mono text-lg font-bold text-[#0055b8]">
                      {scoreResult.overallScore}
                      <span className="text-[11px] font-normal text-[#8e8e93]"> / 100</span>
                    </p>
                    <p className="text-[10px] text-[#696a6d]">跟读综合得分</p>
                  </div>
                  <div className="rounded-xl bg-white/85 p-2.5 text-center">
                    <p className="font-mono text-lg font-bold text-violet-700">
                      Band {scoreResult.bandEstimate.toFixed(1)}
                    </p>
                    <p className="text-[10px] text-[#696a6d]">预估流利清晰度</p>
                  </div>
                  <div className="rounded-xl bg-white/85 p-2.5 text-center">
                    <p className="font-mono text-lg font-bold text-emerald-700">
                      {scoreResult.accuracyPct}%
                    </p>
                    <p className="text-[10px] text-[#696a6d]">
                      读准 {scoreResult.matchedCount} · 偏差 {scoreResult.substitutedCount} · 漏读 {scoreResult.omittedCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/85 p-2.5 text-center">
                    <p className="font-mono text-lg font-bold text-[#101113]">
                      {scoreResult.wpm} <span className="text-[11px] font-normal">WPM</span>
                    </p>
                    <p className="truncate text-[10px] text-[#696a6d]">{scoreResult.paceLabel}</p>
                  </div>
                </div>

                {/* Word-by-Word Interactive Alignment Strip */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[#696a6d]">
                    <span className="font-semibold text-[#101113]">逐词对齐诊断（点词听标准音）：</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> 读准
                    </span>
                    <span className="text-amber-700">● 识别偏差</span>
                    <span className="text-rose-700">● 漏读/吞音</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {scoreResult.alignment.map((tok, tIdx) => {
                      const cls =
                        tok.status === "matched"
                          ? "bg-emerald-500/12 text-emerald-900 border-emerald-500/25"
                          : tok.status === "substituted"
                          ? "bg-amber-500/16 text-amber-950 border-amber-500/40"
                          : "bg-rose-500/12 text-rose-900 border-rose-500/35 line-through";
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => speakWord(tok.expected, { accent, rate: 0.85 })}
                          title={
                            tok.status === "substituted"
                              ? `识别为 "${tok.spoken}"，点击慢速听标准音`
                              : tok.status === "omitted"
                              ? "检测到漏读，点击听标准音"
                              : "读准！点击回听"
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-en-display text-xs font-semibold transition hover:scale-[1.03] ${cls}`}
                        >
                          <span>{tok.expected}</span>
                          {tok.status === "substituted" && tok.spoken && (
                            <span className="rounded bg-white/80 px-1 font-sans text-[10px] font-normal text-amber-800">
                              ≠{tok.spoken}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Actionable Coaching Tips */}
                <div className="space-y-1 rounded-xl bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-950">
                  {scoreResult.feedbackTips.map((tip, i) => (
                    <p key={i} className="flex items-start gap-1.5">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{tip}</span>
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
