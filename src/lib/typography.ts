export type EnFontId =
  | "newsreader"
  | "source-serif"
  | "lora"
  | "georgia"
  | "system-sans";

export type ZhFontId =
  | "system-cn"
  | "noto-sans-sc"
  | "noto-serif-sc"
  | "lxgw-wenkai";

export interface TypographyPrefs {
  enFont: EnFontId;
  zhFont: ZhFontId;
}

export interface FontOption<T extends string> {
  id: T;
  label: string;
  tag: string;
  sample: string;
  cssFamily: string;
  stylesheetHref?: string;
}

export const EN_FONT_OPTIONS: FontOption<EnFontId>[] = [
  {
    id: "newsreader",
    label: "Newsreader",
    tag: "Claude 书卷衬线",
    sample: "alcohol · etymology",
    cssFamily: '"Newsreader", Georgia, "Times New Roman"',
  },
  {
    id: "source-serif",
    label: "Source Serif 4",
    tag: "出版级人文衬线",
    sample: "algorithm · cosmos",
    cssFamily: '"Source Serif 4", Georgia, "Times New Roman"',
  },
  {
    id: "lora",
    label: "Lora",
    tag: "温暖杂志衬线",
    sample: "serendipity · atlas",
    cssFamily: '"Lora", Georgia, "Times New Roman"',
  },
  {
    id: "georgia",
    label: "Georgia",
    tag: "经典系统衬线",
    sample: "quarantine · salary",
    cssFamily: 'Georgia, "Times New Roman"',
  },
  {
    id: "system-sans",
    label: "现代无衬线",
    tag: "清爽极简",
    sample: "spontaneous · probe",
    cssFamily: '"Helvetica Neue", "Segoe UI", Arial',
  },
];

export const ZH_FONT_OPTIONS: FontOption<ZhFontId>[] = [
  {
    id: "system-cn",
    label: "系统默认",
    tag: "苹方 / 微软雅黑",
    sample: "清晰利落，零等待秒开",
    cssFamily:
      '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
  {
    id: "noto-sans-sc",
    label: "思源黑体",
    tag: "柔和现代黑体",
    sample: "圆润舒展，久读不累眼",
    cssFamily:
      '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    stylesheetHref:
      "https://fonts.loli.net/css2?family=Noto+Sans+SC:wght@400;500;600;700&display=swap",
  },
  {
    id: "noto-serif-sc",
    label: "思源宋体",
    tag: "书卷人文宋体",
    sample: "古籍典故感，契合词源阅读",
    cssFamily:
      '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif',
    stylesheetHref:
      "https://fonts.loli.net/css2?family=Noto+Serif+SC:wght@400;600;700&display=swap",
  },
  {
    id: "lxgw-wenkai",
    label: "霞鹜文楷",
    tag: "清雅楷书手写",
    sample: "温润纸墨感，如读精装书摘",
    cssFamily:
      '"LXGW WenKai", "Kaiti SC", "STKaiti", "KaiTi", serif',
    stylesheetHref: "https://fontsapi.zeoseven.com/292/main/result.css",
  },
];

const STORAGE_KEY = "haohao_typography_prefs_v1";

export const DEFAULT_TYPOGRAPHY_PREFS: TypographyPrefs = {
  enFont: "newsreader",
  zhFont: "system-cn",
};

const VALID_EN = new Set<string>(EN_FONT_OPTIONS.map((o) => o.id));
const VALID_ZH = new Set<string>(ZH_FONT_OPTIONS.map((o) => o.id));

export function normalizeEnFont(v?: string | null): EnFontId {
  return v && VALID_EN.has(v) ? (v as EnFontId) : DEFAULT_TYPOGRAPHY_PREFS.enFont;
}

export function normalizeZhFont(v?: string | null): ZhFontId {
  return v && VALID_ZH.has(v) ? (v as ZhFontId) : DEFAULT_TYPOGRAPHY_PREFS.zhFont;
}

export function getTypographyPrefs(): TypographyPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_TYPOGRAPHY_PREFS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TYPOGRAPHY_PREFS };
    const parsed = JSON.parse(raw);
    return {
      enFont: normalizeEnFont(parsed?.enFont),
      zhFont: normalizeZhFont(parsed?.zhFont),
    };
  } catch {
    return { ...DEFAULT_TYPOGRAPHY_PREFS };
  }
}

export function setTypographyPrefsLocal(
  patch: Partial<{ enFont?: string; zhFont?: string }>
): TypographyPrefs {
  const curr = getTypographyPrefs();
  const next: TypographyPrefs = {
    enFont: patch.enFont !== undefined ? normalizeEnFont(patch.enFont) : curr.enFont,
    zhFont: patch.zhFont !== undefined ? normalizeZhFont(patch.zhFont) : curr.zhFont,
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function ensureZhFontLoaded(zhFont: ZhFontId): void {
  if (typeof document === "undefined") return;
  const opt = ZH_FONT_OPTIONS.find((o) => o.id === zhFont);
  if (!opt?.stylesheetHref) return;
  const linkId = `haohao-zh-font-${opt.id}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement("link");
  link.id = linkId;
  link.rel = "stylesheet";
  link.href = opt.stylesheetHref;
  document.head.appendChild(link);
}

export function getEnFontFamily(enFont: EnFontId): string {
  return (
    EN_FONT_OPTIONS.find((o) => o.id === enFont)?.cssFamily ||
    EN_FONT_OPTIONS[0].cssFamily
  );
}

export function getZhFontFamily(zhFont: ZhFontId): string {
  return (
    ZH_FONT_OPTIONS.find((o) => o.id === zhFont)?.cssFamily ||
    ZH_FONT_OPTIONS[0].cssFamily
  );
}

export function applyTypographyToDocument(prefs: TypographyPrefs): void {
  if (typeof document === "undefined") return;
  ensureZhFontLoaded(prefs.zhFont);
  const enFamily = getEnFontFamily(prefs.enFont);
  const zhFamily = getZhFontFamily(prefs.zhFont);
  const root = document.documentElement;
  root.style.setProperty("--font-en-editorial", enFamily);
  root.style.setProperty("--font-zh-ui", zhFamily);
  root.style.setProperty("--font-app-combined", `${enFamily}, ${zhFamily}`);
  root.dataset.enFont = prefs.enFont;
  root.dataset.zhFont = prefs.zhFont;
}
