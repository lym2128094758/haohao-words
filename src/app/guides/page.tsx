"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Clock,
  Headphones,
  Lightbulb,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { GuideChapter, STUDY_GUIDES } from "@/lib/study-guides-data";
import { speakWord } from "@/lib/speech";
import { READER_HANDOFF_KEY, saveCustomArticleHistory } from "@/lib/daily-goal";

function accentChip(accent: GuideChapter["accent"]) {
  switch (accent) {
    case "blue":
      return "bg-[#0066d6]/12 text-[#0055b8]";
    case "emerald":
      return "bg-emerald-500/12 text-emerald-800";
    case "amber":
      return "bg-amber-500/15 text-amber-900";
    case "violet":
      return "bg-violet-500/12 text-violet-700";
    case "rose":
      return "bg-rose-500/12 text-rose-700";
    default:
      return "bg-black/[0.06] text-[#52525b]";
  }
}

export default function StudyGuidesPage() {
  const router = useRouter();
  const [activeChapterId, setActiveChapterId] = useState<string>(STUDY_GUIDES[0].id);
  const [query, setQuery] = useState("");

  const sendSentencesToListening = (sentences: string[]) => {
    const clean = sentences.map((s) => s.trim()).filter(Boolean);
    if (!clean.length) return;
    const joined = clean.join("\n");
    saveCustomArticleHistory(joined, clean.length);
    try {
      sessionStorage.setItem(
        READER_HANDOFF_KEY,
        JSON.stringify({ text: joined, savedAt: Date.now() })
      );
    } catch {}
    router.push("/practice?mode=sentence&source=custom");
  };

  const q = query.trim().toLowerCase();

  const searchHits = useMemo(() => {
    if (!q) return [];
    const hits: { chapterId: string; chapterTitle: string; sectionId: string; heading: string; summary: string }[] = [];
    for (const ch of STUDY_GUIDES) {
      for (const sec of ch.sections) {
        const hay = [
          ch.title,
          sec.heading,
          sec.summary,
          ...sec.bullets,
          sec.tip || "",
          ...(sec.table ? sec.table.rows.flat() : []),
          ...(sec.speakExamples ? sec.speakExamples.map((e) => `${e.word} ${e.note}`) : []),
        ]
          .join(" ")
          .toLowerCase();
        if (hay.includes(q)) {
          hits.push({
            chapterId: ch.id,
            chapterTitle: ch.shortTitle,
            sectionId: sec.id,
            heading: sec.heading,
            summary: sec.summary,
          });
        }
      }
    }
    return hits;
  }, [q]);

  const activeIndex = STUDY_GUIDES.findIndex((c) => c.id === activeChapterId);
  const chapter = STUDY_GUIDES[activeIndex >= 0 ? activeIndex : 0];
  const prevChapter = activeIndex > 0 ? STUDY_GUIDES[activeIndex - 1] : null;
  const nextChapter =
    activeIndex >= 0 && activeIndex < STUDY_GUIDES.length - 1
      ? STUDY_GUIDES[activeIndex + 1]
      : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#52525b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回首页
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#101113] sm:text-2xl">
              英语备考知识库 &amp; 方法文档
            </h1>
            <p className="text-xs text-[#696a6d]">
              不只雅思 · 涵盖科学背词法、四六级、考研熟词僻义、雅思四科、托福/GRE 外刊与语音拼写避坑，每节直连实战练习
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全文检索知识（如 熟词僻义 / FSRS / 连读）…"
            className="glass-input h-10 w-full rounded-full pl-9 pr-4 text-xs outline-none"
          />
        </div>
      </div>

      {/* Live Search Results Overlay Panel */}
      {q && (
        <section className="glass-panel mb-5 rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#101113]">
              文档检索结果：「{query}」（命中 {searchHits.length} 节）
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs text-[#0066d6] hover:underline"
            >
              清空搜索
            </button>
          </div>
          {searchHits.length ? (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {searchHits.map((hit) => (
                <button
                  key={`${hit.chapterId}:${hit.sectionId}`}
                  type="button"
                  onClick={() => {
                    setActiveChapterId(hit.chapterId);
                    setQuery("");
                  }}
                  className="glass-subcard rounded-2xl p-3.5 text-left transition hover:bg-white/80"
                >
                  <span className="rounded-full bg-[#0066d6]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0055b8]">
                    {hit.chapterTitle}
                  </span>
                  <p className="mt-1.5 text-xs font-semibold text-[#101113]">{hit.heading}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#696a6d]">{hit.summary}</p>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#696a6d]">未找到相关小节，换个关键词试试（如 词源、四六级、考研、雅思、拼写）。</p>
          )}
        </section>
      )}

      {/* Main Docs Layout: Left Sticky TOC + Right Reading Canvas */}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Left Chapter Sidebar */}
        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="glass-panel rounded-[26px] p-3.5">
            <p className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#696a6d]">
              <BookMarked className="h-3.5 w-3.5 text-[#0066d6]" /> 6 大专题章节目录
            </p>
            <nav className="mt-2 space-y-1">
              {STUDY_GUIDES.map((ch, idx) => {
                const active = ch.id === chapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChapterId(ch.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left text-xs font-medium transition ${
                      active
                        ? "bg-[#1d1d1f] text-white shadow-xs"
                        : "text-[#52525b] hover:bg-black/[0.045] hover:text-[#101113]"
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {ch.shortTitle}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                        active ? "bg-white/20 text-white" : "bg-black/[0.05] text-[#696a6d]"
                      }`}
                    >
                      {ch.sections.length} 节
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="glass-panel rounded-[26px] p-4 text-xs">
            <p className="font-semibold text-[#101113]">配套一站式考场专区</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              边读文档边动手练：支持雅思四科模拟器、9.1 万双语句精听、12.5 万词打字与双轨词汇量测算。
            </p>
            <Link
              href="/ielts"
              className="glass-pill-blue mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-[#1759a8]"
            >
              <Sparkles className="h-3.5 w-3.5" /> 打开雅思备考中心 →
            </Link>
          </div>
        </aside>

        {/* Right Article Content */}
        <article className="space-y-5">
          {/* Chapter Hero */}
          <header className="glass-panel rounded-[30px] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`rounded-full px-3 py-0.5 font-semibold ${accentChip(chapter.accent)}`}>
                {chapter.badge}
              </span>
              <span className="inline-flex items-center gap-1 text-[#8e8e93]">
                <Clock className="h-3.5 w-3.5" /> 预计精读 {chapter.readMinutes} 分钟
              </span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#101113]">
              {chapter.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52525b]">{chapter.intro}</p>
          </header>

          {/* Sections */}
          {chapter.sections.map((sec) => (
            <section key={sec.id} className="glass-panel rounded-[28px] p-6 sm:p-7">
              <h3 className="text-lg font-semibold tracking-tight text-[#101113]">
                {sec.heading}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525b]">{sec.summary}</p>

              <ul className="mt-4 space-y-2.5">
                {sec.bullets.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#101113]"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066d6]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {/* Structured Comparison / Cheat-Sheet Table */}
              {sec.table && (
                <div className="mt-5 overflow-x-auto rounded-2xl border border-black/[0.08] bg-white/75">
                  <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-black/[0.08] bg-black/[0.03]">
                        {sec.table.headers.map((h, i) => (
                          <th key={i} className="px-3.5 py-2.5 font-semibold text-[#101113]">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sec.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-black/[0.05] last:border-b-0">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3.5 py-2.5 ${
                                cIdx === 0
                                  ? "font-en-display font-semibold text-[#101113]"
                                  : "text-[#52525b]"
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Clickable Pronounceable Example Words / Drillable Sentence Frames */}
              {sec.speakExamples && sec.speakExamples.length > 0 && (() => {
                const sentenceExamples = sec.speakExamples.filter(
                  (ex) => ex.word.trim().split(/\s+/).length >= 5
                );
                const isSentenceSection = sentenceExamples.length > 0;
                return (
                  <div className="mt-5 space-y-2.5">
                    {isSentenceSection && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#696a6d]">
                          点击任意句即可真人发声，或一键送入精听默写工作台反复磨耳朵：
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            sendSentencesToListening(sentenceExamples.map((e) => e.word))
                          }
                          className="glass-pill-blue inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]"
                        >
                          <Headphones className="h-3.5 w-3.5" />
                          送本节 {sentenceExamples.length} 句去精听默写
                        </button>
                      </div>
                    )}
                    <div className={`grid gap-2.5 ${isSentenceSection ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                      {sec.speakExamples.map((ex) => {
                        const isLongSent = ex.word.trim().split(/\s+/).length >= 5;
                        return (
                          <div
                            key={ex.word}
                            className="glass-subcard flex items-start justify-between gap-3 rounded-2xl p-3.5 text-left transition hover:bg-white/85"
                          >
                            <div
                              className="min-w-0 flex-1 cursor-pointer"
                              onClick={() => speakWord(ex.word)}
                            >
                              <strong className="font-en-display text-sm font-semibold leading-relaxed text-[#0055b8]">
                                {ex.word}
                              </strong>
                              <p className="mt-1 text-xs leading-relaxed text-[#52525b]">{ex.note}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => speakWord(ex.word)}
                                title="真人朗读"
                                aria-label={`朗读 ${ex.word}`}
                                className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#0066d6]"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                              {isLongSent && (
                                <button
                                  type="button"
                                  onClick={() => sendSentencesToListening([ex.word])}
                                  title="将此句送去精听默写"
                                  className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium text-[#1759a8]"
                                >
                                  <Headphones className="h-3 w-3" /> 精听
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Tip Callout */}
              {sec.tip && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-amber-50/80 p-3.5 text-xs text-amber-950">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{sec.tip}</span>
                </div>
              )}

              {/* Direct Practice Jump CTAs */}
              {sec.actions && sec.actions.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-black/[0.06] pt-4">
                  {sec.actions.map((act) => (
                    <Link
                      key={act.href + act.label}
                      href={act.href}
                      className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[#1759a8]"
                    >
                      <span>{act.label}</span>
                      {act.badge && (
                        <span className="rounded-full bg-[#0066d6]/15 px-2 py-0.5 text-[10px]">
                          {act.badge}
                        </span>
                      )}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}

          {/* Prev / Next Chapter Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {prevChapter ? (
              <button
                type="button"
                onClick={() => {
                  setActiveChapterId(prevChapter.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="glass-pill inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-medium text-[#101113]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> 上一章：{prevChapter.shortTitle}
              </button>
            ) : (
              <div />
            )}
            {nextChapter && (
              <button
                type="button"
                onClick={() => {
                  setActiveChapterId(nextChapter.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="glass-btn-dark inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold text-white"
              >
                下一章：{nextChapter.shortTitle} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
