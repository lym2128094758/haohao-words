"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Mic,
  Play,
  Repeat,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import { speakWord, stopSpeaking } from "@/lib/speech";
import { computeRmsBarLevels, pickBestRecordingMimeType } from "@/lib/audio-compare";

export interface VoiceCompareRecorderProps {
  /** Unique key that resets recorded audio when moving to a new sentence or minimal pair */
  resetKey: string;
  /** One or two native reference texts to play in sequence (e.g. [sentence] or [wordA, wordB]) */
  referenceTexts: string[];
  /** Human-readable label for the native reference (e.g. "原声示范" or "原声 A / B") */
  referenceLabel?: string;
  accent?: "en-GB" | "en-US";
  rate?: number;
  compact?: boolean;
  /** Optional hook triggered right before recording starts (e.g. pause shadowing timer) */
  onBeforeRecord?: () => void;
}

const BAR_COUNT = 16;
const IDLE_BARS = new Array<number>(BAR_COUNT).fill(12);

export function VoiceCompareRecorder({
  resetKey,
  referenceTexts,
  referenceLabel = "原声示范",
  accent = "en-GB",
  rate = 0.95,
  compact = false,
  onBeforeRecord,
}: VoiceCompareRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordedDuration, setRecordedDuration] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bars, setBars] = useState<number[]>(IDLE_BARS);
  const [comparePhase, setComparePhase] = useState<"idle" | "native" | "self">("idle");

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackTokenRef = useRef<number>(0);

  const stopPlayback = useCallback(() => {
    playbackTokenRef.current += 1;
    stopSpeaking();
    if (selfAudioRef.current) {
      selfAudioRef.current.pause();
      selfAudioRef.current.currentTime = 0;
    }
    setComparePhase("idle");
  }, []);

  const releaseMicResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setBars(IDLE_BARS);
  }, []);

  // Reset cleanly when switching sentence or minimal pair
  useEffect(() => {
    stopPlayback();
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    releaseMicResources();
    setRecording(false);
    setRecordSec(0);
    setRecordedDuration(0);
    setErrorMsg(null);
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      releaseMicResources();
    };
  }, [releaseMicResources, stopPlayback]);

  // Live recording timer
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setRecordSec(elapsed);
      if (elapsed >= 30 && recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
    }, 100);
    return () => clearInterval(id);
  }, [recording]);

  const startRecording = async () => {
    onBeforeRecord?.();
    stopPlayback();
    setErrorMsg(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("当前浏览器环境不支持麦克风录音，请使用 HTTPS 地址并在最新版 Chrome / Edge / Safari 中打开。");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Setup live audio level bars via Web Audio AnalyserNode
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = ctx;

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tickBars = () => {
            if (!audioCtxRef.current) return;
            analyser.getByteTimeDomainData(dataArr);
            setBars(computeRmsBarLevels(dataArr, BAR_COUNT));
            rafRef.current = requestAnimationFrame(tickBars);
          };
          rafRef.current = requestAnimationFrame(tickBars);
        }
      } catch {
        // Waveform visualizer is optional; recording still works cleanly
      }

      const mimeType =
        typeof MediaRecorder !== "undefined"
          ? pickBestRecordingMimeType(MediaRecorder.isTypeSupported?.bind(MediaRecorder))
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const dur = Math.max(0.3, (Date.now() - startedAtRef.current) / 1000);
        setRecordedDuration(dur);
        const blob = new Blob(chunksRef.current, { type: mimeType || "audio/webm" });
        const nextUrl = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        setRecording(false);
        releaseMicResources();
      };

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setRecordSec(0);
      recorder.start();
      setRecording(true);
    } catch {
      releaseMicResources();
      setErrorMsg("未获取到麦克风权限，请在浏览器地址栏左侧点击锁头图标允许麦克风后重试。");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  const playNativeSequence = useCallback(
    (myTok: number, playRate: number): Promise<void> => {
      return new Promise((resolve) => {
        const validTexts = referenceTexts.map((t) => t.trim()).filter(Boolean);
        if (validTexts.length === 0 || playbackTokenRef.current !== myTok) {
          resolve();
          return;
        }
        let idx = 0;
        const step = () => {
          if (playbackTokenRef.current !== myTok || idx >= validTexts.length) {
            resolve();
            return;
          }
          const txt = validTexts[idx];
          idx += 1;
          speakWord(txt, { accent, rate: playRate }, () => {
            if (playbackTokenRef.current !== myTok) {
              resolve();
              return;
            }
            if (idx < validTexts.length) {
              setTimeout(step, 320);
            } else {
              resolve();
            }
          });
        };
        step();
      });
    },
    [accent, referenceTexts]
  );

  const playSelfRecording = useCallback(
    (myTok: number): Promise<void> => {
      return new Promise((resolve) => {
        if (!audioUrl || playbackTokenRef.current !== myTok) {
          resolve();
          return;
        }
        const audio = new Audio(audioUrl);
        selfAudioRef.current = audio;
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });
    },
    [audioUrl]
  );

  const runABCompare = useCallback(
    async (cycles = 1) => {
      if (!audioUrl) return;
      stopPlayback();
      const myTok = playbackTokenRef.current;

      for (let c = 0; c < cycles; c++) {
        if (playbackTokenRef.current !== myTok) break;
        setComparePhase("native");
        await playNativeSequence(myTok, rate);
        if (playbackTokenRef.current !== myTok) break;

        await new Promise((r) => setTimeout(r, 420));
        if (playbackTokenRef.current !== myTok) break;

        setComparePhase("self");
        await playSelfRecording(myTok);
        if (playbackTokenRef.current !== myTok) break;

        if (c + 1 < cycles) {
          await new Promise((r) => setTimeout(r, 520));
        }
      }
      if (playbackTokenRef.current === myTok) {
        setComparePhase("idle");
      }
    },
    [audioUrl, playNativeSequence, playSelfRecording, rate, stopPlayback]
  );

  const playSelfOnly = useCallback(async () => {
    if (!audioUrl) return;
    stopPlayback();
    const myTok = playbackTokenRef.current;
    setComparePhase("self");
    await playSelfRecording(myTok);
    if (playbackTokenRef.current === myTok) setComparePhase("idle");
  }, [audioUrl, playSelfRecording, stopPlayback]);

  return (
    <div
      className={`rounded-2xl border border-[#0066d6]/20 bg-[#0066d6]/[0.045] ${
        compact ? "space-y-2.5 p-3.5" : "space-y-3 p-4"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101113]">
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#0066d6]" />
            原声 vs 自录 AB 对比纠音
          </span>
          {comparePhase !== "idle" && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                comparePhase === "native"
                  ? "bg-[#0066d6] text-white"
                  : "bg-emerald-600 text-white"
              }`}
            >
              {comparePhase === "native" ? `🔊 正在播${referenceLabel}` : "🎙️ 正在播你的录音"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="glass-btn-dark inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold text-white"
            >
              <Mic className="h-3.5 w-3.5 text-rose-400" />
              {audioUrl ? "重录我的读音" : "录下我的读音"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-rose-600 px-3.5 text-[11px] font-semibold text-white"
            >
              <Square className="h-3 w-3 fill-current" /> 停止录音 ({recordSec.toFixed(1)}s)
            </button>
          )}

          {comparePhase !== "idle" && (
            <button
              type="button"
              onClick={stopPlayback}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-rose-700"
            >
              <Square className="h-3 w-3 fill-current" /> 停播
            </button>
          )}
        </div>
      </div>

      {/* Live Voice Waveform Bars while Recording */}
      {recording && (
        <div className="flex h-10 items-end justify-center gap-1 rounded-xl bg-white/80 px-4 py-2">
          {bars.map((pct, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full bg-rose-500 transition-all duration-75"
              style={{ height: `${pct}%` }}
            />
          ))}
        </div>
      )}

      {errorMsg && (
        <p className="rounded-xl bg-amber-500/12 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
          {errorMsg}
        </p>
      )}

      {/* A/B Playback Studio Controls */}
      {audioUrl && !recording && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => runABCompare(1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0066d6] px-3.5 text-[11px] font-semibold text-white shadow-2xs transition hover:bg-[#0055b8]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> 原声 → 自录 AB 对比
            </button>
            <button
              type="button"
              onClick={() => runABCompare(2)}
              className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[#1759a8]"
            >
              <Repeat className="h-3 w-3" /> 循环对比 ×2
            </button>
            <button
              type="button"
              onClick={playSelfOnly}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#101113]"
            >
              <Play className="h-3 w-3 text-emerald-600" /> 只听自录 ({recordedDuration.toFixed(1)}s)
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                const tok = playbackTokenRef.current;
                setComparePhase("native");
                playNativeSequence(tok, Math.max(0.75, rate - 0.15)).then(() => {
                  if (playbackTokenRef.current === tok) setComparePhase("idle");
                });
              }}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#52525b]"
            >
              <Volume2 className="h-3 w-3 text-[#0066d6]" /> 慢速原声
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setAudioUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return null;
                });
              }}
              className="ml-auto inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] text-[#8e8e93] hover:text-[#101113]"
              title="清除本句录音"
            >
              <RotateCcw className="h-3 w-3" /> 清除
            </button>
          </div>
          <audio controls src={audioUrl} className="h-9 w-full" />
        </div>
      )}

      {!audioUrl && !recording && !errorMsg && (
        <p className="text-[11px] text-[#696a6d]">
          点击「录下我的读音」大声模仿，录完自动开启「原声 → 自录」A/B 交替回放，元音长短与连读差距一听便知（纯本地录音，不上传服务器）。
        </p>
      )}
    </div>
  );
}
