"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  HardDrive,
  Loader2,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import {
  cacheOfflineAudioPack,
  clearAllOfflineCaches,
  getOfflineCacheSummary,
  loadOfflinePackRecords,
  OfflinePackProgress,
  OfflinePackRecord,
  OfflinePackSourceItem,
  OfflineStorageSummary,
  removeOfflinePackRecord,
} from "@/lib/offline-pack";
import { getSpeechPrefs } from "@/lib/speech";
import { useToast } from "./ToastProvider";

const OFFLINE_UPDATE_EVENT = "haohao-offline-packs-updated";

export interface OfflineCacheButtonProps {
  packId: string;
  title: string;
  href: string;
  items: OfflinePackSourceItem[];
  accent?: "en-US" | "en-GB";
  includeChineseMeaning?: boolean;
  includeExamples?: boolean;
  maxItems?: number;
  extraDataUrls?: string[];
  compact?: boolean;
  label?: string;
}

export function OfflineCacheButton({
  packId,
  title,
  href,
  items,
  accent,
  includeChineseMeaning = true,
  includeExamples = false,
  maxItems = 50,
  extraDataUrls,
  compact = false,
  label,
}: OfflineCacheButtonProps) {
  const toast = useToast();
  const [cachedRecord, setCachedRecord] = useState<OfflinePackRecord | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<OfflinePackProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const syncRecord = useCallback(() => {
    const found = loadOfflinePackRecords().find((p) => p.id === packId) || null;
    setCachedRecord(found);
  }, [packId]);

  useEffect(() => {
    syncRecord();
    if (typeof window === "undefined") return;
    window.addEventListener(OFFLINE_UPDATE_EVENT, syncRecord);
    return () => {
      window.removeEventListener(OFFLINE_UPDATE_EVENT, syncRecord);
    };
  }, [syncRecord]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleClick = async () => {
    if (running) {
      abortRef.current?.abort();
      setRunning(false);
      setProgress(null);
      toast.info("已取消离线缓存");
      return;
    }

    if (!items.length) {
      toast.info("当前列表暂无可缓存词条");
      return;
    }

    const chosenAccent = accent || getSpeechPrefs().accent;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({ done: 0, total: Math.min(items.length, maxItems), newlyCached: 0, alreadyCached: 0, failed: 0 });

    try {
      const res = await cacheOfflineAudioPack({
        packId,
        title,
        href,
        items,
        accent: chosenAccent,
        includeChineseMeaning,
        includeExamples,
        maxItems,
        extraDataUrls,
        onProgress: (p) => setProgress(p),
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        const okCount = res.newlyCached + res.alreadyCached;
        if (okCount > 0) {
          toast.success(
            `「${title}」已离线就绪（新增 ${res.newlyCached} 条，复用 ${res.alreadyCached} 条真人语音）`
          );
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event(OFFLINE_UPDATE_EVENT));
          }
          syncRecord();
        } else {
          toast.error("未能缓存任何音频，请确认当前网络可用");
        }
      }
    } catch (err: any) {
      if (!controller.signal.aborted) {
        toast.error(err?.message || "离线缓存失败");
      }
    } finally {
      setRunning(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const pct =
    progress && progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;

  if (running) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="点击取消离线预热"
        className="relative inline-flex h-8 sm:h-9 items-center gap-1.5 overflow-hidden rounded-full border border-[#0066d6]/30 bg-[#0066d6]/10 px-3 text-xs font-semibold text-[#1759a8] transition hover:bg-[#0066d6]/15"
      >
        <span
          className="pointer-events-none absolute inset-y-0 left-0 bg-[#0066d6]/15 transition-all"
          style={{ width: `${pct}%` }}
        />
        <Loader2 className="relative h-3.5 w-3.5 animate-spin" />
        <span className="relative font-mono">
          {progress ? `${progress.done}/${progress.total}` : "准备中"}
        </span>
        <X className="relative h-3 w-3 opacity-70" />
      </button>
    );
  }

  if (cachedRecord) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title={`已离线缓存 ${cachedRecord.audioCount} 条语音（点击可补充更新）`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 font-semibold text-emerald-700 transition hover:bg-emerald-500/15 ${
          compact ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-xs"
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span className={compact ? "hidden md:inline" : ""}>已离线缓存</span>
        <span className="hidden font-mono text-[10.5px] opacity-80 xl:inline">
          ({cachedRecord.audioCount})
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={`把当前列表预缓存到本地（最多 ${maxItems} 条英中真人语音），断网也能随身听与复习`}
      className={`glass-pill inline-flex items-center gap-1.5 rounded-full font-medium text-[#101113] transition hover:text-[#0066d6] ${
        compact ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-xs"
      }`}
    >
      <CloudDownload className="h-3.5 w-3.5 shrink-0 text-[#0066d6]" />
      <span className={compact ? "hidden md:inline" : ""}>{label || "离线缓存音频"}</span>
    </button>
  );
}

export function OfflineCacheManagerCard({ onNavigate }: { onNavigate?: () => void }) {
  const toast = useToast();
  const [summary, setSummary] = useState<OfflineStorageSummary | null>(null);
  const [clearing, setClearing] = useState(false);

  const refresh = useCallback(async () => {
    const s = await getOfflineCacheSummary();
    setSummary(s);
  }, []);

  useEffect(() => {
    refresh();
    if (typeof window === "undefined") return;
    const handler = () => {
      refresh();
    };
    window.addEventListener(OFFLINE_UPDATE_EVENT, handler);
    return () => window.removeEventListener(OFFLINE_UPDATE_EVENT, handler);
  }, [refresh]);

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearAllOfflineCaches();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(OFFLINE_UPDATE_EVENT));
      }
      await refresh();
      toast.success("已清空全部离线音频与词包缓存");
    } catch {
      toast.error("清理离线缓存失败");
    } finally {
      setClearing(false);
    }
  };

  const handleRemoveRecord = (id: string) => {
    removeOfflinePackRecord(id);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(OFFLINE_UPDATE_EVENT));
    }
    refresh();
  };

  if (!summary) return null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-black/[0.06] bg-white/55 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
          <HardDrive className="h-3.5 w-3.5 text-[#0066d6]" />
          <span>PWA 离线词包与音频缓存</span>
        </div>
        {(summary.ttsClipCount > 0 || summary.dataEntryCount > 0 || summary.packs.length > 0) && (
          <button
            type="button"
            disabled={clearing}
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50"
          >
            <Trash2 className="h-3 w-3" />
            {clearing ? "清理中…" : "清空缓存"}
          </button>
        )}
      </div>

      {!summary.supported ? (
        <p className="flex items-center gap-1.5 text-[11px] text-amber-700">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          请通过 HTTPS 访问以启用 Service Worker 离线词包存储。
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-black/[0.035] px-2 py-1.5">
              <p className="font-mono text-sm font-bold text-[#101113]">{summary.ttsClipCount}</p>
              <p className="text-[10px] text-[#6e6e73]">离线语音条</p>
            </div>
            <div className="rounded-xl bg-black/[0.035] px-2 py-1.5">
              <p className="font-mono text-sm font-bold text-[#0066d6]">{summary.packs.length}</p>
              <p className="text-[10px] text-[#6e6e73]">已存词包组</p>
            </div>
            <div className="rounded-xl bg-black/[0.035] px-2 py-1.5">
              <p className="font-mono text-sm font-bold text-emerald-700">
                {summary.usageMb !== null ? `${summary.usageMb}M` : "就绪"}
              </p>
              <p className="text-[10px] text-[#6e6e73]">本地占用</p>
            </div>
          </div>

          {summary.packs.length > 0 ? (
            <div className="max-h-36 space-y-1 overflow-y-auto pr-0.5">
              {summary.packs.map((pack) => (
                <div
                  key={pack.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px]"
                >
                  <Link
                    href={pack.href}
                    onClick={onNavigate}
                    className="flex min-w-0 flex-1 items-center gap-1.5 font-medium text-[#1d1d1f] hover:text-[#0066d6]"
                  >
                    <span className="truncate">{pack.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-45" />
                  </Link>
                  <span className="shrink-0 rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-[#52525b]">
                    {pack.audioCount} 音频 · {pack.accent === "en-GB" ? "英" : "美"}
                  </span>
                  <button
                    type="button"
                    aria-label={`移除 ${pack.title} 记录`}
                    onClick={() => handleRemoveRecord(pack.id)}
                    className="shrink-0 rounded-full p-0.5 text-[#8e8e93] hover:bg-black/[0.06] hover:text-[#1d1d1f]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-[#6e6e73]">
              在任意词库页、高频搭配或熟词僻义页点击「离线缓存音频」，即可把英中真人语音预存到本机，地铁/飞行断网时 0 延迟复听。
            </p>
          )}
        </>
      )}
    </div>
  );
}
