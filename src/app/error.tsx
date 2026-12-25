"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error?.digest || error?.message);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="glass-panel w-full rounded-[32px] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/12 text-red-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-[#101113]">页面加载遇到一点问题</h1>
        <p className="mt-2 text-xs leading-relaxed text-[#696a6d]">
          刚才的操作没有成功，你的学习数据仍已安全保留。可以重新尝试，或先回到首页继续背词。
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="glass-btn-dark inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-white"
          >
            <RotateCcw className="h-4 w-4" /> 重新加载
          </button>
          <Link
            href="/"
            className="glass-pill inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-[#101113]"
          >
            <Home className="h-4 w-4" /> 返回首页
          </Link>
        </div>
      </div>
    </main>
  );
}
