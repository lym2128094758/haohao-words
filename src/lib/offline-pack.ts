// PWA One-Click Offline Word-Pack & Audio Pre-Warming Engine
// Pre-fetches Neural TTS MP3s into Service Worker Cache Storage ("haohao-tts-v1")
// so subway / airplane / offline review and Walkman playback work with zero network.

import { buildNeuralTtsUrl, cleanChineseMeaningForSpeech } from "./speech";

export const OFFLINE_TTS_CACHE_NAME = "haohao-tts-v1";
export const OFFLINE_DATA_CACHE_NAME = "haohao-vocab-data-v1";
export const OFFLINE_PACKS_STORAGE_KEY = "haohao_offline_packs_v1";

export interface OfflinePackSourceItem {
  word: string;
  meaning?: string;
  example?: string;
}

export interface OfflinePackRecord {
  id: string;
  title: string;
  href: string;
  wordCount: number;
  audioCount: number;
  accent: "en-US" | "en-GB";
  cachedAt: string;
}

export interface OfflinePackProgress {
  done: number;
  total: number;
  newlyCached: number;
  alreadyCached: number;
  failed: number;
}

export interface OfflineStorageSummary {
  supported: boolean;
  ttsClipCount: number;
  dataEntryCount: number;
  usageMb: number | null;
  quotaMb: number | null;
  packs: OfflinePackRecord[];
}

/**
 * Pure URL builder so offline pre-warming and live playback hit exact byte-identical Cache keys.
 */
export function buildOfflinePackTtsUrls(
  items: OfflinePackSourceItem[],
  opts: {
    accent: "en-US" | "en-GB";
    includeChineseMeaning?: boolean;
    includeExamples?: boolean;
    maxItems?: number;
  }
): string[] {
  const maxItems = opts.maxItems ?? 50;
  const includeZh = opts.includeChineseMeaning ?? true;
  const includeEx = opts.includeExamples ?? false;

  const seen = new Set<string>();
  const urls: string[] = [];

  const pushUrl = (text: string, accent: "en-US" | "en-GB" | "zh-CN") => {
    const clean = String(text || "").trim();
    if (!clean || clean.length > 420) return;
    const url = buildNeuralTtsUrl(clean, accent);
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  };

  for (const it of items.slice(0, maxItems)) {
    const w = String(it.word || "").trim();
    if (w && /[a-zA-Z]/.test(w)) {
      pushUrl(w, opts.accent);
    }
    if (includeZh && it.meaning) {
      const zh = cleanChineseMeaningForSpeech(it.meaning);
      if (zh && /[\u4e00-\u9fa5]/.test(zh)) {
        pushUrl(zh, "zh-CN");
      }
    }
    if (includeEx && it.example) {
      const ex = String(it.example || "").trim();
      if (ex && /[a-zA-Z]/.test(ex)) {
        pushUrl(ex, opts.accent);
      }
    }
  }

  return urls;
}

export function loadOfflinePackRecords(): OfflinePackRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_PACKS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflinePackRecord(record: OfflinePackRecord): OfflinePackRecord[] {
  if (typeof window === "undefined") return [];
  const existing = loadOfflinePackRecords().filter((p) => p.id !== record.id);
  const next = [record, ...existing].slice(0, 30);
  try {
    localStorage.setItem(OFFLINE_PACKS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function removeOfflinePackRecord(packId: string): OfflinePackRecord[] {
  if (typeof window === "undefined") return [];
  const next = loadOfflinePackRecords().filter((p) => p.id !== packId);
  try {
    localStorage.setItem(OFFLINE_PACKS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export async function getOfflineCacheSummary(): Promise<OfflineStorageSummary> {
  const packs = loadOfflinePackRecords();
  if (typeof window === "undefined" || !("caches" in window)) {
    return {
      supported: false,
      ttsClipCount: 0,
      dataEntryCount: 0,
      usageMb: null,
      quotaMb: null,
      packs,
    };
  }

  let ttsClipCount = 0;
  let dataEntryCount = 0;
  try {
    const ttsCache = await caches.open(OFFLINE_TTS_CACHE_NAME);
    ttsClipCount = (await ttsCache.keys()).length;
  } catch {}
  try {
    const dataCache = await caches.open(OFFLINE_DATA_CACHE_NAME);
    dataEntryCount = (await dataCache.keys()).length;
  } catch {}

  let usageMb: number | null = null;
  let quotaMb: number | null = null;
  try {
    if (navigator.storage && typeof navigator.storage.estimate === "function") {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === "number") {
        usageMb = Math.round((est.usage / (1024 * 1024)) * 10) / 10;
      }
      if (typeof est.quota === "number") {
        quotaMb = Math.round((est.quota / (1024 * 1024)) * 10) / 10;
      }
    }
  } catch {}

  return {
    supported: true,
    ttsClipCount,
    dataEntryCount,
    usageMb,
    quotaMb,
    packs,
  };
}

export async function clearAllOfflineCaches(): Promise<void> {
  if (typeof window === "undefined") return;
  if ("caches" in window) {
    await Promise.all([
      caches.delete(OFFLINE_TTS_CACHE_NAME).catch(() => {}),
      caches.delete(OFFLINE_DATA_CACHE_NAME).catch(() => {}),
    ]);
  }
  try {
    localStorage.removeItem(OFFLINE_PACKS_STORAGE_KEY);
  } catch {}
}

/**
 * Concurrency-bounded pre-warmer that caches every Neural TTS audio clip
 * (and optional API data URLs) into Cache Storage for 100% offline playback.
 */
export async function cacheOfflineAudioPack(params: {
  packId: string;
  title: string;
  href: string;
  items: OfflinePackSourceItem[];
  accent: "en-US" | "en-GB";
  includeChineseMeaning?: boolean;
  includeExamples?: boolean;
  maxItems?: number;
  extraDataUrls?: string[];
  onProgress?: (p: OfflinePackProgress) => void;
  signal?: AbortSignal;
}): Promise<OfflinePackProgress> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("当前浏览器不支持 Cache Storage 离线缓存（请通过 HTTPS 打开）");
  }

  const urls = buildOfflinePackTtsUrls(params.items, {
    accent: params.accent,
    includeChineseMeaning: params.includeChineseMeaning ?? true,
    includeExamples: params.includeExamples ?? false,
    maxItems: params.maxItems ?? 50,
  });

  const ttsCache = await caches.open(OFFLINE_TTS_CACHE_NAME);

  // Also warm optional public JSON API URLs so word lists load offline too
  if (params.extraDataUrls && params.extraDataUrls.length > 0) {
    const dataCache = await caches.open(OFFLINE_DATA_CACHE_NAME);
    for (const dataUrl of params.extraDataUrls) {
      if (params.signal?.aborted) break;
      try {
        const r = await fetch(dataUrl);
        if (r.ok) await dataCache.put(dataUrl, r.clone());
      } catch {}
    }
  }

  const progress: OfflinePackProgress = {
    done: 0,
    total: urls.length,
    newlyCached: 0,
    alreadyCached: 0,
    failed: 0,
  };
  params.onProgress?.({ ...progress });

  if (urls.length === 0) return progress;

  let cursor = 0;
  const concurrency = 3;

  const worker = async () => {
    while (cursor < urls.length) {
      if (params.signal?.aborted) break;
      const url = urls[cursor++];
      try {
        const hit = await ttsCache.match(url);
        if (hit) {
          progress.alreadyCached += 1;
        } else {
          const res = await fetch(url, { signal: params.signal });
          if (res.ok && (res.headers.get("content-type") || "").includes("audio/")) {
            await ttsCache.put(url, res.clone());
            progress.newlyCached += 1;
          } else {
            progress.failed += 1;
          }
        }
      } catch {
        if (!params.signal?.aborted) progress.failed += 1;
      } finally {
        if (!params.signal?.aborted) {
          progress.done += 1;
          params.onProgress?.({ ...progress });
        }
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, () => worker()));

  if (!params.signal?.aborted && progress.newlyCached + progress.alreadyCached > 0) {
    saveOfflinePackRecord({
      id: params.packId,
      title: params.title,
      href: params.href,
      wordCount: Math.min(params.items.length, params.maxItems ?? 50),
      audioCount: progress.newlyCached + progress.alreadyCached,
      accent: params.accent,
      cachedAt: new Date().toISOString(),
    });
  }

  return progress;
}
