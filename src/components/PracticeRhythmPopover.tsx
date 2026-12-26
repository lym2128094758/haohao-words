"use client";

import React, { useEffect, useRef, useState } from "react";
import { Keyboard, SlidersHorizontal, Sparkles, Volume2, X, Zap } from "lucide-react";

export interface PracticeRhythmPatch {
  autoNextDelayMs: 0 | 500 | 900 | 1500;
  wrongReplayCount: 0 | 1 | 2;
  autoSubmitDelayMs: 350 | 700 | 1000;
  emptyEnterSkip: boolean;
  keystrokeFeedback: boolean;
  autoSubmit?: boolean;
  soundEffects?: boolean;
}

interface PracticeRhythmPopoverProps {
  value: PracticeRhythmPatch;
  onChange: (patch: Partial<PracticeRhythmPatch>) => void;
}

const AUTO_NEXT_OPTS: { value: 0 | 500 | 900 | 1500; label: string }[] = [
  { value: 0, label: "手动 Enter" },
  { value: 500, label: "0.5s 极速" },
  { value: 900, label: "0.9s 顺滑" },
  { value: 1500, label: "1.5s 缓冲" },
];

const WRONG_REPLAY_OPTS: { value: 0 | 1 | 2; label: string }[] = [
  { value: 0, label: "不重播" },
  { value: 1, label: "重播 1 遍" },
  { value: 2, label: "重播 2 遍" },
];

const AUTO_SUBMIT_DELAY_OPTS: { value: 350 | 700 | 1000; label: string }[] = [
  { value: 350, label: "350ms 瞬判" },
  { value: 700, label: "700ms 标准" },
  { value: 1000, label: "1.0s 稳健" },
];

export function PracticeRhythmPopover({ value, onChange }: PracticeRhythmPopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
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

  const hasCustomRhythm =
    value.autoNextDelayMs > 0 ||
    value.wrongReplayCount > 1 ||
    value.emptyEnterSkip ||
    value.keystrokeFeedback;

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="盲打节奏与快捷键微调（自动切题延迟、错题重播、熟词快跳）"
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
          open || hasCustomRhythm
            ? "bg-[#0066d6]/14 text-[#0055b8]"
            : "glass-pill text-[#52525b] hover:text-[#101113]"
        }`}
      >
        <SlidersHorizontal className="h-3 w-3" />
        <span>节奏微调</span>
        {value.autoNextDelayMs > 0 && (
          <span className="font-mono text-[10px] opacity-80">
            ·{(value.autoNextDelayMs / 1000).toFixed(1)}s
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="盲打节奏与快捷键微调面板"
          className="glass-popover animate-glass-pop absolute right-0 top-[calc(100%+8px)] z-50 w-[330px] max-w-[92vw] space-y-3.5 rounded-[24px] p-4 text-xs shadow-2xl sm:w-[360px]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-[#0066d6]" />
              <strong className="text-[13px] text-[#101113]">盲打节奏与快捷键微调</strong>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭节奏面板"
              className="rounded-full p-1 text-[#696a6d] hover:bg-black/[0.06]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 3 One-Click Presets */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  autoSubmit: true,
                  autoSubmitDelayMs: 350,
                  autoNextDelayMs: 500,
                  wrongReplayCount: 1,
                  emptyEnterSkip: true,
                  keystrokeFeedback: true,
                  soundEffects: true,
                })
              }
              className="glass-subcard rounded-xl px-2 py-2 text-center transition hover:bg-white/90"
            >
              <p className="font-semibold text-[#0055b8]">极速盲打</p>
              <p className="mt-0.5 text-[10px] text-[#8e8e93]">瞬判 + 0.5s切</p>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  autoSubmit: false,
                  autoSubmitDelayMs: 700,
                  autoNextDelayMs: 0,
                  wrongReplayCount: 2,
                  emptyEnterSkip: false,
                  keystrokeFeedback: false,
                  soundEffects: true,
                })
              }
              className="glass-subcard rounded-xl px-2 py-2 text-center transition hover:bg-white/90"
            >
              <p className="font-semibold text-emerald-700">精听稳扎</p>
              <p className="mt-0.5 text-[10px] text-[#8e8e93]">错重播2遍</p>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  autoSubmit: false,
                  autoSubmitDelayMs: 1000,
                  autoNextDelayMs: 0,
                  wrongReplayCount: 0,
                  emptyEnterSkip: false,
                  keystrokeFeedback: false,
                  soundEffects: false,
                })
              }
              className="glass-subcard rounded-xl px-2 py-2 text-center transition hover:bg-white/90"
            >
              <p className="font-semibold text-[#3f3f46]">静音考场</p>
              <p className="mt-0.5 text-[10px] text-[#8e8e93]">全手动零干扰</p>
            </button>
          </div>

          {/* 1. Auto-Next Delay on Correct */}
          <div>
            <p className="text-[11px] font-medium text-[#52525b]">答对后自动切下一题延迟</p>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {AUTO_NEXT_OPTS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ autoNextDelayMs: opt.value })}
                  className={`rounded-xl py-1.5 text-[10.5px] font-medium transition ${
                    value.autoNextDelayMs === opt.value
                      ? "bg-[#1d1d1f] text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Wrong Answer Auto-Replay */}
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-[#52525b]">
              <Volume2 className="h-3 w-3 text-[#0066d6]" /> 答错后自动重播标准发音
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {WRONG_REPLAY_OPTS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ wrongReplayCount: opt.value })}
                  className={`rounded-xl py-1.5 text-[11px] font-medium transition ${
                    value.wrongReplayCount === opt.value
                      ? "bg-[#0066d6] text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Auto-Submit Snappiness */}
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-[#52525b]">
              <Sparkles className="h-3 w-3 text-emerald-600" /> 开启「自动提交」时的触发速度
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {AUTO_SUBMIT_DELAY_OPTS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ autoSubmitDelayMs: opt.value })}
                  className={`rounded-xl py-1.5 text-[11px] font-medium transition ${
                    value.autoSubmitDelayMs === opt.value
                      ? "bg-emerald-600 text-white"
                      : "glass-pill text-[#52525b]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Tactile & Skip Switches */}
          <div className="space-y-2 border-t border-black/[0.06] pt-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[#101113]">空回车直接跳过揭晓答案</p>
                <p className="text-[10px] text-[#8e8e93]">不会拼时直接按 Enter 看答案并记错</p>
              </div>
              <input
                type="checkbox"
                checked={value.emptyEnterSkip}
                onChange={(e) => onChange({ emptyEnterSkip: e.target.checked })}
                className="h-4 w-4 rounded accent-[#0066d6]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[#101113]">机械键盘轻脆打字微声</p>
                <p className="text-[10px] text-[#8e8e93]">Web Audio 零延迟合成，增强盲打节奏感</p>
              </div>
              <input
                type="checkbox"
                checked={value.keystrokeFeedback}
                onChange={(e) => onChange({ keystrokeFeedback: e.target.checked })}
                className="h-4 w-4 rounded accent-[#0066d6]"
              />
            </label>
          </div>

          {/* Compact Keyboard Legend */}
          <div className="rounded-xl bg-black/[0.035] px-3 py-2 text-[10.5px] leading-relaxed text-[#52525b]">
            <p className="flex items-center gap-1 font-semibold text-[#101113]">
              <Keyboard className="h-3 w-3 text-[#0066d6]" /> 高频快捷键
            </p>
            <p className="mt-0.5">
              <code>F2</code> 重播 · <code>F3</code> 0.75x 慢读 · <code>Enter</code> 提交/下一题 ·{" "}
              <code>Ctrl+Enter</code> 秒标熟词跳过 · <code>Tab</code> 句子提示下一词
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
