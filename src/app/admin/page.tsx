"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Settings, Users } from "lucide-react";
import { adminApi } from "@/lib/api-client";
import { formatZhDateTime } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

export default function AdminPage() {
  const toast = useToast();
  const [overview, setOverview] = useState<any>(null);
  const [errorReport, setErrorReport] = useState<any>(null);
  const [accessError, setAccessError] = useState<string>("");

  const loadAll = useCallback(async () => {
    setAccessError("");
    const [oRes, errRes] = await Promise.all([adminApi.getOverview(), adminApi.getErrors()]);
    setOverview(oRes.data);
    setErrorReport(errRes.data);
  }, []);

  useEffect(() => {
    loadAll().catch((e) => {
      const msg = e?.message || "系统数据加载失败";
      setAccessError(msg);
      toast.error(msg);
    });
  }, [loadAll, toast]);

  return (
    <main className="mx-auto w-full space-y-6 px-4 pb-20 pt-6 sm:px-6 lg:px-8 2xl:px-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Settings className="h-5 w-5" /> 系统管理
        </h1>
        <p className="mt-1 text-xs text-[#696a6d]">
          查看站点账号概览、学习活跃片段与前端异常上报。
        </p>
      </div>

      {accessError && (
        <section className="glass-panel rounded-[26px] p-8 text-center">
          <p className="text-sm font-semibold text-[#101113]">{accessError}</p>
          <p className="mt-1.5 text-xs text-[#696a6d]">
            仅管理员账号可查看此页面数据。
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
    </main>
  );
}
