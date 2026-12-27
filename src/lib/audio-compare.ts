// Pure helpers for cross-browser MediaRecorder MIME negotiation & real-time audio level bars.

const PREFERRED_AUDIO_MIMES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

/**
 * Pick the highest-compatibility audio recording MIME type supported by the current browser.
 */
export function pickBestRecordingMimeType(
  isTypeSupported?: (mime: string) => boolean
): string {
  if (typeof isTypeSupported !== "function") return "";
  for (const mime of PREFERRED_AUDIO_MIMES) {
    try {
      if (isTypeSupported(mime)) return mime;
    } catch {
      // ignore invalid mime probe
    }
  }
  return "";
}

/**
 * Downsample an AnalyserNode time-domain Uint8Array (0..255 centered at 128)
 * into normalized 0..100 bar heights for a smooth live voice visualizer.
 */
export function computeRmsBarLevels(
  timeDomainData: ArrayLike<number>,
  barCount = 16
): number[] {
  const len = timeDomainData.length;
  if (len === 0 || barCount <= 0) return [];
  const step = Math.max(1, Math.floor(len / barCount));
  const out: number[] = [];

  for (let b = 0; b < barCount; b++) {
    const start = b * step;
    const end = Math.min(len, start + step);
    let sumSq = 0;
    let count = 0;
    for (let i = start; i < end; i++) {
      const centered = (timeDomainData[i] - 128) / 128;
      sumSq += centered * centered;
      count += 1;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    // Scale perceptually so normal speech hits 25%-95% height
    const pct = Math.min(100, Math.max(8, Math.round(rms * 280)));
    out.push(pct);
  }
  return out;
}
