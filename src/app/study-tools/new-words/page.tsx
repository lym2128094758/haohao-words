"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Headphones, PenTool, Printer, Sparkles, Trash2, Volume2 } from "lucide-react";
import { studyToolsApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import {
  exportWordListAnkiTsv,
  exportWordListCsv,
  openPrintableDictationSheet,
} from "@/lib/word-export";
import { useToast } from "@/components/ToastProvider";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";

export default function NewWordsPage() {
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await studyToolsApi.getNewWords();
    setItems(res.data || []);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const remove = async (wordId: number) => {
    await studyToolsApi.toggleNewWord(wordId, "remove");
    setItems((prev) => prev.filter((w) => w.id !== wordId));
    toast.success("已移出生词本");
  };

  const navWords: QuickCardWord[] = items.map((w) => ({
    ...w,
    source: "public" as const,
    in_new_words: true,
    vocabulary_name: "我的生词本",
  }));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">学习工具 · 生词本</h1>
          <p className="mt-1 text-xs text-[#696a6d]">收藏需要重点记忆的词汇，随时听读复盘或打开速记卡。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {items.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setWalkmanOpen(true)}
                className="glass-pill-blue inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#1759a8]"
              >
                <Headphones className="h-3.5 w-3.5" /> 磨耳朵连播
              </button>
              <button
                type="button"
                onClick={() =>
                  openPrintableDictationSheet(
                    items.map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                    })),
                    "我的生词本"
                  )
                }
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Printer className="h-3.5 w-3.5" /> A4 默写纸
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListAnkiTsv(
                    items.map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                      example: w.example,
                      tag: "new-words",
                    })),
                    "我的生词本"
                  );
                  toast.success(`已导出 ${items.length} 词为 Anki .tsv`);
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> Anki
              </button>
              <button
                type="button"
                onClick={() => {
                  exportWordListCsv(
                    items.map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                      example: w.example,
                      tag: "生词本",
                    })),
                    "我的生词本"
                  );
                  toast.success(`已导出 ${items.length} 词为 CSV`);
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <Link
                href="/practice?source=new"
                className="glass-btn-blue inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-white"
              >
                <PenTool className="h-3.5 w-3.5" /> 生词专项听写
              </Link>
            </>
          )}
          <div className="inline-flex items-center rounded-full bg-black/[0.045] p-1">
            <Link
              href="/study-tools/new-words"
              className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#111318] shadow-xs"
            >
              生词本 ({items.length})
            </Link>
            <Link
              href="/study-tools/wrong-words"
              className="rounded-full px-3.5 py-1 text-xs font-medium text-[#52525b] hover:text-[#111318]"
            >
              错词本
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
                  {w.vocabulary_id ? (
                    <Link
                      href={`/vocabulary/${w.vocabulary_id}?wordId=${w.id}&q=${encodeURIComponent(w.word)}`}
                      className="text-base font-bold text-[#101113] hover:text-[#0066d6] hover:underline"
                    >
                      {w.word}
                    </Link>
                  ) : (
                    <strong className="text-base">{w.word}</strong>
                  )}
                  <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                </div>
                <p className="mt-1 text-xs text-[#52525b]">{formatWordMeaning(w.pos, w.meaning)}</p>
                {w.example && <p className="mt-0.5 text-[11px] text-[#8e8e93]">{w.example}</p>}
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
                  aria-label="移出生词本"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="glass-panel rounded-[26px] py-14 text-center text-sm text-[#696a6d]">
            生词本为空，可以在查词或词库详情页点击「生词本」收藏重点词汇。
          </div>
        )}
      </div>

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        wordsList={navWords}
        currentIndex={panelWord ? navWords.findIndex((x) => x.id === panelWord.id) : -1}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        jumpHref={
          panelWord?.vocabulary_id && panelWord.id
            ? `/vocabulary/${panelWord.vocabulary_id}?wordId=${panelWord.id}&q=${encodeURIComponent(panelWord.word)}`
            : undefined
        }
      />
      <AudioWalkmanPlayer
        open={walkmanOpen}
        title="我的生词本"
        words={items}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}
