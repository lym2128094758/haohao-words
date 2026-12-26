const API_BASE = "/api";

export class AuthenticationError extends Error {
  code: string;
  endpoint: string;
  status: number;
  constructor(code: string, endpoint: string, status: number) {
    super("登录已过期，请重新登录");
    this.code = code;
    this.endpoint = endpoint;
    this.status = status;
    this.name = "AuthenticationError";
  }
}

export class LoginRequestError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "LoginRequestError";
  }
}

export const authStorage = {
  isLoggedIn: () =>
    typeof window !== "undefined" && localStorage.getItem("isLoggedIn") === "true",
  getToken: () => null as string | null,
  setToken: (_token: string | null) => {
    if (typeof window === "undefined") return;
    // Session token is carried exclusively via HttpOnly cookie; purge any legacy localStorage token.
    localStorage.removeItem("token");
    localStorage.setItem("isLoggedIn", "true");
  },
  setUserPhone: (val: string) => {
    if (typeof window !== "undefined") localStorage.setItem("userPhone", val);
  },
  getUserPhone: () => (typeof window !== "undefined" ? localStorage.getItem("userPhone") : null),
  clearToken: (opts?: { purgePersonalLocal?: boolean }) => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("token");
    localStorage.removeItem("userPhone");
    localStorage.removeItem("isLoggedIn");
    if (opts?.purgePersonalLocal) {
      localStorage.removeItem("haohao_search_history");
      localStorage.removeItem("haohao_last_vocab_id");
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("haohao_ielts_essay_")) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    }
  },
  handleAuthExpired: () => {
    authStorage.clearToken();
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
  },
};

export interface RequestOpts extends RequestInit {
  silent?: boolean;
  sessionCheck?: boolean;
  preserveAuthOnError?: boolean;
}

export async function apiRequest<T = any>(endpoint: string, opts: RequestOpts = {}): Promise<T> {
  const { silent, sessionCheck, preserveAuthOnError, ...rest } = opts;
  const token = authStorage.getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((rest.headers as Record<string, string>) || {}),
  };

  let res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    credentials: "include",
    cache: sessionCheck ? "no-store" : rest.cache,
    headers,
  });

  if (sessionCheck && res.status === 401) {
    await new Promise((r) => setTimeout(r, 250));
    res = await fetch(`${API_BASE}${endpoint}`, {
      ...rest,
      credentials: "include",
      cache: "no-store",
      headers,
    });
  }

  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      if (preserveAuthOnError) {
        throw new LoginRequestError("接口返回了无法解析的响应", res.status, "INVALID_RESPONSE");
      }
      throw new Error(`请求失败 (${res.status})`);
    }
  }

  if (!res.ok) {
    const errCode = json?.error?.code || `HTTP_${res.status}`;
    const errMsg = json?.error?.message || `请求失败 (${res.status})`;
    if (preserveAuthOnError) {
      throw new LoginRequestError(errMsg, res.status, errCode);
    }
    if (res.status === 401 || errCode === "INVALID_TOKEN") {
      // Only force-redirect to /login when an existing logged-in session actually expired;
      // unauthenticated guests browsing preview pages should never be yanked away by optional background fetches.
      if (!sessionCheck && authStorage.isLoggedIn()) {
        authStorage.handleAuthExpired();
      }
      throw new AuthenticationError(errCode, endpoint, res.status);
    }
    if (!silent) {
      console.error("API error:", endpoint, errMsg);
    }
    throw new Error(errMsg);
  }

  return json as T;
}

export const authApi = {
  getRecommendedMethod: () =>
    apiRequest<{ success: boolean; data: { country: string; method: "phone" | "email" } }>(
      "/auth/recommended-method"
    ),
  sendOtp: (phone: string) =>
    apiRequest<{ success: boolean; data: { devCode: string } }>("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ phone }),
    }),
  sendEmailOtp: (email: string) =>
    apiRequest<{ success: boolean; data: { devCode: string } }>("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ channel: "email", email: email.trim().toLowerCase() }),
    }),
  completeOtp: (phone: string, code: string, opts: RequestOpts = {}) =>
    apiRequest<{ success: boolean; data: { token?: string; user: any } }>("/auth/otp/complete", {
      method: "POST",
      body: JSON.stringify({ phone, code }),
      ...opts,
    }),
  completeEmailOtp: (email: string, code: string, opts: RequestOpts = {}) =>
    apiRequest<{ success: boolean; data: { token?: string; user: any } }>("/auth/otp/complete", {
      method: "POST",
      body: JSON.stringify({ channel: "email", email: email.trim().toLowerCase(), code }),
      ...opts,
    }),
  getProfile: (opts: RequestOpts = {}) =>
    apiRequest<{ success: boolean; data: any }>("/auth/profile", opts),
  saveAvatarSeed: (seed: string) =>
    apiRequest<{ success: boolean; data: { avatar_url: string } }>("/profile/avatar", {
      method: "PUT",
      body: JSON.stringify({ seed }),
    }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
};

export const ieltsAiApi = {
  gradeWriting: (payload: {
    task: "Task 1" | "Task 2";
    prompt: string;
    essay: string;
    tags?: string[];
  }) =>
    apiRequest<{
      success: boolean;
      data: {
        overall_band: number;
        criteria: {
          tr: { band: number; label: string; comment: string };
          cc: { band: number; label: string; comment: string };
          lr: { band: number; label: string; comment: string };
          gra: { band: number; label: string; comment: string };
        };
        strengths: string[];
        corrections: {
          original: string;
          improved: string;
          issue: string;
          category: string;
        }[];
        upgraded_paragraph: string;
        action_plan: string[];
        model?: string;
      };
      meta?: { remaining_quota?: number };
    }>("/ai/ielts-writing", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  translateSentences: (sentences: string[]) =>
    apiRequest<{
      success: boolean;
      data: {
        items: { en: string; zh: string }[];
        cached_count: number;
        translated_count: number;
      };
      meta?: { remaining_quota?: number };
    }>("/ai/translate-sentences", {
      method: "POST",
      body: JSON.stringify({ sentences }),
    }),
};

export const vocabApi = {
  getGroups: () =>
    apiRequest<{ success: boolean; data: any[] }>("/vocabulary-groups", {
      method: "POST",
      body: JSON.stringify({}),
    }),
  getVocabularies: (groupId?: string) =>
    apiRequest<{ success: boolean; data: any[] }>("/vocabularies", {
      method: "POST",
      body: JSON.stringify({ group_id: groupId }),
    }),
  compareVocabularies: (params: {
    bases: string[];
    target: string;
    includeMastered?: boolean;
    filter?: "delta" | "overlap" | "all";
    sort?: "coca" | "default" | "az";
    q?: string;
    page?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    sp.set("bases", params.bases.join(","));
    sp.set("target", params.target);
    if (typeof params.includeMastered === "boolean") {
      sp.set("include_mastered", params.includeMastered ? "1" : "0");
    }
    if (params.filter) sp.set("filter", params.filter);
    if (params.sort) sp.set("sort", params.sort);
    if (params.q) sp.set("q", params.q);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    return apiRequest<{ success: boolean; data: any }>(`/vocabularies/compare?${sp.toString()}`, {
      cache: "no-store",
    });
  },
  getWords: (
    vocabId: string,
    params: {
      page?: number;
      limit?: number;
      status?: string;
      q?: string;
      mode?: string;
      sort?: string;
      seed?: number;
      letter?: string;
    } = {}
  ) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.status) sp.set("status", params.status);
    if (params.q) sp.set("q", params.q);
    if (params.mode) sp.set("mode", params.mode);
    if (params.sort) sp.set("sort", params.sort);
    if (params.seed) sp.set("seed", String(params.seed));
    if (params.letter) sp.set("letter", params.letter);
    const qs = sp.toString();
    return apiRequest<{
      success: boolean;
      data: { book: any; words: any[]; pagination: any; stats: any };
    }>(`/vocabularies/${encodeURIComponent(vocabId)}/words${qs ? `?${qs}` : ""}`);
  },
  getPagePreferences: () =>
    apiRequest<{
      success: boolean;
      data: {
        sort: string;
        layout: string;
        pageSize: number;
        hideMeaning: boolean;
        gridCols?: string;
        showLeftSidebar?: boolean;
        showRightPanel?: boolean;
      };
    }>("/user-preferences/vocabulary-page"),
  savePagePreferences: (prefs: {
    sort?: string;
    layout?: string;
    pageSize?: number;
    hideMeaning?: boolean;
    gridCols?: string;
    showLeftSidebar?: boolean;
    showRightPanel?: boolean;
  }) =>
    apiRequest("/user-preferences/vocabulary-page", {
      method: "PUT",
      body: JSON.stringify(prefs),
    }),
  updateWordStatus: (wordId: number, status: "unlearned" | "learning" | "mastered") =>
    apiRequest(`/vocabularies/words/${wordId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
  updateWordsStatusBatch: (wordIds: number[], status: "unlearned" | "learning" | "mastered") =>
    apiRequest(`/vocabularies/words/batch/status`, {
      method: "PUT",
      body: JSON.stringify({ wordIds, status }),
    }),
  generateAiCard: (word: string, wordId?: number) =>
    apiRequest<{ success: boolean; data: any }>(`/words/ai-card`, {
      method: "POST",
      body: JSON.stringify({ word, word_id: wordId }),
    }),
  getAiSettings: () => apiRequest<{ success: boolean; data: any }>(`/ai/settings`),
  saveAiSettings: (cfg: { baseUrl: string; apiKey?: string; model: string }) =>
    apiRequest<{ success: boolean; data: any }>(`/ai/settings`, {
      method: "PUT",
      body: JSON.stringify(cfg),
    }),
  getPracticePreferences: () =>
    apiRequest<{ success: boolean; data: any }>("/user-preferences/practice"),
  savePracticePreferences: (prefs: any) =>
    apiRequest("/user-preferences/practice", {
      method: "PUT",
      body: JSON.stringify(prefs),
    }),
  searchWords: (q: string, limit = 40, exact = false) =>
    apiRequest<{
      success: boolean;
      data: any[];
      meta?: {
        query: string;
        has_exact: boolean;
        exact_count: number;
        related_count: number;
        dictionary: any | null;
      };
    }>(
      `/words/search?q=${encodeURIComponent(q)}&limit=${limit}${exact ? "&exact=1" : ""}`
    ),
  extractArticleWords: (payload: {
    text: string;
    exclude_mastered?: boolean;
    min_coca_rank?: number;
  }) =>
    apiRequest<{
      success: boolean;
      data: {
        total_tokens: number;
        extracted_count: number;
        extracted_words: any[];
        segments: { text: string; lemma?: string }[];
      };
    }>("/words/extract", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const studyToolsApi = {
  getNewWords: () => apiRequest<{ success: boolean; data: any[] }>("/study-tools/new-words"),
  toggleNewWord: (wordId: number, action: "add" | "remove") =>
    apiRequest(`/study-tools/new-words`, {
      method: action === "add" ? "POST" : "DELETE",
      body: JSON.stringify({ word_id: wordId }),
    }),
  getWrongWords: () => apiRequest<{ success: boolean; data: any[] }>("/study-tools/wrong-words"),
  deleteWrongWord: (id: string) =>
    apiRequest(`/study-tools/wrong-words/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getWrongDraft: () =>
    apiRequest<{ success: boolean; data: any | null }>("/study-tools/wrong-words/draft", {
      cache: "no-store",
    }),
  saveWrongDraft: (payload: {
    words: any[];
    mode?: string;
    current_index?: number;
    progress_num?: number;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/study-tools/wrong-words/draft", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  patchWrongDraft: (payload: { word_id?: number | string; status?: "completed" | "abandoned" }) =>
    apiRequest<{ success: boolean; data: any }>("/study-tools/wrong-words/draft", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteWrongDraft: () =>
    apiRequest("/study-tools/wrong-words/draft", { method: "DELETE" }),
  getWrongSentences: () =>
    apiRequest<{ success: boolean; data: any[] }>("/study-tools/wrong-sentences", {
      cache: "no-store",
    }),
  saveWrongSentence: (payload: {
    sentence: string;
    translation?: string;
    word?: string;
    phonetic?: string;
    meaning?: string;
    reasons?: string[];
    source_mode?: string;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/study-tools/wrong-sentences", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteWrongSentence: (id: string) =>
    apiRequest(`/study-tools/wrong-sentences?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  syncWrongSentencesToVocab: (payload: {
    vocab_id?: string;
    items?: {
      word?: string;
      phonetic?: string;
      meaning?: string;
      sentence: string;
      translation?: string;
      wrong_count?: number;
    }[];
  }) =>
    apiRequest<{
      success: boolean;
      data: {
        vocab_id: string;
        vocab_name: string;
        added_count: number;
        skipped_count: number;
        total_in_vocab: number;
        added_words: string[];
        flashcard_url: string;
        vocab_url: string;
      };
    }>("/study-tools/wrong-sentences/sync-vocab", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const practiceApi = {
  getChapters: (vocabId: string, size = 30) =>
    apiRequest<{ success: boolean; data: any }>(
      `/practice/chapters?vocab=${encodeURIComponent(vocabId)}&size=${size}`,
      { cache: "no-store" }
    ),
  getChapterWords: (vocabId: string, chapter: number, size = 30) =>
    apiRequest<{ success: boolean; data: any }>(
      `/practice/chapters?vocab=${encodeURIComponent(vocabId)}&size=${size}&chapter=${chapter}`,
      { cache: "no-store" }
    ),
  resetChapter: (vocabId: string, chapter: number, size = 30) =>
    apiRequest(
      `/practice/chapters?vocab=${encodeURIComponent(vocabId)}&size=${size}&chapter=${chapter}`,
      { method: "DELETE" }
    ),
  getSentences: (params: {
    vocab?: string;
    topic?: string;
    q?: string;
    mode?: "chapter" | "random";
    chapter?: number;
    chapterSize?: number;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.vocab) sp.set("vocab", params.vocab);
    if (params.topic) sp.set("topic", params.topic);
    if (params.q) sp.set("q", params.q);
    if (params.mode) sp.set("mode", params.mode);
    if (params.chapter) sp.set("chapter", String(params.chapter));
    if (params.chapterSize) sp.set("chapterSize", String(params.chapterSize));
    if (params.limit) sp.set("limit", String(params.limit));
    return apiRequest<{
      success: boolean;
      data: {
        vocab_id: string;
        book_name: string;
        total_sentences: number;
        total_chapters: number;
        chapter_index: number;
        chapter_size: number;
        items: any[];
      };
    }>(`/practice/sentences?${sp.toString()}`, { cache: "no-store" });
  },
  getSentenceTopics: () =>
    apiRequest<{
      success: boolean;
      data: {
        total_unique_sentences: number;
        topics: { id: string; name: string; tagline: string; count: number }[];
      };
    }>(`/practice/sentences?meta=topics`, { cache: "no-store" }),
  generateVocabTest: (count: 24 | 36 | 60 = 24) =>
    apiRequest<{
      success: boolean;
      data: {
        count: number;
        total_pool: number;
        band_sizes: Record<number, number>;
        items: any[];
      };
    }>(`/vocab-test/generate?count=${count}`, { cache: "no-store" }),
  start: (
    vocabularyId: string,
    practiceType: string,
    totalQuestions: number,
    extra?: { chapter_index?: number | null; chapter_size?: number | null; batch_key?: string | null }
  ) =>
    apiRequest<{ success: boolean; data: any }>("/practice/start", {
      method: "POST",
      body: JSON.stringify({
        vocabulary_id: vocabularyId,
        practice_type: practiceType,
        total_questions: totalQuestions,
        ...(extra || {}),
      }),
    }),
  submit: (payload: {
    session_id: string;
    word_id: number;
    question_type: string;
    user_answer: string;
    correct_answer: string;
    is_correct: boolean;
    time_spent_seconds: number;
    vocabulary_id?: string;
    chapter_index?: number | null;
    chapter_size?: number | null;
    batch_key?: string | null;
    is_error_draft?: boolean;
  }) =>
    apiRequest("/practice/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  complete: (payload: {
    session_id: string;
    correct_answers: number;
    wrong_answers: number;
    duration_seconds: number;
    chapter_index?: number | null;
    chapter_size?: number | null;
    is_error_draft?: boolean;
  }) =>
    apiRequest("/practice/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getHistory: () => apiRequest<{ success: boolean; data: any[] }>("/practice/history"),
  getStatistics: () => apiRequest<{ success: boolean; data: any }>("/practice/statistics"),
};

export const statisticsApi = {
  getOverview: () => apiRequest<{ success: boolean; data: any }>("/statistics/overview"),
  getStubbornWords: () =>
    apiRequest<{ success: boolean; data: any }>("/statistics/stubborn-words", {
      cache: "no-store",
    }),
  getDaily: (params?: { start_date?: string; end_date?: string }) => {
    const sp = new URLSearchParams();
    if (params?.start_date) sp.set("start_date", params.start_date);
    if (params?.end_date) sp.set("end_date", params.end_date);
    const qs = sp.toString();
    return apiRequest<{ success: boolean; data: any[]; summary?: any }>(
      `/statistics/daily${qs ? `?${qs}` : ""}`
    );
  },
  recordSegment: (payload: {
    segment_id: string;
    session_id: string;
    started_at: string;
    ended_at: string;
  }) =>
    apiRequest("/study-statistics/segment", {
      method: "POST",
      body: JSON.stringify(payload),
      silent: true,
      keepalive: true,
    }),
  recordEvent: (payload: { event_id: string; word_id: number; activity_type: string }) =>
    apiRequest("/study-statistics/event", {
      method: "POST",
      body: JSON.stringify(payload),
      silent: true,
      keepalive: true,
    }),
};

export const personalVocabApi = {
  list: () => apiRequest<{ success: boolean; data: any[] }>("/personal-vocabularies"),
  create: (name: string, description = "") =>
    apiRequest<{ success: boolean; data: any }>("/personal-vocabularies", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    }),
  update: (id: string, data: { name?: string; description?: string }) =>
    apiRequest<{ success: boolean; data: any }>(`/personal-vocabularies/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  saveOrder: (ids: string[]) =>
    apiRequest("/personal-vocabularies/sort/order", {
      method: "PUT",
      body: JSON.stringify({ ids }),
    }),
  remove: (id: string) =>
    apiRequest(`/personal-vocabularies/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getWords: (id: string) =>
    apiRequest<{ success: boolean; data: any[] }>(`/personal-vocabularies/${encodeURIComponent(id)}/words`),
  importText: (id: string, text: string) =>
    apiRequest<{ success: boolean; data: any }>(`/personal-vocabularies/${encodeURIComponent(id)}/import`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  updateWord: (wordId: string, data: { word?: string; phonetic?: string; meaning?: string; example?: string; status?: string }) =>
    apiRequest(`/personal-vocabularies/words/${encodeURIComponent(wordId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  removeWord: (wordId: string) =>
    apiRequest(`/personal-vocabularies/words/${encodeURIComponent(wordId)}`, { method: "DELETE" }),
  addPublicWordToCollection: (vocabId: string, wordId: number) =>
    apiRequest(`/personal-vocabularies/collections/${encodeURIComponent(vocabId)}/${wordId}`, {
      method: "PUT",
    }),
  addCustomWord: (
    vocabId: string,
    payload: { word: string; phonetic?: string; meaning?: string; example?: string }
  ) =>
    apiRequest<{ success: boolean; data: any }>(
      `/personal-vocabularies/${encodeURIComponent(vocabId)}/words`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  removePublicWordFromCollection: (vocabId: string, wordId: number) =>
    apiRequest(`/personal-vocabularies/collections/${encodeURIComponent(vocabId)}/${wordId}`, {
      method: "DELETE",
    }),
  resolveBatch: (text: string, vocabId?: string) =>
    apiRequest<{
      success: boolean;
      data: {
        summary: {
          raw_count: number;
          unique_count: number;
          duplicate_in_input: number;
          already_in_vocab: number;
          auto_enriched: number;
          unmatched: number;
        };
        items: {
          word: string;
          phonetic: string;
          meaning: string;
          example: string;
          source_books: string[];
          etymology_hint: string;
          matched_catalog: boolean;
          already_in_vocab: boolean;
        }[];
      };
    }>("/personal-vocabularies/resolve-batch", {
      method: "POST",
      body: JSON.stringify({ text, vocab_id: vocabId }),
    }),
  importStructured: (
    vocabId: string,
    items: { word: string; phonetic?: string; meaning?: string; example?: string }[],
    skipDuplicates = true
  ) =>
    apiRequest<{
      success: boolean;
      data: { imported: number; skipped_duplicates: number; items: any[] };
    }>(`/personal-vocabularies/${encodeURIComponent(vocabId)}/import`, {
      method: "POST",
      body: JSON.stringify({ items, skip_duplicates: skipDuplicates }),
    }),
  parseFile: async (file: File, vocabId?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (vocabId) fd.append("vocab_id", vocabId);
    const res = await fetch(`${API_BASE}/personal-vocabularies/parse-file`, {
      method: "POST",
      body: fd,
      credentials: "include",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message || `解析失败 (${res.status})`);
    }
    return json as {
      success: boolean;
      data: {
        detected_format: string;
        format_label: string;
        suggested_deck_name: string;
        warning: string | null;
        summary: {
          raw_count: number;
          unique_count: number;
          duplicate_in_input: number;
          already_in_vocab: number;
          auto_enriched: number;
          unmatched: number;
        };
        items: {
          word: string;
          phonetic: string;
          meaning: string;
          example: string;
          tag: string;
          source_books: string[];
          etymology_hint: string;
          matched_catalog: boolean;
          already_in_vocab: boolean;
        }[];
      };
    };
  },
  exportUrl: (id: string, format: "apkg" | "eudic-csv" | "eudic-txt" | "maimemo") =>
    `/api/personal-vocabularies/${encodeURIComponent(id)}/export?format=${format}`,
  templateUrl: (format: "csv" | "txt") => `/api/personal-vocabularies/import-template?format=${format}`,
};

export const adminApi = {
  getOverview: () => apiRequest<{ success: boolean; data: any }>("/admin/statistics/overview"),
  getErrors: () => apiRequest<{ success: boolean; data: any }>("/admin/errors"),
};

export const flashcardsApi = {
  getQueue: (params?: {
    source?: "due" | "public" | "new_words" | "wrong_words" | "personal";
    vocab?: string;
    mode?: "en2zh" | "zh2en" | "audio" | "cloze";
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.source) sp.set("source", params.source);
    if (params?.vocab) sp.set("vocab", params.vocab);
    if (params?.mode) sp.set("mode", params.mode);
    if (params?.limit) sp.set("limit", String(params.limit));
    const q = sp.toString();
    return apiRequest<{ success: boolean; data: any }>(`/flashcards/queue${q ? `?${q}` : ""}`, {
      cache: "no-store",
    });
  },
  submitReview: (payload: {
    review_event_id: string;
    card_id: string;
    word_id?: number | null;
    personal_word_id?: string | null;
    word: string;
    vocabulary_id: string;
    mode: "en2zh" | "zh2en" | "audio" | "cloze";
    rating: "Again" | "Hard" | "Good" | "Easy";
    hint_level?: number;
    response_ms?: number;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/flashcards/review", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  undoReview: (logId: string) =>
    apiRequest<{ success: boolean; data: any }>("/flashcards/undo", {
      method: "POST",
      body: JSON.stringify({ log_id: logId }),
    }),
  getSettings: () =>
    apiRequest<{ success: boolean; data: any }>("/flashcards/settings", {
      cache: "no-store",
    }),
  saveSettings: (patch: Record<string, any>) =>
    apiRequest<{ success: boolean; data: any }>("/flashcards/settings", {
      method: "PUT",
      body: JSON.stringify(patch),
    }),
  getStats: () =>
    apiRequest<{ success: boolean; data: any }>("/flashcards/stats", {
      cache: "no-store",
    }),
};

export const dramaTheaterApi = {
  generateScene: (payload: {
    word_id?: number;
    word: string;
    phonetic?: string;
    pos?: string;
    meaning?: string;
    example?: string;
    example_cn?: string;
    genre: string;
    force_refresh?: boolean;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/ai/drama-scene", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listBatchStories: () =>
    apiRequest<{ success: boolean; data: any[] }>("/ai/batch-story", {
      cache: "no-store",
    }),
  deleteBatchStory: (id: string) =>
    apiRequest(`/ai/batch-story?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  testAiConnection: (payload?: { baseUrl?: string; apiKey?: string; model?: string }) =>
    apiRequest<{ success: boolean; data: { model: string; latency_ms: number; reply: string } }>(
      "/ai/settings/test",
      {
        method: "POST",
        body: JSON.stringify(payload || {}),
      }
    ),
};

export const etymologyApi = {
  getMuseum: (params?: { book?: string; seed?: number }) => {
    const sp = new URLSearchParams();
    if (params?.book) sp.set("book", params.book);
    if (params?.seed) sp.set("seed", String(params.seed));
    const q = sp.toString();
    return apiRequest<{ success: boolean; data: any }>(
      `/etymology/museum${q ? `?${q}` : ""}`,
      {
        cache: "no-store",
      }
    );
  },
  lookup: (payload: {
    word?: string;
    word_id?: number;
    phonetic?: string;
    meaning?: string;
    force_refresh?: boolean;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/etymology/lookup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getBookmarks: () =>
    apiRequest<{ success: boolean; data: any[] }>("/etymology/bookmarks", {
      cache: "no-store",
    }),
  addBookmark: (payload: {
    word: string;
    phonetic?: string;
    meaning?: string;
    hook?: string;
    word_id?: number | null;
    sync_new_word?: boolean;
  }) =>
    apiRequest<{ success: boolean; data: any }>("/etymology/bookmarks", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  removeBookmark: (word: string) =>
    apiRequest<{ success: boolean; data: any }>(
      `/etymology/bookmarks?word=${encodeURIComponent(word)}`,
      { method: "DELETE" }
    ),
  getRootFamily: (part: string, exclude = "", limit = 12) =>
    apiRequest<{
      success: boolean;
      data: {
        queryPart: string;
        rule: { part: string; gloss: string; origin: string; kind: string } | null;
        words: { word: string; phonetic: string; meaning: string; book: string }[];
      };
    }>(
      `/etymology/root-family?part=${encodeURIComponent(part)}&exclude=${encodeURIComponent(
        exclude
      )}&limit=${limit}`
    ),
  askCurator: (payload: {
    word: string;
    preset?: string;
    question?: string;
    meaning?: string;
    hook?: string;
  }) =>
    apiRequest<{
      success: boolean;
      data: { answer: string; cached: boolean; source_type: string; quota_notice?: string };
    }>("/etymology/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export async function streamBatchStory(
  payload: {
    words: { word: string; phonetic?: string; meaning?: string; word_id?: number | null }[];
    genre: string;
  },
  callbacks: {
    onStart?: (meta: any) => void;
    onChunk: (delta: string) => void;
    onDone?: (story: any) => void;
    onError?: (err: string) => void;
  },
  signal?: AbortSignal
) {
  const token = authStorage.getToken();
  try {
    const res = await fetch(`${API_BASE}/ai/batch-story`, {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok || !res.body) {
      callbacks.onError?.(`生成串烧短剧失败 (${res.status})`);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let eventName = "message";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trimEnd();
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          const raw = line.slice(5).trim();
          try {
            const parsed = JSON.parse(raw);
            if (eventName === "start") callbacks.onStart?.(parsed);
            else if (eventName === "chunk" && parsed.delta) callbacks.onChunk(parsed.delta);
            else if (eventName === "done") callbacks.onDone?.(parsed.data);
            else if (eventName === "error") callbacks.onError?.(parsed.message || "生成失败");
          } catch {}
        }
      }
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return;
    callbacks.onError?.(err?.message || "串烧短剧流式请求中断");
  }
}

export async function streamUniversalAiMemory(
  payload: {
    wordId?: number;
    word: string;
    phonetic?: string;
    meaning?: string;
    example?: string;
    example_cn?: string;
    storyStyle: string;
    forceRefresh?: boolean;
  },
  callbacks: {
    onChunk: (delta: string) => void;
    onDone?: (payload: any) => void;
    onError?: (err: string) => void;
  },
  signal?: AbortSignal
) {
  const token = authStorage.getToken();
  try {
    const res = await fetch(`${API_BASE}/words/ai-memory`, {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        word_id: payload.wordId,
        word: payload.word,
        phonetic: payload.phonetic,
        meaning: payload.meaning,
        example: payload.example,
        example_cn: payload.example_cn,
        story_style: payload.storyStyle,
        force_refresh: Boolean(payload.forceRefresh),
      }),
    });

    if (!res.ok || !res.body) {
      callbacks.onError?.(`AI 助记生成失败 (${res.status})`);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let eventName = "message";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trimEnd();
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          const raw = line.slice(5).trim();
          try {
            const parsed = JSON.parse(raw);
            if (eventName === "chunk" && parsed.delta) {
              callbacks.onChunk(parsed.delta);
            } else if (eventName === "done") {
              callbacks.onDone?.(parsed);
            } else if (eventName === "error") {
              callbacks.onError?.(parsed.message || "生成失败");
            }
          } catch {}
        }
      }
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return;
    callbacks.onError?.(err?.message || "AI 助记请求中断");
  }
}

export async function streamAiMemory(
  wordId: number,
  storyStyle: string,
  callbacks: {
    onStart?: (meta: any) => void;
    onChunk: (delta: string) => void;
    onDone?: (payload: any) => void;
    onError?: (err: string) => void;
  },
  signal?: AbortSignal
) {
  const token = authStorage.getToken();
  const res = await fetch(`${API_BASE}/vocabularies/words/${wordId}/ai-memory`, {
    method: "POST",
    credentials: "include",
    signal,
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ story_style: storyStyle }),
  });

  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => "");
    callbacks.onError?.(txt || `流式请求失败 (${res.status})`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";

  const processBlock = (block: string) => {
    const lines = block.split("\n");
    let ev = "message";
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith("event:")) ev = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
    }
    const raw = dataLines.join("\n");
    if (!raw) return;
    let parsed: any = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {}
    if (ev === "start") callbacks.onStart?.(parsed);
    else if (ev === "chunk") callbacks.onChunk(parsed?.delta ?? parsed?.text ?? String(parsed));
    else if (ev === "done") callbacks.onDone?.(parsed);
    else if (ev === "error") callbacks.onError?.(parsed?.message || "生成失败");
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    const parts = buf.split("\n\n");
    buf = parts.pop() || "";
    for (const p of parts) {
      if (p.trim()) processBlock(p);
    }
  }
  if (buf.trim()) processBlock(buf);
}
