"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CloudRain, Coffee, Library, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from "lucide-react";
import { useToast } from "./ToastProvider";

type NoiseKind = "off" | "rain" | "cafe" | "library";

const PRESETS = [
  { mins: 15, label: "15m 短冲" },
  { mins: 25, label: "25m 番茄" },
  { mins: 45, label: "45m 深度" },
];

const NOISE_META: { id: NoiseKind; label: string; icon: React.ComponentType<any> }[] = [
  { id: "off", label: "静音", icon: VolumeX },
  { id: "rain", label: "轻雨", icon: CloudRain },
  { id: "cafe", label: "暖噪", icon: Coffee },
  { id: "library", label: "书房", icon: Library },
];

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function FocusPomodoroPopover() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const [noise, setNoise] = useState<NoiseKind>("off");
  const [volume, setVolume] = useState(0.28);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const stopNoise = useCallback(() => {
    try {
      if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
      }
      if (gainNodeRef.current) {
        gainNodeRef.current.disconnect();
        gainNodeRef.current = null;
      }
    } catch {}
  }, []);

  const startNoise = useCallback(
    (kind: NoiseKind, vol: number) => {
      stopNoise();
      if (kind === "off" || typeof window === "undefined") return;
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      // Generate seamless 4-second procedural noise buffer (pink/brownian warmth)
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 4;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (kind === "library") {
        // Ultra-soft Brownian noise
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.2;
        }
      } else {
        // Voss-style Pink Noise (warm cafe / soft rain base)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = kind === "rain" ? 950 : kind === "cafe" ? 520 : 280;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(Math.max(0.02, vol * 0.45), ctx.currentTime + 0.35);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      sourceNodeRef.current = src;
      gainNodeRef.current = gain;
    },
    [stopNoise]
  );

  const playGentleChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        g.gain.setValueAtTime(0.001, now + idx * 0.12);
        g.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.6);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.65);
      });
    } catch {}
  }, []);

  useEffect(() => {
    startNoise(noise, volume);
  }, [noise, startNoise]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        Math.max(0.01, volume * 0.45),
        audioCtxRef.current.currentTime,
        0.08
      );
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopNoise();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopNoise]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setCompletedPomodoros((c) => c + 1);
          playGentleChime();
          toast.success(`专注 ${presetMins} 分钟完成！站起来休息 3 分钟吧`);
          return presetMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetMins, playGentleChime, toast]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeVisual = running || noise !== "off";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="专注番茄钟与沉浸白噪音"
        aria-expanded={open}
        className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition ${
          activeVisual
            ? "glass-pill-blue text-[#0055b8]"
            : "glass-pill text-[#52525b] hover:text-[#101113]"
        }`}
      >
        <Timer className={`h-3.5 w-3.5 ${running ? "animate-pulse" : ""}`} />
        {running ? (
          <span className="font-mono text-[11px] font-semibold">{formatClock(secondsLeft)}</span>
        ) : noise !== "off" ? (
          <span className="hidden text-[11px] sm:inline">白噪音</span>
        ) : (
          <span className="hidden text-[11px] 2xl:inline">专注</span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="专注番茄钟与白噪音"
          className="glass-popover animate-glass-pop absolute right-0 top-[calc(100%+10px)] z-50 w-72 rounded-[26px] p-4 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#101113]">专注番茄钟</span>
            {completedPomodoros > 0 && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                今日完成 ×{completedPomodoros}
              </span>
            )}
          </div>

          {/* Clock readout */}
          <div className="glass-subcard mt-3 rounded-2xl py-4 text-center">
            <p className="font-mono text-3xl font-bold tracking-tight text-[#101113]">
              {formatClock(secondsLeft)}
            </p>
            <div className="mt-2.5 flex justify-center gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.mins}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPresetMins(p.mins);
                    setSecondsLeft(p.mins * 60);
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                    presetMins === p.mins
                      ? "bg-[#1d1d1f] text-white"
                      : "bg-black/[0.05] text-[#52525b]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="glass-btn-dark inline-flex h-8 items-center gap-1 rounded-full px-4 text-xs font-medium text-white"
              >
                {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {running ? "暂停" : "开始专注"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(presetMins * 60);
                }}
                aria-label="重置计时"
                className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#52525b]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Ambient Procedural White Noise */}
          <div className="mt-3.5 border-t border-black/[0.06] pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#101113]">柔声白噪音</span>
              <span className="text-[10px] text-[#8e8e93]">本地实时合成 · 零流量</span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {NOISE_META.map((item) => {
                const Icon = item.icon;
                const active = noise === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNoise(item.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition ${
                      active
                        ? "bg-[#0066d6] text-white shadow-xs"
                        : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            {noise !== "off" && (
              <div className="mt-2.5 flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-[#696a6d]" />
                <input
                  type="range"
                  min={0.05}
                  max={0.85}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="白噪音音量"
                  className="h-1.5 flex-1 accent-[#0066d6]"
                />
                <span className="w-8 text-right font-mono text-[10px] text-[#696a6d]">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
