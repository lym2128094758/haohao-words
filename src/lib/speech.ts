export interface SpeechPrefs {
  accent: "en-US" | "en-GB";
  rate: number;
  autoPlayOnClick: boolean;
  autoPlayInPractice: boolean;
  defaultCount: number;
}

const KEY = "haohao_speech_prefs";

export const DEFAULT_SPEECH_PREFS: SpeechPrefs = {
  accent: "en-US",
  rate: 0.92,
  autoPlayOnClick: false,
  autoPlayInPractice: true,
  defaultCount: 10,
};

let activeAudio: HTMLAudioElement | null = null;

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
      activeAudio.pause();
      activeAudio.src = "";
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

  // Prefer studio human audio from dictvoice for words & short English phrases (<= 6 words, <= 60 chars)
  const wordCount = clean.split(/\s+/).length;
  const canUseHumanAudio =
    clean.length <= 60 && wordCount <= 6 && /^[a-zA-Z0-9\s\-'.+/]+$/.test(clean);

  if (canUseHumanAudio) {
    try {
      const type = prefs.accent === "en-GB" ? 1 : 2;
      const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
      const audio = new Audio(url);
      audio.playbackRate = Math.max(0.65, Math.min(1.6, prefs.rate));
      activeAudio = audio;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (activeAudio === audio) activeAudio = null;
        onEnd?.();
      };
      const fallback = () => {
        if (settled) return;
        settled = true;
        if (activeAudio === audio) activeAudio = null;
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
