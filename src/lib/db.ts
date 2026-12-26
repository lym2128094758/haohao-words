import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest } from "next/server";
import { SEED_WORDS, VOCABULARY_BOOKS, VOCABULARY_GROUPS, WordItem } from "./seed-words";

export interface UserRecord {
  id: number;
  phone: string | null;
  email: string | null;
  status: "active" | "inactive" | "banned" | "suspended";
  role: "user" | "admin";
  avatar_url: string;
  created_at: string;
}

export interface PaymentRecord {
  out_trade_no: string;
  user_id: number;
  plan_code: string;
  payment_type: "wxpay";
  amount_fen: number;
  status: "pending" | "paid" | "failed" | "closed" | "refunded";
  qr_code: string;
  pay_url: string;
  h5_url: string;
  created_at: string;
  paid_at: string | null;
}

export interface RedeemBatch {
  id: string;
  plan_code: string;
  quantity: number;
  created_at: string;
  voided: boolean;
}

export interface RedeemCodeRecord {
  code: string;
  batch_id: string;
  plan_code: string;
  status: "unused" | "used" | "voided";
  used_by: number | null;
  used_at: string | null;
}

export interface PersonalVocabWord {
  id: string;
  vocab_id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  status: "unlearned" | "learning" | "mastered";
  wrong_count: number;
  created_at: string;
}

export interface PersonalVocab {
  id: string;
  user_id: number;
  name: string;
  description: string;
  sort_order: number;
  created_at: string;
}

export interface WrongWordRecord {
  id: string;
  user_id: number;
  word_id: number;
  vocabulary_id: string;
  word: string;
  phonetic: string;
  meaning: string;
  practice_type: string;
  wrong_count: number;
  last_wrong_at: string;
  recent_typos?: string[];
}

export interface WrongSentenceRecord {
  id: string;
  user_id: number;
  sentence: string;
  translation: string;
  word: string;
  phonetic: string;
  meaning: string;
  reasons: string[];
  source_mode: string;
  wrong_count: number;
  last_wrong_at: string;
}

export type RecallMode = "en2zh" | "zh2en" | "audio" | "cloze";
export type FsrsRatingName = "Again" | "Hard" | "Good" | "Easy";

export interface SerializedFsrsCard {
  due: string;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string | null;
}

export interface FsrsCardStateRecord {
  key: string;
  user_id: number;
  card_id: string;
  word_id: number | null;
  personal_word_id: string | null;
  word: string;
  vocabulary_id: string;
  mode: RecallMode;
  card: SerializedFsrsCard;
  algorithm_version: string;
  updated_at: string;
}

export interface FsrsReviewLogRecord {
  id: string;
  review_event_id: string;
  user_id: number;
  card_id: string;
  word_id: number | null;
  personal_word_id?: string | null;
  word: string;
  vocabulary_id: string;
  mode: RecallMode;
  rating: FsrsRatingName;
  hint_level: number;
  response_ms: number;
  reviewed_at: string;
  previous_state: SerializedFsrsCard | null;
  next_state: SerializedFsrsCard;
  previous_word_status?: "unlearned" | "learning" | "mastered";
  due_at: string;
  undone_at: string | null;
}

export interface FsrsUserSettings {
  request_retention: number;
  daily_new_limit: number;
  daily_review_limit: number;
  rating_mode: "simple" | "pro";
  card_theme: "glass" | "dark";
  enable_haptics: boolean;
  auto_play_audio: boolean;
}

export interface AiBatchStoryRecord {
  id: string;
  user_id: number;
  title: string;
  genre: string;
  genre_label: string;
  words: { word: string; phonetic?: string; meaning: string; word_id?: number | null }[];
  content: string;
  source_type: string;
  created_at: string;
}

export interface EtymologyBookmarkRecord {
  word: string;
  phonetic?: string;
  meaning: string;
  hook: string;
  word_id?: number | null;
  added_at: string;
}

export interface PracticeSession {
  id: string;
  user_id: number;
  vocabulary_id: string;
  practice_type: string;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  duration_seconds: number;
  started_at: string;
  completed_at: string | null;
  chapter_index?: number | null;
  chapter_size?: number | null;
  batch_key?: string | null;
}

export interface ChapterProgressRecord {
  vocabulary_id: string;
  chapter_index: number;
  chapter_size: number;
  completed_ids: number[];
  correct_ids: number[];
  wrong_ids: number[];
  last_batch_key: string;
  last_accuracy: number;
  completed_rounds: number;
  updated_at: string;
}

export interface ErrorPracticeDraftRecord {
  id: string;
  user_id: number;
  words: {
    id: number;
    word: string;
    phonetic?: string;
    meaning: string;
    vocabulary_id?: string;
    wrong_count?: number;
  }[];
  current_index: number;
  progress_num: number;
  mode: string;
  status: "active" | "completed" | "abandoned";
  updated_at: string;
}

export interface DbSchema {
  nextUserId: number;
  trialDays: number;
  users: UserRecord[];
  sessions: Record<string, number>; // token -> userId
  otps: Record<
    string,
    { code: string; expiresAt: number; sentAt?: number; attempts?: number; channel: "phone" | "email" }
  >;
  plans?: any[];
  grants?: any[];
  payments?: any[];
  batches?: any[];
  codes?: any[];
  wordStatuses: Record<string, Record<number, "unlearned" | "learning" | "mastered">>; // userId -> wordId -> status
  newWords: Record<string, number[]>; // userId -> wordIds
  wrongWords: WrongWordRecord[];
  wrongSentences?: WrongSentenceRecord[];
  personalVocabs: PersonalVocab[];
  personalWords: PersonalVocabWord[];
  practiceSessions: PracticeSession[];
  pageViews: { id: string; account?: number; feature?: string; metric?: string; source?: string; book?: string; ts: string }[];
  studySegments: { segment_id: string; session_id: string; user_id: number; started_at: string; ended_at: string }[];
  studyEvents?: { event_id: string; user_id: number; word_id: number; activity_type: string; ts: string }[];
  devices: { device_id: string; user_id: number; device_type: string; occurred_at: number }[];
  clientErrors: { ts: string; payload: unknown }[];
  vocabPreferences?: Record<string, {
    sort?: string;
    layout?: string;
    pageSize?: number;
    hideMeaning?: boolean;
    gridCols?: string;
    showLeftSidebar?: boolean;
    showRightPanel?: boolean;
  }>;
  practicePreferences?: Record<string, {
    accent?: "en-US" | "en-GB";
    rate?: number;
    autoPlayOnClick?: boolean;
    autoPlayInPractice?: boolean;
    defaultCount?: number;
    enFont?: string;
    zhFont?: string;
    playSpeed?: number;
    playInterval?: number;
    repetitions?: number;
    ignoreCase?: boolean;
    autoSubmit?: boolean;
    continuousMode?: boolean;
    ieltsNumberMode?: boolean;
    acceptUkUs?: boolean;
    soundEffects?: boolean;
    chapterSize?: number;
    lastCollectVocabId?: string;
  }>;
  chapterProgress?: Record<string, Record<string, ChapterProgressRecord>>;
  errorPracticeDrafts?: Record<string, ErrorPracticeDraftRecord>;
  aiConfig?: {
    baseUrl: string;
    apiKey: string;
    model: string;
  };
  aiCache?: Record<string, { content: string; generated_at: string; source_type: string }>;
  aiStories?: AiBatchStoryRecord[];
  etymologyBookmarks?: Record<string, EtymologyBookmarkRecord[]>;
  fsrsCardStates?: Record<string, FsrsCardStateRecord>;
  fsrsReviewLogs?: FsrsReviewLogRecord[];
  fsrsSettings?: Record<string, FsrsUserSettings>;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const BASE32_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRedeemCode(): string {
  const bytes = crypto.randomBytes(18);
  let out = "";
  for (let i = 0; i < 18; i++) {
    out += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  }
  return out;
}

export function generateAvatarSeed(): string {
  return `na1.${crypto.randomBytes(16).toString("hex")}`;
}

function createInitialDb(): DbSchema {
  const now = new Date().toISOString();
  const demoBatchId = "batch_demo_001";
  return {
    nextUserId: 2,
    trialDays: 7,
    users: [
      {
        id: 1,
        phone: "13800138000",
        email: "demo@haohaowords.local",
        status: "active",
        role: "admin",
        avatar_url: generateAvatarSeed(),
        created_at: now,
      },
    ],
    sessions: {},
    otps: {},
    plans: [
      { code: "year_1", kind: "fixed", duration_months: 12, price_fen: 9900, link: null },
      { code: "year_3", kind: "fixed", duration_months: 36, price_fen: 19800, link: null },
      { code: "year_5", kind: "fixed", duration_months: 60, price_fen: 29700, link: null },
      { code: "lifetime", kind: "lifetime", duration_months: null, price_fen: 32900, link: null },
    ],
    grants: [
      {
        id: "grant_demo_trial_1",
        user_id: 1,
        plan_code: "trial_7d",
        kind: "fixed",
        duration_months: null,
        source: "trial",
        granted_at: now,
        ends_at: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
        revoked: false,
        acknowledged: true,
      },
      {
        id: "grant_demo_reward_1",
        user_id: 1,
        plan_code: "reward_3m",
        kind: "fixed",
        duration_months: 3,
        source: "activity",
        granted_at: now,
        ends_at: new Date(Date.now() + 97 * 86400 * 1000).toISOString(),
        revoked: false,
        acknowledged: false,
      },
    ],
    payments: [],
    batches: [
      {
        id: demoBatchId,
        plan_code: "year_1",
        quantity: 3,
        created_at: now,
        voided: false,
      },
    ],
    codes: [
      { code: "HHW2626YEARAAAA222", batch_id: demoBatchId, plan_code: "year_1", status: "unused", used_by: null, used_at: null },
      { code: "HHW2626YEARBBBB333", batch_id: demoBatchId, plan_code: "year_3", status: "unused", used_by: null, used_at: null },
      { code: "HHW2626PERMCCCC999", batch_id: demoBatchId, plan_code: "lifetime", status: "unused", used_by: null, used_at: null },
    ],
    wordStatuses: {
      "1": {
        1: "learning",
        2: "mastered",
        3: "learning",
        5: "learning",
        6: "mastered",
      },
    },
    newWords: {
      "1": [1, 3, 7],
    },
    wrongWords: [
      {
        id: "ww_demo_1",
        user_id: 1,
        word_id: 1,
        vocabulary_id: "cet4-core",
        word: "abandon",
        phonetic: "/əˈbændən/",
        meaning: "放弃；遗弃；中止",
        practice_type: "dictation",
        wrong_count: 2,
        last_wrong_at: now,
      },
      {
        id: "ww_demo_2",
        user_id: 1,
        word_id: 5,
        vocabulary_id: "cet4-core",
        word: "concentrate",
        phonetic: "/ˈkɒnsəntreɪt/",
        meaning: "集中注意力；专心；浓缩",
        practice_type: "dictation",
        wrong_count: 1,
        last_wrong_at: now,
      },
    ],
    personalVocabs: [
      {
        id: "pv_demo_1",
        user_id: 1,
        name: "阅读高频生词",
        description: "日常精读英文文章时摘录的表达",
        sort_order: 0,
        created_at: now,
      },
    ],
    personalWords: [
      {
        id: "pw_demo_1",
        vocab_id: "pv_demo_1",
        word: "serendipity",
        phonetic: "/ˌserənˈdɪpəti/",
        meaning: "意外发现珍奇事物的运气；机缘巧合",
        example: "Meeting my mentor on that train was pure serendipity.",
        status: "learning",
        wrong_count: 0,
        created_at: now,
      },
      {
        id: "pw_demo_2",
        vocab_id: "pv_demo_1",
        word: "ephemeral",
        phonetic: "/ɪˈfemərəl/",
        meaning: "短暂的；转瞬即逝的",
        example: "Cherry blossoms are celebrated precisely because they are ephemeral.",
        status: "unlearned",
        wrong_count: 0,
        created_at: now,
      },
    ],
    practiceSessions: [],
    pageViews: [],
    studySegments: [],
    devices: [],
    clientErrors: [],
  };
}

export function resolveAiConfig(db: DbSchema): {
  baseUrl: string;
  apiKey: string;
  model: string;
  source: "db" | "env" | "none";
} {
  const dbCfg = db.aiConfig;
  if (dbCfg?.baseUrl && dbCfg?.apiKey && dbCfg?.model) {
    return {
      baseUrl: dbCfg.baseUrl.trim().replace(/\/+$/, ""),
      apiKey: dbCfg.apiKey.trim(),
      model: dbCfg.model.trim(),
      source: "db",
    };
  }
  const envUrl = (process.env.AI_BASE_URL || "").trim().replace(/\/+$/, "");
  const envKey = (process.env.AI_API_KEY || "").trim();
  const envModel = (process.env.AI_MODEL || "").trim();
  if (envUrl && envKey && envModel) {
    return {
      baseUrl: envUrl,
      apiKey: envKey,
      model: envModel,
      source: "env",
    };
  }
  return {
    baseUrl: dbCfg?.baseUrl || envUrl || "",
    apiKey: dbCfg?.apiKey || envKey || "",
    model: dbCfg?.model || envModel || "deepseek-chat",
    source: "none",
  };
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (clean.endsWith("/chat/completions")) return clean;
  try {
    const parsed = new URL(clean);
    if (!parsed.pathname || parsed.pathname === "/") {
      return `${clean}/v1/chat/completions`;
    }
  } catch {}
  return `${clean}/chat/completions`;
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoDbCache: { data: DbSchema; mtimeMs: number } | undefined;
  // eslint-disable-next-line no-var
  var __haohaoLastBackupDay: string | undefined;
  // eslint-disable-next-line no-var
  var __haohaoSqliteHandle: any | undefined;
  // eslint-disable-next-line no-var
  var __haohaoSqliteKeyMap: Map<string, string> | undefined;
  // eslint-disable-next-line no-var
  var __haohaoStorageEngine: "sqlite-wal" | "json-file" | undefined;
}

const SQLITE_PATH = path.join(DATA_DIR, "haohao.sqlite");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
const MAX_DAILY_BACKUPS = 7;

function maybeCreateDailySnapshot(serialized: string): void {
  const day = new Date().toISOString().slice(0, 10);
  if (globalThis.__haohaoLastBackupDay === day) return;
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
    const target = path.join(BACKUP_DIR, `db-${day}.json`);
    if (!fs.existsSync(target)) {
      fs.writeFileSync(target, serialized, "utf8");
    }
    globalThis.__haohaoLastBackupDay = day;

    // Prune snapshots older than latest 7 days
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => /^db-\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort();
    if (files.length > MAX_DAILY_BACKUPS) {
      for (const old of files.slice(0, files.length - MAX_DAILY_BACKUPS)) {
        try {
          fs.unlinkSync(path.join(BACKUP_DIR, old));
        } catch {}
      }
    }
  } catch {}
}

function getSqliteDb(): any | null {
  if (globalThis.__haohaoSqliteHandle) return globalThis.__haohaoSqliteHandle;
  try {
    const getBuiltin = (process as unknown as { getBuiltinModule?: (id: string) => any })
      .getBuiltinModule;
    const sqliteMod = getBuiltin ? getBuiltin("node:sqlite") : null;
    if (!sqliteMod?.DatabaseSync) return null;

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const conn = new sqliteMod.DatabaseSync(SQLITE_PATH);
    conn.exec("PRAGMA journal_mode = WAL;");
    conn.exec("PRAGMA synchronous = NORMAL;");
    conn.exec("PRAGMA busy_timeout = 5000;");
    conn.exec(
      "CREATE TABLE IF NOT EXISTS kv_collections (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);"
    );
    globalThis.__haohaoSqliteHandle = conn;
    globalThis.__haohaoStorageEngine = "sqlite-wal";
    return conn;
  } catch (err) {
    console.warn("SQLite WAL init unavailable, falling back to atomic JSON:", err);
    globalThis.__haohaoStorageEngine = "json-file";
    return null;
  }
}

function persistAllCollectionsToSqlite(conn: any, dbObj: DbSchema): Map<string, string> {
  const now = new Date().toISOString();
  const keyMap = new Map<string, string>();
  const upsert = conn.prepare(
    "INSERT OR REPLACE INTO kv_collections (key, value, updated_at) VALUES (?, ?, ?)"
  );
  conn.exec("BEGIN IMMEDIATE;");
  try {
    for (const [k, v] of Object.entries(dbObj)) {
      if (v === undefined) continue;
      const serializedVal = JSON.stringify(v);
      upsert.run(k, serializedVal, now);
      keyMap.set(k, serializedVal);
    }
    conn.exec("COMMIT;");
  } catch (err) {
    try {
      conn.exec("ROLLBACK;");
    } catch {}
    throw err;
  }
  return keyMap;
}

export function getStorageEngineStatus(): {
  engine: "sqlite-wal" | "json-file";
  walMode: boolean;
  collectionCount: number;
} {
  const conn = getSqliteDb();
  if (conn) {
    try {
      const row = conn.prepare("SELECT COUNT(*) AS cnt FROM kv_collections").get() as {
        cnt?: number;
      };
      const jm = conn.prepare("PRAGMA journal_mode").get() as { journal_mode?: string };
      return {
        engine: "sqlite-wal",
        walMode: String(jm?.journal_mode || "").toLowerCase() === "wal",
        collectionCount: Number(row?.cnt || 0),
      };
    } catch {}
  }
  return {
    engine: "json-file",
    walMode: false,
    collectionCount: 0,
  };
}

export function readDb(): DbSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Primary Engine: SQLite WAL (concurrent-safe ACID + dirty-key incremental writes)
  const conn = getSqliteDb();
  if (conn) {
    if (globalThis.__haohaoDbCache?.data) {
      return globalThis.__haohaoDbCache.data;
    }
    try {
      const rows = conn.prepare("SELECT key, value FROM kv_collections").all() as {
        key: string;
        value: string;
      }[];

      if (rows.length > 0) {
        const reconstructed: Record<string, unknown> = {};
        const keyMap = new Map<string, string>();
        for (const r of rows) {
          reconstructed[r.key] = JSON.parse(r.value);
          keyMap.set(r.key, r.value);
        }
        const merged = { ...createInitialDb(), ...reconstructed } as DbSchema;
        globalThis.__haohaoSqliteKeyMap = keyMap;
        globalThis.__haohaoDbCache = { data: merged, mtimeMs: Date.now() };
        return merged;
      }

      // First-time lossless migration from existing data/db.json -> data/haohao.sqlite
      let seedObj: DbSchema;
      if (fs.existsSync(DB_PATH)) {
        try {
          seedObj = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as DbSchema;
        } catch {
          seedObj = createInitialDb();
        }
      } else {
        seedObj = createInitialDb();
      }
      globalThis.__haohaoSqliteKeyMap = persistAllCollectionsToSqlite(conn, seedObj);
      globalThis.__haohaoDbCache = { data: seedObj, mtimeMs: Date.now() };
      return seedObj;
    } catch (err) {
      console.error("SQLite read error, falling back to JSON:", err);
    }
  }

  // Fallback Engine: Atomic JSON file with mtime cache
  globalThis.__haohaoStorageEngine = "json-file";
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    const serialized = JSON.stringify(initial, null, 2);
    fs.writeFileSync(DB_PATH, serialized, "utf8");
    const mtimeMs = fs.statSync(DB_PATH).mtimeMs;
    globalThis.__haohaoDbCache = { data: initial, mtimeMs };
    return initial;
  }
  try {
    const mtimeMs = fs.statSync(DB_PATH).mtimeMs;
    if (globalThis.__haohaoDbCache && globalThis.__haohaoDbCache.mtimeMs === mtimeMs) {
      return globalThis.__haohaoDbCache.data;
    }
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as DbSchema;
    globalThis.__haohaoDbCache = { data: parsed, mtimeMs };
    return parsed;
  } catch {
    if (globalThis.__haohaoDbCache?.data) {
      return globalThis.__haohaoDbCache.data;
    }
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

export function writeDb(db: DbSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Primary Engine: SQLite WAL dirty-key incremental ACID transaction
  const conn = getSqliteDb();
  if (conn) {
    try {
      const prevMap = globalThis.__haohaoSqliteKeyMap || new Map<string, string>();
      const dirtyEntries: [string, string][] = [];
      for (const [k, v] of Object.entries(db)) {
        if (v === undefined) continue;
        const nextStr = JSON.stringify(v);
        if (prevMap.get(k) !== nextStr) {
          dirtyEntries.push([k, nextStr]);
        }
      }

      if (dirtyEntries.length > 0) {
        const now = new Date().toISOString();
        const upsert = conn.prepare(
          "INSERT OR REPLACE INTO kv_collections (key, value, updated_at) VALUES (?, ?, ?)"
        );
        conn.exec("BEGIN IMMEDIATE;");
        try {
          for (const [k, valStr] of dirtyEntries) {
            upsert.run(k, valStr, now);
            prevMap.set(k, valStr);
          }
          conn.exec("COMMIT;");
        } catch (err) {
          try {
            conn.exec("ROLLBACK;");
          } catch {}
          throw err;
        }
      }

      globalThis.__haohaoSqliteKeyMap = prevMap;
      globalThis.__haohaoDbCache = { data: db, mtimeMs: Date.now() };
      // Daily JSON snapshot runs at most once per calendar day
      if (globalThis.__haohaoLastBackupDay !== new Date().toISOString().slice(0, 10)) {
        maybeCreateDailySnapshot(JSON.stringify(db, null, 2));
      }
      return;
    } catch (err) {
      console.error("SQLite write error, falling back to atomic JSON:", err);
    }
  }

  const serialized = JSON.stringify(db, null, 2);
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.${crypto.randomBytes(3).toString("hex")}.tmp`;
  try {
    fs.writeFileSync(tmpPath, serialized, "utf8");
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    fs.writeFileSync(DB_PATH, serialized, "utf8");
  }
  try {
    const mtimeMs = fs.statSync(DB_PATH).mtimeMs;
    globalThis.__haohaoDbCache = { data: db, mtimeMs };
  } catch {}
  maybeCreateDailySnapshot(serialized);
}

export function extractToken(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (auth && auth.startsWith("Bearer ")) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  const cookieToken = req.cookies.get("auth_token")?.value;
  return cookieToken || null;
}

export function getAuthUser(req: NextRequest, db: DbSchema): UserRecord | null {
  const token = extractToken(req);
  if (!token) return null;
  const userId = db.sessions[token];
  if (!userId) return null;
  return db.users.find((u) => u.id === userId) || null;
}

export function getAllPublicWords(): WordItem[] {
  return SEED_WORDS;
}

export function getPublicBooks() {
  return VOCABULARY_BOOKS;
}

export function getPublicGroups() {
  return VOCABULARY_GROUPS;
}
