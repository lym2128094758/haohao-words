"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Keyboard,
  Lightbulb,
  Mic,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import {
  IeltsSpeakingScoreResult,
  scoreIeltsSpeakingResponse,
} from "@/lib/speech-scorer";
import {
  SpeechRecognitionHandle,
  startBrowserSttSession,
} from "@/lib/browser-stt";
import { speakWord } from "@/lib/speech";

interface Props {
  topicId: string;
  part: "Part 1" | "Part 2" | "Part 3";
  collocations: { phrase: string; meaning: string }[];
}

export function IeltsSpeakingScorer({ topicId, part, collocations }: Props) {
  const [accent, setAccent] = useState<"en-GB" | "en-US">("en-GB");
  const [listening, setListening] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [sttError, setSttError] = useState<string | null>(null);
  const [manualDuration, setManualDuration] = useState<number>(part === "Part 2" ? 90 : 35);
  const [result, setResult] = useState<IeltsSpeakingScoreResult | null>(null);

  const sttRef = useRef<SpeechRecognitionHandle | null>(null);
  const startedAtRef = useRef<number>(0);

  // Reset when switching cue card
  useEffect(() => {
    sttRef.current?.abort();
    sttRef.current = null;
    setListening(false);
    setElapsedSec(0);
    setTranscript("");
    setInterimText("");
    setSttError(null);
    setManualDuration(part === "Part 2" ? 90 : 35);
    setResult(null);
  }, [topicId, part]);

  useEffect(() => {
    if (!listening) return;
    const id = setInterval(() => {
      setElapsedSec(Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
    }, 500);
    return () => clearInterval(id);
  }, [listening]);

  useEffect(() => {
    return () => {
      sttRef.current?.abort();
    };
  }, []);

  const runEvaluation = (textToScore: string, durSec: number) => {
    const clean = textToScore.trim();
    if (!clean) return;
    const scored = scoreIeltsSpeakingResponse(clean, durSec, collocations, part);
    setResult(scored);
  };

  const handleStartStt = () => {
    setSttError(null);
    setResult(null);
    setTranscript("");
    setInterimText("");
    setElapsedSec(0);
    startedAtRef.current = Date.now();

    const handle = startBrowserSttSession({
      lang: accent,
      continuous: true,
      onUpdate: ({ finalText, interimText: inter }) => {
        setTranscript(finalText);
        setInterimText(inter);
      },
      onError: (msg) => {
        setSttError(msg);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });
    if (handle) {
      sttRef.current = handle;
      setListening(true);
    }
  };

  const handleStopAndScore = () => {
    sttRef.current?.stop();
    sttRef.current = null;
    setListening(false);
    const dur = Math.max(2, Math.round((Date.now() - startedAtRef.current) / 1000));
    setElapsedSec(dur);
    setManualDuration(dur);
    const combined = `${transcript} ${interimText}`.trim();
    if (combined) {
      setTranscript(combined);
      setInterimText("");
      runEvaluation(combined, dur);
    }
  };

  const livePreview = `${transcript}${interimText ? ` ${interimText}` : ""}`.trim();

  return (
    <div className="glass-panel space-y-4 rounded-[26px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#101113]">
            <Sparkles className="h-4 w-4 text-[#0066d6]" />
            实时语音转写与流利度 / 词伙评测（{part}）
          </h3>
          <p className="mt-0.5 text-[11px] text-[#696a6d]">
            自动测算 WPM 语速（雅思 7.5+ 黄金区间 130–160 WPM）、填充词密度、词汇多样性与本题高分词伙命中率
          </p>
        </div>

        <div className="inline-flex rounded-full bg-black/[0.05] p-0.5 text-[11px]">
          {(["en-GB", "en-US"] as const).map((ac) => (
            <button
              key={ac}
              type="button"
              onClick={() => setAccent(ac)}
              className={`rounded-full px-2.5 py-1 font-semibold transition ${
                accent === ac ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
              }`}
            >
              {ac === "en-GB" ? "英音识别" : "美音识别"}
            </button>
          ))}
        </div>
      </div>

      {/* Live Speech Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!listening ? (
          <button
            type="button"
            onClick={handleStartStt}
            className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white"
          >
            <Mic className="h-3.5 w-3.5 text-emerald-400" /> 开启实时语音转写评分
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopAndScore}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs font-semibold text-white"
          >
            <Square className="h-3.5 w-3.5 fill-current" /> 结束作答并生成评分 ({elapsedSec}s)
          </button>
        )}

        <div className="ml-auto flex items-center gap-1.5 text-[11px] text-[#696a6d]">
          <span>作答时长(秒):</span>
          <input
            type="number"
            min={5}
            max={300}
            value={manualDuration}
            onChange={(e) => setManualDuration(Math.max(5, Number(e.target.value) || 30))}
            className="h-8 w-16 rounded-full border border-black/[0.1] bg-white/85 px-2.5 text-center font-mono text-xs text-[#101113] outline-none"
          />
          <button
            type="button"
            disabled={!livePreview}
            onClick={() => runEvaluation(livePreview, manualDuration)}
            className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-[11px] font-semibold text-[#1759a8] disabled:opacity-40"
          >
            <Gauge className="h-3.5 w-3.5" /> 评测当前口述稿
          </button>
        </div>
      </div>

      {sttError && (
        <p className="rounded-2xl bg-amber-500/12 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
          {sttError}
        </p>
      )}

      {/* Editable / Live Streaming Transcript Box */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-1 text-[11px] font-medium text-[#696a6d]">
          <Keyboard className="h-3.5 w-3.5" />
          实时转写文稿（也可直接用手机/系统输入法语音输入或粘贴口述稿立即评测）：
        </label>
        <textarea
          rows={3}
          value={listening ? livePreview : transcript}
          onChange={(e) => {
            if (!listening) setTranscript(e.target.value);
          }}
          placeholder="点击「开启实时语音转写评分」开口作答，或在此粘贴你的英语口述稿，如：Personally, one place I found truly memorable was..."
          className="w-full rounded-2xl border border-black/[0.1] bg-white/85 p-3.5 font-en-display text-sm leading-relaxed text-[#101113] outline-none focus:border-[#0066d6]"
        />
      </div>

      {/* Diagnostic Scorecard */}
      {result && (
        <div className="glass-subcard space-y-4 rounded-2xl border border-[#0066d6]/20 p-4 sm:p-5">
          {/* 4 KPI Metrics */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/85 p-3 text-center">
              <p className="font-mono text-xl font-bold text-[#0055b8]">
                Band {result.overallBand.toFixed(1)}
              </p>
              <p className="text-[10.5px] text-[#696a6d]">预估综合分段</p>
            </div>
            <div className="rounded-xl bg-white/85 p-3 text-center">
              <p
                className={`font-mono text-xl font-bold ${
                  result.paceStatus === "ideal"
                    ? "text-emerald-700"
                    : result.paceStatus === "steady"
                    ? "text-[#0066d6]"
                    : "text-amber-700"
                }`}
              >
                {result.wpm} <span className="text-xs font-normal">WPM</span>
              </p>
              <p className="text-[10.5px] text-[#696a6d]">{result.wordCount} 词 / {result.durationSec}s</p>
            </div>
            <div className="rounded-xl bg-white/85 p-3 text-center">
              <p className="font-mono text-xl font-bold text-violet-700">
                {result.lexicalDiversityPct}%
              </p>
              <p className="text-[10.5px] text-[#696a6d]">实词词汇多样性</p>
            </div>
            <div className="rounded-xl bg-white/85 p-3 text-center">
              <p
                className={`font-mono text-xl font-bold ${
                  result.fillerCount <= 2 ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {result.fillerCount} <span className="text-xs font-normal">次</span>
              </p>
              <p className="text-[10.5px] text-[#696a6d]">犹豫填充词</p>
            </div>
          </div>

          {/* WPM Pace Bar (Ideal 130-165 WPM Zone) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#101113]">流利度语速区间评估</span>
              <span className="text-[#0055b8]">{result.paceLabel}</span>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-black/[0.07]">
              {/* Ideal 130-165 WPM Band highlight (65% to 82.5% of 200 WPM scale) */}
              <div
                className="absolute bottom-0 top-0 bg-emerald-500/25"
                style={{ left: "65%", width: "17.5%" }}
                title="雅思 7.5+ 黄金语速区 130–165 WPM"
              />
              <div
                className={`h-full rounded-full transition-all ${
                  result.paceStatus === "ideal" ? "bg-emerald-600" : "bg-[#0066d6]"
                }`}
                style={{ width: `${Math.min(100, Math.round((result.wpm / 200) * 100))}%` }}
              />
            </div>
          </div>

          {/* Target Band 7.5+ Collocation Coverage */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#101113]">
              本题卡高分词伙命中情况 ({result.matchedCollocations.length} / {collocations.length})：
            </p>
            <div className="flex flex-wrap gap-1.5">
              {collocations.map((col) => {
                const hit = result.matchedCollocations.includes(col.phrase);
                return (
                  <button
                    key={col.phrase}
                    type="button"
                    onClick={() => speakWord(col.phrase, { accent })}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                      hit
                        ? "bg-emerald-500/15 text-emerald-800 ring-1 ring-emerald-500/30"
                        : "bg-black/[0.04] text-[#696a6d] hover:bg-black/[0.08]"
                    }`}
                  >
                    {hit ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Volume2 className="h-3 w-3 text-[#8e8e93]" />
                    )}
                    <span className="font-en-display font-semibold">{col.phrase}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filler Warnings & Discourse Markers */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {result.discourseMarkers.length > 0 && (
              <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-medium text-[#0055b8]">
                逻辑衔接词：{result.discourseMarkers.join(" · ")}
              </span>
            )}
            {result.fillerHits.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-medium text-rose-700">
                <AlertTriangle className="h-3 w-3" />
                填充词：{result.fillerHits.map((f) => `${f.phrase}×${f.count}`).join("、")}
              </span>
            )}
          </div>

          {/* Examiner Coaching Suggestions */}
          <div className="space-y-1.5 rounded-xl bg-amber-500/10 p-3.5 text-xs text-amber-950">
            <p className="flex items-center gap-1.5 font-semibold">
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" /> 考官级即时提分建议
            </p>
            <ul className="space-y-1 pl-4 text-[11.5px] leading-relaxed">
              {result.coachingTips.map((tip, i) => (
                <li key={i} className="list-disc">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
