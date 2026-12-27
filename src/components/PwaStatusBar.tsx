"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Smartphone, WifiOff } from "lucide-react";
import { getOfflineCacheSummary } from "@/lib/offline-pack";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function usePwaStatus() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      Boolean((window.navigator as any).standalone);
    setIsStandalone(standalone);
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));
    setIsOnline(window.navigator.onLine);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<"accepted" | "dismissed" | "manual"> => {
    if (!deferredPrompt) return "manual";
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
    return outcome;
  }, [deferredPrompt]);

  return {
    canPromptNative: Boolean(deferredPrompt),
    isStandalone,
    isIos,
    isOnline,
    triggerInstall,
  };
}

export function OfflineStatusPill({ isOnline }: { isOnline: boolean }) {
  const [clipCount, setClipCount] = useState<number | null>(null);

  useEffect(() => {
    if (isOnline) return;
    let active = true;
    getOfflineCacheSummary()
      .then((s) => {
        if (active && s.supported) setClipCount(s.ttsClipCount);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOnline]);

  if (isOnline) return null;
  return (
    <div
      role="status"
      className="glass-popover fixed left-1/2 top-[72px] z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/40 px-4 py-1.5 text-xs font-medium text-amber-800 shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600" />
      <span>
        离线模式 ·{" "}
        {clipCount && clipCount > 0
          ? `本地已就绪 ${clipCount} 条真人语音，可继续磨耳朵与听写`
          : "已缓存词页与语音可继续听写"}
      </span>
    </div>
  );
}

export function PwaInstallBannerButton({
  canPromptNative,
  isStandalone,
  isIos,
  onTrigger,
}: {
  canPromptNative: boolean;
  isStandalone: boolean;
  isIos: boolean;
  onTrigger: () => Promise<"accepted" | "dismissed" | "manual">;
}) {
  const [showManualHint, setShowManualHint] = useState(false);

  if (isStandalone) {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700">
        <Smartphone className="h-4 w-4 shrink-0" />
        <span>已以独立应用模式运行（支持桌面快捷启动与离线缓存）</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={async () => {
          const res = await onTrigger();
          if (res === "manual") {
            setShowManualHint((v) => !v);
          }
        }}
        className="glass-pill-blue inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[#1759a8]"
      >
        <Download className="h-3.5 w-3.5" />
        {canPromptNative ? "一键安装为桌面 / 手机应用 (PWA)" : "添加到手机主屏幕 / 桌面快捷方式"}
      </button>
      {showManualHint && (
        <p className="rounded-xl bg-black/[0.04] px-3 py-2 text-[11px] leading-relaxed text-[#52525b]">
          {isIos
            ? "iPhone / iPad：点击 Safari 底部的「分享」按钮，选择「添加到主屏幕」，即可像原生 App 一样全屏打开。"
            : "Chrome / Edge：点击浏览器右上角菜单 →「保存并分享 / 应用」→「创建快捷方式（勾选在窗口中打开）」即可独立窗口启动。"}
        </p>
      )}
    </div>
  );
}
