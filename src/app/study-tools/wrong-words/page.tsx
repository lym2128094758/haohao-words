"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PenTool, Sparkles, Trash2, Volume2 } from "lucide-react";
import { studyToolsApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";

export default function WrongWordsPage() {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);

  const load = useCallback(async () => {
    const res = await studyToolsApi.getWrongWords();
    setItems(res.data || []);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const remove = async (id: string) => {
    await studyToolsApi.deleteWrongWord(id);
    setItems((prev) => prev.filter((w) => w.id !== id));
    toast.success("已移出错词本");
  };

  const navWords: QuickCardWord[] = items.map((w) => ({
    id: w.word_id || w.id,
    word: w.word,
    phonetic: w.phonetic,
    meaning: w.meaning,
    vocabulary_id: w.vocabulary_id,
    vocabulary_name: "我的错词本",
    source: w.word_id ? ("public" as const) : ("dictionary" as const),
  }));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">学习工具 · 错词本</h1>
          <p className="mt-1 text-xs text-[#696a6d]">听写与默写答错的单词会自动沉淀于此，点速记卡彻底攻克。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {items.length > 0 && (
            <Link
              href="/practice?source=wrong"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#bd541d] px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:brightness-110"
            >
              <PenTool className="h-3.5 w-3.5" /> 错词专项听写
            </Link>
          )}
          <div className="inline-flex items-center rounded-full bg-black/[0.045] p-1">
            <Link
              href="/study-tools/new-words"
              className="rounded-full px-3.5 py-1 text-xs font-medium text-[#52525b] hover:text-[#111318]"
            >
              生词本
            </Link>
            <Link
              href="/study-tools/wrong-words"
              className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#111318] shadow-xs"
            >
              错词本 ({items.length})
            </Link>
            <Link
              href="/my-vocabularies"
              className="rounded-full px-3.5 py-1 text-xs font-medium text-[#52525b] hover:text-[#111318]"
            >
              自建词库
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-2.5">
        {loading ? (
          <p className="py-12 text-center text-sm text-[#696a6d]">加载中…</p>
        ) : items.length ? (
          items.map((w, idx) => (
            <div
              key={w.id}
              className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  {w.vocabulary_id && w.word_id ? (
                    <Link
                      href={`/vocabulary/${w.vocabulary_id}?wordId=${w.word_id}&q=${encodeURIComponent(w.word)}`}
                      className="text-base font-bold text-[#101113] hover:text-[#0066d6] hover:underline"
                    >
                      {w.word}
                    </Link>
                  ) : (
                    <strong className="text-base">{w.word}</strong>
                  )}
                  <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                  <span className="rounded-full bg-red-500/12 px-2 py-0.5 text-[11px] font-medium text-red-700">
                    错误 {w.wrong_count} 次
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#52525b]">{formatWordMeaning("", w.meaning)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPanelWord(navWords[idx])}
                  className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                >
                  <Sparkles className="h-3 w-3" /> 速记卡
                </button>
                <button
                  type="button"
                  onClick={() => speakWord(w.word)}
                  className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full"
                  aria-label={`朗读 ${w.word}`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(w.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#71717a] hover:bg-red-500/10 hover:text-[#dc2626]"
                  aria-label="移出错词本"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-panel rounded-[26px] py-14 text-center text-sm text-[#696a6d]">
            太棒了！目前错词本为空。
          </div>
        )}
      </div>

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        wordsList={navWords}
        currentIndex={panelWord ? navWords.findIndex((x) => x.word === panelWord.word) : -1}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        jumpHref={
          panelWord?.vocabulary_id && panelWord.id
            ? `/vocabulary/${panelWord.vocabulary_id}?wordId=${panelWord.id}&q=${encodeURIComponent(panelWord.word)}`
            : undefined
        }
      />
    </main>
  );
}
