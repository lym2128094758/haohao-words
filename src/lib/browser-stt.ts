// Browser Web Speech API (SpeechRecognition / webkitSpeechRecognition) thin wrapper
// Gracefully handles unsupported browsers and HTTP non-secure contexts.

export interface SpeechRecognitionHandle {
  stop: () => void;
  abort: () => void;
}

export function isBrowserSttSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startBrowserSttSession(opts: {
  lang: "en-GB" | "en-US";
  continuous?: boolean;
  onUpdate: (payload: { finalText: string; interimText: string }) => void;
  onError: (friendlyMessage: string) => void;
  onEnd: () => void;
}): SpeechRecognitionHandle | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    opts.onError(
      "当前浏览器不支持 Web Speech 实时转写（推荐使用 Chrome / Edge），你仍可直接点击「粘贴/输入口述稿」体验完整逐词对齐与 WPM 评分！"
    );
    return null;
  }

  let finalTranscript = "";
  const recognition = new Ctor();
  recognition.lang = opts.lang;
  recognition.continuous = Boolean(opts.continuous);
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      const text = String(res?.[0]?.transcript || "");
      if (res.isFinal) {
        finalTranscript += (finalTranscript ? " " : "") + text.trim();
      } else {
        interim += text;
      }
    }
    opts.onUpdate({
      finalText: finalTranscript.trim(),
      interimText: interim.trim(),
    });
  };

  recognition.onerror = (event: any) => {
    const code = String(event?.error || "");
    if (code === "not-allowed" || code === "service-not-allowed") {
      opts.onError(
        "浏览器未授麦克风语音识别权限（常见于非 HTTPS 页面或拒绝权限）。你可直接切换下方「手动/输入法口述转写评测」，同样支持完整逐词对齐与 WPM 评分！"
      );
    } else if (code === "no-speech") {
      opts.onError("未检测到人声输入，请靠近麦克风重试，或使用下方转写输入评测。");
    } else if (code === "network") {
      opts.onError(
        "浏览器语音识别服务网络不可达（国内网络访问 Chrome 语音服务器可能受限），可直接用系统输入法语音输入或粘贴转写文本完成精准评测！"
      );
    } else if (code !== "aborted") {
      opts.onError(`语音识别中断 (${code || "unknown"})，可重试或使用下方转写评测。`);
    }
  };

  recognition.onend = () => {
    opts.onEnd();
  };

  try {
    recognition.start();
  } catch {
    opts.onError("无法启动浏览器语音识别，请刷新重试或改用下方转写评测。");
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
    abort: () => {
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    },
  };
}
