"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Brain,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Trophy,
} from "lucide-react";
import { flashcardsApi, statisticsApi } from "@/lib/api-client";

export default function StatisticsPage() {
  const [overview, setOverview] = useState<any>(null);
  const [daily, setDaily] = useState<any[]>([]);
  const [fsrsStats, setFsrsStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      statisticsApi.getOverview(),
      statisticsApi.getDaily(),
      flashcardsApi.getStats().catch(() => ({ data: null })),
    ])
      .then(([oRes, dRes, fRes]) => {
        setOverview(oRes.data);
        setDaily(dRes.data || []);
        setFsrsStats(fRes.data || null);
      })
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-20 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-[#101113]">
          <BarChart3 className="h-5 w-5" /> 学习统计与打卡看板
        </h1>
        <p className="mt-1 text-xs text-[#696a6d]">
          自动汇总有效学习专注时长、90 天打卡热力图、练习记录与全部 24 本词库掌握进度。
        </p>
      </div>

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
                {fsrsStats.average_retrievability !== null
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

      {/* 90-day Heatmap */}
      <section className="glass-panel rounded-[26px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#101113]">近 90 天学习热力图</h2>
            <p className="text-xs text-[#696a6d]">悬停任意格子可查看当日专注分钟数与练习次数</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#696a6d]">
            <span>少</span>
            <span className="h-3 w-3 rounded-xs bg-[#f0f0f2]" />
            <span className="h-3 w-3 rounded-xs bg-[#bbf7d0]" />
            <span className="h-3 w-3 rounded-xs bg-[#4ade80]" />
            <span className="h-3 w-3 rounded-xs bg-[#16a34a]" />
            <span className="h-3 w-3 rounded-xs bg-[#166534]" />
            <span>多</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {daily.map((d) => (
            <div
              key={d.date}
              title={`${d.date}：专注 ${d.minutes} 分钟 · 练习 ${d.practices} 次 · 交互 ${d.events} 次`}
              className={`h-4 w-4 rounded-[4px] transition hover:scale-125 ${getTileColor(d)}`}
            />
          ))}
        </div>
      </section>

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
