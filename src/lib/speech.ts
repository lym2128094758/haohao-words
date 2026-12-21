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

let activeAudio: HTMLAudioElement | null = null;
const audioCache = new Map<string, HTMLAudioElement>();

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

function getOrCreateCachedAudio(clean: string, accent: "en-US" | "en-GB"): HTMLAudioElement {
  const cacheKey = `${clean.toLowerCase()}|${accent}`;
  const existing = audioCache.get(cacheKey);
  if (existing) {
    // Refresh LRU recency
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, existing);
    return existing;
  }
  const type = accent === "en-GB" ? 1 : 2;
  const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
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
  return audio;
}

/**
 * Quietly pre-warms audio in the browser cache so consecutive replays and next-word
 * transitions during dictation play with zero network stall.
 */
export function preloadWordAudio(text: string, accent?: "en-US" | "en-GB"): void {
  if (typeof window === "undefined") return;
  const clean = String(text || "").trim();
  if (!clean || !canUseDictVoice(clean)) return;
  try {
    const resolvedAccent = accent || getSpeechPrefs().accent;
    const audio = getOrCreateCachedAudio(clean, resolvedAccent);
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
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (activeAudio) {
    try {
      // Clear event handlers first so paused/cancelled audio never triggers stale callbacks
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {}
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakWord(text: string, override?: Partial<SpeechPrefs>, onEnd?: () => void) {
  const clean = String(text || "").trim();
  if (typeof window === "undefined" || !clean) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  const prefs = { ...getSpeechPrefs(), ...override };

  // Prefer studio human audio from dictvoice (LRU cached for instant zero-latency replay)
  if (canUseDictVoice(clean)) {
    try {
      const audio = getOrCreateCachedAudio(clean, prefs.accent);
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
        if (activeAudio === audio) activeAudio = null;
        onEnd?.();
      };
      const fallback = () => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        if (activeAudio === audio) activeAudio = null;
        // Evict broken cached audio element so future attempts retry cleanly
        audioCache.delete(`${clean.toLowerCase()}|${prefs.accent}`);
        speakViaWebSpeech(clean, prefs, onEnd);
      };

      audio.onended = done;
      audio.onerror = fallback;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(fallback);
      }
      return;
    } catch {
      // fall back to Web Speech API
    }
  }

  speakViaWebSpeech(clean, prefs, onEnd);
}
