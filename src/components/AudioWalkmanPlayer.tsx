"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  Headphones,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { preloadWordAudio, speakWord, stopSpeaking } from "@/lib/speech";

export interface WalkmanWord {
  id?: number | string;
  word: string;
  phonetic?: string;
  meaning?: string;
}

interface AudioWalkmanPlayerProps {
  open: boolean;
  title: string;
  words: WalkmanWord[];
  onClose: () => void;
}

export function AudioWalkmanPlayer({
  open,
  title,
  words,
  onClose,
}: AudioWalkmanPlayerProps) {
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);
  const [accent, setAccent] = useState<"en-US" | "en-GB">("en-US");
  const [speed, setSpeed] = useState(1.0);
  const [reps, setReps] = useState<1 | 2 | 3>(2);
  const [gapSec, setGapSec] = useState<number>(2);
  const [shuffled, setShuffled] = useState(false);
  const [hideEnglish, setHideEnglish] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState("准备播放…");

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenRef = useRef(0);

  const orderedWords = useMemo(() => {
    const clean = words.filter((w) => w && w.word);
    if (!shuffled) return clean;
    const copy = [...clean];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 17 + copy[i].word.length * 13) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [words, shuffled]);

  const current = orderedWords[index] || null;

  const stopLoop = useCallback(() => {
    tokenRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopSpeaking();
  }, []);

  useEffect(() => {
    if (open) {
      setIndex(0);
      setPlaying(true);
    } else {
      stopLoop();
    }
    return () => stopLoop();
  }, [open, stopLoop]);

  // Keep index in bounds when list changes
  useEffect(() => {
    if (index >= orderedWords.length && orderedWords.length > 0) {
      setIndex(0);
    }
  }, [index, orderedWords.length]);

  useEffect(() => {
    if (!open || !playing || !current) {
      stopLoop();
      return;
    }
    stopLoop();
    const myToken = tokenRef.current;
    let played = 0;

    // Preload next word audio smoothly
    const nextWord = orderedWords[(index + 1) % orderedWords.length];
    if (nextWord?.word) {
      preloadWordAudio(nextWord.word, accent);
    }

    const playStep = () => {
      if (tokenRef.current !== myToken) return;
      played += 1;
      setPhaseLabel(`正在朗读第 ${played} / ${reps} 遍`);
      speakWord(current.word, { accent, rate: speed }, () => {
        if (tokenRef.current !== myToken) return;
        if (played < reps) {
          setPhaseLabel("间隔停顿…");
          timerRef.current = setTimeout(playStep, 850);
        } else {
          setPhaseLabel(`回忆停顿 ${gapSec}s → 下一词`);
          timerRef.current = setTimeout(() => {
            if (tokenRef.current !== myToken) return;
            setIndex((prev) => (prev + 1) % orderedWords.length);
          }, gapSec * 1000);
        }
      });
    };

    playStep();
    return () => stopLoop();
  }, [open, playing, current, index, orderedWords, accent, speed, reps, gapSec, stopLoop]);

  if (!open || !orderedWords.length || !current) return null;

  return (
    <div className="glass-popover animate-glass-pop fixed bottom-20 left-3 right-3 z-[60] rounded-[26px] p-4 shadow-2xl lg:bottom-6 lg:left-auto lg:right-6 lg:w-[430px]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0066d6]/14 text-[#0066d6]">
            <Headphones className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#101113]">
              随身磨耳朵 · {title}
            </p>
            <p className="text-[10px] text-[#696a6d]">
              第 {index + 1} / {orderedWords.length} 词 · {phaseLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopLoop();
            onClose();
          }}
          aria-label="关闭随身播放器"
          className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-black/[0.07]">
        <div
          className="h-full rounded-full bg-[#0066d6] transition-all"
          style={{ width: `${((index + 1) / orderedWords.length) * 100}%` }}
        />
      </div>

      {/* Current Word Display */}
      <div className="glass-subcard mt-3 rounded-2xl px-4 py-3 text-center">
        {hideEnglish ? (
          <p className="font-mono text-base tracking-widest text-[#8e8e93]">
            {current.word[0]} {"•".repeat(Math.max(2, current.word.length - 1))}
          </p>
        ) : (
          <div className="flex flex-wrap items-baseline justify-center gap-2">
            <strong className="font-en-display text-2xl font-bold text-[#101113]">
              {current.word}
            </strong>
            {current.phonetic && (
              <span className="text-xs text-[#696a6d]">{current.phonetic}</span>
            )}
          </div>
        )}
        <p className="mt-1 line-clamp-2 text-xs text-[#52525b]">
          {current.meaning || "暂无释义"}
        </p>
      </div>

      {/* Playback Controls */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShuffled((v) => !v)}
            title={shuffled ? "切换顺序播放" : "切换乱序播放"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
              shuffled
                ? "bg-[#0066d6]/15 text-[#0066d6]"
                : "glass-pill text-[#52525b]"
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setHideEnglish((v) => !v)}
            title={hideEnglish ? "显示英文拼写" : "隐藏英文盲听自测"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
              hideEnglish
                ? "bg-amber-500/18 text-amber-700"
                : "glass-pill text-[#52525b]"
            }`}
          >
            {hideEnglish ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setIndex((prev) => (prev - 1 + orderedWords.length) % orderedWords.length)
            }
            aria-label="上一个词"
            className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "暂停" : "播放"}
            className="glass-btn-dark inline-flex h-10 w-10 items-center justify-center rounded-full text-white"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % orderedWords.length)}
            aria-label="下一个词"
            className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 text-[10px]">
          <button
            type="button"
            onClick={() => setAccent((a) => (a === "en-US" ? "en-GB" : "en-US"))}
            className="glass-pill rounded-full px-2 py-1 font-medium"
          >
            {accent === "en-US" ? "美" : "英"}
          </button>
          <button
            type="button"
            onClick={() =>
              setSpeed((s) => (s === 0.75 ? 1.0 : s === 1.0 ? 1.25 : 0.75))
            }
            className="glass-pill rounded-full px-2 py-1 font-mono font-medium"
          >
            {speed}x
          </button>
          <button
            type="button"
            onClick={() => setReps((r) => (r === 1 ? 2 : r === 2 ? 3 : 1))}
            title="每词朗读次数"
            className="glass-pill rounded-full px-2 py-1 font-medium"
          >
            ×{reps}
          </button>
          <button
            type="button"
            onClick={() => setGapSec((g) => (g === 1.5 ? 2.5 : g === 2.5 ? 4 : 1.5))}
            title="词间停顿回忆秒数"
            className="glass-pill rounded-full px-2 py-1 font-mono font-medium"
          >
            {gapSec}s
          </button>
        </div>
      </div>
    </div>
  );
}
