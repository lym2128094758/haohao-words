// Offline Local Cache Library (IELTS AI Reports + Etymology Notes) &
// Unified Markdown Study Notebook Exporter (Obsidian / Notion / Typora Ready)

import { loadExamPlan, computeDaysLeft } from "./exam-plan";
import {
  buildDiagnosisFromEntries,
  loadLocalStubbornEntries,
  SPELLING_PATHOLOGY_META,
  StubbornDiagnosisPayload,
} from "./spelling-pathology";

export const IELTS_AI_REPORTS_KEY = "haohao_ielts_ai_reports_v1";
export const ETYMOLOGY_CACHE_KEY = "haohao_etymology_cache_v1";
const GUEST_WRONG_SENTENCES_KEY = "haohao_guest_wrong_sentences_v1";

export interface CachedIeltsReport {
  id: string;
  promptId: string;
  task: "Task 1" | "Task 2";
  promptTitle?: string;
  prompt: string;
  essay: string;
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
  savedAt: string;
}

export interface CachedEtymologyNote {
  word: string;
  phonetic?: string;
  meaning?: string;
  hook?: string;
  narrative?: string;
  morphemes?: { part: string; gloss: string; origin?: string }[];
  bookmarked?: boolean;
  savedAt: string;
}

export function loadCachedIeltsReports(): CachedIeltsReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(IELTS_AI_REPORTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveCachedIeltsReport(
  report: Omit<CachedIeltsReport, "id" | "savedAt">
): CachedIeltsReport {
  const record: CachedIeltsReport = {
    ...report,
    id: `ielts_${report.promptId}_${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      const existing = loadCachedIeltsReports().filter((r) => r.promptId !== report.promptId);
      const next = [record, ...existing].slice(0, 25);
      localStorage.setItem(IELTS_AI_REPORTS_KEY, JSON.stringify(next));
    } catch {}
  }
  return record;
}

export function findCachedIeltsReportByPrompt(promptId: string): CachedIeltsReport | null {
  return loadCachedIeltsReports().find((r) => r.promptId === promptId) || null;
}

export function loadCachedEtymologyNotes(): CachedEtymologyNote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ETYMOLOGY_CACHE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveCachedEtymologyNote(note: Omit<CachedEtymologyNote, "savedAt">): void {
  if (typeof window === "undefined" || !note.word?.trim()) return;
  try {
    const lw = note.word.trim().toLowerCase();
    const list = loadCachedEtymologyNotes();
    const prev = list.find((x) => x.word.toLowerCase() === lw);
    const merged: CachedEtymologyNote = {
      word: note.word.trim(),
      phonetic: note.phonetic || prev?.phonetic || "",
      meaning: note.meaning || prev?.meaning || "",
      hook: note.hook || prev?.hook || "",
      narrative: note.narrative || prev?.narrative || "",
      morphemes: note.morphemes?.length ? note.morphemes : prev?.morphemes || [],
      bookmarked: note.bookmarked ?? prev?.bookmarked ?? false,
      savedAt: new Date().toISOString(),
    };
    const next = [merged, ...list.filter((x) => x.word.toLowerCase() !== lw)].slice(0, 60);
    localStorage.setItem(ETYMOLOGY_CACHE_KEY, JSON.stringify(next));
  } catch {}
}

function escapeMdTable(val: string): string {
  return String(val || "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function triggerMarkdownDownload(content: string, filename: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatIeltsReportMarkdown(report: CachedIeltsReport): string {
  const lines: string[] = [];
  lines.push(`### ${report.task}${report.promptTitle ? ` · ${report.promptTitle}` : ""}（Band ${report.overall_band}）`);
  lines.push(`- 批改时间：${report.savedAt.slice(0, 16).replace("T", " ")}${report.model ? ` · 模型：\`${report.model}\`` : ""}`);
  lines.push("");
  lines.push(`> **题目**：${report.prompt}`);
  lines.push("");
  lines.push("| 评分维度 | 分数 | 考官点评 |");
  lines.push("| :--- | :---: | :--- |");
  const cr = report.criteria;
  for (const item of [cr.tr, cr.cc, cr.lr, cr.gra]) {
    if (!item) continue;
    lines.push(`| ${escapeMdTable(item.label)} | **${item.band}** | ${escapeMdTable(item.comment)} |`);
  }
  lines.push("");
  if (report.strengths?.length) {
    lines.push("**亮点肯定**");
    for (const s of report.strengths) lines.push(`- ${s}`);
    lines.push("");
  }
  if (report.corrections?.length) {
    lines.push("**逐句精批与提分改写**");
    for (const c of report.corrections) {
      lines.push(`- [${c.category || "表达"}] ~~${c.original}~~ → **${c.improved}**`);
      if (c.issue) lines.push(`  - 问题分析：${c.issue}`);
    }
    lines.push("");
  }
  if (report.upgraded_paragraph) {
    lines.push("**Band 7.5+ 升格示范段**");
    lines.push(`> ${report.upgraded_paragraph.replace(/\r?\n/g, "\n> ")}`);
    lines.push("");
  }
  if (report.action_plan?.length) {
    lines.push("**下一步提分行动清单**");
    for (const a of report.action_plan) lines.push(`- [ ] ${a}`);
    lines.push("");
  }
  lines.push("<details><summary>展开我的原始作文草稿</summary>");
  lines.push("");
  lines.push(report.essay);
  lines.push("");
  lines.push("</details>");
  lines.push("");
  return lines.join("\n");
}

export function exportSingleIeltsReportMarkdown(report: CachedIeltsReport): string {
  const date = new Date().toISOString().slice(0, 10);
  const md = [
    "---",
    `title: 雅思写作考官精批报告 (${report.task} · Band ${report.overall_band})`,
    `created: ${date}`,
    "tags: [ielts-writing, haohao-words]",
    "---",
    "",
    "# 雅思写作 AI 考官四维批改笔记",
    "",
    formatIeltsReportMarkdown(report),
  ].join("\n");
  const filename = `haohao-ielts-${report.task.toLowerCase().replace(/\s+/g, "")}-${date}.md`;
  triggerMarkdownDownload(md, filename);
  return filename;
}

export interface NotebookExportSources {
  overview?: {
    mastered_words?: number;
    learning_words?: number;
    streak_days?: number;
    total_focus_minutes?: number;
  } | null;
  stubbornDiagnosis?: StubbornDiagnosisPayload | null;
  etymologyBookmarks?: {
    word: string;
    phonetic?: string;
    meaning?: string;
    hook?: string;
    added_at?: string;
  }[];
  wrongSentences?: {
    sentence: string;
    translation?: string;
    word?: string;
    reasons?: string[];
    wrong_count?: number;
  }[];
}

export function buildStudyNotebookMarkdown(sources: NotebookExportSources = {}): {
  markdown: string;
  totalItems: number;
  sectionCounts: {
    stubborn: number;
    etymology: number;
    sentences: number;
    ieltsReports: number;
    ieltsDrafts: number;
  };
} {
  const date = new Date().toISOString().slice(0, 10);
  const plan = loadExamPlan();
  const daysLeft = computeDaysLeft(plan.examDate);

  // 1. Merge stubborn words (server + local)
  const localStubborn = loadLocalStubbornEntries();
  const stubbornDiag =
    sources.stubbornDiagnosis && sources.stubbornDiagnosis.total_stubborn > 0
      ? sources.stubbornDiagnosis
      : buildDiagnosisFromEntries(localStubborn);
  const stubbornList = stubbornDiag.top_words.slice(0, 15);

  // 2. Merge etymology bookmarks + local cached etymology notes
  const cachedEtym = loadCachedEtymologyNotes();
  const etymMap = new Map<string, CachedEtymologyNote>();
  for (const bm of sources.etymologyBookmarks || []) {
    const lw = bm.word.toLowerCase();
    etymMap.set(lw, {
      word: bm.word,
      phonetic: bm.phonetic || "",
      meaning: bm.meaning || "",
      hook: bm.hook || "",
      bookmarked: true,
      savedAt: bm.added_at || new Date().toISOString(),
    });
  }
  for (const c of cachedEtym) {
    const lw = c.word.toLowerCase();
    const prev = etymMap.get(lw);
    if (prev) {
      etymMap.set(lw, {
        ...prev,
        phonetic: prev.phonetic || c.phonetic,
        meaning: prev.meaning || c.meaning,
        hook: prev.hook || c.hook,
        narrative: c.narrative || prev.narrative,
        morphemes: c.morphemes?.length ? c.morphemes : prev.morphemes,
      });
    } else {
      etymMap.set(lw, c);
    }
  }
  const etymList = Array.from(etymMap.values()).slice(0, 40);

  // 3. Merge wrong sentences (server + guest local)
  const sentenceMap = new Map<
    string,
    { sentence: string; translation: string; word: string; reasons: string[]; wrong_count: number }
  >();
  for (const s of sources.wrongSentences || []) {
    const key = s.sentence.trim().toLowerCase();
    if (!key) continue;
    sentenceMap.set(key, {
      sentence: s.sentence.trim(),
      translation: s.translation || "",
      word: s.word || "",
      reasons: Array.isArray(s.reasons) ? s.reasons : [],
      wrong_count: s.wrong_count || 1,
    });
  }
  if (typeof window !== "undefined") {
    try {
      const rawGuestWs = localStorage.getItem(GUEST_WRONG_SENTENCES_KEY);
      const guestWs = rawGuestWs ? JSON.parse(rawGuestWs) : [];
      if (Array.isArray(guestWs)) {
        for (const s of guestWs) {
          const sent = String(s?.sentence || s?.example || "").trim();
          const key = sent.toLowerCase();
          if (!key || sentenceMap.has(key)) continue;
          sentenceMap.set(key, {
            sentence: sent,
            translation: String(s?.translation || s?.example_cn || ""),
            word: String(s?.word || ""),
            reasons: Array.isArray(s?.reasons) ? s.reasons : [],
            wrong_count: Number(s?.wrong_count || 1),
          });
        }
      }
    } catch {}
  }
  const sentenceList = Array.from(sentenceMap.values()).slice(0, 60);

  // 4. IELTS AI grading reports + raw local essay drafts
  const ieltsReports = loadCachedIeltsReports();
  const ieltsDrafts: { key: string; content: string }[] = [];
  if (typeof window !== "undefined") {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith("haohao_ielts_essay_")) continue;
      const val = (localStorage.getItem(k) || "").trim();
      if (val.length >= 20) {
        ieltsDrafts.push({ key: k.replace(/^haohao_ielts_essay_/, ""), content: val });
      }
    }
  }

  const lines: string[] = [];
  lines.push("---");
  lines.push(`title: 好好记单词 · 英语备考复习笔记本 (${date})`);
  lines.push(`created: ${date}`);
  lines.push(`exam_target: ${plan.examName}`);
  lines.push(`exam_date: ${plan.examDate}`);
  lines.push("tags: [english-study, haohao-words, vocabulary, ielts]");
  lines.push("---");
  lines.push("");
  lines.push(`# 好好记单词 · 个人备考复习笔记本`);
  lines.push("");
  lines.push(`> 导出日期：${date} · 适用于 Obsidian / Notion / Typora 直接导入阅读`);
  lines.push("");

  // Section 1: Overview & Exam Plan
  lines.push("## 1. 备考目标与学习概览");
  lines.push("");
  lines.push(`- **目标考试**：${plan.examName}（考试日 \`${plan.examDate}\`，剩余 **${daysLeft} 天**）`);
  lines.push(`- **主攻词书**：${plan.targetBookName}`);
  if (sources.overview) {
    lines.push(
      `- **云端进度**：已掌握 **${sources.overview.mastered_words || 0}** 词 · 学习中 **${
        sources.overview.learning_words || 0
      }** 词 · 连续打卡 **${sources.overview.streak_days || 0}** 天 · 专注 **${
        sources.overview.total_focus_minutes || 0
      }** 分钟`
    );
  }
  lines.push("");

  // Section 2: Stubborn Words & Spelling Pathology
  lines.push(`## 2. 顽固错词与拼写病理诊断（${stubbornList.length} 词）`);
  lines.push("");
  if (stubbornList.length > 0) {
    if (stubbornDiag.primary_pathology) {
      lines.push(
        `> **头号拼写病灶**：${stubbornDiag.primary_pathology.label} — ${stubbornDiag.primary_pathology.tip}`
      );
      lines.push("");
    }
    lines.push("| 单词 | 音标 | 中文释义 | 错次 | 拼写病理 | 曾误拼 |");
    lines.push("| :--- | :--- | :--- | :---: | :--- | :--- |");
    for (const w of stubbornList) {
      const pLabel = SPELLING_PATHOLOGY_META[w.pathology]?.shortLabel || w.pathology;
      lines.push(
        `| **${escapeMdTable(w.word)}** | ${escapeMdTable(w.phonetic)} | ${escapeMdTable(
          w.meaning
        )} | ${w.wrong_count} | ${escapeMdTable(pLabel)} | ${
          w.recent_typos[0] ? `\`${escapeMdTable(w.recent_typos[0])}\`` : "—"
        } |`
      );
    }
  } else {
    lines.push("_暂无顽固错词记录，完成听写后会自动归档在此。_");
  }
  lines.push("");

  // Section 3: Etymology Collection
  lines.push(`## 3. 词源典故记忆本（${etymList.length} 词）`);
  lines.push("");
  if (etymList.length > 0) {
    for (const item of etymList) {
      lines.push(
        `### ${item.word}${item.phonetic ? ` \`${item.phonetic}\`` : ""}${
          item.bookmarked ? " ★" : ""
        }`
      );
      if (item.meaning) lines.push(`- **释义**：${item.meaning}`);
      if (item.hook) lines.push(`> ${item.hook}`);
      if (item.morphemes?.length) {
        lines.push(
          `- **词根拆解**：${item.morphemes
            .map((m) => `\`${m.part}\`（${m.gloss}）`)
            .join(" + ")}`
        );
      }
      if (item.narrative) {
        lines.push("");
        lines.push(item.narrative);
      }
      lines.push("");
    }
  } else {
    lines.push("_暂无已缓存或收藏的词源卡片。前往「词源博物馆」浏览或收藏后会自动同步到此。_");
    lines.push("");
  }

  // Section 4: Listening Wrong Sentences
  lines.push(`## 4. 精听错句本（${sentenceList.length} 句）`);
  lines.push("");
  if (sentenceList.length > 0) {
    sentenceList.forEach((s, idx) => {
      lines.push(`${idx + 1}. **${s.sentence}**`);
      if (s.translation) lines.push(`   - 译文：${s.translation}`);
      const metaParts: string[] = [];
      if (s.word) metaParts.push(`核心词：\`${s.word}\``);
      if (s.wrong_count > 1) metaParts.push(`累计错 ${s.wrong_count} 次`);
      if (s.reasons.length) metaParts.push(`听错归因：${s.reasons.join("、")}`);
      if (metaParts.length) lines.push(`   - ${metaParts.join(" · ")}`);
    });
  } else {
    lines.push("_暂无精听错句记录。_");
  }
  lines.push("");

  // Section 5: IELTS AI Examiner Grading Reports & Essay Drafts
  lines.push(`## 5. 雅思写作 AI 考官精批与作文草稿（${ieltsReports.length} 份报告 / ${ieltsDrafts.length} 篇草稿）`);
  lines.push("");
  if (ieltsReports.length > 0) {
    for (const r of ieltsReports) {
      lines.push(formatIeltsReportMarkdown(r));
    }
  }
  if (ieltsDrafts.length > 0) {
    lines.push("### 本地作文草稿归档");
    lines.push("");
    for (const d of ieltsDrafts) {
      lines.push(`#### 草稿：\`${d.key}\``);
      lines.push("");
      lines.push(d.content);
      lines.push("");
    }
  }
  if (!ieltsReports.length && !ieltsDrafts.length) {
    lines.push("_暂无雅思写作批改报告或作文草稿。前往「雅思专区」写作批改后会自动离线缓存。_");
    lines.push("");
  }

  const totalItems =
    stubbornList.length + etymList.length + sentenceList.length + ieltsReports.length + ieltsDrafts.length;

  return {
    markdown: lines.join("\n"),
    totalItems,
    sectionCounts: {
      stubborn: stubbornList.length,
      etymology: etymList.length,
      sentences: sentenceList.length,
      ieltsReports: ieltsReports.length,
      ieltsDrafts: ieltsDrafts.length,
    },
  };
}

export function downloadStudyNotebookMarkdown(sources: NotebookExportSources = {}): {
  filename: string;
  totalItems: number;
  sectionCounts: {
    stubborn: number;
    etymology: number;
    sentences: number;
    ieltsReports: number;
    ieltsDrafts: number;
  };
} {
  const { markdown, totalItems, sectionCounts } = buildStudyNotebookMarkdown(sources);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `haohao-study-notebook-${date}.md`;
  triggerMarkdownDownload(markdown, filename);
  return { filename, totalItems, sectionCounts };
}
