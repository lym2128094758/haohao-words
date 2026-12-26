"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  Compass,
  FileText,
  Flame,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Headphones,
  Layers,
  PenTool,
  PlayCircle,
  ScrollText,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import {
  etymologyApi,
  flashcardsApi,
  practiceApi,
  statisticsApi,
  studyToolsApi,
  vocabApi,
} from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { DailyGoalRingCard } from "@/components/DailyGoalRingCard";
import { ExamCountdownCard } from "@/components/ExamCountdownCard";

export default function HomePage() {
  const router = useRouter();
  const [groups, setGroups] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [lastVocabId, setLastVocabId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");
  const searchReqIdRef = useRef(0);

  // Daily 10-minute learning flow widgets
  const [fsrsStats, setFsrsStats] = useState<any>(null);
  const [dailyEtym, setDailyEtym] = useState<any>(null);
  const [wrongDraft, setWrongDraft] = useState<any>(null);
  const [practiceSummary, setPracticeSummary] = useState<any>(null);
  const [statsOverview, setStatsOverview] = useState<any>(null);

  const loadCatalog = useCallback(() => {
    setLoading(true);
    setLoadError("");
    Promise.all([vocabApi.getGroups(), vocabApi.getVocabularies()])
      .then(([gRes, bRes]) => {
        setGroups(gRes.data || []);
        setBooks(bRes.data || []);
      })
      .catch((err: any) => {
        setLoadError(err?.message || "词库加载失败，请检查网络后重试");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLastVocabId(localStorage.getItem("haohao_last_vocab_id") || "");
    }
    loadCatalog();

    // Non-blocking fetch for the "Today's 10-Min Study Flow" strip
    flashcardsApi
      .getStats()
      .then((r) => setFsrsStats(r.data || null))
      .catch(() => {});
    etymologyApi
      .getMuseum()
      .then((r) => setDailyEtym(r.data?.daily || null))
      .catch(() => {});
    studyToolsApi
      .getWrongDraft()
      .then((r) => setWrongDraft(r.data || null))
      .catch(() => {});
    practiceApi
      .getStatistics()
      .then((r) => setPracticeSummary(r.data || null))
      .catch(() => {});
    statisticsApi
      .getOverview()
      .then((r) => setStatsOverview(r.data || null))
      .catch(() => {});
  }, [loadCatalog]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      searchReqIdRef.current += 1;
      setSearchResults([]);
      return;
    }
    const reqId = ++searchReqIdRef.current;
    const t = window.setTimeout(() => {
      vocabApi
        .searchWords(trimmed, 8)
        .then((res) => {
          if (searchReqIdRef.current !== reqId) return;
          setSearchResults(res.data || []);
        })
        .catch(() => {});
    }, 180);
    return () => window.clearTimeout(t);
  }, [query]);

  const visibleBooks =
    selectedGroup === "all" ? books : books.filter((b) => b.group_id === selectedGroup);

  const totalWords = books.reduce((s, b) => s + (b.total_words || 0), 0);
  const totalMastered = books.reduce((s, b) => s + (b.mastered_count || 0), 0);
  const totalLearning = books.reduce((s, b) => s + (b.learning_count || 0), 0);

  const resumeBook =
    books.find((b) => b.id === lastVocabId) ||
    books.find((b) => b.learning_count > 0 || b.mastered_count > 0) ||
    books.find((b) => b.id === "cet4-core") ||
    books[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  };

  const dailyEntry = dailyEtym?.entry || null;
  const hasActiveDraft = Boolean(
    wrongDraft && wrongDraft.status === "active" && wrongDraft.words?.length > 0
  );

  return (
    <main className="mx-auto w-full px-4 pb-20 pt-5 sm:px-6 lg:px-8 2xl:px-10">
      {/* Focused Hero: Continue Study + Instant Search + Compact Metrics */}
      <section className="glass-panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#101113] sm:text-3xl">
              今天想背哪一组词？
            </h1>
            <p className="mt-1.5 text-sm text-[#696a6d]">
              24 本全量词库、词源博物馆、FSRS 智能闪卡与全能听写工作台，随开随学。
            </p>
            {resumeBook && (
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/vocabulary/${resumeBook.id}`}
                  className="glass-btn-dark inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-medium text-white"
                >
                  <PlayCircle className="h-4 w-4" />
                  继续学习 · {resumeBook.name}
                </Link>
                <Link
                  href={`/practice?vocab=${resumeBook.id}`}
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                >
                  章节听写
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/reader"
                  className="glass-pill-blue inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#1759a8]"
                >
                  <FileText className="h-3.5 w-3.5" /> 外刊提生词
                </Link>
                <Link
                  href="/guides"
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                >
                  <BookMarked className="h-3.5 w-3.5 text-[#0066d6]" /> 备考知识文档
                </Link>
                <Link
                  href="/ielts"
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-violet-600" /> 雅思专区
                </Link>
              </div>
            )}
          </div>

          {/* Live Quick Search */}
          <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md shrink-0">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]" />
            <input
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="查单词、缩略词或中文释义（回车进全库查词）"
              className="glass-input h-12 w-full rounded-full pl-11 pr-20 text-sm outline-none"
            />
            <button
              type="submit"
              className="glass-btn-dark absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-4 text-xs font-medium text-white"
            >
              查词
            </button>

            {searchFocused && query.trim() && (
              <div className="glass-popover animate-glass-pop absolute left-0 right-0 top-14 z-30 max-h-80 overflow-y-auto rounded-[22px] p-2">
                {searchResults.map((w) => (
                  <div
                    key={`${w.source || "public"}-${w.vocabulary_id}-${w.id}`}
                    className="flex items-center justify-between gap-3 rounded-[14px] px-3 py-2 transition-colors hover:bg-black/[0.045]"
                  >
                    <Link
                      href={`/vocabulary/${w.vocabulary_id}?wordId=${w.id}&q=${encodeURIComponent(w.word)}`}
                      className="min-w-0 flex-1"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-[#101113]">{w.word}</span>
                        <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-[#52525b]">
                          {w.vocabulary_name}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[#52525b]">{w.meaning}</p>
                    </Link>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => speakWord(w.word)}
                      className="glass-pill rounded-full p-1.5 text-[#52525b]"
                      aria-label={`朗读 ${w.word}`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <Link
                  href={`/search?q=${encodeURIComponent(query.trim())}`}
                  className="mt-1 flex items-center justify-between rounded-[14px] bg-sky-500/10 px-3 py-2 text-xs font-medium text-[#0066d6] hover:bg-sky-500/15"
                >
                  <span>在全库查词与权威词典中查看「{query.trim()}」</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </form>
        </div>

        {/* Compact Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="glass-subcard flex items-baseline justify-between rounded-2xl px-4 py-3">
            <span className="text-xs text-[#696a6d]">总词量</span>
            <strong className="text-lg font-semibold tabular-nums text-[#101113]">
              {totalWords.toLocaleString()}
            </strong>
          </div>
          <div className="glass-subcard flex items-baseline justify-between rounded-2xl px-4 py-3">
            <span className="text-xs text-[#696a6d]">已掌握</span>
            <strong className="text-lg font-semibold tabular-nums text-[#059669]">
              {totalMastered}
            </strong>
          </div>
          <div className="glass-subcard flex items-baseline justify-between rounded-2xl px-4 py-3">
            <span className="text-xs text-[#696a6d]">学习中</span>
            <strong className="text-lg font-semibold tabular-nums text-[#0066d6]">
              {totalLearning}
            </strong>
          </div>
          <Link
            href="/statistics"
            className="glass-pill-blue flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-semibold text-[#1759a8]"
          >
            <span className="inline-flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" /> 学习统计
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Side-by-Side Bento Row: Daily Goal Progress Rings + Exam Countdown Roadmap */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.35fr]">
        <DailyGoalRingCard
          compact
          serverTodayWords={statsOverview?.today_words_count || 0}
          serverTodaySentences={statsOverview?.today_sentences_count || 0}
          serverStreakDays={statsOverview?.streak_days || 0}
        />
        <ExamCountdownCard
          compact
          books={books}
          dueFlashcards={fsrsStats?.due_now_total || 0}
          todayReviewedFlashcards={fsrsStats?.today_reviewed || 0}
          serverTodayWords={statsOverview?.today_words_count || 0}
          serverTodaySentences={statsOverview?.today_sentences_count || 0}
        />
      </div>

      {/* Vocabulary Books — Elevated Directly Below Hero + Daily Dashboard */}
      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight text-[#101113]">全部词库</h2>
            <span className="text-xs text-[#8e8e93]">{visibleBooks.length} 本</span>
            <Link
              href="/vocab-compare"
              className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-[#1759a8]"
            >
              <GitCompareArrows className="h-3 w-3" /> 词库对比 / 提取纯增量词
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedGroup("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                selectedGroup === "all"
                  ? "glass-btn-dark text-white"
                  : "glass-pill text-[#52525b]"
              }`}
            >
              全部
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroup(g.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedGroup === g.id
                    ? "glass-btn-dark text-white"
                    : "glass-pill text-[#52525b]"
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#696a6d]">正在加载词库…</p>
        ) : loadError ? (
          <div className="glass-panel mt-4 flex flex-col items-center justify-center rounded-[24px] px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#101113]">{loadError}</p>
            <button
              type="button"
              onClick={loadCatalog}
              className="glass-btn-dark mt-4 inline-flex h-9 items-center rounded-full px-5 text-xs font-medium text-white"
            >
              重新加载词库
            </button>
          </div>
        ) : (
          <div
            className={`mt-4 grid gap-4 ${
              visibleBooks.length === 2
                ? "sm:grid-cols-2"
                : visibleBooks.length === 6
                ? "sm:grid-cols-2 lg:grid-cols-3"
                : "[grid-template-columns:repeat(auto-fill,minmax(285px,1fr))]"
            }`}
          >
            {visibleBooks.map((book) => (
              <article
                key={book.id}
                className="glass-card flex flex-col justify-between rounded-[24px] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white"
                      style={{ background: book.cover_color }}
                    >
                      {book.level}
                    </span>
                    <span className="text-[11px] tabular-nums text-[#696a6d]">
                      {book.mastered_count.toLocaleString()} / {book.total_words.toLocaleString()} 词
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[17px] font-semibold text-[#101113]">{book.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#696a6d]">
                    {book.description}
                  </p>
                  <div className="mt-3.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${book.progress || 0}%`, background: book.cover_color }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Link
                    href={`/vocabulary/${book.id}`}
                    className="glass-btn-dark inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-white"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    学习
                  </Link>
                  <Link
                    href={`/practice?vocab=${book.id}`}
                    className="glass-pill inline-flex h-9 items-center justify-center gap-1 rounded-full px-4 text-xs font-medium text-[#101113]"
                  >
                    练习
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Secondary Section 1: Today's Quick Review & Etymology */}
      <section className="mt-8">
        <div className="mb-2.5 flex items-baseline gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-[#101113]">今日 10 分钟复盘与典故</h2>
          <span className="text-[11px] text-[#8e8e93]">闪卡复习 · 每日词源 · 断点续练</span>
        </div>
        <div className="grid gap-3.5 lg:grid-cols-3">
          {/* Card 1: FSRS Due Flashcards */}
          <Link
            href="/flashcards"
            className="glass-card group flex flex-col justify-between rounded-[24px] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0066d6]/12 px-2.5 py-1 text-[11px] font-semibold text-[#0055b8]">
                <Layers className="h-3.5 w-3.5" /> 第 1 步 · 智能闪卡复习
              </span>
              <ArrowRight className="h-4 w-4 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-[#0066d6]" />
            </div>
            <div className="mt-3">
              <p className="text-lg font-semibold tracking-tight text-[#101113]">
                {fsrsStats
                  ? fsrsStats.due_now_total > 0
                    ? `今日到期 ${fsrsStats.due_now_total} 张卡`
                    : "今日到期卡已清空"
                  : "FSRS 智能间隔复习"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#696a6d]">
                {fsrsStats
                  ? `今日已复习 ${fsrsStats.today_reviewed} 次 · 已追踪 ${fsrsStats.total_tracked_cards} 张记忆卡`
                  : "根据艾宾浩斯与 FSRS 曲线，精准推送快遗忘的单词"}
              </p>
            </div>
          </Link>

          {/* Card 2: Word of the Day Etymology */}
          <div className="glass-card group flex flex-col justify-between rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                <ScrollText className="h-3.5 w-3.5" /> 第 2 步 · 今日一词典故
              </span>
              {dailyEntry && (
                <button
                  type="button"
                  onClick={() => speakWord(dailyEntry.word)}
                  className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
                  aria-label={`朗读今日一词 ${dailyEntry.word}`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Link
              href={dailyEntry ? `/etymology?word=${encodeURIComponent(dailyEntry.word)}` : "/etymology"}
              className="mt-3 block"
            >
              <div className="flex items-baseline gap-2">
                <strong className="font-en-display text-lg font-semibold text-[#101113] group-hover:text-[#0066d6]">
                  {dailyEntry?.word || "词源博物馆"}
                </strong>
                {dailyEntry?.phonetic && (
                  <span className="text-xs text-[#696a6d]">{dailyEntry.phonetic}</span>
                )}
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#52525b]">
                {dailyEntry?.hook || "每天 1 分钟读懂一个单词的前世今生，从词根记住一串词。"}
              </p>
            </Link>
          </div>

          {/* Card 3: Dictation / Wrong-Word Draft Resume */}
          <Link
            href={
              hasActiveDraft
                ? "/practice?source=wrong_draft"
                : resumeBook
                ? `/practice?vocab=${resumeBook.id}`
                : "/practice"
            }
            className={`glass-card group flex flex-col justify-between rounded-[24px] p-5 ${
              hasActiveDraft ? "ring-1 ring-amber-400/60" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  hasActiveDraft
                    ? "bg-amber-500/15 text-amber-900"
                    : "bg-emerald-500/12 text-emerald-800"
                }`}
              >
                {hasActiveDraft ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> 断点续练 · 错词草稿
                  </>
                ) : (
                  <>
                    <Headphones className="h-3.5 w-3.5" /> 第 3 步 · 听写巩固验收
                  </>
                )}
              </span>
              <ArrowRight className="h-4 w-4 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-[#101113]" />
            </div>
            <div className="mt-3">
              <p className="text-lg font-semibold tracking-tight text-[#101113]">
                {hasActiveDraft
                  ? `续练未完成错词 (${wrongDraft.progress_num}/${wrongDraft.words.length})`
                  : practiceSummary?.total_sessions > 0
                  ? `累计练完 ${practiceSummary.total_sessions} 轮 · 正确率 ${practiceSummary.accuracy}%`
                  : "按章节开启今日听写"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#696a6d]">
                {hasActiveDraft
                  ? "上次错词练习已保存断点，点击立刻回到中断词条继续巩固"
                  : "支持听写 / 听音选义 / 默写 / 看词选义 / 句子精听 5 大模式"}
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Secondary Section 2: Specialized Training Camp Strip (0-API, Guest-Ready) */}
      <section className="mt-6">
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-[#101113]">专项提分训练营</h2>
            <span className="text-[11px] text-[#8e8e93]">零延迟免登录 · 听写、预判、测速、量表一站直达</span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/practice?mode=sentence"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#0055b8]">
                <PenTool className="h-3 w-3" /> 9.1 万双语句
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-[#0066d6]" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">整句精听 &amp; 语义挖空</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              直连 24 本词库双语句与 168 句场景金句，支持 4 类挖空与标记精听
            </p>
          </Link>

          <Link
            href="/ielts"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <GraduationCap className="h-3 w-3" /> 雅思一站式专区
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">算分器 · 写作 · 口语 · 预判</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              官方 A/G 算分、Task 1/2 写作诊断、Part 1–3 口语录音与听力诊断
            </p>
          </Link>

          <Link
            href="/guides"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#0055b8]">
                <BookMarked className="h-3 w-3" /> 8 大专题文档
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-[#0066d6]" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">全科英语备考知识库</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              科学背词、四六级、考研、雅思、托福 GRE、20 大长难句与 32 句写作功能库
            </p>
          </Link>

          <Link
            href="/typing-game"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                <Flame className="h-3 w-3" /> 12.5 万词打字
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-rose-600" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">123 木头人 &amp; WPM 测速</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              24 本词书任意选词背身狂打 + 12 篇学术段 5 档速度评级
            </p>
          </Link>

          <Link
            href="/vocab-test"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
                <Gauge className="h-3 w-3" /> 全库分级动态测
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-violet-600" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">双轨词汇量 &amp; 备考方案</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              2 万去重词池阅读/听力动态出题，对标雅思并预警超负荷排期
            </p>
          </Link>

          <Link
            href="/synonym-match"
            className="glass-card group flex flex-col justify-between rounded-[22px] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                <ArrowLeftRight className="h-3 w-3" /> 150 组同义替换
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#8e8e93] transition group-hover:translate-x-0.5 group-hover:text-amber-700" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#101113]">同义替换库 &amp; 速配测</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#696a6d]">
              8 大场景剑桥雅思 4–19 同义替换速览，支持真人听读与限时配对
            </p>
          </Link>
        </div>
      </section>
    </main>
  );
}
