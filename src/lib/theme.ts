export type AppTheme = "light" | "warm" | "dark";

const THEME_STORAGE_KEY = "haohao_app_theme_v1";

export function getThemePref(): AppTheme {
  if (typeof window === "undefined") return "light";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "warm" || saved === "light") return saved;
  } catch {}
  return "light";
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function setThemePref(theme: AppTheme): AppTheme {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }
  applyThemeToDocument(theme);
  return theme;
}
