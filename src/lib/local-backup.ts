// Client-side export & restore for all local learning data & preferences
// Intentionally excludes any session/auth keys for privacy & security.

const BACKUP_SCHEMA_VERSION = 1;

const EXACT_KEYS = [
  "haohao_guest_wrong_sentences_v1",
  "haohao_custom_sentence_history_v1",
  "haohao_exam_countdown_plan_v1",
  "haohao_daily_goal_prefs_v1",
  "haohao_daily_progress_v1",
  "haohao_local_active_days_v1",
  "haohao_local_stubborn_words_v1",
  "haohao_ielts_ai_reports_v1",
  "haohao_etymology_cache_v1",
  "haohao_speech_prefs",
  "haohao_typography_prefs",
  "haohao_app_theme_v1",
  "haohao_dictation_config_v1",
  "haohao_search_history",
  "haohao_last_vocab_id",
];

const ALLOWED_PREFIXES = ["haohao_ielts_essay_"];

export interface LocalBackupBundle {
  app: "haohao-words";
  version: number;
  exportedAt: string;
  entries: Record<string, string>;
}

function isAllowedKey(key: string): boolean {
  if (EXACT_KEYS.includes(key)) return true;
  return ALLOWED_PREFIXES.some((p) => key.startsWith(p));
}

export function buildLocalBackupBundle(): LocalBackupBundle {
  const entries: Record<string, string> = {};
  if (typeof window !== "undefined") {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !isAllowedKey(k)) continue;
      const v = localStorage.getItem(k);
      if (v !== null) entries[k] = v;
    }
  }
  return {
    app: "haohao-words",
    version: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    entries,
  };
}

export function downloadLocalBackupJson(): { count: number; filename: string } {
  const bundle = buildLocalBackupBundle();
  const count = Object.keys(bundle.entries).length;
  const date = new Date().toISOString().slice(0, 10);
  const filename = `haohao-words-backup-${date}.json`;

  if (typeof window !== "undefined") {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { count, filename };
}

export function restoreLocalBackupJson(rawText: string): {
  restoredCount: number;
  exportedAt?: string;
} {
  if (typeof window === "undefined") {
    throw new Error("仅支持在浏览器环境恢复备份");
  }
  if (rawText.length > 5 * 1024 * 1024) {
    throw new Error("备份文件超过 5 MB 限制");
  }
  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("文件不是有效的 JSON 备份");
  }
  if (
    !parsed ||
    parsed.app !== "haohao-words" ||
    typeof parsed.entries !== "object" ||
    Array.isArray(parsed.entries)
  ) {
    throw new Error("无法识别的备份格式（仅支持好好记单词导出的 JSON 备份）");
  }

  let restoredCount = 0;
  for (const [k, v] of Object.entries(parsed.entries)) {
    if (!isAllowedKey(k) || typeof v !== "string") continue;
    try {
      localStorage.setItem(k, v);
      restoredCount += 1;
    } catch {}
  }

  return {
    restoredCount,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : undefined,
  };
}
