"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  CornerDownLeft,
  Ear,
  FileText,
  FolderHeart,
  GitCompareArrows,
  GraduationCap,
  Layers,
  Link2,
  Loader2,
  PenTool,
  ScrollText,
  Search,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import type { OmniGroup, OmniHit } from "@/app/api/omni-search/route";

interface Props {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}

const QUICK_COMMANDS: {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "cmd-practice", title: "听写与整句精听训练", subtitle: "听音拼写、语义挖空、影子跟读", href: "/practice", badge: "高频", icon: PenTool },
  { id: "cmd-etym", title: "词源博物馆 & 36 词根图谱", subtitle: "交互辐射图谱滚雪球串记派生词", href: "/etymology?tab=graph", badge: "36 词根", icon: ScrollText },
  { id: "cmd-builder", title: "词素拼词闯关（Morpheme Builder）", subtitle: "120 高频学术词前缀/词根/后缀积木拼装与猜义", href: "/etymology?tab=builder", badge: "120 词", icon: Layers },
  { id: "cmd-reader", title: "18 篇外刊精读 & 54 句长难句解剖", subtitle: "四级分色标词 + 三段逐层剥壳", href: "/reader", badge: "54 长难句", icon: FileText },
  { id: "cmd-colloc", title: "高频动词短语与学术固定搭配", subtitle: "6 大考场赛道 210 组挖空与盲听", href: "/collocations", badge: "210 组", icon: Link2 },
  { id: "cmd-poly", title: "真题熟词僻义突击本", subtitle: "150 词中学旧义 vs 考场僻义排雷", href: "/polysemy", badge: "150 词", icon: ArrowLeftRight },
  { id: "cmd-mp", title: "听音辨音标与最小对立组", subtitle: "84 组易混发音盲听与口型秘籍", href: "/minimal-pairs", badge: "84 组", icon: Ear },
  { id: "cmd-my", title: "自建词库 & Anki .apkg 双向迁移", subtitle: "支持 .apkg / 欧路 / 墨墨一键导入导出", href: "/my-vocabularies", badge: ".apkg", icon: FolderHeart },
  { id: "cmd-cmp", title: "跨词库查重与纯增量引擎", subtitle: "剔除已学词库，只背纯增量生词", href: "/vocab-compare", badge: "减负", icon: GitCompareArrows },
  { id: "cmd-ielts", title: "雅思备考中心 / 写作 / 口语", subtitle: "24 套写作真题 + 30 张口语题卡", href: "/ielts", badge: "IELTS", icon: GraduationCap },
  { id: "cmd-guides", title: "全站备考知识文档（8 章）", subtitle: "20 套长难句模板 + 32 句写作框架", href: "/guides", badge: "8 章", icon: BookMarked },
  { id: "cmd-flash", title: "FSRS 智能间隔闪卡", subtitle: "基于遗忘曲线自动排程复习", href: "/flashcards", badge: "FSRS", icon: Layers },
  { id: "cmd-home", title: "全站 24 本权威词书总览", subtitle: "四六级 / 考研 / 雅思 / 托福 / GRE", href: "/", badge: "2 万+词", icon: BookOpen },
];

const EXAMPLE_CHIPS = ["mitigate", "adhere", "address", "sheep", "定语从句", "热岛", "spect"];

export function OmniCommandPalette({ open, initialQuery = "", onClose }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<OmniGroup[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, initialQuery]);

  // Debounced cross-domain search
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setGroups([]);
      setLoading(false);
      setActiveIdx(0);
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/omni-search?q=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const json = await res.json();
        setGroups(json?.data?.groups || []);
        setActiveIdx(0);
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, query]);

  const flatItems: { id: string; href: string; title: string }[] = useMemo(() => {
    if (!query.trim()) {
      return QUICK_COMMANDS.map((c) => ({ id: c.id, href: c.href, title: c.title }));
    }
    const list: { id: string; href: string; title: string }[] = [];
    for (const g of groups) {
      for (const h of g.hits) {
        list.push({ id: h.id, href: h.href, title: h.title });
      }
    }
    return list;
  }, [query, groups]);

  const navigateTo = (href: string) => {
    onClose();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      e.stopPropagation();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatItems.length > 0) setActiveIdx((i) => (i + 1) % flatItems.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatItems.length > 0)
        setActiveIdx((i) => (i - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const target = flatItems[activeIdx];
      if (target) {
        navigateTo(target.href);
      } else if (query.trim()) {
        navigateTo(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  if (!open) return null;

  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-[210] flex items-start justify-center bg-slate-900/40 px-4 pt-[10vh] backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全站聚合搜索与命令面板"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="glass-popover animate-glass-pop flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px]"
      >
        {/* Top Search Bar */}
        <div className="relative flex items-center border-b border-black/[0.07] px-4">
          {loading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0066d6]" />
          ) : (
            <Search className="h-4 w-4 shrink-0 text-[#6e6e73]" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全站聚合搜索：单词、词根、搭配、熟词僻义、音标、外刊长难句、备考指南…"
            className="h-14 w-full bg-transparent pl-3 pr-20 text-sm text-[#111318] outline-none placeholder:text-[#8e8e93] sm:text-base"
          />
          {query.trim() && (
            <button
              type="button"
              onClick={() => navigateTo(`/search?q=${encodeURIComponent(query.trim())}`)}
              className="glass-btn-dark absolute right-3 h-8 rounded-full px-3.5 text-[11px] font-medium text-white"
            >
              深度查词
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="space-y-3">
              {/* Example Query Chips */}
              <div className="flex flex-wrap items-center gap-1.5 px-1">
                <span className="text-[11px] font-medium text-[#8e8e93]">试试搜：</span>
                {EXAMPLE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[#3f3f46] transition hover:bg-[#0066d6]/12 hover:text-[#0055b8]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[#8e8e93]">
                快捷直达模块
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {QUICK_COMMANDS.map((cmd, idx) => {
                  const Icon = cmd.icon;
                  const active = activeIdx === idx;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => navigateTo(cmd.href)}
                      className={`flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-[#0066d6]/10 text-[#101113] ring-1 ring-[#0066d6]/30"
                          : "hover:bg-black/[0.04]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#0055b8]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#101113]">
                            {cmd.title}
                          </p>
                          <p className="truncate text-[10.5px] text-[#696a6d]">{cmd.subtitle}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[10px] text-[#52525b]">
                        {cmd.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : groups.length === 0 && !loading ? (
            <div className="py-10 text-center">
              <p className="text-xs text-[#696a6d]">
                未在 7 大知识库中找到「{query}」的直接条目
              </p>
              <button
                type="button"
                onClick={() => navigateTo(`/search?q=${encodeURIComponent(query.trim())}`)}
                className="glass-btn-dark mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white"
              >
                前往柯林斯与全库深度查词 →
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {groups.map((grp) => (
                <div key={grp.id} className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold text-[#8e8e93]">
                    {grp.label} ({grp.hits.length})
                  </p>
                  {grp.hits.map((hit: OmniHit) => {
                    const myIdx = runningIndex++;
                    const active = activeIdx === myIdx;
                    return (
                      <div
                        key={hit.id}
                        onMouseEnter={() => setActiveIdx(myIdx)}
                        onClick={() => navigateTo(hit.href)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 transition ${
                          active
                            ? "bg-[#0066d6]/10 ring-1 ring-[#0066d6]/30"
                            : "hover:bg-black/[0.04]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-en-display text-sm font-semibold text-[#101113]">
                              {hit.title}
                            </span>
                            {hit.badge && (
                              <span className="shrink-0 rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-medium text-[#52525b]">
                                {hit.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11.5px] text-[#696a6d]">
                            {hit.subtitle}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {hit.speakText && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakWord(hit.speakText!, { accent: "en-GB" });
                              }}
                              title="发音"
                              className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                            >
                              <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" />
                            </button>
                          )}
                          <CornerDownLeft className="h-3.5 w-3.5 text-[#a1a1aa]" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] px-4 py-2.5 text-[11px] text-[#8e8e93]">
          <span>跨 7 大模块实时聚合：词库 · 词根 · 210 搭配 · 150 僻义 · 84 辨音 · 54 长难句 · 8 章文档</span>
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3 w-3" /> ↑↓ 选择 · Enter 直达 · Esc 关闭
          </span>
        </div>
      </div>
    </div>
  );
}
