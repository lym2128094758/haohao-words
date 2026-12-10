"use client";

import React from "react";
import Link from "next/link";
import { Copy, Search } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function ShortcutsPage() {
  const toast = useToast();
  const templateUrl = "http://127.0.0.1:3000/search?q=%s&shortcut=1";

  const copy = () => {
    navigator.clipboard?.writeText(templateUrl);
    toast.success("已复制快捷查词 URL 模板");
  };

  return (
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-10">
      <div className="glass-panel rounded-[30px] p-7 sm:p-9">
        <h1 className="text-2xl font-semibold tracking-tight text-[#101113]">
          快捷查词与浏览器搜索引擎配置
        </h1>
        <p className="mt-2 text-sm text-[#696a6d]">
          配置后，在 Chrome / Edge 地址栏输入 <code>hhw</code> + 空格 + 单词，即可直达本地全库查词并一键收入生词本。
        </p>

        <div className="mt-6 rounded-2xl bg-[#f5f5f7] p-4">
          <p className="text-xs font-medium text-[#52525b]">快捷查词 URL 模板</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <code className="text-xs text-[#101113]">{templateUrl}</code>
            <button
              type="button"
              onClick={copy}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1d1d1f] px-3.5 text-xs font-medium text-white"
            >
              <Copy className="h-3.5 w-3.5" /> 复制
            </button>
          </div>
        </div>

        <ol className="mt-6 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[#3f3f46]">
          <li>打开 Chrome / Edge 设置 → 搜索引擎 → 管理搜索引擎和网站搜索。</li>
          <li>点击「添加」，名称填 <strong>好好记单词</strong>，快捷字词填 <code>hhw</code>。</li>
          <li>网址栏粘贴上方 URL 模板并保存；之后在地址栏输入 <code>hhw resilient</code> 即可秒查。</li>
        </ol>

        <div className="mt-7 flex gap-3">
          <Link
            href="/search?q=resilient&shortcut=1"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-medium text-white"
          >
            <Search className="h-3.5 w-3.5" /> 立即试查 resilient
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-full border border-[#e5e5e6] px-5 text-xs font-medium text-[#101113]"
          >
            返回首页
          </Link>
        </div>
      </div>
    </main>
  );
}
