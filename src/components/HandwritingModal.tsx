"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  Keyboard,
  PenTool,
  RotateCcw,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { speakWord } from "@/lib/speech";

interface Stroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

interface HandwritingModalProps {
  open: boolean;
  word: string;
  phonetic?: string;
  meaning?: string;
  onClose: () => void;
}

export function HandwritingModal({
  open,
  word,
  phonetic,
  meaning,
  onClose,
}: HandwritingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [stylusOnly, setStylusOnly] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const [inkColor, setInkColor] = useState("#111318");
  const [practiceTab, setPracticeTab] = useState<"canvas" | "keyboard">("canvas");
  const [typed, setTyped] = useState("");
  const [typedCount, setTypedCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Draw English 4-line guide grid (四线三格)
    const h = rect.height;
    const lines = [h * 0.24, h * 0.44, h * 0.68, h * 0.86];
    lines.forEach((y, idx) => {
      ctx.beginPath();
      ctx.setLineDash(idx === 1 || idx === 2 ? [5, 5] : []);
      ctx.strokeStyle = idx === 2 ? "rgba(239, 68, 68, 0.25)" : "rgba(15, 23, 42, 0.1)";
      ctx.lineWidth = 1;
      ctx.moveTo(16, y);
      ctx.lineTo(rect.width - 16, y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Optional faint trace watermark (描红底稿)
    if (showGuide && word) {
      ctx.save();
      const fontSize = Math.min(72, Math.max(36, Math.floor((rect.width - 64) / Math.max(4, word.length * 0.62))));
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", Georgia, serif`;
      ctx.fillStyle = "rgba(15, 23, 42, 0.08)";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(word, rect.width / 2, h * 0.68 - 4);
      ctx.restore();
    }

    // Render all saved strokes + active stroke
    const all = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const s of all) {
      if (s.points.length < 1) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        const prev = s.points[i - 1];
        const curr = s.points[i];
        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      }
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.5, s.points[0].y + 0.5);
      }
      ctx.stroke();
    }
    ctx.restore();
  }, [showGuide, word]);

  useEffect(() => {
    if (!open) return;
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setTyped("");
    setTypedCount(0);
    const id = window.requestAnimationFrame(redraw);
    const onResize = () => redraw();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, word, redraw, onClose]);

  useEffect(() => {
    if (open && practiceTab === "canvas") {
      window.requestAnimationFrame(redraw);
    }
  }, [open, practiceTab, showGuide, redraw]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stylusOnly && e.pointerType !== "pen") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color: inkColor,
      width: e.pointerType === "pen" ? 3.2 : 4,
    };
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    if (stylusOnly && e.pointerType !== "pen") return;
    activeStrokeRef.current.points.push(getPoint(e));
    redraw();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current.push(activeStrokeRef.current);
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleUndo = () => {
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redraw();
  };

  const handleKeyboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typed.trim().toLowerCase() === word.trim().toLowerCase()) {
      setTypedCount((c) => c + 1);
      setTyped("");
      speakWord(word);
    }
  };

  const isExactTyped = typed.trim().toLowerCase() === word.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-popover animate-glass-pop w-full max-w-2xl overflow-hidden rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
                单词抄写练习
              </span>
              <div className="inline-flex rounded-full bg-black/[0.05] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPracticeTab("canvas")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition ${
                    practiceTab === "canvas" ? "bg-white text-[#111318] shadow-xs" : "text-[#6e6e73]"
                  }`}
                >
                  <PenTool className="h-3 w-3" /> 手写板
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeTab("keyboard")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition ${
                    practiceTab === "keyboard" ? "bg-white text-[#111318] shadow-xs" : "text-[#6e6e73]"
                  }`}
                >
                  <Keyboard className="h-3 w-3" /> 键盘抄写
                </button>
              </div>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h3 className="text-2xl font-bold tracking-tight text-[#111318]">{word}</h3>
              <button
                type="button"
                onClick={() => speakWord(word)}
                className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs text-[#3f3f46]"
                aria-label={`播放 ${word} 发音`}
              >
                {phonetic && <span>{phonetic}</span>}
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {meaning && <p className="mt-1 line-clamp-2 text-xs text-[#52525b]">{meaning}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭抄写练习"
            className="glass-pill inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {practiceTab === "canvas" ? (
          <div className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium transition ${
                    showGuide ? "glass-pill-blue text-[#1759a8]" : "glass-pill text-[#52525b]"
                  }`}
                >
                  {showGuide ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {showGuide ? "描红底稿：开" : "描红底稿：关"}
                </button>
                <button
                  type="button"
                  onClick={() => setStylusOnly((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-3 font-medium transition ${
                    stylusOnly ? "glass-btn-dark text-white" : "glass-pill text-[#52525b]"
                  }`}
                >
                  {stylusOnly ? "电容笔模式 (防手掌误触)" : "手指 / 鼠标模式"}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {["#111318", "#0066d6", "#b45309"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`画笔颜色 ${c}`}
                    onClick={() => setInkColor(c)}
                    className={`h-5 w-5 rounded-full border-2 transition ${
                      inkColor === c ? "scale-110 border-[#007aff]" : "border-white shadow-xs"
                    }`}
                    style={{ background: c }}
                  />
                ))}
                <button
                  type="button"
                  disabled={strokeCount === 0}
                  onClick={handleUndo}
                  className="glass-pill ml-1 inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#3f3f46] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 撤销
                </button>
                <button
                  type="button"
                  disabled={strokeCount === 0}
                  onClick={handleClear}
                  className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs text-[#dc2626] disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" /> 清除
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-[22px] border border-black/[0.08] bg-white/85 shadow-inner">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                style={{ touchAction: "none" }}
                className="block h-[240px] w-full cursor-crosshair sm:h-[270px]"
              />
            </div>
            <p className="mt-2.5 text-center text-[11px] text-[#8e8e93]">
              在上方四线三格手写板上练习抄写单词，提高肌肉记忆效果（支持 Apple Pencil / 触控笔 / 鼠标）
            </p>
          </div>
        ) : (
          <div className="p-6">
            <div className="glass-subcard rounded-2xl p-5 text-center">
              <p className="text-xs text-[#6e6e73]">对照拼写并按回车提交（已连续正确抄写 {typedCount} 遍）</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5 font-mono text-2xl font-bold tracking-widest">
                {word.split("").map((ch, idx) => {
                  const userCh = typed[idx];
                  const cls = !userCh
                    ? "text-black/20"
                    : userCh.toLowerCase() === ch.toLowerCase()
                    ? "text-[#059669]"
                    : "text-[#dc2626]";
                  return (
                    <span
                      key={idx}
                      className={`inline-flex h-10 min-w-[26px] items-center justify-center rounded-lg border border-black/[0.06] bg-white/75 px-1.5 ${cls}`}
                    >
                      {showGuide || userCh ? (userCh || ch) : "_"}
                    </span>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="mt-3 text-xs text-[#0066d6] hover:underline"
              >
                {showGuide ? "隐藏提示字母（盲打模式）" : "显示提示字母"}
              </button>
            </div>

            <form onSubmit={handleKeyboardSubmit} className="mt-4 flex gap-2">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoFocus
                placeholder={`输入 ${word} 后按回车…`}
                className="glass-input h-11 flex-1 rounded-2xl px-4 font-mono text-base outline-none"
              />
              <button
                type="submit"
                disabled={!isExactTyped}
                className="glass-btn-blue inline-flex h-11 items-center gap-1.5 rounded-2xl px-5 text-xs font-medium text-white disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" /> 完成一遍
              </button>
              <button
                type="button"
                onClick={() => setTyped("")}
                className="glass-pill inline-flex h-11 items-center justify-center rounded-2xl px-3.5 text-[#52525b]"
                title="清空输入"
              >
                <Eraser className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
