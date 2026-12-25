import React from "react";
import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="glass-panel w-full rounded-[32px] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0066d6]">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold text-[#0066d6]">404</p>
        <h1 className="mt-1 text-xl font-semibold text-[#101113]">找不到这个页面</h1>
        <p className="mt-2 text-xs leading-relaxed text-[#696a6d]">
          链接可能已失效，或者输入的地址有误。可以从首页词库重新进入，或直接查词。
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="glass-btn-dark inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-white"
          >
            <Home className="h-4 w-4" /> 返回首页
          </Link>
          <Link
            href="/search"
            className="glass-pill inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-[#101113]"
          >
            <Search className="h-4 w-4" /> 去查词
          </Link>
        </div>
      </div>
    </main>
  );
}
