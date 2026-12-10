import crypto from "crypto";
import {
  Card,
  FSRSVersion,
  Grade,
  Rating,
  State,
  createEmptyCard,
  fsrs,
  generatorParameters,
} from "ts-fsrs";
import type {
  DbSchema,
  FsrsCardStateRecord,
  FsrsRatingName,
  FsrsReviewLogRecord,
  FsrsUserSettings,
  RecallMode,
  SerializedFsrsCard,
} from "./db";
import { getBookWords, getVocabularyBooks, getWordById } from "./vocab-store";

export const FSRS_ALGORITHM_VERSION = `ts-fsrs@${FSRSVersion}`;

export const VALID_RECALL_MODES: RecallMode[] = ["en2zh", "zh2en", "audio", "cloze"];
export const VALID_RATINGS: FsrsRatingName[] = ["Again", "Hard", "Good", "Easy"];

export const DEFAULT_FSRS_SETTINGS: FsrsUserSettings = {
  request_retention: 0.9,
  daily_new_limit: 20,
  daily_review_limit: 120,
  rating_mode: "simple",
  card_theme: "glass",
  enable_haptics: true,
  auto_play_audio: false,
};

export interface FlashcardHintItem {
  level: number;
  title: string;
  content: string;
}

export interface FlashcardIntervalPreview {
  due_at: string;
  scheduled_days: number;
  label: string;
}

export interface FlashcardQueueItem {
  card_id: string;
  source_kind: "public" | "personal";
  word_id: number | null;
  personal_word_id: string | null;
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  example_cn: string;
  mnemonic: string;
  vocabulary_id: string;
  vocabulary_name: string;
  mode: RecallMode;
  queue_bucket: "relearning" | "due" | "new" | "review_extra";
  is_new: boolean;
  is_due: boolean;
  word_status: "unlearned" | "learning" | "mastered";
  in_new_words: boolean;
  cloze_sentence: string | null;
  hints: FlashcardHintItem[];
  fsrs_state: SerializedFsrsCard | null;
  fsrs_state_label: string;
  retrievability: number | null;
  intervals: Record<FsrsRatingName, FlashcardIntervalPreview>;
}

export function clampRetention(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_FSRS_SETTINGS.request_retention;
  return Math.round(Math.min(0.97, Math.max(0.75, n)) * 100) / 100;
}

export function normalizeUserFsrsSettings(raw?: Partial<FsrsUserSettings> | null): FsrsUserSettings {
  const dailyNew = Number(raw?.daily_new_limit);
  const dailyReview = Number(raw?.daily_review_limit);
  return {
    request_retention: clampRetention(raw?.request_retention),
    daily_new_limit: Number.isFinite(dailyNew)
      ? Math.min(200, Math.max(5, Math.round(dailyNew)))
      : DEFAULT_FSRS_SETTINGS.daily_new_limit,
    daily_review_limit: Number.isFinite(dailyReview)
      ? Math.min(500, Math.max(10, Math.round(dailyReview)))
      : DEFAULT_FSRS_SETTINGS.daily_review_limit,
    rating_mode: raw?.rating_mode === "pro" ? "pro" : "simple",
    card_theme: raw?.card_theme === "dark" ? "dark" : "glass",
    enable_haptics:
      typeof raw?.enable_haptics === "boolean"
        ? raw.enable_haptics
        : DEFAULT_FSRS_SETTINGS.enable_haptics,
    auto_play_audio:
      typeof raw?.auto_play_audio === "boolean"
        ? raw.auto_play_audio
        : DEFAULT_FSRS_SETTINGS.auto_play_audio,
  };
}

export function getUserFsrsSettings(db: DbSchema, userId: number): FsrsUserSettings {
  return normalizeUserFsrsSettings(db.fsrsSettings?.[String(userId)]);
}

export function makeFsrsStateKey(userId: number, cardId: string, mode: RecallMode): string {
  return `${userId}::${cardId}::${mode}`;
}

export function ratingNameToEnum(rating: FsrsRatingName): Grade {
  switch (rating) {
    case "Again":
      return Rating.Again;
    case "Hard":
      return Rating.Hard;
    case "Good":
      return Rating.Good;
    case "Easy":
      return Rating.Easy;
  }
}

export function stateEnumToLabel(state?: number | null): string {
  switch (state) {
    case State.Learning:
      return "学习中";
    case State.Review:
      return "巩固复习";
    case State.Relearning:
      return "遗忘重学";
    case State.New:
    default:
      return "新卡片";
  }
}

export function deserializeFsrsCard(
  raw: SerializedFsrsCard | null | undefined,
  now: Date = new Date()
): Card {
  if (!raw) {
    return createEmptyCard(now);
  }
  const card: Card = {
    due: new Date(raw.due),
    stability: Number(raw.stability) || 0,
    difficulty: Number(raw.difficulty) || 0,
    scheduled_days: Number(raw.scheduled_days) || 0,
    learning_steps: Number(raw.learning_steps) || 0,
    reps: Number(raw.reps) || 0,
    lapses: Number(raw.lapses) || 0,
    state: (Number(raw.state) || State.New) as State,
  };
  if (raw.last_review) {
    card.last_review = new Date(raw.last_review);
  }
  return card;
}

export function serializeFsrsCard(card: Card): SerializedFsrsCard {
  return {
    due: card.due instanceof Date ? card.due.toISOString() : new Date(card.due).toISOString(),
    stability: Number(Number(card.stability || 0).toFixed(6)),
    difficulty: Number(Number(card.difficulty || 0).toFixed(6)),
    scheduled_days: Number(card.scheduled_days || 0),
    learning_steps: Number(card.learning_steps || 0),
    reps: Number(card.reps || 0),
    lapses: Number(card.lapses || 0),
    state: Number(card.state || 0),
    last_review: card.last_review
      ? card.last_review instanceof Date
        ? card.last_review.toISOString()
        : new Date(card.last_review).toISOString()
      : null,
  };
}

export function createFsrsScheduler(requestRetention: number = DEFAULT_FSRS_SETTINGS.request_retention) {
  const params = generatorParameters({
    request_retention: clampRetention(requestRetention),
    enable_fuzz: false,
    enable_short_term: true,
  });
  return fsrs(params);
}

export function formatIntervalLabel(now: Date, due: Date): string {
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "<1分钟";
  if (mins < 60) return `${mins}分钟`;
  const hours = Math.round(diffMs / 3600000);
  if (hours < 24) return `${hours}小时`;
  const days = Math.round(diffMs / 86400000);
  if (days < 30) return `${days}天`;
  if (days < 365) {
    const months = Number((days / 30).toFixed(1));
    return `${months}个月`;
  }
  const years = Number((days / 365).toFixed(1));
  return `${years}年`;
}

export function previewCardIntervals(
  prev: SerializedFsrsCard | null | undefined,
  now: Date = new Date(),
  requestRetention: number = DEFAULT_FSRS_SETTINGS.request_retention
): Record<FsrsRatingName, FlashcardIntervalPreview> {
  const scheduler = createFsrsScheduler(requestRetention);
  const card = deserializeFsrsCard(prev, now);
  const record = scheduler.repeat(card, now);

  const buildOne = (grade: Grade): FlashcardIntervalPreview => {
    const item = record[grade];
    return {
      due_at: item.card.due.toISOString(),
      scheduled_days: item.card.scheduled_days,
      label: formatIntervalLabel(now, item.card.due),
    };
  };

  return {
    Again: buildOne(Rating.Again),
    Hard: buildOne(Rating.Hard),
    Good: buildOne(Rating.Good),
    Easy: buildOne(Rating.Easy),
  };
}

export function scheduleCardReview(
  prev: SerializedFsrsCard | null | undefined,
  rating: FsrsRatingName,
  now: Date = new Date(),
  requestRetention: number = DEFAULT_FSRS_SETTINGS.request_retention
): {
  nextCard: SerializedFsrsCard;
  dueAt: string;
  intervalLabel: string;
  stateLabel: string;
} {
  const scheduler = createFsrsScheduler(requestRetention);
  const card = deserializeFsrsCard(prev, now);
  const item = scheduler.next(card, now, ratingNameToEnum(rating));
  const serialized = serializeFsrsCard(item.card);
  return {
    nextCard: serialized,
    dueAt: serialized.due,
    intervalLabel: formatIntervalLabel(now, item.card.due),
    stateLabel: stateEnumToLabel(serialized.state),
  };
}

export function computeCardRetrievability(
  raw: SerializedFsrsCard | null | undefined,
  now: Date = new Date(),
  requestRetention: number = DEFAULT_FSRS_SETTINGS.request_retention
): number | null {
  if (!raw || raw.reps <= 0 || raw.state === State.New) return null;
  const scheduler = createFsrsScheduler(requestRetention);
  const val = scheduler.retrievability(deserializeFsrsCard(raw, now), now);
  if (!Number.isFinite(val)) return null;
  return Number(Math.min(1, Math.max(0, val)).toFixed(4));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildClozeSentence(word: string, example?: string): string | null {
  const cleanWord = (word || "").trim();
  const cleanEx = (example || "").trim();
  if (!cleanWord || !cleanEx) return null;

  // Try exact word/phrase match or simple English inflection match
  const parts = cleanWord.split(/\s+/).filter(Boolean);
  let pattern: RegExp;
  if (parts.length === 1 && /^[a-zA-Z-]+$/.test(cleanWord) && cleanWord.length >= 3) {
    const stemNoE = cleanWord.endsWith("e") ? cleanWord.slice(0, -1) : cleanWord;
    const stemNoY = cleanWord.endsWith("y") ? cleanWord.slice(0, -1) : cleanWord;
    const forms = [
      `${escapeRegExp(cleanWord)}(?:s|es|ed|ing|er|est)?`,
      `${escapeRegExp(stemNoE)}(?:ed|ing|er|est)`,
      cleanWord.endsWith("y") ? `${escapeRegExp(stemNoY)}(?:ies|ied)` : "",
    ].filter(Boolean);
    pattern = new RegExp(`\\b(?:${forms.join("|")})\\b`, "gi");
  } else {
    pattern = new RegExp(escapeRegExp(cleanWord), "gi");
  }

  if (!pattern.test(cleanEx)) return null;
  return cleanEx.replace(pattern, "______");
}

function maskEnglishWord(word: string, revealLevel: 1 | 2): string {
  const tokens = word.trim().split(/\s+/);
  return tokens
    .map((tok) => {
      if (tok.length <= 2) return `${tok[0] || ""}_`;
      if (revealLevel === 1) {
        return `${tok[0]}${"_".repeat(Math.max(1, tok.length - 1))} (${tok.length}字母)`;
      }
      const keepHead = Math.max(1, Math.ceil(tok.length * 0.4));
      return `${tok.slice(0, keepHead)}${"_".repeat(Math.max(1, tok.length - keepHead - 1))}${tok[tok.length - 1]}`;
    })
    .join("  ");
}

export function buildLayeredHints(
  item: {
    word: string;
    pos?: string;
    phonetic?: string;
    meaning: string;
    example?: string;
    example_cn?: string;
    mnemonic?: string;
  },
  mode: RecallMode
): FlashcardHintItem[] {
  const hints: FlashcardHintItem[] = [];
  const cloze = buildClozeSentence(item.word, item.example);

  if (mode === "en2zh" || mode === "audio") {
    const posText = item.pos ? `词性：${item.pos}` : "词形线索";
    const phoneticHint = mode === "audio" ? `词形轮廓：${maskEnglishWord(item.word, 1)}` : item.phonetic ? `音标：${item.phonetic}` : `共 ${item.word.length} 个字符`;
    hints.push({
      level: 1,
      title: "线索 1 · 词性与轮廓",
      content: `${posText}${phoneticHint ? ` · ${phoneticHint}` : ""}`,
    });

    if (item.mnemonic) {
      hints.push({
        level: 2,
        title: "线索 2 · 助记提示",
        content: item.mnemonic,
      });
    } else if (cloze) {
      hints.push({
        level: 2,
        title: "线索 2 · 语境例句",
        content: mode === "audio" ? cloze : item.example || cloze,
      });
    } else {
      hints.push({
        level: 2,
        title: "线索 2 · 首字方向",
        content: `中文释义首字提示：「${(item.meaning || "").replace(/^[a-z./\s]+/i, "").slice(0, 2)}…」`,
      });
    }

    if (item.example_cn) {
      hints.push({
        level: 3,
        title: "线索 3 · 例句语境译文",
        content: item.example_cn,
      });
    } else {
      const cleaned = (item.meaning || "").replace(/^[a-z./\s]+/i, "");
      const partial = cleaned.length > 4 ? `${cleaned.slice(0, Math.ceil(cleaned.length * 0.45))}…` : `${cleaned.slice(0, 1)}…`;
      hints.push({
        level: 3,
        title: "线索 3 · 部分释义提示",
        content: partial || "点击翻面查看完整答案",
      });
    }
  } else {
    // zh2en or cloze: target is English word
    hints.push({
      level: 1,
      title: "线索 1 · 首字母与词长",
      content: `${item.pos ? `${item.pos} · ` : ""}${maskEnglishWord(item.word, 1)}${item.phonetic ? ` · ${item.phonetic}` : ""}`,
    });

    if (item.mnemonic) {
      hints.push({
        level: 2,
        title: "线索 2 · 记忆联想",
        content: item.mnemonic,
      });
    } else if (cloze && mode !== "cloze") {
      hints.push({
        level: 2,
        title: "线索 2 · 挖空例句",
        content: cloze,
      });
    } else if (item.example_cn) {
      hints.push({
        level: 2,
        title: "线索 2 · 语境提示",
        content: item.example_cn,
      });
    } else {
      hints.push({
        level: 2,
        title: "线索 2 · 发音音标",
        content: item.phonetic || "可点击右下角喇叭听读音线索",
      });
    }

    hints.push({
      level: 3,
      title: "线索 3 · 更多字母轮廓",
      content: maskEnglishWord(item.word, 2),
    });
  }

  return hints;
}

export function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface ReviewSubmissionInput {
  userId: number;
  reviewEventId: string;
  cardId: string;
  wordId?: number | null;
  personalWordId?: string | null;
  word: string;
  vocabularyId: string;
  mode: RecallMode;
  rating: FsrsRatingName;
  hintLevel?: number;
  responseMs?: number;
  now?: Date;
}

export interface ReviewSubmissionResult {
  deduplicated: boolean;
  log: FsrsReviewLogRecord;
  stateRecord: FsrsCardStateRecord;
  intervalLabel: string;
  stateLabel: string;
  wordStatus: "unlearned" | "learning" | "mastered";
}

function deriveWordStatusFromFsrs(card: SerializedFsrsCard, rating: FsrsRatingName): "learning" | "mastered" {
  if (
    card.state === State.Review &&
    (rating === "Easy" || (rating === "Good" && card.scheduled_days >= 4))
  ) {
    return "mastered";
  }
  return "learning";
}

export function applyFsrsReviewToDb(
  db: DbSchema,
  input: ReviewSubmissionInput
): ReviewSubmissionResult {
  if (!db.fsrsCardStates) db.fsrsCardStates = {};
  if (!db.fsrsReviewLogs) db.fsrsReviewLogs = [];

  const now = input.now || new Date();
  const existingLog = db.fsrsReviewLogs.find(
    (l) => l.user_id === input.userId && l.review_event_id === input.reviewEventId
  );

  const stateKey = makeFsrsStateKey(input.userId, input.cardId, input.mode);
  if (existingLog) {
    const existingState = db.fsrsCardStates[stateKey];
    return {
      deduplicated: true,
      log: existingLog,
      stateRecord: existingState || {
        key: stateKey,
        user_id: input.userId,
        card_id: input.cardId,
        word_id: input.wordId ?? null,
        personal_word_id: input.personalWordId ?? null,
        word: input.word,
        vocabulary_id: input.vocabularyId,
        mode: input.mode,
        card: existingLog.next_state,
        algorithm_version: FSRS_ALGORITHM_VERSION,
        updated_at: existingLog.reviewed_at,
      },
      intervalLabel: formatIntervalLabel(
        new Date(existingLog.reviewed_at),
        new Date(existingLog.due_at)
      ),
      stateLabel: stateEnumToLabel(existingLog.next_state.state),
      wordStatus: deriveWordStatusFromFsrs(existingLog.next_state, existingLog.rating),
    };
  }

  const settings = getUserFsrsSettings(db, input.userId);
  const existingStateRecord = db.fsrsCardStates[stateKey];
  const previousState = existingStateRecord ? { ...existingStateRecord.card } : null;

  const scheduled = scheduleCardReview(
    previousState,
    input.rating,
    now,
    settings.request_retention
  );

  // Capture previous word status for clean rollback on undo
  const uidStr = String(input.userId);
  let previousWordStatus: "unlearned" | "learning" | "mastered" | undefined;
  const nextWordStatus = deriveWordStatusFromFsrs(scheduled.nextCard, input.rating);

  if (input.wordId && input.wordId > 0) {
    if (!db.wordStatuses[uidStr]) db.wordStatuses[uidStr] = {};
    previousWordStatus = db.wordStatuses[uidStr][input.wordId] || "unlearned";
    // Only upgrade/downgrade thoughtfully: Again moves mastered -> learning; Good/Easy upgrades
    if (input.rating === "Again") {
      db.wordStatuses[uidStr][input.wordId] = "learning";
    } else if (nextWordStatus === "mastered") {
      db.wordStatuses[uidStr][input.wordId] = "mastered";
    } else if (previousWordStatus === "unlearned") {
      db.wordStatuses[uidStr][input.wordId] = "learning";
    }
  } else if (input.personalWordId) {
    const pw = db.personalWords.find((p) => p.id === input.personalWordId);
    if (pw) {
      previousWordStatus = pw.status;
      if (input.rating === "Again") pw.status = "learning";
      else if (nextWordStatus === "mastered") pw.status = "mastered";
      else if (pw.status === "unlearned") pw.status = "learning";
    }
  }

  const nextStateRecord: FsrsCardStateRecord = {
    key: stateKey,
    user_id: input.userId,
    card_id: input.cardId,
    word_id: input.wordId ?? null,
    personal_word_id: input.personalWordId ?? null,
    word: input.word,
    vocabulary_id: input.vocabularyId,
    mode: input.mode,
    card: scheduled.nextCard,
    algorithm_version: FSRS_ALGORITHM_VERSION,
    updated_at: now.toISOString(),
  };
  db.fsrsCardStates[stateKey] = nextStateRecord;

  const log: FsrsReviewLogRecord = {
    id: `flog_${now.getTime()}_${crypto.randomBytes(4).toString("hex")}`,
    review_event_id: input.reviewEventId,
    user_id: input.userId,
    card_id: input.cardId,
    word_id: input.wordId ?? null,
    personal_word_id: input.personalWordId ?? null,
    word: input.word,
    vocabulary_id: input.vocabularyId,
    mode: input.mode,
    rating: input.rating,
    hint_level: Math.max(0, Math.min(3, Math.round(Number(input.hintLevel) || 0))),
    response_ms: Math.max(0, Math.min(600000, Math.round(Number(input.responseMs) || 0))),
    reviewed_at: now.toISOString(),
    previous_state: previousState,
    next_state: scheduled.nextCard,
    previous_word_status: previousWordStatus,
    due_at: scheduled.dueAt,
    undone_at: null,
  };
  db.fsrsReviewLogs.push(log);

  // Also log to studyEvents so existing 90-day heatmap reflects real flashcard reviews
  if (input.wordId && input.wordId > 0) {
    if (!db.studyEvents) db.studyEvents = [];
    db.studyEvents.push({
      event_id: `fsrs_${input.reviewEventId}`,
      user_id: input.userId,
      word_id: input.wordId,
      activity_type: `flashcard_${input.rating.toLowerCase()}`,
      ts: now.toISOString(),
    });
  }

  return {
    deduplicated: false,
    log,
    stateRecord: nextStateRecord,
    intervalLabel: scheduled.intervalLabel,
    stateLabel: scheduled.stateLabel,
    wordStatus:
      input.wordId && input.wordId > 0
        ? db.wordStatuses[uidStr]?.[input.wordId] || nextWordStatus
        : nextWordStatus,
  };
}

export interface UndoReviewResult {
  ok: boolean;
  code?: string;
  message?: string;
  undoneLog?: FsrsReviewLogRecord;
  restoredState?: SerializedFsrsCard | null;
}

export function undoFsrsReviewInDb(
  db: DbSchema,
  userId: number,
  logIdOrEventId: string,
  now: Date = new Date()
): UndoReviewResult {
  if (!db.fsrsReviewLogs) db.fsrsReviewLogs = [];
  if (!db.fsrsCardStates) db.fsrsCardStates = {};

  const target = db.fsrsReviewLogs.find(
    (l) =>
      l.user_id === userId &&
      (l.id === logIdOrEventId || l.review_event_id === logIdOrEventId)
  );
  if (!target) {
    return { ok: false, code: "LOG_NOT_FOUND", message: "未找到对应的复习记录" };
  }
  if (target.undone_at) {
    return { ok: false, code: "ALREADY_UNDONE", message: "该条记录已经撤销" };
  }

  // Concurrency guard: reject undo if a newer non-undone review exists for the exact same (user, card, mode)
  const newerExists = db.fsrsReviewLogs.some(
    (l) =>
      l.user_id === userId &&
      l.card_id === target.card_id &&
      l.mode === target.mode &&
      !l.undone_at &&
      l.id !== target.id &&
      new Date(l.reviewed_at).getTime() >= new Date(target.reviewed_at).getTime()
  );
  if (newerExists) {
    return {
      ok: false,
      code: "STALE_UNDO",
      message: "该卡片已有更新的评分记录，不能撤销更早的状态",
    };
  }

  const stateKey = makeFsrsStateKey(userId, target.card_id, target.mode);
  if (target.previous_state) {
    db.fsrsCardStates[stateKey] = {
      key: stateKey,
      user_id: userId,
      card_id: target.card_id,
      word_id: target.word_id,
      personal_word_id: target.personal_word_id ?? null,
      word: target.word,
      vocabulary_id: target.vocabulary_id,
      mode: target.mode,
      card: { ...target.previous_state },
      algorithm_version: FSRS_ALGORITHM_VERSION,
      updated_at: now.toISOString(),
    };
  } else {
    delete db.fsrsCardStates[stateKey];
  }

  // Restore previous word status if captured
  if (target.previous_word_status) {
    const uidStr = String(userId);
    if (target.word_id && target.word_id > 0) {
      if (!db.wordStatuses[uidStr]) db.wordStatuses[uidStr] = {};
      if (target.previous_word_status === "unlearned") {
        delete db.wordStatuses[uidStr][target.word_id];
      } else {
        db.wordStatuses[uidStr][target.word_id] = target.previous_word_status;
      }
    } else if (target.personal_word_id) {
      const pw = db.personalWords.find((p) => p.id === target.personal_word_id);
      if (pw) pw.status = target.previous_word_status;
    }
  }

  target.undone_at = now.toISOString();

  return {
    ok: true,
    undoneLog: target,
    restoredState: target.previous_state ? { ...target.previous_state } : null,
  };
}

export type FlashcardSourceType = "due" | "public" | "new_words" | "wrong_words" | "personal";

export interface QueueBuildOptions {
  userId: number;
  source: FlashcardSourceType;
  vocabId?: string;
  mode: RecallMode;
  limit?: number;
  includeUnlearned?: boolean;
  now?: Date;
}

export interface FlashcardQueueResponse {
  items: FlashcardQueueItem[];
  summary: {
    due_total: number;
    relearning_total: number;
    new_today_done: number;
    new_today_limit: number;
    reviewed_today_done: number;
    reviewed_today_limit: number;
    remaining_new_quota: number;
    algorithm_version: string;
    request_retention: number;
  };
  settings: FsrsUserSettings;
}

export function buildFlashcardQueue(
  db: DbSchema,
  opts: QueueBuildOptions
): FlashcardQueueResponse {
  const now = opts.now || new Date();
  const nowMs = now.getTime();
  const todayStr = getLocalDateStr(now);
  const settings = getUserFsrsSettings(db, opts.userId);
  const limit = Math.min(80, Math.max(5, Number(opts.limit) || 30));
  const uidStr = String(opts.userId);
  const statuses = db.wordStatuses[uidStr] || {};
  const newWordSet = new Set<number>(db.newWords[uidStr] || []);
  const fsrsStates = db.fsrsCardStates || {};
  const logs = db.fsrsReviewLogs || [];

  // Count today's active (non-undone) reviews & new cards learned
  let reviewedTodayDone = 0;
  let newTodayDone = 0;
  for (const log of logs) {
    if (log.user_id !== opts.userId || log.undone_at) continue;
    if (getLocalDateStr(new Date(log.reviewed_at)) !== todayStr) continue;
    reviewedTodayDone++;
    if (!log.previous_state) newTodayDone++;
  }
  const remainingNewQuota = Math.max(0, settings.daily_new_limit - newTodayDone);

  const books = getVocabularyBooks();
  const bookNameMap = new Map(books.map((b) => [b.id, b.name]));
  const personalVocabMap = new Map(
    db.personalVocabs
      .filter((pv) => pv.user_id === opts.userId)
      .map((pv) => [pv.id, pv.name])
  );

  // Assemble candidate cards based on source
  interface CandidateRaw {
    card_id: string;
    source_kind: "public" | "personal";
    word_id: number | null;
    personal_word_id: string | null;
    word: string;
    phonetic: string;
    pos: string;
    meaning: string;
    example: string;
    example_cn: string;
    mnemonic: string;
    vocabulary_id: string;
    vocabulary_name: string;
    word_status: "unlearned" | "learning" | "mastered";
    in_new_words: boolean;
  }

  const candidates: CandidateRaw[] = [];
  const seenCardIds = new Set<string>();

  const pushPublicWord = (w: {
    id: number;
    word: string;
    phonetic?: string;
    pos?: string;
    meaning: string;
    example?: string;
    example_cn?: string;
    mnemonic?: string;
    vocabulary_id: string;
  }) => {
    const cid = `pub:${w.id}`;
    if (seenCardIds.has(cid)) return;
    seenCardIds.add(cid);
    candidates.push({
      card_id: cid,
      source_kind: "public",
      word_id: w.id,
      personal_word_id: null,
      word: w.word,
      phonetic: w.phonetic || "",
      pos: w.pos || "",
      meaning: w.meaning,
      example: w.example || "",
      example_cn: w.example_cn || "",
      mnemonic: w.mnemonic || "",
      vocabulary_id: w.vocabulary_id,
      vocabulary_name: bookNameMap.get(w.vocabulary_id) || w.vocabulary_id,
      word_status: statuses[w.id] || "unlearned",
      in_new_words: newWordSet.has(w.id),
    });
  };

  const pushPersonalWord = (pw: {
    id: string;
    vocab_id: string;
    word: string;
    phonetic: string;
    meaning: string;
    example: string;
    status: "unlearned" | "learning" | "mastered";
  }) => {
    const cid = `per:${pw.id}`;
    if (seenCardIds.has(cid)) return;
    seenCardIds.add(cid);
    candidates.push({
      card_id: cid,
      source_kind: "personal",
      word_id: null,
      personal_word_id: pw.id,
      word: pw.word,
      phonetic: pw.phonetic || "",
      pos: "",
      meaning: pw.meaning,
      example: pw.example || "",
      example_cn: "",
      mnemonic: "",
      vocabulary_id: pw.vocab_id,
      vocabulary_name: personalVocabMap.get(pw.vocab_id) || "自建词库",
      word_status: pw.status,
      in_new_words: false,
    });
  };

  if (opts.source === "due") {
    // 1) All existing FSRS cards for this user & mode that are due
    for (const rec of Object.values(fsrsStates)) {
      if (rec.user_id !== opts.userId || rec.mode !== opts.mode) continue;
      if (rec.word_id) {
        const w = getWordById(rec.word_id);
        if (w) pushPublicWord(w);
      } else if (rec.personal_word_id) {
        const pw = db.personalWords.find((p) => p.id === rec.personal_word_id);
        if (pw && personalVocabMap.has(pw.vocab_id)) pushPersonalWord(pw);
      }
    }
    // 2) Also include wrong words + new words + words currently marked "learning"
    for (const ww of db.wrongWords) {
      if (ww.user_id !== opts.userId) continue;
      const w = getWordById(ww.word_id);
      if (w) pushPublicWord(w);
    }
    for (const wid of newWordSet) {
      const w = getWordById(wid);
      if (w) pushPublicWord(w);
    }
    for (const [widStr, st] of Object.entries(statuses)) {
      if (st === "learning") {
        const w = getWordById(Number(widStr));
        if (w) pushPublicWord(w);
      }
    }
    // 3) If still fewer than daily new quota and user wants fresh words, top up from selected or default CET-4 core book
    const fallbackBookId = opts.vocabId || "cet4-core";
    const fallbackWords = getBookWords(fallbackBookId);
    for (let i = 0; i < fallbackWords.length && candidates.length < limit + 30; i++) {
      pushPublicWord(fallbackWords[i]);
    }
  } else if (opts.source === "new_words") {
    for (const wid of newWordSet) {
      const w = getWordById(wid);
      if (w) pushPublicWord(w);
    }
  } else if (opts.source === "wrong_words") {
    const sortedWrong = [...db.wrongWords]
      .filter((ww) => ww.user_id === opts.userId)
      .sort((a, b) => b.wrong_count - a.wrong_count);
    for (const ww of sortedWrong) {
      const w = getWordById(ww.word_id);
      if (w) pushPublicWord(w);
    }
  } else if (opts.source === "personal") {
    const targetVocabIds = opts.vocabId
      ? new Set([opts.vocabId])
      : new Set(personalVocabMap.keys());
    for (const pw of db.personalWords) {
      if (personalVocabMap.has(pw.vocab_id) && targetVocabIds.has(pw.vocab_id)) {
        pushPersonalWord(pw);
      }
    }
  } else {
    // Public book
    const targetBookId = opts.vocabId || "cet4-core";
    const words = getBookWords(targetBookId);
    // Prioritize any due/existing FSRS cards inside this book first, then scan fresh words
    const dueIdsInBook = new Set<number>();
    for (const rec of Object.values(fsrsStates)) {
      if (
        rec.user_id === opts.userId &&
        rec.mode === opts.mode &&
        rec.vocabulary_id === targetBookId &&
        rec.word_id
      ) {
        dueIdsInBook.add(rec.word_id);
      }
    }
    for (const wid of dueIdsInBook) {
      const w = getWordById(wid);
      if (w) pushPublicWord(w);
    }
    for (let i = 0; i < words.length && candidates.length < Math.max(limit * 3, 120); i++) {
      pushPublicWord(words[i]);
    }
  }

  // Classify into priority buckets:
  // 1) Relearning / Learning due now
  // 2) Review due now (sorted by oldest due first)
  // 3) New cards (no FSRS record yet), capped by remainingNewQuota in "due" mode (or up to limit in explicit deck study)
  // 4) Future cards (only when explicit deck has fewer due+new than needed and user wants extra practice)
  const relearningBucket: { c: CandidateRaw; state: SerializedFsrsCard; dueMs: number }[] = [];
  const dueBucket: { c: CandidateRaw; state: SerializedFsrsCard; dueMs: number }[] = [];
  const newBucket: { c: CandidateRaw }[] = [];
  const futureBucket: { c: CandidateRaw; state: SerializedFsrsCard; dueMs: number }[] = [];

  for (const c of candidates) {
    const rec = fsrsStates[makeFsrsStateKey(opts.userId, c.card_id, opts.mode)];
    if (!rec) {
      newBucket.push({ c });
      continue;
    }
    const dueMs = new Date(rec.card.due).getTime();
    if (dueMs <= nowMs) {
      if (rec.card.state === State.Relearning || rec.card.state === State.Learning) {
        relearningBucket.push({ c, state: rec.card, dueMs });
      } else {
        dueBucket.push({ c, state: rec.card, dueMs });
      }
    } else {
      futureBucket.push({ c, state: rec.card, dueMs });
    }
  }

  relearningBucket.sort((a, b) => a.dueMs - b.dueMs);
  dueBucket.sort((a, b) => a.dueMs - b.dueMs);
  futureBucket.sort((a, b) => a.dueMs - b.dueMs);

  // Also count global due/relearning totals for this user across current mode
  let globalDueTotal = 0;
  let globalRelearningTotal = 0;
  for (const rec of Object.values(fsrsStates)) {
    if (rec.user_id !== opts.userId || rec.mode !== opts.mode) continue;
    if (new Date(rec.card.due).getTime() <= nowMs) {
      globalDueTotal++;
      if (rec.card.state === State.Relearning || rec.card.state === State.Learning) {
        globalRelearningTotal++;
      }
    }
  }

  const chosen: {
    c: CandidateRaw;
    state: SerializedFsrsCard | null;
    bucket: FlashcardQueueItem["queue_bucket"];
  }[] = [];

  for (const entry of relearningBucket) {
    if (chosen.length >= limit) break;
    chosen.push({ c: entry.c, state: entry.state, bucket: "relearning" });
  }
  for (const entry of dueBucket) {
    if (chosen.length >= limit) break;
    chosen.push({ c: entry.c, state: entry.state, bucket: "due" });
  }

  const maxNewForThisQueue =
    opts.source === "due"
      ? Math.max(0, Math.min(remainingNewQuota, limit - chosen.length))
      : Math.max(0, limit - chosen.length);

  for (let i = 0; i < newBucket.length && i < maxNewForThisQueue && chosen.length < limit; i++) {
    chosen.push({ c: newBucket[i].c, state: null, bucket: "new" });
  }

  // If user explicitly opened a small personal/new/wrong deck and everything is reviewed for today, still allow early review if requested
  if (chosen.length === 0 && opts.source !== "due" && futureBucket.length > 0) {
    for (const entry of futureBucket) {
      if (chosen.length >= limit) break;
      chosen.push({ c: entry.c, state: entry.state, bucket: "review_extra" });
    }
  }

  const items: FlashcardQueueItem[] = chosen.map(({ c, state, bucket }) => {
    const intervals = previewCardIntervals(state, now, settings.request_retention);
    const retrievability = computeCardRetrievability(state, now, settings.request_retention);
    return {
      card_id: c.card_id,
      source_kind: c.source_kind,
      word_id: c.word_id,
      personal_word_id: c.personal_word_id,
      word: c.word,
      phonetic: c.phonetic,
      pos: c.pos,
      meaning: c.meaning,
      example: c.example,
      example_cn: c.example_cn,
      mnemonic: c.mnemonic,
      vocabulary_id: c.vocabulary_id,
      vocabulary_name: c.vocabulary_name,
      mode: opts.mode,
      queue_bucket: bucket,
      is_new: !state,
      is_due: bucket === "relearning" || bucket === "due",
      word_status: c.word_status,
      in_new_words: c.in_new_words,
      cloze_sentence: buildClozeSentence(c.word, c.example),
      hints: buildLayeredHints(c, opts.mode),
      fsrs_state: state,
      fsrs_state_label: stateEnumToLabel(state?.state),
      retrievability,
      intervals,
    };
  });

  return {
    items,
    summary: {
      due_total: globalDueTotal,
      relearning_total: globalRelearningTotal,
      new_today_done: newTodayDone,
      new_today_limit: settings.daily_new_limit,
      reviewed_today_done: reviewedTodayDone,
      reviewed_today_limit: settings.daily_review_limit,
      remaining_new_quota: remainingNewQuota,
      algorithm_version: FSRS_ALGORITHM_VERSION,
      request_retention: settings.request_retention,
    },
    settings,
  };
}

export interface FsrsStatsSummary {
  algorithm_version: string;
  request_retention: number;
  today_reviewed: number;
  today_new: number;
  today_again: number;
  today_independent_total: number;
  today_independent_pass: number;
  today_hint_assisted_total: number;
  today_hint_assisted_pass: number;
  total_tracked_cards: number;
  due_now_total: number;
  relearning_total: number;
  mature_cards_total: number; // stability >= 21 days
  average_retrievability: number | null; // FSRS model estimate (strictly separated from test accuracy!)
  by_mode: Record<RecallMode, { tracked: number; due: number }>;
  forecast_7_days: { date: string; label: string; due_count: number }[];
  weak_cards: {
    card_id: string;
    word: string;
    vocabulary_id: string;
    mode: RecallMode;
    lapses: number;
    reps: number;
    difficulty: number;
    stability: number;
    retrievability: number | null;
    due_at: string;
  }[];
}

export function computeFsrsStats(
  db: DbSchema,
  userId: number,
  now: Date = new Date()
): FsrsStatsSummary {
  const settings = getUserFsrsSettings(db, userId);
  const nowMs = now.getTime();
  const todayStr = getLocalDateStr(now);
  const logs = (db.fsrsReviewLogs || []).filter((l) => l.user_id === userId && !l.undone_at);
  const states = Object.values(db.fsrsCardStates || {}).filter((s) => s.user_id === userId);

  let todayReviewed = 0;
  let todayNew = 0;
  let todayAgain = 0;
  let todayIndependentTotal = 0;
  let todayIndependentPass = 0;
  let todayHintTotal = 0;
  let todayHintPass = 0;

  for (const log of logs) {
    if (getLocalDateStr(new Date(log.reviewed_at)) !== todayStr) continue;
    todayReviewed++;
    if (!log.previous_state) todayNew++;
    if (log.rating === "Again") todayAgain++;
    const passed = log.rating !== "Again";
    if ((log.hint_level || 0) === 0) {
      todayIndependentTotal++;
      if (passed) todayIndependentPass++;
    } else {
      todayHintTotal++;
      if (passed) todayHintPass++;
    }
  }

  const byMode: Record<RecallMode, { tracked: number; due: number }> = {
    en2zh: { tracked: 0, due: 0 },
    zh2en: { tracked: 0, due: 0 },
    audio: { tracked: 0, due: 0 },
    cloze: { tracked: 0, due: 0 },
  };

  let dueNowTotal = 0;
  let relearningTotal = 0;
  let matureTotal = 0;
  let retSum = 0;
  let retCount = 0;

  // Prepare 7-day forecast map starting from today (day 0 = due today/overdue, day 1..6 = future days)
  const forecastBuckets: { date: string; label: string; due_count: number }[] = [];
  const forecastIdxByDate = new Map<string, number>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const ds = getLocalDateStr(d);
    const label = i === 0 ? "今日到期" : i === 1 ? "明天" : `${d.getMonth() + 1}/${d.getDate()}`;
    forecastIdxByDate.set(ds, i);
    forecastBuckets.push({ date: ds, label, due_count: 0 });
  }

  const weakCandidates: FsrsStatsSummary["weak_cards"] = [];

  for (const rec of states) {
    const m = byMode[rec.mode];
    if (m) m.tracked++;
    const dueDate = new Date(rec.card.due);
    const dueMs = dueDate.getTime();
    if (dueMs <= nowMs) {
      dueNowTotal++;
      if (m) m.due++;
      if (rec.card.state === State.Relearning || rec.card.state === State.Learning) {
        relearningTotal++;
      }
      forecastBuckets[0].due_count++;
    } else {
      const dueStr = getLocalDateStr(dueDate);
      const idx = forecastIdxByDate.get(dueStr);
      if (idx !== undefined) {
        forecastBuckets[idx].due_count++;
      }
    }

    if (rec.card.state === State.Review && rec.card.stability >= 21) {
      matureTotal++;
    }

    const r = computeCardRetrievability(rec.card, now, settings.request_retention);
    if (r !== null) {
      retSum += r;
      retCount++;
    }

    if (rec.card.lapses > 0 || rec.card.difficulty >= 6.2 || (r !== null && r < 0.85)) {
      weakCandidates.push({
        card_id: rec.card_id,
        word: rec.word,
        vocabulary_id: rec.vocabulary_id,
        mode: rec.mode,
        lapses: rec.card.lapses,
        reps: rec.card.reps,
        difficulty: Number(rec.card.difficulty.toFixed(2)),
        stability: Number(rec.card.stability.toFixed(2)),
        retrievability: r,
        due_at: rec.card.due,
      });
    }
  }

  weakCandidates.sort(
    (a, b) =>
      b.lapses - a.lapses ||
      b.difficulty - a.difficulty ||
      (a.retrievability ?? 1) - (b.retrievability ?? 1)
  );

  return {
    algorithm_version: FSRS_ALGORITHM_VERSION,
    request_retention: settings.request_retention,
    today_reviewed: todayReviewed,
    today_new: todayNew,
    today_again: todayAgain,
    today_independent_total: todayIndependentTotal,
    today_independent_pass: todayIndependentPass,
    today_hint_assisted_total: todayHintTotal,
    today_hint_assisted_pass: todayHintPass,
    total_tracked_cards: states.length,
    due_now_total: dueNowTotal,
    relearning_total: relearningTotal,
    mature_cards_total: matureTotal,
    average_retrievability: retCount > 0 ? Number((retSum / retCount).toFixed(4)) : null,
    by_mode: byMode,
    forecast_7_days: forecastBuckets,
    weak_cards: weakCandidates.slice(0, 12),
  };
}
