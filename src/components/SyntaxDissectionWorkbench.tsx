"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Copy,
  Headphones,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import {
  DISSECTED_SENTENCES,
  DissectedSentence,
  getDissectedFullEnglish,
  SYNTAX_ROLE_META,
  SyntaxRole,
  SyntaxSegment,
} from "@/lib/reader-syntax-data";
import { useToast } from "@/components/ToastProvider";

interface Props {
  activePassageId: string | null;
  onSendToListening: (englishText: string) => void;
}

type PeelStage = 1 | 2 | 3;

const INTERACTIVE_ROLES: SyntaxRole[] = ["core", "clause", "modifier", "connector"];

const STAGE_LABELS: { stage: PeelStage; title: string; desc: string }[] = [
  { stage: 1, title: "第 1 层 · 纯主干骨架", desc: "一键剥离枝叶，直击主谓宾核心" },
  { stage: 2, title: "第 2 层 · 主干 + 从句逻辑", desc: "叠加定/状/名从句与逻辑信号词" },
  { stage: 3, title: "第 3 层 · 完整四层透视", desc: "主干、从句、非谓语/插入语全亮" },
];

const CATEGORY_FILTERS = [
  { id: "all", label: "全部 54 句" },
  { id: "economist", label: "经济学人 (9)" },
  { id: "science", label: "Nature 科学 (9)" },
  { id: "ielts", label: "雅思学术 (9)" },
  { id: "kaoyan", label: "考研真题 (9)" },
  { id: "business", label: "商业管理 (9)" },
  { id: "ai_tech", label: "AI 论文 (9)" },
] as const;

export function SyntaxDissectionWorkbench({ activePassageId, onSendToListening }: Props) {
  const toast = useToast();
  const [scope, setScope] = useState<"current" | "all">(activePassageId ? "current" : "all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [peelStage, setPeelStage] = useState<PeelStage>(3);
  const [customRoles, setCustomRoles] = useState<Set<SyntaxRole>>(new Set(INTERACTIVE_ROLES));
  const [selectedSegByCard, setSelectedSegByCard] = useState<Record<string, SyntaxSegment | null>>({});

  const activeRoles = useMemo(() => {
    if (peelStage === 1) return new Set<SyntaxRole>(["core"]);
    if (peelStage === 2) return new Set<SyntaxRole>(["core", "clause", "connector"]);
    return customRoles;
  }, [peelStage, customRoles]);

  const toggleRole = (role: SyntaxRole) => {
    setPeelStage(3);
    setCustomRoles((prev) => {
      const next = new Set(prev);
      if (next.has(role)) {
        if (next.size > 1) next.delete(role);
      } else {
        next.add(role);
      }
      return next;
    });
  };

  const sentences: DissectedSentence[] = useMemo(() => {
    let list = DISSECTED_SENTENCES;
    if (scope === "current" && activePassageId) {
      const matched = list.filter((s) => s.passageId === activePassageId);
      if (matched.length > 0) return matched;
    }
    if (categoryFilter !== "all") {
      list = list.filter((s) => s.category === categoryFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          getDissectedFullEnglish(s).toLowerCase().includes(q) ||
          s.fullCn.toLowerCase().includes(q) ||
          s.patternTag.toLowerCase().includes(q) ||
          s.passageTitleCn.toLowerCase().includes(q)
      );
    }
    return list;
  }, [scope, activePassageId, categoryFilter, query]);

  const handleCopyTemplate = async (frame: string) => {
    try {
      await navigator.clipboard.writeText(frame);
      toast.success("已复制考场仿写句型模板");
    } catch {
      toast.info("请手动选中复制模板");
    }
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Scope & Progressive Peel Controls */}
      <div className="glass-subcard space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {activePassageId && (
              <button
                type="button"
                onClick={() => setScope("current")}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition ${
                  scope === "current"
                    ? "bg-[#1d1d1f] text-white"
                    : "glass-pill text-[#52525b] hover:text-[#101113]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> 本篇核心长难句 (3)
              </button>
            )}
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition ${
                scope === "all"
                  ? "bg-[#1d1d1f] text-white"
                  : "glass-pill text-[#52525b] hover:text-[#101113]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> 全站长难句总库 (54 句)
            </button>
          </div>

          <span className="text-[11px] text-[#696a6d]">
            点击任意着色片段，即可查看精准语法成分拆解
          </span>
        </div>

        {/* 3-Stage Progressive Peel Bar */}
        <div className="grid gap-1.5 sm:grid-cols-3">
          {STAGE_LABELS.map((item) => {
            const active = peelStage === item.stage;
            return (
              <button
                key={item.stage}
                type="button"
                onClick={() => setPeelStage(item.stage)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? "border-[#0066d6] bg-[#0066d6]/[0.09] shadow-2xs"
                    : "border-black/[0.06] bg-white/75 hover:bg-white"
                }`}
              >
                <p className={`text-[11px] font-semibold ${active ? "text-[#0055b8]" : "text-[#101113]"}`}>
                  {item.title}
                </p>
                <p className="mt-0.5 text-[10px] text-[#696a6d]">{item.desc}</p>
              </button>
            );
          })}
        </div>

        {/* 4-Layer Fine Role Legend */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-medium text-[#8e8e93]">成分透视开关：</span>
          {INTERACTIVE_ROLES.map((role) => {
            const meta = SYNTAX_ROLE_META[role];
            const on = activeRoles.has(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                title={meta.desc}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  on
                    ? meta.pillActive
                    : "border-black/[0.08] bg-black/[0.03] text-[#a1a1aa]"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-white" : meta.dot}`} />
                {meta.short}
              </button>
            );
          })}
        </div>

        {/* Global 54-Sentence Filter Bar */}
        {scope === "all" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    categoryFilter === cat.id
                      ? "bg-[#0066d6] text-white"
                      : "bg-black/[0.04] text-[#52525b] hover:bg-black/[0.08]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="relative ml-auto min-w-[180px] flex-1 sm:max-w-[240px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜句型（如定语从句 / 破折号）"
                className="h-8 w-full rounded-full border border-black/[0.08] bg-white/85 pl-8 pr-3 text-[11px] outline-none focus:border-[#0066d6]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Dissected Sentence Cards */}
      <div className="max-h-[620px] space-y-3.5 overflow-y-auto pr-1">
        {sentences.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#8e8e93]">
            未检索到匹配的长难句，试试清空筛选关键词。
          </p>
        ) : (
          sentences.map((sent, idx) => {
            const fullEn = getDissectedFullEnglish(sent);
            const focusedSeg = selectedSegByCard[sent.id] || null;
            return (
              <article
                key={sent.id}
                className="glass-subcard space-y-3 rounded-2xl p-4 sm:p-5"
              >
                {/* Header Badges & Audio/Listening Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className="rounded-full bg-[#1d1d1f] px-2 py-0.5 font-mono font-semibold text-white">
                      #{idx + 1}
                    </span>
                    <span className="rounded-full bg-[#0066d6]/12 px-2 py-0.5 font-semibold text-[#0055b8]">
                      {sent.patternTag}
                    </span>
                    <span className="rounded-full bg-violet-500/12 px-2 py-0.5 font-medium text-violet-800">
                      {sent.difficulty}
                    </span>
                    {scope === "all" && (
                      <span className="text-[#696a6d]">· {sent.passageTitleCn}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakWord(fullEn, { accent: "en-GB", rate: 1.0 })}
                      className="glass-pill inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#101113]"
                    >
                      <Volume2 className="h-3 w-3 text-[#0066d6]" /> 朗读
                    </button>
                    <button
                      type="button"
                      onClick={() => speakWord(fullEn, { accent: "en-GB", rate: 0.75 })}
                      className="glass-pill inline-flex h-7 items-center rounded-full px-2 font-mono text-[10.5px] font-medium text-[#52525b]"
                    >
                      0.75x
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendToListening(fullEn)}
                      className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[#1759a8]"
                    >
                      <Headphones className="h-3 w-3" /> 精听/挖空
                    </button>
                  </div>
                </div>

                {/* Layered Interactive Dissection Text */}
                <p className="font-en-display text-[15.5px] leading-[2.05] text-[#1d1d1f]">
                  {sent.segments.map((seg, sIdx) => {
                    if (seg.role === "plain") {
                      return <React.Fragment key={sIdx}>{seg.text}</React.Fragment>;
                    }
                    const visible = activeRoles.has(seg.role);
                    const meta = SYNTAX_ROLE_META[seg.role];
                    const isFocused = focusedSeg === seg;
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() =>
                          setSelectedSegByCard((prev) => ({
                            ...prev,
                            [sent.id]: prev[sent.id] === seg ? null : seg,
                          }))
                        }
                        title={seg.label ? `[${seg.label}] ${seg.note || ""}` : undefined}
                        className={`inline rounded-md px-1 py-0.5 text-left transition ${
                          visible
                            ? `${meta.highlight} ${isFocused ? "ring-2 ring-[#0066d6] ring-offset-1" : ""}`
                            : "text-[#a1a1aa]/55 decoration-dotted hover:text-[#52525b]"
                        }`}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </p>

                {/* Clicked Segment Grammar Popout */}
                {focusedSeg && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#0066d6]/25 bg-[#0066d6]/[0.06] px-3 py-2 text-xs">
                    <span className="rounded-full bg-[#0066d6] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      {focusedSeg.label || SYNTAX_ROLE_META[focusedSeg.role].short}
                    </span>
                    <span className="font-medium text-[#101113]">{focusedSeg.note}</span>
                  </div>
                )}

                {/* Skeleton Spotlight Box (Always highlighted strongly in Stage 1, subtle reference in Stage 2/3) */}
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs transition ${
                    peelStage === 1
                      ? "border-[#1d1d1f]/25 bg-[#1d1d1f]/[0.05]"
                      : "border-black/[0.06] bg-white/75"
                  }`}
                >
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#52525b]">
                    主干骨架速读（剥离修饰后）
                  </p>
                  <p className="mt-0.5 font-en-display text-[13.5px] font-semibold text-[#101113]">
                    {sent.skeletonEn}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#3f3f46]">{sent.skeletonCn}</p>
                </div>

                {/* Full Chinese Translation + Exam Tip + Writing Template */}
                <div className="space-y-1.5 border-t border-black/[0.06] pt-2.5 text-xs">
                  <p className="leading-relaxed text-[#3f3f46]">
                    <span className="mr-1.5 font-semibold text-[#101113]">完整顺译：</span>
                    {sent.fullCn}
                  </p>
                  <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-amber-900">
                    <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      <strong>考场破题：</strong>
                      {sent.examTip}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/[0.03] px-3 py-2 text-[11px]">
                    <p className="min-w-0 flex-1 font-mono text-[#1d1d1f]">
                      <Sparkles className="mr-1 inline h-3 w-3 text-[#0066d6]" />
                      <strong className="font-sans">写作仿写公式：</strong>
                      {sent.templateFrame}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyTemplate(sent.templateFrame)}
                      className="glass-pill inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-medium text-[#101113]"
                    >
                      <Copy className="h-3 w-3" /> 复制公式
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
