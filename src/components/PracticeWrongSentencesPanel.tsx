"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FolderPlus,
  Layers,
  Play,
  Printer,
  Trash2,
  Volume2,
} from "lucide-react";
import { FAILURE_ATTRIBUTION_META } from "@/lib/sentence-dictation";
import { speakWord } from "@/lib/speech";
import {
  exportSentenceListAnkiTsv,
  openPrintableSentenceSheet,
} from "@/lib/word-export";
import { studyToolsApi } from "@/lib/api-client";

export interface WrongSentenceItem {
  id: string;
  sentence: string;
  translation: string;
  word: string;
  phonetic?: string;
  meaning?: string;
  reasons?: string[];
  wrong_count?: number;
  last_wrong_at?: string;
}

interface Props {
  items: WrongSentenceItem[];
  accent: "en-US" | "en-GB";
  playSpeed: number;
  subModeLabel: string;
  isLoggedIn?: boolean;
  personalVocabs?: { id: string; name: string }[];
  onPracticeAll: (list: WrongSentenceItem[]) => void;
  onRemove: (id: string) => void;
  onSynced?: () => void;
}

const REASON_LABEL: Record<string, string> = Object.fromEntries(
  FAILURE_ATTRIBUTION_META.map((m) => [m.id, m.label])
);

export default function PracticeWrongSentencesPanel({
  items,
  accent,
  playSpeed,
  subModeLabel,
  isLoggedIn = false,
  personalVocabs = [],
  onPracticeAll,
  onRemove,
  onSynced,
}: Props) {
  const [targetVocabId, setTargetVocabId] = useState<string>("");
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string>("");
  const [syncResult, setSyncResult] = useState<{
    vocab_name: string;
    added_count: number;
    skipped_count: number;
    total_in_vocab: number;
    flashcard_url: string;
    vocab_url: string;
  } | null>(null);

  const handleSync = async (subset?: WrongSentenceItem[]) => {
    setSyncError("");
    if (!isLoggedIn) {
      setSyncError("请先登录账号，即可将错句核心难词一键同步至自建词库与 FSRS 闪卡复习");
      return;
    }
    setSyncing(true);
    try {
      const res = await studyToolsApi.syncWrongSentencesToVocab({
        vocab_id: targetVocabId || undefined,
        items: subset || items,
      });
      setSyncResult(res.data);
      onSynced?.();
    } catch (err: any) {
      setSyncError(err?.message || "同步失败，请稍后重试");
    } finally {
      setSyncing(false);
    }
  };

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-black/[0.12] bg-white/55 px-5 py-8 text-center">
        <p className="text-xs font-semibold text-[#101113]">精听错句本目前是空的</p>
        <p className="mt-1 text-[11px] text-[#696a6d]">
          在句子听写、语义挖空答错，或在标记式精听中选择「模糊 / 茫然」的句子，都会自动收录到这里方便复刷。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#52525b]">
          已自动收录 <strong className="text-[#bd541d]">{items.length}</strong> 条薄弱精听句（按最近出错排序）
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {personalVocabs.length > 0 && (
            <select
              aria-label="选择同步的目标自建词库"
              value={targetVocabId}
              onChange={(e) => setTargetVocabId(e.target.value)}
              className="glass-pill h-9 max-w-[155px] truncate rounded-full px-3 text-[11px] font-medium text-[#101113] outline-none"
            >
              <option value="">默认：精听错句难词</option>
              {personalVocabs.map((v) => (
                <option key={v.id} value={v.id}>
                  同步到：{v.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={syncing}
            onClick={() => handleSync()}
            className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#1759a8] disabled:opacity-45"
            title="把错句本里的核心难词与例句同步到个人词库并开启 FSRS 闪卡复习"
          >
            <Layers className="h-3.5 w-3.5" />
            {syncing ? "同步中…" : "同步难词进闪卡"}
          </button>
          <button
            type="button"
            onClick={() => openPrintableSentenceSheet(items, "精听错句本")}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
            title="生成 A4 纸笔双语默写卷与标准答案"
          >
            <Printer className="h-3.5 w-3.5 text-[#0066d6]" /> 打印默写卷
          </button>
          <button
            type="button"
            onClick={() => exportSentenceListAnkiTsv(items, "精听错句本")}
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
            title="导出 Anki 卡片 (.tsv)"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" /> 导出 Anki
          </button>
          <button
            type="button"
            onClick={() => onPracticeAll(items)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#bd541d] px-4 text-xs font-medium text-white shadow-xs hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5" /> 复刷全部 {items.length} 句（{subModeLabel}）
          </button>
        </div>
      </div>

      {/* Sync Error / Login Prompt */}
      {syncError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-50/80 px-4 py-2 text-xs text-amber-900">
          <span>{syncError}</span>
          {!isLoggedIn && (
            <Link
              href="/login?next=%2Fpractice%3Fmode%3Dsentence"
              className="font-semibold text-[#0066d6] underline underline-offset-2"
            >
              去登录
            </Link>
          )}
        </div>
      )}

      {/* Sync Success Banner with 1-Click Jump to FSRS Flashcards */}
      {syncResult && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-50/75 px-4 py-2.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              已同步至自建词库「<strong>{syncResult.vocab_name}</strong>」：新增{" "}
              <strong>{syncResult.added_count}</strong> 词
              {syncResult.skipped_count > 0 ? `（跳过已存在 ${syncResult.skipped_count} 词）` : ""}
              ，当前共 {syncResult.total_in_vocab} 词。
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={syncResult.vocab_url}
              className="font-medium text-[#101113] underline underline-offset-2"
            >
              查看词库
            </Link>
            <Link
              href={syncResult.flashcard_url}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[#0066d6] px-3 text-[11px] font-semibold text-white hover:brightness-110"
            >
              <Layers className="h-3 w-3" /> 立即进 FSRS 闪卡复习 →
            </Link>
          </div>
        </div>
      )}

      <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="glass-subcard flex items-start justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-xs"
          >
            <div className="min-w-0 flex-1">
              <p className="font-en-display text-[13.5px] font-medium leading-relaxed text-[#101113]">
                {item.sentence}
              </p>
              {item.translation && (
                <p className="mt-0.5 text-[11px] text-[#52525b]">{item.translation}</p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                {item.word && !/^sentence\s*\d*$/i.test(item.word) && (
                  <span className="rounded-full bg-[#0066d6]/10 px-2 py-0.5 font-en-display font-semibold text-[#0055b8]">
                    {item.word}
                  </span>
                )}
                <span className="rounded-full bg-red-500/12 px-2 py-0.5 font-medium text-red-700">
                  出错 ×{item.wrong_count || 1}
                </span>
                {(item.reasons || []).map((r) => (
                  <span
                    key={r}
                    className="rounded-full bg-amber-500/14 px-2 py-0.5 font-medium text-amber-900"
                  >
                    {REASON_LABEL[r] || r}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={syncing}
                onClick={() => handleSync([item])}
                className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1759a8]"
                title="把本句核心难词收藏至自建词库与闪卡"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => speakWord(item.sentence, { accent, rate: playSpeed })}
                className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#0066d6]"
                title="朗读本句"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8e8e93] hover:text-red-600"
                title="已掌握，移出错句本"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
