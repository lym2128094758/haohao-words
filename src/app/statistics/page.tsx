"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Brain,
  Calendar,
  Clock,
  Download,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  PenTool,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { etymologyApi, flashcardsApi, statisticsApi, studyToolsApi } from "@/lib/api-client";
import { downloadStudyNotebookMarkdown } from "@/lib/markdown-notebook";
import { DailyGoalRingCard } from "@/components/DailyGoalRingCard";
import { StubbornWordsDiagnosisCard } from "@/components/StubbornWordsDiagnosisCard";
import { useToast } from "@/components/ToastProvider";

type RangePreset = "7d" | "14d" | "30d" | "90d" | "custom";

function formatDateOffset(daysAgo: number): string {
  const bjtMs = Date.now() + 8 * 3600 * 1000 - daysAgo * 86400 * 1000;
  return new Date(bjtMs).toISOString().slice(0, 10);
}

export default function StatisticsPage() {
  const router = useRouter();
  const toast = useToast();
  const [overview, setOverview] = useState<any>(null);
  const [daily, setDaily] = useState<any[]>([]);
  const [rangeSummary, setRangeSummary] = useState<any>(null);
  const [fsrsStats, setFsrsStats] = useState<any>(null);
  const [stubbornDiagnosis, setStubbornDiagnosis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rangeLoading, setRangeLoading] = useState(false);
  const [launchingWeekly, setLaunchingWeekly] = useState(false);
  const [exportingMd, setExportingMd] = useState(false);

  const handleExportMarkdownNotebook = async () => {
    setExportingMd(true);
    try {
      const [etymRes, wsRes] = await Promise.all([
        etymologyApi.getBookmarks().catch(() => ({ data: [] })),
        studyToolsApi.getWrongSentences().catch(() => ({ data: [] })),
      ]);
      const res = downloadStudyNotebookMarkdown({
        overview,
        stubbornDiagnosis,
        etymologyBookmarks: etymRes.data || [],
        wrongSentences: wsRes.data || [],
      });
      toast.success(
        `已导出复习笔记本（${res.sectionCounts.stubborn} 顽固词 · ${res.sectionCounts.etymology} 词源 · ${res.sectionCounts.sentences} 错句 · ${res.sectionCounts.ieltsReports} 雅思精批）`
      );
    } catch {
      toast.error("导出 Markdown 笔记失败");
    } finally {
      setExportingMd(false);
    }
  };

  const launchWeeklyWeakReview = async () => {
    setLaunchingWeekly(true);
    try {
      const res = await studyToolsApi.getWrongWords();
      const allWrong = res.data || [];
      if (!allWrong.length) {
        toast.info("近 7 天暂无错词记录，已为你跳转到期闪卡复习");
        router.push("/flashcards?source=due");
        return;
      }
      const cutoff = Date.now() - 7 * 86400 * 1000;
      const recent7d = allWrong.filter(
        (w: any) => w.last_wrong_at && Date.parse(w.last_wrong_at) >= cutoff
      );
      const picked = (recent7d.length >= 5 ? recent7d : allWrong).slice(0, 25);
      const payload = {
        label:
          recent7d.length >= 5
            ? `近 7 天薄弱词综合复盘（${picked.length} 词）`
            : `高频错词综合复盘（${picked.length} 词）`,
        words: picked.map((w: any, idx: number) => ({
          id: typeof w.word_id === "number" ? w.word_id : 950000 + idx,
          word: w.word,
          phonetic: w.phonetic || "",
          meaning: w.meaning || "",
          vocabulary_id: w.vocabulary_id || "",
        })),
      };
      sessionStorage.setItem("haohao_practice_custom_words_handoff", JSON.stringify(payload));
      router.push("/practice?source=handoff");
    } catch {
      toast.error("获取近 7 天薄弱词失败，请稍后重试");
    } finally {
      setLaunchingWeekly(false);
    }
  };

  const [rangePreset, setRangePreset] = useState<RangePreset>("90d");
  const [startDate, setStartDate] = useState<string>(() => formatDateOffset(89));
  const [endDate, setEndDate] = useState<string>(() => formatDateOffset(0));

  const fetchRange = useCallback(async (sDate: string, eDate: string) => {
    setRangeLoading(true);
    try {
      const dRes = await statisticsApi.getDaily({ start_date: sDate, end_date: eDate });
      setDaily(dRes.data || []);
      setRangeSummary(dRes.summary || null);
    } finally {
      setRangeLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([
      statisticsApi.getOverview(),
      statisticsApi.getDaily({ start_date: formatDateOffset(89), end_date: formatDateOffset(0) }),
      flashcardsApi.getStats().catch(() => ({ data: null })),
      statisticsApi.getStubbornWords().catch(() => ({ data: null })),
    ])
      .then(([oRes, dRes, fRes, sRes]) => {
        setOverview(oRes.data);
        setDaily(dRes.data || []);
        setRangeSummary(dRes.summary || null);
        setFsrsStats(fRes.data || null);
        setStubbornDiagnosis(sRes.data || null);
      })
      .finally(() => setLoading(false));
  }, []);

  const applyPreset = (preset: RangePreset) => {
    setRangePreset(preset);
    if (preset === "custom") return;
    const days = preset === "7d" ? 6 : preset === "14d" ? 13 : preset === "30d" ? 29 : 89;
    const s = formatDateOffset(days);
    const e = formatDateOffset(0);
    setStartDate(s);
    setEndDate(e);
    fetchRange(s, e);
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#696a6d]">正在汇总学习数据…</div>;
  }

  const getTileColor = (day: any) => {
    const score = (day.minutes || 0) + (day.events || 0) * 0.5 + (day.practices || 0) * 5;
    if (score <= 0) return "bg-[#f0f0f2]";
    if (score < 3) return "bg-[#bbf7d0]";
    if (score < 10) return "bg-[#4ade80]";
    if (score < 25) return "bg-[#16a34a]";
    return "bg-[#166534]";
  };

  const sortedBooks = [...(overview?.books_progress || [])].sort(
    (a, b) => b.mastered + b.learning - (a.mastered + a.learning) || b.total - a.total
  );

  const retrievabilityValid =
    typeof fsrsStats?.average_retrievability === "number" &&
    Number.isFinite(fsrsStats.average_retrievability);

  const showBarChart = daily.length > 0 && daily.length <= 31;
  const maxEvents = Math.max(1, ...daily.map((d) => (d.events || 0) + (d.minutes || 0)));

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-20 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[#101113]">
            <BarChart3 className="h-5 w-5" /> 学习统计与打卡看板
          </h1>
          <p className="mt-1 text-xs text-[#696a6d]">
            自动汇总有效学习专注时长、自定义日期区间趋势、FSRS 复习预测与全部 24 本词库掌握进度。
          </p>
        </div>
        <button
          type="button"
          disabled={exportingMd}
          onClick={handleExportMarkdownNotebook}
          className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[#1759a8] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          {exportingMd ? "正在汇总导出…" : "导出 Markdown 复习笔记本"}
        </button>
      </div>

      {/* Daily Goal Progress Ring & Streak */}
      <DailyGoalRingCard
        serverTodayWords={overview?.today_words_count || 0}
        serverTodaySentences={overview?.today_sentences_count || 0}
        serverStreakDays={overview?.streak_days || 0}
      />

      {/* 7-Day Weak-Items Mixed Review Launcher */}
      {overview && (
        <section className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[26px] p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#bd541d]" />
              <h2 className="text-sm font-semibold text-[#101113]">近 7 天薄弱项一键综合复盘</h2>
            </div>
            <p className="mt-1 text-xs text-[#696a6d]">
              当前累计错词 <strong className="text-[#101113]">{overview.wrong_words_count || 0}</strong> 个 ·
              精听错句 <strong className="text-[#101113]">{overview.wrong_sentences_count || 0}</strong> 句 ·
              到期闪卡 <strong className="text-[#101113]">{fsrsStats?.due_now_total || 0}</strong> 张
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={launchingWeekly}
              onClick={launchWeeklyWeakReview}
              className="glass-btn-dark inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white disabled:opacity-50"
            >
              <PenTool className="h-3.5 w-3.5" />
              {launchingWeekly ? "正在汇总薄弱词…" : "一键复盘近 7 天错词"}
            </button>
            <Link
              href="/practice?mode=sentence&source=wrong_sentences"
              className="glass-pill-blue inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#1759a8]"
            >
              <Headphones className="h-3.5 w-3.5" /> 复刷精听错句
            </Link>
            <Link
              href="/flashcards?source=due"
              className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#101113]"
            >
              <Layers className="h-3.5 w-3.5 text-violet-600" /> 清空到期闪卡
            </Link>
          </div>
        </section>
      )}

      {/* Top 10 Stubborn Words & Spelling Error Pathology Diagnosis */}
      <StubbornWordsDiagnosisCard serverDiagnosis={stubbornDiagnosis} />

      {/* KPI Cards */}
      {overview && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="glass-panel rounded-[24px] p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#696a6d]">
              <Flame className="h-4 w-4 text-[#ea580c]" /> 连续学习打卡
            </p>
            <strong className="mt-2 block text-3xl font-semibold tabular-nums text-[#101113]">
              {overview.streak_days} <span className="text-xs font-normal text-[#696a6d]">天</span>
            </strong>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#696a6d]">
              <Clock className="h-4 w-4 text-[#0066d6]" /> 累计专注时长
            </p>
            <strong className="mt-2 block text-3xl font-semibold tabular-nums text-[#101113]">
              {overview.total_focus_minutes}{" "}
              <span className="text-xs font-normal text-[#696a6d]">分钟</span>
            </strong>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#696a6d]">
              <GraduationCap className="h-4 w-4 text-[#059669]" /> 已掌握 / 学习中
            </p>
            <strong className="mt-2 block text-3xl font-semibold tabular-nums text-[#059669]">
              {overview.mastered_words}{" "}
              <span className="text-base font-medium text-[#0066d6]">
                / {overview.learning_words}
              </span>
            </strong>
          </div>
          <div className="glass-panel rounded-[24px] p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#696a6d]">
              <Trophy className="h-4 w-4 text-[#b45309]" /> 练习场次 / 错词数
            </p>
            <strong className="mt-2 block text-3xl font-semibold tabular-nums text-[#101113]">
              {overview.practice_sessions}{" "}
              <span className="text-base font-medium text-[#696a6d]">
                / {overview.wrong_words_count}
              </span>
            </strong>
          </div>
        </section>
      )}

      {/* Date-Range Filterable Trend & Heatmap */}
      <section className="glass-panel rounded-[26px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-semibold text-[#101113]">
              <Calendar className="h-4 w-4 text-[#0066d6]" /> 学习区间统计与热力图
            </h2>
            <p className="mt-0.5 text-xs text-[#696a6d]">
              按近 7 天、14 天、30 天、90 天或自定义日期区间查看专注时长、练词量与练习正确率
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "7d", label: "近 7 天" },
                { id: "14d", label: "近 14 天" },
                { id: "30d", label: "近 30 天" },
                { id: "90d", label: "近 90 天" },
                { id: "custom", label: "自定义区间" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  rangePreset === p.id
                    ? "bg-[#1d1d1f] text-white"
                    : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Range Pickers */}
        {rangePreset === "custom" && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-white/65 p-3 text-xs">
            <span className="text-[#696a6d]">起始日期：</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-black/[0.1] bg-white px-2.5 py-1 text-xs outline-none focus:border-[#0066d6]"
            />
            <span className="text-[#696a6d]">至</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-black/[0.1] bg-white px-2.5 py-1 text-xs outline-none focus:border-[#0066d6]"
            />
            <button
              type="button"
              onClick={() => fetchRange(startDate, endDate)}
              className="rounded-full bg-[#0066d6] px-4 py-1 text-xs font-medium text-white"
            >
              查询区间
            </button>
          </div>
        )}

        {/* Range Summary Metrics Strip */}
        {rangeSummary && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="glass-subcard rounded-2xl p-3.5">
              <p className="text-[11px] text-[#696a6d]">区间活跃天数</p>
              <strong className="mt-1 block text-xl font-semibold tabular-nums text-[#101113]">
                {rangeSummary.active_days}
                <span className="ml-1 text-xs font-normal text-[#8e8e93]">
                  / {rangeSummary.total_days} 天
                </span>
              </strong>
            </div>
            <div className="glass-subcard rounded-2xl p-3.5">
              <p className="text-[11px] text-[#696a6d]">区间专注时长</p>
              <strong className="mt-1 block text-xl font-semibold tabular-nums text-[#0066d6]">
                {rangeSummary.total_minutes}
                <span className="ml-1 text-xs font-normal text-[#8e8e93]">分钟</span>
              </strong>
            </div>
            <div className="glass-subcard rounded-2xl p-3.5">
              <p className="text-[11px] text-[#696a6d]">区间练习题量</p>
              <strong className="mt-1 block text-xl font-semibold tabular-nums text-[#101113]">
                {rangeSummary.total_answered}
                <span className="ml-1 text-xs font-normal text-[#8e8e93]">
                  题 ({rangeSummary.total_practices} 场)
                </span>
              </strong>
            </div>
            <div className="glass-subcard rounded-2xl p-3.5">
              <p className="text-[11px] text-[#696a6d]">区间平均正确率</p>
              <strong className="mt-1 block text-xl font-semibold tabular-nums text-emerald-700">
                {rangeSummary.avg_accuracy !== null ? `${rangeSummary.avg_accuracy}%` : "暂无"}
              </strong>
            </div>
          </div>
        )}

        {/* Visualization: Daily Bar Chart for <=31 days, Heatmap Grid for wider ranges */}
        {rangeLoading ? (
          <p className="py-10 text-center text-xs text-[#696a6d]">正在刷新区间统计…</p>
        ) : showBarChart ? (
          <div className="mt-5 rounded-2xl bg-white/60 p-4">
            <div className="flex items-center justify-between text-[11px] text-[#696a6d]">
              <span>每日学习活跃度（悬停柱条查看当日分钟数、练词数与正确率）</span>
              <span>
                {startDate} ~ {endDate}
              </span>
            </div>
            <div
              className="mt-4 grid h-36 items-end gap-1.5"
              style={{ gridTemplateColumns: `repeat(${daily.length}, minmax(0, 1fr))` }}
            >
              {daily.map((d) => {
                const score = (d.events || 0) + (d.minutes || 0);
                const pct = Math.round((score / maxEvents) * 100);
                return (
                  <div
                    key={d.date}
                    className="flex h-full flex-col items-center justify-end gap-1"
                    title={`${d.date}：专注 ${d.minutes} 分钟 · 练习 ${d.practices} 次 · 答题 ${
                      (d.correct || 0) + (d.wrong || 0)
                    } 题${d.accuracy !== null ? ` · 正确率 ${d.accuracy}%` : ""}`}
                  >
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className={`w-full max-w-[26px] rounded-t-md transition-all ${
                          score > 0
                            ? "bg-gradient-to-t from-[#0066d6] to-[#3898ff]"
                            : "bg-black/[0.06]"
                        }`}
                        style={{ height: score > 0 ? `${Math.max(12, pct)}%` : "4px" }}
                      />
                    </div>
                    <span className="truncate font-mono text-[9px] text-[#8e8e93]">
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] text-[#696a6d]">
              <span>悬停任意格子可查看当日专注分钟数、练习次数与正确率</span>
              <div className="flex items-center gap-1.5">
                <span>少</span>
                <span className="h-3 w-3 rounded-xs bg-[#f0f0f2]" />
                <span className="h-3 w-3 rounded-xs bg-[#bbf7d0]" />
                <span className="h-3 w-3 rounded-xs bg-[#4ade80]" />
                <span className="h-3 w-3 rounded-xs bg-[#16a34a]" />
                <span className="h-3 w-3 rounded-xs bg-[#166534]" />
                <span>多</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {daily.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}：专注 ${d.minutes} 分钟 · 练习 ${d.practices} 次 · 交互 ${
                    d.events
                  } 次${d.accuracy !== null ? ` · 正确率 ${d.accuracy}%` : ""}`}
                  className={`h-4 w-4 rounded-[4px] transition hover:scale-125 ${getTileColor(d)}`}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* FSRS Spaced Repetition Analytics & 7-Day Forecast */}
      {fsrsStats && (
        <section className="glass-panel rounded-[26px] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#101113]">
                <Brain className="h-4 w-4 text-[#0066d6]" /> FSRS 智能记忆调度与 7 日复习预测
              </h2>
              <p className="mt-0.5 text-xs text-[#696a6d]">
                全部基于真实复习日志计算（算法：{fsrsStats.algorithm_version} · 目标留存{" "}
                {Math.round((fsrsStats.request_retention || 0.9) * 100)}%）
              </p>
            </div>
            <Link
              href="/flashcards"
              className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-white"
            >
              <Layers className="h-3.5 w-3.5" />
              {fsrsStats.due_now_total > 0
                ? `立即复习 ${fsrsStats.due_now_total} 张到期卡`
                : "进入智能闪卡"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#696a6d]">今日到期 / 遗忘重学</p>
              <strong className="mt-1.5 block text-2xl font-semibold tabular-nums text-[#0066d6]">
                {fsrsStats.due_now_total}
                <span className="ml-1.5 text-xs font-normal text-orange-600">
                  ({fsrsStats.relearning_total} 重学)
                </span>
              </strong>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#696a6d]">今日复习 / 新学卡片</p>
              <strong className="mt-1.5 block text-2xl font-semibold tabular-nums text-[#101113]">
                {fsrsStats.today_reviewed}
                <span className="ml-1.5 text-xs font-normal text-emerald-700">
                  ({fsrsStats.today_new} 新词)
                </span>
              </strong>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#696a6d]">今日独立回忆通过率</p>
              <strong className="mt-1.5 block text-2xl font-semibold tabular-nums text-emerald-700">
                {fsrsStats.today_independent_total > 0
                  ? `${Math.round(
                      (fsrsStats.today_independent_pass / fsrsStats.today_independent_total) * 100
                    )}%`
                  : "暂无"}
              </strong>
              <p className="mt-0.5 text-[10px] text-[#8e8e93]">
                无提示 {fsrsStats.today_independent_pass}/{fsrsStats.today_independent_total} · 提示辅助{" "}
                {fsrsStats.today_hint_assisted_pass}/{fsrsStats.today_hint_assisted_total}
              </p>
            </div>

            <div className="glass-subcard rounded-2xl p-4">
              <p className="text-[11px] text-[#696a6d]">FSRS 估算提取率（模型值）</p>
              <strong className="mt-1.5 block text-2xl font-semibold tabular-nums text-[#101113]">
                {retrievabilityValid
                  ? `${Math.round(fsrsStats.average_retrievability * 100)}%`
                  : "暂无"}
              </strong>
              <p className="mt-0.5 text-[10px] text-[#8e8e93]">
                已追踪 {fsrsStats.total_tracked_cards} 卡 · 稳定掌握 {fsrsStats.mature_cards_total} 卡
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {/* 7-Day Due Forecast Bar Chart */}
            <div className="glass-subcard rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#101113]">未来 7 日到期复习量预测</span>
                <span className="text-[11px] text-[#8e8e93]">按 FSRS 真实 due 时间统计</span>
              </div>
              {(() => {
                const days = fsrsStats.forecast_7_days || [];
                const maxVal = Math.max(1, ...days.map((x: any) => x.due_count || 0));
                return (
                  <div className="mt-4 grid h-36 grid-cols-7 items-end gap-2">
                    {days.map((d: any, idx: number) => {
                      const pct = Math.round(((d.due_count || 0) / maxVal) * 100);
                      return (
                        <div key={d.date} className="flex h-full flex-col items-center justify-end gap-1.5">
                          <span className="font-mono text-[10px] font-medium text-[#52525b]">
                            {d.due_count}
                          </span>
                          <div className="flex w-full flex-1 items-end justify-center">
                            <div
                              className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                                idx === 0
                                  ? "bg-gradient-to-t from-[#0066d6] to-[#3898ff]"
                                  : "bg-gradient-to-t from-slate-300/90 to-slate-200/80"
                              }`}
                              style={{
                                height: d.due_count > 0 ? `${Math.max(12, pct)}%` : "4px",
                              }}
                              title={`${d.date} (${d.label})：预计到期 ${d.due_count} 张`}
                            />
                          </div>
                          <span className="truncate text-[10px] text-[#6e6e73]">{d.label}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Per-mode independent tracking summary */}
              <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-black/[0.06] pt-3 text-center text-[10px]">
                {(
                  [
                    { key: "en2zh", label: "英译中" },
                    { key: "zh2en", label: "中译英" },
                    { key: "audio", label: "听音辨词" },
                    { key: "cloze", label: "例句填空" },
                  ] as const
                ).map((m) => {
                  const info = fsrsStats.by_mode?.[m.key] || { tracked: 0, due: 0 };
                  return (
                    <div key={m.key} className="rounded-xl bg-white/55 px-2 py-1.5">
                      <p className="font-medium text-[#3f3f46]">{m.label}</p>
                      <p className="mt-0.5 font-mono text-[#6e6e73]">
                        {info.tracked} 卡 · <span className="text-[#0066d6]">{info.due} 到期</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Frequent Lapsed / Weak Cards */}
            <div className="glass-subcard rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 font-semibold text-[#101113]">
                  <AlertCircle className="h-3.5 w-3.5 text-orange-500" /> 高频遗忘 / 薄弱卡片
                </span>
                <span className="text-[11px] text-[#8e8e93]">按遗忘次数与 FSRS 难度排序</span>
              </div>
              {fsrsStats.weak_cards?.length > 0 ? (
                <div className="mt-3 max-h-[195px] space-y-1.5 overflow-y-auto pr-1">
                  {fsrsStats.weak_cards.map((wc: any) => (
                    <Link
                      key={`${wc.card_id}_${wc.mode}`}
                      href={`/search?q=${encodeURIComponent(wc.word)}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/65 px-3 py-2 text-xs transition hover:bg-white"
                    >
                      <div className="min-w-0">
                        <strong className="text-[#101113]">{wc.word}</strong>
                        <span className="ml-2 rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] text-[#6e6e73]">
                          {wc.mode === "en2zh"
                            ? "英译中"
                            : wc.mode === "zh2en"
                            ? "中译英"
                            : wc.mode === "audio"
                            ? "听音"
                            : "填空"}
                        </span>
                      </div>
                      <div className="shrink-0 font-mono text-[11px] text-[#52525b]">
                        <span className="text-orange-600">遗忘 {wc.lapses}</span>
                        <span className="mx-1.5 text-black/15">·</span>
                        <span>难度 {wc.difficulty}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex h-[180px] flex-col items-center justify-center text-center text-xs text-[#8e8e93]">
                  <p>暂无高频遗忘记录</p>
                  <p className="mt-1 text-[11px]">
                    在「闪卡」中完成复习后，系统会自动识别薄弱词并优先安排巩固。
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* All 24 Books Mastery Breakdown */}
      <section className="glass-panel rounded-[26px] p-6">
        <h2 className="text-base font-semibold text-[#101113]">全部 24 本词库掌握进度</h2>
        <div className="mt-4 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
          {sortedBooks.map((b) => (
            <Link
              key={b.id}
              href={`/vocabulary/${b.id}`}
              className="glass-card rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="truncate text-sm text-[#101113]">{b.name}</strong>
                <span className="shrink-0 text-xs font-semibold text-[#101113]">{b.progress}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e5e5e6]">
                <div
                  className="h-full rounded-full bg-[#1d1d1f]"
                  style={{ width: `${b.progress}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#696a6d]">
                已掌握 {b.mastered} · 学习中 {b.learning} · 共 {b.total.toLocaleString()} 词
              </p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
