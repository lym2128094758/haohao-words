"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Command,
  Dices,
  FolderHeart,
  Layers,
  LogOut,
  PenTool,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { authApi, authStorage, statisticsApi, vocabApi } from "@/lib/api-client";
import { getSpeechPrefs, setSpeechPrefsLocal, speakWord, SpeechPrefs } from "@/lib/speech";
import {
  applyTypographyToDocument,
  DEFAULT_TYPOGRAPHY_PREFS,
  EN_FONT_OPTIONS,
  EnFontId,
  getEnFontFamily,
  getTypographyPrefs,
  getZhFontFamily,
  setTypographyPrefsLocal,
  TypographyPrefs,
  ZH_FONT_OPTIONS,
  ZhFontId,
} from "@/lib/typography";
import { AvatarSvg, BrandLogo } from "./AvatarSvg";
import { useToast } from "./ToastProvider";

interface AppUser {
  id: number;
  phone: string | null;
  email: string | null;
  status: string;
  role: string;
  avatar_url: string;
}

interface AppContextValue {
  user: AppUser | null;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  openSettingsModal: () => void;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  refreshAuth: async () => {},
  logout: async () => {},
  openSettingsModal: () => {},
});

export function useApp() {
  return useContext(AppContext);
}

const PUBLIC_PATHS = new Set([
  "/login",
  "/register",
  "/terms",
  "/privacy",
  "/vocabulary-preview",
  "/shortcuts",
]);

function randomAvatarSeed(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return "na1." + Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const toast = useToast();
  const isPublic = PUBLIC_PATHS.has(pathname);
  const isBarePage = pathname === "/login" || pathname === "/terms" || pathname === "/privacy";

  const [user, setUser] = useState<AppUser | null>(null);
  const [ready, setReady] = useState(isPublic);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQ, setQuickJumpQ] = useState("");
  const [speechPrefs, setSpeechPrefs] = useState<SpeechPrefs>(() => getSpeechPrefs());
  const [typographyPrefs, setTypographyPrefs] = useState<TypographyPrefs>(() =>
    getTypographyPrefs()
  );
  const [savingAvatar, setSavingAvatar] = useState(false);
  const sessionIdRef = useRef(`sess_${Date.now()}`);

  useEffect(() => {
    const initial = getTypographyPrefs();
    setTypographyPrefs(initial);
    applyTypographyToDocument(initial);
  }, []);

  // Global Cmd/Ctrl+K quick word lookup shortcut
  useEffect(() => {
    if (!user || isBarePage) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((v) => !v);
      } else if (e.key === "Escape") {
        setQuickJumpOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [user, isBarePage]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!user || isBarePage) return;
    let lastTick = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === "visible" && now - lastTick >= 10000) {
        statisticsApi
          .recordSegment({
            segment_id: `seg_${now}`,
            session_id: sessionIdRef.current,
            started_at: new Date(lastTick).toISOString(),
            ended_at: new Date(now).toISOString(),
          })
          .catch(() => {});
      }
      lastTick = now;
    }, 15000);
    return () => window.clearInterval(timer);
  }, [user, isBarePage]);

  const refreshAuth = useCallback(async () => {
    try {
      const pRes = await authApi.getProfile({ sessionCheck: true, silent: true });
      setUser(pRes.data);
      vocabApi
        .getPracticePreferences()
        .then((r) => {
          if (r.data) {
            setSpeechPrefs(setSpeechPrefsLocal(r.data));
            if (r.data.enFont || r.data.zhFont) {
              const nextTypo = setTypographyPrefsLocal({
                enFont: r.data.enFont,
                zhFont: r.data.zhFont,
              });
              setTypographyPrefs(nextTypo);
              applyTypographyToDocument(nextTypo);
            }
          }
        })
        .catch(() => {});
      setReady(true);
    } catch {
      setUser(null);
      if (!isPublic) {
        authStorage.clearToken();
        router.replace("/login");
      } else {
        setReady(true);
      }
    }
  }, [isPublic, router]);

  useEffect(() => {
    if (isPublic) {
      setReady(true);
      return;
    }
    setReady(false);
    refreshAuth();
  }, [isPublic, pathname, refreshAuth]);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    authStorage.clearToken();
    setUser(null);
    router.replace("/login");
  }, [router]);

  const handleRandomizeAvatar = async () => {
    if (!user) return;
    setSavingAvatar(true);
    try {
      const seed = randomAvatarSeed();
      await authApi.saveAvatarSeed(seed);
      setUser({ ...user, avatar_url: seed });
      toast.success("已更换并保存新头像");
    } catch {
      toast.error("头像保存失败");
    } finally {
      setSavingAvatar(false);
    }
  };

  const updateSpeechPref = (patch: Partial<SpeechPrefs>) => {
    const next = setSpeechPrefsLocal(patch);
    setSpeechPrefs(next);
    vocabApi.savePracticePreferences({ ...next, ...typographyPrefs }).catch(() => {});
  };

  const updateTypographyPref = (patch: Partial<TypographyPrefs>) => {
    const next = setTypographyPrefsLocal(patch);
    setTypographyPrefs(next);
    applyTypographyToDocument(next);
    vocabApi.savePracticePreferences({ ...speechPrefs, ...next }).catch(() => {});
  };

  if (!isPublic && !ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#fdfdfd]">
        <p className="text-sm text-[#696a6d]">正在验证登录状态…</p>
      </div>
    );
  }

  const navItems = [
    { href: "/", label: "词库", icon: BookOpen, match: (p: string) => p === "/" || p.startsWith("/vocabulary") },
    { href: "/etymology", label: "词源", icon: ScrollText, match: (p: string) => p.startsWith("/etymology") },
    { href: "/flashcards", label: "闪卡", icon: Layers, match: (p: string) => p.startsWith("/flashcards") },
    { href: "/ai-memory", label: "剧场", icon: Sparkles, match: (p: string) => p.startsWith("/ai-memory") },
    { href: "/search", label: "查词", icon: Search, match: (p: string) => p.startsWith("/search") },
    { href: "/practice", label: "练习", icon: PenTool, match: (p: string) => p.startsWith("/practice") },
    { href: "/study-tools/new-words", label: "生词错词", icon: Wrench, match: (p: string) => p.startsWith("/study-tools") },
    { href: "/my-vocabularies", label: "我的词库", icon: FolderHeart, match: (p: string) => p.startsWith("/my-vocabularies") },
    { href: "/statistics", label: "统计", icon: BarChart3, match: (p: string) => p.startsWith("/statistics") },
  ];

  return (
    <AppContext.Provider
      value={{
        user,
        refreshAuth,
        logout,
        openSettingsModal: () => setSettingsOpen(true),
      }}
    >
      {!isBarePage && user && (
        <header className="glass-header sticky top-0 z-40">
          <div className="mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 2xl:px-10">
            <div className="flex items-center gap-5">
              <Link href="/" className="shrink-0">
                <BrandLogo />
              </Link>
              <nav className="hidden items-center gap-0.5 rounded-full bg-black/[0.04] p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)] lg:flex">
                {navItems.map((item) => {
                  const active = item.match(pathname);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition-all xl:px-3 xl:text-[13px] ${
                        active
                          ? "bg-white/95 text-[#101113] shadow-[0_2px_10px_rgba(15,23,42,0.09),inset_0_1px_0_rgba(255,255,255,1)]"
                          : "text-[#52525b] hover:bg-white/55 hover:text-[#101113]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <button
                type="button"
                onClick={() => {
                  setQuickJumpQ("");
                  setQuickJumpOpen(true);
                }}
                title="快捷键 Ctrl+K 极速查词"
                className="glass-pill hidden h-8 items-center gap-1.5 rounded-full px-3 text-xs text-[#6e6e73] hover:text-[#101113] sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">快查</span>
                <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#52525b]">
                  Ctrl K
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="个人偏好、发音设置与更多入口"
                className="glass-pill flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3"
              >
                <div className="h-6 w-6 overflow-hidden rounded-full ring-1 ring-black/10">
                  <AvatarSvg seed={user.avatar_url} />
                </div>
                <span className="hidden max-w-[110px] truncate text-[12px] font-medium text-[#27272a] sm:inline">
                  {user.phone || user.email}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                title="退出登录"
                className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
          <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-white/60 px-4 py-1.5 lg:hidden">
            {navItems.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? "bg-white/95 text-[#101113] shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                      : "text-[#52525b] hover:bg-white/60 hover:text-[#101113]"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>
      )}

      {children}

      {/* Avatar, Pronunciation & Typography Settings Modal */}
      {settingsOpen && user && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="glass-popover animate-glass-pop relative max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-[30px] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="关闭"
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#696a6d] hover:bg-[#f4f4f5]"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-lg font-semibold text-[#101113]">个人资料、字体与发音设置</h2>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-[#f5f5f7] p-4">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-full ring-2 ring-white shadow-xs">
                  <AvatarSvg seed={user.avatar_url} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#101113]">{user.phone || user.email}</p>
                  <p className="font-mono text-[11px] text-[#696a6d]">{user.avatar_url.slice(0, 14)}…</p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingAvatar}
                onClick={handleRandomizeAvatar}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <Dices className="h-3.5 w-3.5" /> 换一个头像
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#52525b]">发音口音</label>
                  <button
                    type="button"
                    onClick={() => speakWord("pronunciation", speechPrefs)}
                    className="inline-flex items-center gap-1 text-xs text-[#3079d7] hover:underline"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> 试听发音
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    { id: "en-US", label: "美式英语 (US)" },
                    { id: "en-GB", label: "英式英语 (UK)" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSpeechPref({ accent: opt.id as "en-US" | "en-GB" })}
                      className={`h-10 rounded-xl text-xs font-medium transition ${
                        speechPrefs.accent === opt.id
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#52525b]">朗读语速</span>
                  <span className="font-mono text-[#101113]">{speechPrefs.rate.toFixed(2)}x</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[0.75, 0.92, 1.05, 1.2].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateSpeechPref({ rate: r })}
                      className={`h-9 rounded-xl text-xs font-medium transition ${
                        Math.abs(speechPrefs.rate - r) < 0.03
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-[#f4f4f5] text-[#52525b]"
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[#ededee] pt-3 text-xs">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-[#3f3f46]">词库内点击单词自动朗读</span>
                  <input
                    type="checkbox"
                    checked={speechPrefs.autoPlayOnClick}
                    onChange={(e) => updateSpeechPref({ autoPlayOnClick: e.target.checked })}
                    className="h-4 w-4 accent-[#1d1d1f]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-[#3f3f46]">听写切题自动播放发音</span>
                  <input
                    type="checkbox"
                    checked={speechPrefs.autoPlayInPractice}
                    onChange={(e) => updateSpeechPref({ autoPlayInPractice: e.target.checked })}
                    className="h-4 w-4 accent-[#1d1d1f]"
                  />
                </label>
              </div>

              {/* Typography & Bilingual Font Selector */}
              <div className="space-y-3.5 border-t border-black/[0.06] pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#101113]">
                    <Type className="h-3.5 w-3.5 text-[#0066d6]" />
                    <span>中英文字体选择</span>
                  </div>
                  {(typographyPrefs.enFont !== DEFAULT_TYPOGRAPHY_PREFS.enFont ||
                    typographyPrefs.zhFont !== DEFAULT_TYPOGRAPHY_PREFS.zhFont) && (
                    <button
                      type="button"
                      onClick={() => updateTypographyPref(DEFAULT_TYPOGRAPHY_PREFS)}
                      className="text-[11px] text-[#0066d6] hover:underline"
                    >
                      恢复默认
                    </button>
                  )}
                </div>

                {/* Live Bilingual Preview Card */}
                <div className="rounded-2xl border border-[#313326]/80 bg-[#181912] px-4 py-3.5 text-[#f2eee1] shadow-inner">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className="text-2xl font-bold tracking-tight text-[#f7f3e6]"
                      style={{ fontFamily: getEnFontFamily(typographyPrefs.enFont) }}
                    >
                      alcohol
                    </span>
                    <span className="font-mono text-[11px] text-[#a8a491]">/ˈælkəhɒl/</span>
                  </div>
                  <p
                    className="mt-1.5 text-[13px] leading-relaxed text-[#e9e4d4]"
                    style={{
                      fontFamily: `${getEnFontFamily(typographyPrefs.enFont)}, ${getZhFontFamily(
                        typographyPrefs.zhFont
                      )}`,
                    }}
                  >
                    它最初不是酒，是中东妇女描眉的眼粉；经炼金术士提纯为 alcohol vini，演变为今日酒精。
                  </p>
                </div>

                {/* English Font Picker */}
                <div>
                  <p className="text-[11px] font-medium text-[#6e6e73]">
                    英文字体（全局英文单词与词源排版）
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {EN_FONT_OPTIONS.map((opt) => {
                      const active = typographyPrefs.enFont === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateTypographyPref({ enFont: opt.id as EnFontId })}
                          className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? "border-[#1d1d1f] bg-[#1d1d1f] text-white shadow-sm"
                              : "border-black/[0.06] bg-white/70 text-[#1d1d1f] hover:bg-white"
                          }`}
                        >
                          <span
                            className="text-[14px] font-semibold leading-tight"
                            style={{ fontFamily: opt.cssFamily }}
                          >
                            {opt.label}
                          </span>
                          <span
                            className={`mt-0.5 text-[10px] ${
                              active ? "text-white/75" : "text-[#8e8e93]"
                            }`}
                          >
                            {opt.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Chinese Font Picker */}
                <div>
                  <p className="text-[11px] font-medium text-[#6e6e73]">
                    中文字体（全局界面与中文讲述，按需极速加载）
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {ZH_FONT_OPTIONS.map((opt) => {
                      const active = typographyPrefs.zhFont === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateTypographyPref({ zhFont: opt.id as ZhFontId })}
                          className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? "border-[#1d1d1f] bg-[#1d1d1f] text-white shadow-sm"
                              : "border-black/[0.06] bg-white/70 text-[#1d1d1f] hover:bg-white"
                          }`}
                        >
                          <span className="text-[13px] font-semibold leading-tight">
                            {opt.label}
                          </span>
                          <span
                            className={`mt-0.5 text-[10px] ${
                              active ? "text-white/75" : "text-[#8e8e93]"
                            }`}
                          >
                            {opt.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-black/[0.06] pt-3 text-xs">
                <p className="text-[11px] font-medium text-[#8e8e93]">更多工具与管理</p>
                <div className={`grid gap-1.5 ${user.role === "admin" ? "grid-cols-3" : "grid-cols-2"}`}>
                  <Link
                    href="/ai-memory"
                    onClick={() => setSettingsOpen(false)}
                    className="glass-pill inline-flex h-9 items-center justify-center gap-1 rounded-xl text-[#1d1d1f]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" /> AI 剧场
                  </Link>
                  <Link
                    href="/shortcuts"
                    onClick={() => setSettingsOpen(false)}
                    className="glass-pill inline-flex h-9 items-center justify-center gap-1 rounded-xl text-[#1d1d1f]"
                  >
                    <Command className="h-3.5 w-3.5 text-[#0066d6]" /> 快捷查词
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setSettingsOpen(false)}
                      className="glass-pill inline-flex h-9 items-center justify-center gap-1 rounded-xl text-[#1d1d1f]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#52525b]" /> 系统管理
                    </Link>
                  )}
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="glass-btn-dark rounded-full px-5 py-1.5 font-medium text-white"
                  >
                    完成
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Spotlight Quick Search Modal (Ctrl/Cmd + K) */}
      {quickJumpOpen && user && (
        <div
          className="fixed inset-0 z-[210] flex items-start justify-center bg-slate-900/35 px-4 pt-[16vh] backdrop-blur-md"
          onClick={() => setQuickJumpOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = quickJumpQ.trim();
              setQuickJumpOpen(false);
              if (trimmed) {
                router.push(`/search?q=${encodeURIComponent(trimmed)}`);
              } else {
                router.push("/search");
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="glass-popover animate-glass-pop w-full max-w-lg overflow-hidden rounded-[26px] p-3"
          >
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6e6e73]" />
              <input
                value={quickJumpQ}
                onChange={(e) => setQuickJumpQ(e.target.value)}
                autoFocus
                placeholder="输入任意英文单词、专业缩写或中文释义，按回车直达查词…"
                className="h-12 w-full bg-transparent pl-10 pr-20 text-base text-[#111318] outline-none placeholder:text-[#8e8e93]"
              />
              <button
                type="submit"
                className="glass-btn-dark absolute right-1.5 h-9 rounded-full px-4 text-xs font-medium text-white"
              >
                查词
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] px-3 pt-2.5 text-[11px] text-[#8e8e93]">
              <div className="flex items-center gap-2">
                <span>支持 12.5 万词库 + 柯林斯权威词典</span>
              </div>
              <span className="inline-flex items-center gap-1">
                <SlidersHorizontal className="h-3 w-3" /> Esc 关闭
              </span>
            </div>
          </form>
        </div>
      )}
    </AppContext.Provider>
  );
}
