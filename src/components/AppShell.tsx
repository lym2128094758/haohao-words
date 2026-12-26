"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  BookMarked,
  BookOpen,
  ChevronDown,
  Command,
  Compass,
  Dices,
  Download,
  FileText,
  Flame,
  FolderHeart,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Grid2x2,
  Keyboard,
  Layers,
  LogIn,
  LogOut,
  Moon,
  PenTool,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Type,
  Upload,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { authApi, authStorage, etymologyApi, statisticsApi, studyToolsApi, vocabApi } from "@/lib/api-client";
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
import { AppTheme, applyThemeToDocument, getThemePref, setThemePref } from "@/lib/theme";
import { AvatarSvg, BrandLogo } from "./AvatarSvg";
import { useToast } from "./ToastProvider";
import { SelectionLookupPopover } from "./SelectionLookupPopover";
import { FocusPomodoroPopover } from "./FocusPomodoroPopover";
import { ShortcutCheatsheetModal } from "./ShortcutCheatsheetModal";
import { OfflineStatusPill, PwaInstallBannerButton, usePwaStatus } from "./PwaStatusBar";
import { downloadLocalBackupJson, restoreLocalBackupJson } from "@/lib/local-backup";
import { downloadStudyNotebookMarkdown } from "@/lib/markdown-notebook";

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
  authChecked: boolean;
  theme: AppTheme;
  toggleTheme: () => void;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  openSettingsModal: () => void;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  authChecked: false,
  theme: "light",
  toggleTheme: () => {},
  refreshAuth: async () => {},
  logout: async () => {},
  openSettingsModal: () => {},
});

export function useApp() {
  return useContext(AppContext);
}

const BARE_PATHS = new Set(["/login", "/register", "/terms", "/privacy"]);

function isGuestBrowsablePath(pathname: string): boolean {
  if (BARE_PATHS.has(pathname)) return true;
  if (
    pathname === "/" ||
    pathname === "/vocabulary-preview" ||
    pathname === "/shortcuts" ||
    pathname.startsWith("/vocabulary/") ||
    pathname.startsWith("/etymology") ||
    pathname.startsWith("/search") ||
    pathname.startsWith("/practice") ||
    pathname.startsWith("/ai-memory") ||
    pathname.startsWith("/reader") ||
    pathname.startsWith("/typing-game") ||
    pathname.startsWith("/vocab-test") ||
    pathname.startsWith("/vocab-compare") ||
    pathname.startsWith("/answer-prediction") ||
    pathname.startsWith("/synonym-match") ||
    pathname.startsWith("/collocations") ||
    pathname.startsWith("/guides") ||
    pathname.startsWith("/ielts")
  ) {
    return true;
  }
  return false;
}

function randomAvatarSeed(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return "na1." + Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const toast = useToast();
  const isBarePage = BARE_PATHS.has(pathname);
  const isGuestAllowed = isGuestBrowsablePath(pathname);

  const [user, setUser] = useState<AppUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [theme, setTheme] = useState<AppTheme>("light");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [myMenuOpen, setMyMenuOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const myMenuRef = useRef<HTMLDivElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [quickJumpQ, setQuickJumpQ] = useState("");
  const [speechPrefs, setSpeechPrefs] = useState<SpeechPrefs>(() => getSpeechPrefs());
  const [typographyPrefs, setTypographyPrefs] = useState<TypographyPrefs>(() =>
    getTypographyPrefs()
  );
  const [savingAvatar, setSavingAvatar] = useState(false);
  const sessionIdRef = useRef(`sess_${Date.now()}`);
  const pwa = usePwaStatus();

  useEffect(() => {
    const initialTypo = getTypographyPrefs();
    setTypographyPrefs(initialTypo);
    applyTypographyToDocument(initialTypo);

    const initialTheme = getThemePref();
    setTheme(initialTheme);
    applyThemeToDocument(initialTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: AppTheme = prev === "light" ? "warm" : prev === "warm" ? "dark" : "light";
      setThemePref(next);
      return next;
    });
  }, []);

  // Global Cmd/Ctrl+K quick word lookup shortcut (available for both logged-in users & guests!)
  useEffect(() => {
    if (isBarePage) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen((v) => !v);
      } else if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = document.activeElement as HTMLElement | null;
        const inField =
          el &&
          (el.tagName === "INPUT" ||
            el.tagName === "TEXTAREA" ||
            el.tagName === "SELECT" ||
            el.isContentEditable);
        if (!inField) {
          e.preventDefault();
          setShortcutModalOpen((v) => !v);
        }
      } else if (e.key === "Escape") {
        setQuickJumpOpen(false);
        setMobileMoreOpen(false);
        setSettingsOpen(false);
        setMyMenuOpen(false);
        setShortcutModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isBarePage]);

  useEffect(() => {
    if (!myMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (myMenuRef.current && !myMenuRef.current.contains(e.target as Node)) {
        setMyMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [myMenuOpen]);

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
    } catch {
      setUser(null);
      authStorage.clearToken();
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    setMobileMoreOpen(false);
    setMyMenuOpen(false);
    if (isBarePage) {
      setAuthChecked(true);
      return;
    }
    refreshAuth();
  }, [isBarePage, pathname, refreshAuth]);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    authStorage.clearToken({ purgePersonalLocal: true });
    setUser(null);
    router.replace("/");
    toast.info("已退出登录");
  }, [router, toast]);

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
    if (user) {
      vocabApi.savePracticePreferences({ ...next, ...typographyPrefs }).catch(() => {});
    }
  };

  const updateTypographyPref = (patch: Partial<TypographyPrefs>) => {
    const next = setTypographyPrefsLocal(patch);
    setTypographyPrefs(next);
    applyTypographyToDocument(next);
    if (user) {
      vocabApi.savePracticePreferences({ ...speechPrefs, ...next }).catch(() => {});
    }
  };

  const navItems = [
    { href: "/", label: "词库", icon: BookOpen, match: (p: string) => p === "/" || p.startsWith("/vocabulary") },
    { href: "/etymology", label: "词源", icon: ScrollText, match: (p: string) => p.startsWith("/etymology") },
    { href: "/flashcards", label: "闪卡", icon: Layers, match: (p: string) => p.startsWith("/flashcards") },
    { href: "/search", label: "查词", icon: Search, match: (p: string) => p.startsWith("/search") },
    { href: "/practice", label: "听写", icon: PenTool, match: (p: string) => p.startsWith("/practice") },
    { href: "/ielts", label: "雅思", icon: GraduationCap, match: (p: string) => p.startsWith("/ielts") || p.startsWith("/answer-prediction") || p.startsWith("/synonym-match") },
    { href: "/guides", label: "文档", icon: BookMarked, match: (p: string) => p.startsWith("/guides") },
  ];

  const myMenuItems = [
    { href: "/study-tools/new-words", label: "生词与错词本", desc: "复习薄弱词与未完草稿", icon: Wrench, match: (p: string) => p.startsWith("/study-tools") },
    { href: "/my-vocabularies", label: "我的自建词库", desc: "导入自定义词单与打印", icon: FolderHeart, match: (p: string) => p.startsWith("/my-vocabularies") },
    { href: "/statistics", label: "学习统计看板", desc: "热力图与每日趋势", icon: BarChart3, match: (p: string) => p.startsWith("/statistics") },
    { href: "/ai-memory", label: "AI 情景剧场", desc: "用短剧串联记住生词", icon: Sparkles, match: (p: string) => p.startsWith("/ai-memory") },
    { href: "/reader", label: "外刊精读解剖", desc: "18 篇外刊与 54 句长难句", icon: FileText, match: (p: string) => p.startsWith("/reader") },
    { href: "/collocations", label: "高频搭配实战", desc: "210 组动词短语与学术搭配", icon: ArrowLeftRight, match: (p: string) => p.startsWith("/collocations") },
  ];

  const myMenuActive = myMenuItems.some((item) => item.match(pathname));

  // Primary 4 mobile bottom dock items (+ 5th "更多" drawer button)
  const mobileDockItems = [
    { href: "/", label: "词库", icon: BookOpen, match: (p: string) => p === "/" || p.startsWith("/vocabulary") },
    { href: "/etymology", label: "词源", icon: ScrollText, match: (p: string) => p.startsWith("/etymology") },
    { href: "/practice", label: "听写", icon: PenTool, match: (p: string) => p.startsWith("/practice") },
    { href: "/search", label: "查词", icon: Search, match: (p: string) => p.startsWith("/search") },
  ];

  const mobileMoreItems = [
    { href: "/guides", label: "备考知识文档", icon: BookMarked, desc: "四六级/考研/雅思/托福指南" },
    { href: "/ielts", label: "雅思备考中心", icon: GraduationCap, desc: "算分器 + 写作 + 口语题卡" },
    { href: "/practice?mode=sentence", label: "句子精听/挖空", icon: PenTool, desc: "多词等价批改+标记精听" },
    { href: "/typing-game", label: "123木头人打字", icon: Flame, desc: "反应闯关 + 机考 WPM" },
    { href: "/vocab-test", label: "双轨词汇量快测", icon: Gauge, desc: "阅读/听力测算+备考方案" },
    { href: "/vocab-compare", label: "词库对比查重", icon: GitCompareArrows, desc: "剔除熟词只背纯增量生词" },
    { href: "/answer-prediction", label: "答案词预判训练", icon: Compass, desc: "60 题 Part 1–4 预判+英音" },
    { href: "/synonym-match", label: "高频同义替换", icon: ArrowLeftRight, desc: "150 组剑桥真题同义速配" },
    { href: "/collocations", label: "高频搭配实战", icon: BookOpen, desc: "210 组动词短语与学术搭配" },
    { href: "/reader", label: "外刊精读解剖", icon: FileText, desc: "18 篇外刊 + 54 句长难句" },
    { href: "/flashcards", label: "FSRS 智能闪卡", icon: Layers, desc: "间隔记忆复习" },
    { href: "/ai-memory", label: "AI 情景剧场", icon: Sparkles, desc: "7 大题材微短剧" },
    { href: "/study-tools/wrong-words", label: "错词本与草稿", icon: Wrench, desc: "筛选与选词再练" },
    { href: "/my-vocabularies", label: "我的自建词库", icon: FolderHeart, desc: "自定义词单与导出" },
    { href: "/statistics", label: "学习统计看板", icon: BarChart3, desc: "热力图与区间趋势" },
  ];

  const mobileMoreActive =
    pathname.startsWith("/guides") ||
    pathname.startsWith("/ielts") ||
    pathname.startsWith("/reader") ||
    pathname.startsWith("/typing-game") ||
    pathname.startsWith("/vocab-test") ||
    pathname.startsWith("/vocab-compare") ||
    pathname.startsWith("/answer-prediction") ||
    pathname.startsWith("/synonym-match") ||
    pathname.startsWith("/collocations") ||
    pathname.startsWith("/flashcards") ||
    pathname.startsWith("/ai-memory") ||
    pathname.startsWith("/study-tools") ||
    pathname.startsWith("/my-vocabularies") ||
    pathname.startsWith("/statistics");

  const needsAuthWall = !isBarePage && !isGuestAllowed && authChecked && !user;

  return (
    <AppContext.Provider
      value={{
        user,
        authChecked,
        theme,
        toggleTheme,
        refreshAuth,
        logout,
        openSettingsModal: () => setSettingsOpen(true),
      }}
    >
      {!isBarePage && (
        <header className="glass-header sticky top-0 z-40">
          <div className="mx-auto flex h-16 w-full items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 2xl:px-10">
            <div className="flex min-w-0 items-center gap-3 xl:gap-4">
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

                {/* Grouped "我的" Liquid Glass Dropdown */}
                <div ref={myMenuRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={myMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setMyMenuOpen((v) => !v)}
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition-all xl:px-3 xl:text-[13px] ${
                      myMenuActive || myMenuOpen
                        ? "bg-white/95 text-[#101113] shadow-[0_2px_10px_rgba(15,23,42,0.09),inset_0_1px_0_rgba(255,255,255,1)]"
                        : "text-[#52525b] hover:bg-white/55 hover:text-[#101113]"
                    }`}
                  >
                    <FolderHeart className="h-3.5 w-3.5" />
                    <span>我的</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${myMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {myMenuOpen && (
                    <div
                      role="menu"
                      className="glass-popover animate-glass-pop absolute left-0 top-[calc(100%+10px)] z-50 w-60 rounded-[22px] p-2"
                    >
                      {myMenuItems.map((item) => {
                        const Icon = item.icon;
                        const active = item.match(pathname);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setMyMenuOpen(false)}
                            className={`flex items-start gap-2.5 rounded-2xl px-3 py-2.5 transition ${
                              active
                                ? "bg-[#0066d6]/12 text-[#0055b8]"
                                : "text-[#101113] hover:bg-black/[0.045]"
                            }`}
                          >
                            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0066d6]" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold leading-tight">{item.label}</p>
                              <p className="mt-0.5 text-[11px] text-[#696a6d]">{item.desc}</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-1.5">
              <button
                type="button"
                onClick={() => setShortcutModalOpen(true)}
                title="全站快捷键速查 (?)"
                aria-label="全站快捷键速查"
                className="glass-pill hidden h-8 w-8 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113] xl:inline-flex"
              >
                <Keyboard className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickJumpQ("");
                  setQuickJumpOpen(true);
                }}
                title="快捷键 Ctrl+K 极速查词"
                className="glass-pill hidden h-8 items-center gap-1.5 rounded-full px-2.5 text-xs text-[#6e6e73] hover:text-[#101113] sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">快查</span>
                <kbd className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#52525b]">
                  Ctrl K
                </kbd>
              </button>

              {/* Focus Pomodoro + Procedural White Noise */}
              <FocusPomodoroPopover />

              {/* 3-Way Theme Switcher: Light Glass -> Warm Paper -> Dark Obsidian */}
              <button
                type="button"
                onClick={toggleTheme}
                title={
                  theme === "light"
                    ? "当前：浅色冰川玻璃（点击切暖纸护眼）"
                    : theme === "warm"
                    ? "当前：暖纸护眼模式（点击切暗夜黑曜石）"
                    : "当前：暗夜黑曜石（点击切浅色冰川玻璃）"
                }
                aria-label="切换界面外观主题"
                className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-300" />
                ) : theme === "warm" ? (
                  <BookOpen className="h-4 w-4 text-amber-700" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="个人偏好、字体、主题与发音设置"
                    className="glass-pill flex items-center gap-2 rounded-full py-1 pl-1.5 pr-1.5 xl:pr-3"
                  >
                    <div className="h-6 w-6 overflow-hidden rounded-full ring-1 ring-black/10">
                      <AvatarSvg seed={user.avatar_url} />
                    </div>
                    <span className="hidden max-w-[96px] truncate text-[12px] font-medium text-[#27272a] xl:inline 2xl:max-w-[120px]">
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
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="字体、主题与发音设置"
                    className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#52525b] hover:text-[#101113]"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/login?next=${encodeURIComponent(pathname)}`}
                    className="glass-btn-dark inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-white"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">登录同步</span>
                    <span className="sm:hidden">登录</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Content or Friendly Login Gate for Personal-Only Modules */}
      <OfflineStatusPill isOnline={pwa.isOnline} />
      <div className={!isBarePage ? "pb-24 lg:pb-0" : ""}>
        {!isBarePage && !isGuestAllowed && !authChecked ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <p className="text-sm text-[#696a6d]">正在验证登录状态…</p>
          </div>
        ) : needsAuthWall ? (
          <main className="mx-auto flex min-h-[68vh] max-w-lg items-center justify-center px-4 py-12">
            <div className="glass-panel w-full rounded-[32px] p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0066d6]/12 text-[#0066d6]">
                <Layers className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-[#101113]">
                登录后解锁你的云端学习资产
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#696a6d]">
                FSRS 智能闪卡记忆曲线、错词本草稿续练、自建词库与 90 天统计热力图需要绑定个人账号，换设备也能无缝同步。
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Link
                  href={`/login?next=${encodeURIComponent(pathname)}`}
                  className="glass-btn-dark inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-6 text-xs font-medium text-white"
                >
                  <LogIn className="h-4 w-4" /> 邮箱验证码登录
                </Link>
                <Link
                  href="/etymology"
                  className="glass-pill inline-flex h-11 items-center justify-center rounded-full px-5 text-xs font-medium text-[#101113]"
                >
                  继续访客逛词源与听写
                </Link>
              </div>
            </div>
          </main>
        ) : (
          children
        )}
      </div>

      {/* Mobile Floating Apple Liquid Glass Bottom Tab Dock (< lg) */}
      {!isBarePage && (
        <nav
          aria-label="移动端底部导航"
          className="glass-mobile-dock fixed bottom-3 left-3 right-3 z-40 grid grid-cols-5 items-center rounded-[26px] px-1.5 py-1.5 lg:hidden"
        >
          {mobileDockItems.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[10px] font-medium transition ${
                  active
                    ? "bg-[#0066d6]/12 text-[#0066d6]"
                    : "text-[#696a6d] hover:text-[#101113]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[10px] font-medium transition ${
              mobileMoreOpen || mobileMoreActive
                ? "bg-[#0066d6]/12 text-[#0066d6]"
                : "text-[#696a6d] hover:text-[#101113]"
            }`}
          >
            <Grid2x2 className="h-[18px] w-[18px]" />
            <span>更多</span>
          </button>
        </nav>
      )}

      {/* Mobile "More" Apple Liquid Glass Bottom Sheet */}
      {!isBarePage && mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="glass-popover animate-glass-pop w-full max-w-md rounded-[30px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#101113]">更多学习模块与偏好</p>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                aria-label="关闭"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              {mobileMoreItems.map((it) => {
                const Icon = it.icon;
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    onClick={() => setMobileMoreOpen(false)}
                    className="glass-subcard flex items-start gap-2.5 rounded-2xl p-3 transition hover:bg-white/80"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0066d6]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#101113]">{it.label}</p>
                      <p className="truncate text-[10px] text-[#8e8e93]">{it.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3.5 flex items-center gap-2 border-t border-black/[0.06] pt-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="glass-pill flex h-10 flex-1 items-center justify-center gap-1.5 rounded-2xl text-xs font-medium text-[#101113]"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" /> 切回浅色玻璃
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" /> 暗夜护眼模式
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setSettingsOpen(true);
                }}
                className="glass-pill flex h-10 flex-1 items-center justify-center gap-1.5 rounded-2xl text-xs font-medium text-[#101113]"
              >
                <Type className="h-3.5 w-3.5 text-[#0066d6]" /> 字体与发音
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Avatar, Theme, Pronunciation & Typography Settings Modal (works for Guests too!) */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="外观主题、字体与发音设置"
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
            <h2 className="text-lg font-semibold text-[#101113]">外观主题、字体与发音设置</h2>

            {user ? (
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
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f5f5f7] p-4 text-xs">
                <div>
                  <p className="font-semibold text-[#101113]">当前为访客体验模式</p>
                  <p className="mt-0.5 text-[11px] text-[#696a6d]">
                    主题、字体与发音偏好将保存在本机；登录后可跨设备云端同步进度。
                  </p>
                </div>
                <Link
                  href="/login"
                  onClick={() => setSettingsOpen(false)}
                  className="glass-btn-dark inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium text-white"
                >
                  立即登录
                </Link>
              </div>
            )}

            <div className="mt-5 space-y-4">
              {/* Theme Switcher (3 Themes: Glacier Glass / Warm Paper / Obsidian Dark) */}
              <div>
                <label className="text-xs font-medium text-[#52525b]">界面外观主题</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("light");
                      setThemePref("light");
                    }}
                    className={`flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium transition ${
                      theme === "light"
                        ? "bg-[#1d1d1f] text-white"
                        : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" /> 浅色冰川
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("warm");
                      setThemePref("warm");
                    }}
                    className={`flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium transition ${
                      theme === "warm"
                        ? "bg-[#8a5a2b] text-white"
                        : "bg-[#f4efe4] text-[#5c4632] hover:bg-[#ebe2d0]"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" /> 暖纸护眼
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("dark");
                      setThemePref("dark");
                    }}
                    className={`flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium transition ${
                      theme === "dark"
                        ? "bg-[#1d1d1f] text-white"
                        : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" /> 暗夜夜背
                  </button>
                </div>
              </div>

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
                              active ? "opacity-75" : "text-[#8e8e93]"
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
                              active ? "opacity-75" : "text-[#8e8e93]"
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

              {/* Local Learning Data Backup & Restore + PWA App Install */}
              <div className="space-y-2 border-t border-black/[0.06] pt-3 text-xs">
                <p className="text-[11px] font-medium text-[#8e8e93]">
                  离线安装与数据备份（错句本 / 自定义材料 / 考期计划 / 雅思草稿 / 偏好）
                </p>
                <PwaInstallBannerButton
                  canPromptNative={pwa.canPromptNative}
                  isStandalone={pwa.isStandalone}
                  isIos={pwa.isIos}
                  onTrigger={pwa.triggerInstall}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const { count, filename } = downloadLocalBackupJson();
                      toast.success(`已导出 ${count} 项数据至 ${filename}`);
                    }}
                    className="glass-pill inline-flex h-9 items-center justify-center gap-1.5 rounded-xl font-medium text-[#1d1d1f]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#0066d6]" /> 导出 JSON 备份
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="glass-pill inline-flex h-9 items-center justify-center gap-1.5 rounded-xl font-medium text-[#1d1d1f]"
                  >
                    <Upload className="h-3.5 w-3.5 text-emerald-600" /> 导入 JSON 恢复
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const [etymRes, wsRes, stubRes, ovRes] = user
                        ? await Promise.all([
                            etymologyApi.getBookmarks().catch(() => ({ data: [] })),
                            studyToolsApi.getWrongSentences().catch(() => ({ data: [] })),
                            statisticsApi.getStubbornWords().catch(() => ({ data: null })),
                            statisticsApi.getOverview().catch(() => ({ data: null })),
                          ])
                        : [{ data: [] }, { data: [] }, { data: null }, { data: null }];
                      const res = downloadStudyNotebookMarkdown({
                        overview: ovRes.data,
                        stubbornDiagnosis: stubRes.data,
                        etymologyBookmarks: etymRes.data || [],
                        wrongSentences: wsRes.data || [],
                      });
                      toast.success(`已导出 Obsidian / Notion 复习笔记本 (${res.totalItems} 条归档)`);
                    }}
                    className="glass-pill col-span-2 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl font-medium text-[#1d1d1f]"
                  >
                    <FileText className="h-3.5 w-3.5 text-violet-600" /> 导出 Markdown 复习笔记本 (.md)
                  </button>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      file
                        .text()
                        .then((txt) => {
                          const res = restoreLocalBackupJson(txt);
                          const restoredTheme = getThemePref();
                          setTheme(restoredTheme);
                          applyThemeToDocument(restoredTheme);
                          const restoredTypo = getTypographyPrefs();
                          setTypographyPrefs(restoredTypo);
                          applyTypographyToDocument(restoredTypo);
                          setSpeechPrefs(getSpeechPrefs());
                          toast.success(`已恢复 ${res.restoredCount} 项本地数据，刷新页面后全部生效`);
                        })
                        .catch((err: any) => {
                          toast.error(err?.message || "恢复备份失败");
                        });
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2 border-t border-black/[0.06] pt-3 text-xs">
                <p className="text-[11px] font-medium text-[#8e8e93]">更多工具与管理</p>
                <div className={`grid gap-1.5 ${user?.role === "admin" ? "grid-cols-3" : "grid-cols-2"}`}>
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
                  {user?.role === "admin" && (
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
      {quickJumpOpen && (
        <div
          className="fixed inset-0 z-[210] flex items-start justify-center bg-slate-900/35 px-4 pt-[16vh] backdrop-blur-md"
          onClick={() => setQuickJumpOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="快速查词"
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
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) {
                    e.stopPropagation();
                  }
                }}
                autoFocus
                placeholder="输入英文单词或中文释义，回车查词…"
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
      {/* Global Double-Click / Selection Quick Word Lookup Popover */}
      <SelectionLookupPopover />

      {/* Global ? Keyboard Shortcut Cheatsheet */}
      <ShortcutCheatsheetModal
        open={shortcutModalOpen}
        onClose={() => setShortcutModalOpen(false)}
      />
    </AppContext.Provider>
  );
}
