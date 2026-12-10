"use client";

import React from "react";
import Link from "next/link";
import { SEED_WORDS } from "@/lib/seed-words";
import { BrandLogo } from "@/components/AvatarSvg";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import { Volume2 } from "lucide-react";

export default function VocabularyPreviewPage() {
  const previewWords = SEED_WORDS.slice(0, 7);
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <div className="glass-panel rounded-[30px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BrandLogo />
          <Link
            href="/login"
            className="glass-btn-dark rounded-full px-5 py-2 text-xs font-medium text-white"
          >
            登录 / 开始完整学习
          </Link>
        </div>
        <h1 className="mt-7 text-2xl font-semibold tracking-tight sm:text-3xl">
          CET-4 核心词汇 · 公开预览
        </h1>
        <p className="mt-2 text-sm text-[#696a6d]">
          从今天开始，把一组词学得更清楚。登录后免费使用全部 24 本词库、权威查词、语境实战与听写练习。
        </p>
        <div className="mt-6 space-y-2.5">
          {previewWords.map((w) => (
            <div
              key={w.id}
              className="glass-card flex items-center justify-between gap-4 rounded-[22px] p-4"
            >
              <div>
                <div className="flex items-baseline gap-2">
                  <strong className="text-base">{w.word}</strong>
                  <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                </div>
                <p className="mt-1 text-xs text-[#52525b]">{formatWordMeaning(w.pos, w.meaning)}</p>
                {w.example && <p className="mt-0.5 text-[11px] text-[#8e8e93]">{w.example}</p>}
              </div>
              <button
                type="button"
                onClick={() => speakWord(w.word)}
                className="glass-pill inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                aria-label={`朗读 ${w.word}`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
