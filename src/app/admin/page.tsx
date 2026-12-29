"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, Brain, Settings, Users } from "lucide-react";
import { adminApi } from "@/lib/api-client";
import { formatZhDateTime } from "@/lib/format";

const AgentMemoryConsole = dynamic(
  () => import("@/components/AgentMemoryConsole").then((m) => m.AgentMemoryConsole),
  { ssr: false }
);

type AdminSectionTab = "memory" | "system";

export default function AdminPage() {
  const [tab, setTab] = useState<AdminSectionTab>("memory");
  const [overview, setOverview] = useState<any>(null);
  const [errorReport, setErrorReport] = useState<any>(null);
  const [accessError, setAccessError] = useState<string>("");
  const [sysLoaded, setSysLoaded] = useState(false);

  const loadSystemStats = useCallback(async () => {
    setAccessError("");
    try {
      const [oRes, errRes] = await Promise.all([adminApi.getOverview(), adminApi.getErrors()]);
      setOverview(oRes.data);
      setErrorReport(errRes.data);
    } catch (e: any) {
      setAccessError(e?.message || "仅管理员账号可查看站点账号与日志数据");
    } finally {
      setSysLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (tab === "system" && !sysLoaded) {
      loadSystemStats();
    }
  }, [tab, sysLoaded, loadSystemStats]);

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-20 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Settings className="h-5 w-5" /> 系统管理与跨 Agent 记忆中心
          </h1>
          <p className="mt-1 text-xs text-[#696a6d]">
            可视化管理全部多项目共享记忆、一键批量导入网页 AI 输出的 JSON，或查看站点系统监控。
          </p>
        </div>

        <div className="inline-flex items-center rounded-full bg-black/[0.05] p-1">
          <button
            type="button"
            onClick={() => setTab("memory")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
              tab === "memory"
                ? "bg-white/95 text-[#101113] shadow-xs"
                : "text-[#696a6d] hover:text-[#101113]"
            }`}
          >
            <Brain className="h-3.5 w-3.5 text-[#0066d6]" /> 跨 Agent 共享记忆
          </button>
          <button
            type="button"
            onClick={() => setTab("system")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
              tab === "system"
                ? "bg-white/95 text-[#101113] shadow-xs"
                : "text-[#696a6d] hover:text-[#101113]"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> 站点概览与日志
          </button>
        </div>
      </div>

      {tab === "memory" ? (
        <AgentMemoryConsole />
      ) : (
        <div className="space-y-6">
          {accessError && (
            <section className="glass-panel rounded-[26px] p-8 text-center">
              <p className="text-sm font-semibold text-[#101113]">{accessError}</p>
              <p className="mt-1.5 text-xs text-[#696a6d]">
                请使用管理员账号登录后查看站点统计与前端错误上报；「跨 Agent 共享记忆」页签可直接使用令牌解锁。
              </p>
            </section>
          )}

          {overview && (
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-panel rounded-[24px] p-5">
                <p className="text-xs text-[#696a6d]">本地账号数</p>
                <strong className="mt-1 block text-2xl font-semibold">{overview.total_users}</strong>
              </div>
              <div className="glass-panel rounded-[24px] p-5">
                <p className="text-xs text-[#696a6d]">累计练习场次</p>
                <strong className="mt-1 block text-2xl font-semibold">{overview.practice_sessions}</strong>
              </div>
              <div className="glass-panel rounded-[24px] p-5">
                <p className="text-xs text-[#696a6d]">学习心跳片段</p>
                <strong className="mt-1 block text-2xl font-semibold">
                  {errorReport?.study_segments_count ?? 0}
                </strong>
              </div>
              <div className="glass-panel rounded-[24px] p-5">
                <p className="text-xs text-[#696a6d]">前端错误上报</p>
                <strong className="mt-1 block text-2xl font-semibold">
                  {errorReport?.errors?.length ?? 0}
                </strong>
              </div>
            </section>
          )}

          {overview?.users && (
            <section className="glass-panel rounded-[26px] p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Users className="h-4 w-4" /> 本地账号列表
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ededee] text-[#696a6d]">
                      <th className="py-2.5">ID</th>
                      <th className="py-2.5">手机号</th>
                      <th className="py-2.5">邮箱</th>
                      <th className="py-2.5">状态</th>
                      <th className="py-2.5">创建时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.users.map((u: any) => (
                      <tr key={u.id} className="border-b border-[#f4f4f5]">
                        <td className="py-2.5 font-mono">#{u.id}</td>
                        <td className="py-2.5">{u.phone || "—"}</td>
                        <td className="py-2.5">{u.email || "—"}</td>
                        <td className="py-2.5">
                          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] text-[#166534]">
                            {u.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-[#696a6d]">{formatZhDateTime(u.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {overview && (
            <section className="glass-panel rounded-[26px] p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <AlertTriangle className="h-4 w-4" /> 前端错误日志（/api/client-errors）
              </h2>
              {errorReport?.errors?.length ? (
                <ul className="mt-4 space-y-2 text-xs">
                  {errorReport.errors.map((e: any, idx: number) => (
                    <li key={idx} className="rounded-xl bg-[#fafafa] p-3 font-mono">
                      <span className="text-[#696a6d]">{e.ts}</span> — {JSON.stringify(e.payload)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-xs text-[#8e8e93]">暂无客户端异常上报（运行健康）</p>
              )}
            </section>
          )}
        </div>
      )}
    </main>
  );
}
