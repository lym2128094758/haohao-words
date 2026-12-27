export interface SpeechPrefs {
  accent: "en-US" | "en-GB";
  rate: number;
  autoPlayOnClick: boolean;
  autoPlayInPractice: boolean;
  defaultCount: number;
}

const KEY = "haohao_speech_prefs";
const MAX_AUDIO_CACHE = 48;

export const DEFAULT_SPEECH_PREFS: SpeechPrefs = {
  accent: "en-US",
  rate: 0.92,
  autoPlayOnClick: false,
  autoPlayInPractice: true,
  defaultCount: 10,
};

export type SpeechRuntimeState = "idle" | "loading" | "playing";

let activeAudio: HTMLAudioElement | null = null;
const audioCache = new Map<string, HTMLAudioElement>();
let currentSpeechState: SpeechRuntimeState = "idle";
const speechListeners = new Set<(st: SpeechRuntimeState) => void>();

function emitSpeechState(next: SpeechRuntimeState) {
  if (currentSpeechState === next) return;
  currentSpeechState = next;
  speechListeners.forEach((fn) => {
    try {
      fn(next);
    } catch {}
  });
}

export function subscribeSpeechState(listener: (st: SpeechRuntimeState) => void): () => void {
  speechListeners.add(listener);
  listener(currentSpeechState);
  return () => {
    speechListeners.delete(listener);
  };
}

export function getSpeechPrefs(): SpeechPrefs {
  if (typeof window === "undefined") return DEFAULT_SPEECH_PREFS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SPEECH_PREFS;
    return { ...DEFAULT_SPEECH_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SPEECH_PREFS;
  }
}

export function setSpeechPrefsLocal(patch: Partial<SpeechPrefs>): SpeechPrefs {
  const next = { ...getSpeechPrefs(), ...patch };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

function canUseDictVoice(clean: string): boolean {
  const wordCount = clean.split(/\s+/).length;
  return clean.length <= 60 && wordCount <= 6 && /^[a-zA-Z0-9\s\-'.+/]+$/.test(clean);
}

function canUseNeuralTts(clean: string): boolean {
  return clean.length > 0 && clean.length <= 420 && /[a-zA-Z]/.test(clean);
}

/**
 * Cleans English POS prefixes (n., vt., adj., etc.) and trims long meanings so
 * Chinese neural TTS reads the meaning smoothly for ear-training mode.
 */
export function cleanChineseMeaningForSpeech(raw: string): string {
  const cleaned = String(raw || "")
    .replace(/\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|int|aux|num|art|pl|abbr)\.\s*/gi, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[;；|]+/g, "，")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned.length > 56 ? `${cleaned.slice(0, 56)}` : cleaned;
}

export function buildNeuralTtsUrl(
  text: string,
  accent: "en-US" | "en-GB" | "zh-CN"
): string {
  return `/api/tts?text=${encodeURIComponent(text)}&accent=${encodeURIComponent(accent)}`;
}

function buildAudioSource(
  clean: string,
  accent: "en-US" | "en-GB" | "zh-CN",
  forceNeural = false
): { key: string; url: string } {
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (accent !== "zh-CN" && !forceNeural && !isOffline && canUseDictVoice(clean)) {
    const type = accent === "en-GB" ? 1 : 2;
    return {
      key: `dict|${clean.toLowerCase()}|${accent}`,
      url: `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`,
    };
  }
  return {
    key: `neural|${clean.toLowerCase()}|${accent}`,
    url: buildNeuralTtsUrl(clean, accent),
  };
}

function getOrCreateCachedAudio(
  clean: string,
  accent: "en-US" | "en-GB" | "zh-CN",
  forceNeural = false
): { audio: HTMLAudioElement; cacheKey: string } {
  const { key: cacheKey, url } = buildAudioSource(clean, accent, forceNeural);
  const existing = audioCache.get(cacheKey);
  if (existing) {
    // Refresh LRU recency
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, existing);
    return { audio: existing, cacheKey };
  }
  const audio = new Audio(url);
  audio.preload = "auto";
  audioCache.set(cacheKey, audio);
  if (audioCache.size > MAX_AUDIO_CACHE) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) {
      const oldest = audioCache.get(oldestKey);
      if (oldest && oldest !== activeAudio) {
        try {
          oldest.pause();
          oldest.src = "";
        } catch {}
      }
      audioCache.delete(oldestKey);
    }
  }
  return { audio, cacheKey };
}

/**
 * Quietly pre-warms audio in the browser cache so consecutive replays and next-word/sentence
 * transitions during dictation play with zero network stall.
 */
export function preloadWordAudio(text: string, accent?: "en-US" | "en-GB"): void {
  if (typeof window === "undefined") return;
  const clean = String(text || "").trim();
  if (!clean || (!canUseDictVoice(clean) && !canUseNeuralTts(clean))) return;
  try {
    const resolvedAccent = accent || getSpeechPrefs().accent;
    const { audio } = getOrCreateCachedAudio(clean, resolvedAccent);
    if (audio.readyState === 0) {
      audio.load();
    }
  } catch {
    // Ignore preloading errors cleanly
  }
}

function speakViaWebSpeech(text: string, prefs: SpeechPrefs, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = prefs.accent;
  u.rate = prefs.rate;
  emitSpeechState("playing");
  u.onend = () => {
    emitSpeechState("idle");
    onEnd?.();
  };
  u.onerror = () => {
    emitSpeechState("idle");
    onEnd?.();
  };
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (activeAudio) {
    try {
      // Clear event handlers first so paused/cancelled audio never triggers stale callbacks
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.onplaying = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {}
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  emitSpeechState("idle");
}

export function speakWord(text: string, override?: Partial<SpeechPrefs>, onEnd?: () => void) {
  const clean = String(text || "").trim();
  if (typeof window === "undefined" || !clean) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  const prefs = { ...getSpeechPrefs(), ...override };

  const playAudioElement = (forceNeural: boolean, onFail: () => void) => {
    try {
      const { audio, cacheKey } = getOrCreateCachedAudio(clean, prefs.accent, forceNeural);
      audio.playbackRate = Math.max(0.65, Math.min(1.6, prefs.rate));
      try {
        audio.currentTime = 0;
      } catch {}
      activeAudio = audio;

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        if (activeAudio === audio) {
          activeAudio = null;
          emitSpeechState("idle");
        }
        onEnd?.();
      };
      const fallback = () => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        if (activeAudio === audio) {
          activeAudio = null;
          emitSpeechState("idle");
        }
        audioCache.delete(cacheKey);
        onFail();
      };

      emitSpeechState(audio.readyState >= 3 ? "playing" : "loading");
      audio.onplaying = () => {
        if (!settled && activeAudio === audio) {
          emitSpeechState("playing");
        }
      };
      audio.onended = done;
      audio.onerror = fallback;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(fallback);
      }
    } catch {
      onFail();
    }
  };

  // Offline-first fast path: skip cross-origin DictVoice and hit local SW-cached /api/tts directly
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (isOffline && canUseNeuralTts(clean)) {
    playAudioElement(true, () => speakViaWebSpeech(clean, prefs, onEnd));
    return;
  }

  // Tier 1: Short words/phrases use instant studio DictVoice -> fallback to Neural TTS -> Web Speech
  if (canUseDictVoice(clean)) {
    playAudioElement(false, () => {
      if (canUseNeuralTts(clean)) {
        playAudioElement(true, () => speakViaWebSpeech(clean, prefs, onEnd));
      } else {
        speakViaWebSpeech(clean, prefs, onEnd);
      }
    });
    return;
  }

  // Tier 2: Full sentences use Neural TTS (/api/tts en-GB-SoniaNeural / en-US-JennyNeural) -> fallback to Web Speech
  if (canUseNeuralTts(clean)) {
    playAudioElement(true, () => speakViaWebSpeech(clean, prefs, onEnd));
    return;
  }

  speakViaWebSpeech(clean, prefs, onEnd);
}

export function preloadChineseAudio(rawMeaning: string): void {
  if (typeof window === "undefined") return;
  const clean = cleanChineseMeaningForSpeech(rawMeaning);
  if (!clean || !/[\u4e00-\u9fa5]/.test(clean)) return;
  try {
    const { audio } = getOrCreateCachedAudio(clean, "zh-CN", true);
    if (audio.readyState === 0) {
      audio.load();
    }
  } catch {}
}

export function speakChinese(rawMeaning: string, rate = 1.0, onEnd?: () => void): void {
  const clean = cleanChineseMeaningForSpeech(rawMeaning);
  if (typeof window === "undefined" || !clean) {
    onEnd?.();
    return;
  }
  stopSpeaking();

  const fallbackWebSpeechZh = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onEnd?.();
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "zh-CN";
    u.rate = Math.max(0.75, Math.min(1.4, rate));
    emitSpeechState("playing");
    u.onend = () => {
      emitSpeechState("idle");
      onEnd?.();
    };
    u.onerror = () => {
      emitSpeechState("idle");
      onEnd?.();
    };
    window.speechSynthesis.speak(u);
  };

  try {
    const { audio, cacheKey } = getOrCreateCachedAudio(clean, "zh-CN", true);
    audio.playbackRate = Math.max(0.75, Math.min(1.5, rate));
    try {
      audio.currentTime = 0;
    } catch {}
    activeAudio = audio;

    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      if (activeAudio === audio) {
        activeAudio = null;
        emitSpeechState("idle");
      }
      onEnd?.();
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      if (activeAudio === audio) {
        activeAudio = null;
        emitSpeechState("idle");
      }
      audioCache.delete(cacheKey);
      fallbackWebSpeechZh();
    };

    emitSpeechState(audio.readyState >= 3 ? "playing" : "loading");
    audio.onplaying = () => {
      if (!settled && activeAudio === audio) {
        emitSpeechState("playing");
      }
    };
    audio.onended = done;
    audio.onerror = fail;
    const p = audio.play();
    if (p && typeof p.catch === "function") {
      p.catch(fail);
    }
  } catch {
    fallbackWebSpeechZh();
  }
}
