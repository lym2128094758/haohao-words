"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Pause, Play, RotateCcw, SkipForward, Sparkles, Volume2 } from "lucide-react";
import { ConnectedSpeechText } from "./ConnectedSpeechText";
import { preloadWordAudio, speakWord, stopSpeaking } from "@/lib/speech";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";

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

  const tokens = useMemo(() => sentence.trim().split(/\s+/).filter(Boolean), [sentence]);
  const rafRef = useRef<number | null>(null);
  const tokenRef = useRef(0);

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
    runRound();
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentence, index]);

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
              clearTimers();
              recordLocalStudyIncrement("sentence", 1);
              onCompleteSentence();
            }}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#52525b]"
          >
            下一句 <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
