"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, ExternalLink, Loader2, ScrollText, Volume2, X } from "lucide-react";
import { studyToolsApi, vocabApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import { useToast } from "./ToastProvider";
import { useApp } from "./AppShell";

interface PopoverState {
  word: string;
  x: number;
  y: number;
  loading: boolean;
  entry: {
    id?: number;
    word: string;
    phonetic?: string;
    pos?: string;
    meaning: string;
    in_new_words?: boolean;
  } | null;
}

const DISABLED_PATHS = new Set(["/login", "/register", "/typing-game"]);

export function SelectionLookupPopover() {
  const pathname = usePathname() || "/";
  const toast = useToast();
  const { user } = useApp();
  const [pop, setPop] = useState<PopoverState | null>(null);
  const [saving, setSaving] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    setPop(null);
  }, [pathname]);

  useEffect(() => {
    if (DISABLED_PATHS.has(pathname)) return;

    const handleMouseUp = (e: MouseEvent) => {
      // Ignore clicks inside the popover itself or inside form inputs/textareas/buttons
      if (boxRef.current && boxRef.current.contains(e.target as Node)) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest("input, textarea, [contenteditable='true'], select") ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA")
      ) {
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setPop(null);
        return;
      }

      const raw = sel.toString().trim();
      // Only trigger on a clean single English word (2–28 letters, optional hyphen/apostrophe)
      if (!/^[A-Za-z][A-Za-z'-]{1,27}$/.test(raw)) {
        setPop(null);
        return;
      }

      const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (!range) return;
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const x = Math.min(Math.max(16, rect.left + rect.width / 2 - 145), window.innerWidth - 310);
      const aboveY = rect.top - 12;
      const y = aboveY > 140 ? rect.top - 12 : rect.bottom + 12;

      const myReq = ++reqIdRef.current;
      setPop({
        word: raw,
        x,
        y,
        loading: true,
        entry: null,
      });

      vocabApi
        .searchWords(raw, 4, true)
        .then((res) => {
          if (reqIdRef.current !== myReq) return;
          const exact = (res.data || []).find(
            (w: any) => String(w.word || "").toLowerCase() === raw.toLowerCase()
          );
          const dict = res.meta?.dictionary;
          const hit = exact || dict || (res.data || [])[0] || null;
          setPop((prev) =>
            prev && prev.word === raw
              ? {
                  ...prev,
                  loading: false,
                  entry: hit
                    ? {
                        id: typeof hit.id === "number" ? hit.id : undefined,
                        word: hit.word || raw,
                        phonetic: hit.phonetic || "",
                        pos: hit.pos || "",
                        meaning: hit.meaning || "暂无中文释义",
                        in_new_words: Boolean(hit.in_new_words),
                      }
                    : null,
                }
              : prev
          );
        })
        .catch(() => {
          if (reqIdRef.current !== myReq) return;
          setPop((prev) => (prev && prev.word === raw ? { ...prev, loading: false } : prev));
        });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPop(null);
    };

    document.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pathname]);

  if (!pop) return null;

  const handleAddNewWord = async () => {
    if (!pop.entry?.id) return;
    if (!user) {
      toast.info("登录后可将划词收藏到云端生词本");
      return;
    }
    setSaving(true);
    try {
      const nextAction = pop.entry.in_new_words ? "remove" : "add";
      await studyToolsApi.toggleNewWord(pop.entry.id, nextAction);
      setPop((prev) =>
        prev && prev.entry
          ? { ...prev, entry: { ...prev.entry, in_new_words: nextAction === "add" } }
          : prev
      );
      toast.success(nextAction === "add" ? `已收藏「${pop.entry.word}」到生词本` : "已移出生词本");
    } catch {
      toast.error("操作失败");
    } finally {
      setSaving(false);
    }
  };

  const placeAbove = pop.y > 140;

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-label="划词查词浮窗"
      style={{
        left: `${pop.x}px`,
        top: `${pop.y}px`,
        transform: placeAbove ? "translateY(-100%)" : "none",
      }}
      className="glass-popover animate-glass-pop fixed z-[180] w-[290px] rounded-[22px] p-3.5 text-xs shadow-2xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <strong className="font-en-display text-base font-bold text-[#101113]">
              {pop.entry?.word || pop.word}
            </strong>
            {pop.entry?.phonetic && (
              <span className="truncate text-[11px] text-[#696a6d]">{pop.entry.phonetic}</span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => speakWord(pop.entry?.word || pop.word)}
            className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#0066d6]"
            title="播放发音"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPop(null)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8e8e93] hover:bg-black/[0.05] hover:text-[#101113]"
            aria-label="关闭划词查词"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 min-h-[28px]">
        {pop.loading ? (
          <div className="flex items-center gap-1.5 text-[11px] text-[#696a6d]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0066d6]" /> 正在查词…
          </div>
        ) : pop.entry ? (
          <p className="line-clamp-3 leading-relaxed text-[#27272a]">
            {formatWordMeaning(pop.entry.pos, pop.entry.meaning)}
          </p>
        ) : (
          <p className="text-[11px] text-[#8e8e93]">词库暂未收录该词，可点下方全站搜词查看。</p>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-black/[0.06] pt-2">
        <div className="flex items-center gap-1.5">
          {pop.entry?.id && (
            <button
              type="button"
              disabled={saving}
              onClick={handleAddNewWord}
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition ${
                pop.entry.in_new_words
                  ? "bg-amber-500/18 text-amber-900"
                  : "glass-pill text-[#52525b] hover:text-[#101113]"
              }`}
            >
              <Bookmark className="h-3 w-3" />
              {pop.entry.in_new_words ? "已收藏" : "生词本"}
            </button>
          )}
          <Link
            href={`/etymology?word=${encodeURIComponent(pop.entry?.word || pop.word)}`}
            onClick={() => setPop(null)}
            className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#7c3aed]"
          >
            <ScrollText className="h-3 w-3" /> 词源
          </Link>
        </div>
        <Link
          href={`/search?q=${encodeURIComponent(pop.entry?.word || pop.word)}`}
          onClick={() => setPop(null)}
          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#0066d6] hover:underline"
        >
          详情 <ExternalLink className="h-2.5 w-2.5" />
        </Link>
      </div>
    </div>
  );
}
