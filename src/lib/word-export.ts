// Reusable Word List Exporters:
// 1) Excel-ready UTF-8 BOM CSV
// 2) Anki Desktop / AnkiDroid .tsv deck
// 3) Printable A4 Dictation Worksheet (Front: blanks + Chinese; Back: Answer Key)

export interface ExportWordItem {
  word: string;
  phonetic?: string;
  meaning?: string;
  example?: string;
  tag?: string;
}

function escapeCsvCell(val: string): string {
  const s = String(val || "").replace(/\r?\n/g, " ");
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeHtml(val: string): string {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(base: string): string {
  return (base || "haohao-words").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 60);
}

/**
 * Download Excel-friendly UTF-8 BOM CSV.
 */
export function exportWordListCsv(items: ExportWordItem[], filenameBase: string): void {
  if (!items.length) return;
  const header = ["序号", "单词", "音标", "中文释义", "例句", "来源/标签"];
  const rows = items.map((w, idx) => [
    String(idx + 1),
    w.word,
    w.phonetic || "",
    w.meaning || "",
    w.example || "",
    w.tag || "",
  ]);
  const csv =
    "\uFEFF" +
    [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  triggerDownload(csv, `${sanitizeFilename(filenameBase)}.csv`, "text/csv;charset=utf-8");
}

/**
 * Download Anki-compatible tab-separated .tsv file.
 * Format: Front (word + phonetic) \t Back (meaning + example) \t Tags
 */
export function exportWordListAnkiTsv(items: ExportWordItem[], filenameBase: string): void {
  if (!items.length) return;
  const cleanTab = (s: string) => String(s || "").replace(/[\t\r\n]+/g, " ").trim();
  const lines = [
    "#separator:tab",
    "#html:true",
    "#tags column:3",
    "#columns:Front\tBack\tTags",
    ...items.map((w) => {
      const front = `<b>${escapeHtml(cleanTab(w.word))}</b>${
        w.phonetic ? `<br><span style="color:#666;font-size:13px">${escapeHtml(cleanTab(w.phonetic))}</span>` : ""
      }`;
      const back = `${escapeHtml(cleanTab(w.meaning || ""))}${
        w.example ? `<br><br><i>${escapeHtml(cleanTab(w.example))}</i>` : ""
      }`;
      const tag = cleanTab(w.tag || "haohao-words").replace(/\s+/g, "_");
      return `${front}\t${back}\t${tag}`;
    }),
  ];
  triggerDownload(
    lines.join("\n"),
    `${sanitizeFilename(filenameBase)}_anki.tsv`,
    "text/tab-separated-values;charset=utf-8"
  );
}

/**
 * Download Eudic (欧路词典) compatible CSV wordbook (UTF-8 BOM).
 */
export function exportWordListEudicCsv(items: ExportWordItem[], filenameBase: string): void {
  if (!items.length) return;
  const header = ["序号", "单词", "音标", "解释", "例句", "生词本"];
  const rows = items.map((w, idx) => [
    String(idx + 1),
    w.word,
    w.phonetic || "",
    w.meaning || "",
    w.example || "",
    w.tag || filenameBase,
  ]);
  const csv =
    "\uFEFF" +
    [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  triggerDownload(csv, `${sanitizeFilename(filenameBase)}_eudic.csv`, "text/csv;charset=utf-8");
}

/**
 * Download MaiMemo (墨墨背单词) compatible grouped TXT (#List 1, #List 2...).
 */
export function exportWordListMaiMemoTxt(
  items: ExportWordItem[],
  filenameBase: string,
  chapterSize = 50
): void {
  if (!items.length) return;
  const lines: string[] = [];
  for (let i = 0; i < items.length; i += chapterSize) {
    lines.push(`#List ${Math.floor(i / chapterSize) + 1}`);
    for (const w of items.slice(i, i + chapterSize)) {
      if (w.word.trim()) lines.push(w.word.trim());
    }
    lines.push("");
  }
  triggerDownload(
    lines.join("\r\n"),
    `${sanitizeFilename(filenameBase)}_maimemo.txt`,
    "text/plain;charset=utf-8"
  );
}

/**
 * Open a clean A4 Printable Dictation Worksheet (Page 1: Blanks; Page 2: Answer Key)
 * ready for physical printing or "Save as PDF".
 */
export function openPrintableDictationSheet(
  items: ExportWordItem[],
  title: string,
  opts: { showPhonetic?: boolean } = {}
): boolean {
  if (!items.length || typeof window === "undefined") return false;
  const showPhonetic = opts.showPhonetic ?? false;
  const today = new Date().toISOString().slice(0, 10);

  const testRows = items
    .map(
      (w, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td class="meaning">
          <div>${escapeHtml((w.meaning || "").slice(0, 48))}</div>
          ${showPhonetic && w.phonetic ? `<div class="ph">${escapeHtml(w.phonetic)}</div>` : ""}
        </td>
        <td class="blank"><div class="line"></div></td>
      </tr>`
    )
    .join("");

  const answerRows = items
    .map(
      (w, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td class="ans-word"><strong>${escapeHtml(w.word)}</strong> ${
          w.phonetic ? `<span class="ph">${escapeHtml(w.phonetic)}</span>` : ""
        }</td>
        <td class="ans-meaning">${escapeHtml((w.meaning || "").slice(0, 64))}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} - 好好记单词 A4 默写卷</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #111318;
      background: #f5f7fb;
    }
    .toolbar {
      max-width: 794px;
      margin: 0 auto 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #fff;
      padding: 12px 18px;
      border-radius: 14px;
      box-shadow: 0 4px 16px rgba(15,23,42,0.06);
    }
    .toolbar button {
      border: none;
      background: #1d1d1f;
      color: #fff;
      padding: 8px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .sheet {
      max-width: 794px;
      margin: 0 auto 24px;
      background: #fff;
      padding: 26px 28px;
      border-radius: 12px;
      box-shadow: 0 6px 24px rgba(15,23,42,0.06);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #1d1d1f;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .header h1 { margin: 0; font-size: 20px; }
    .meta { font-size: 12px; color: #52525b; display: flex; gap: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { padding: 7px 6px; border-bottom: 1px solid #e5e7eb; vertical-align: bottom; text-align: left; }
    th { font-size: 11px; color: #6b7280; font-weight: 600; border-bottom: 1.5px solid #cbd5e1; }
    .num { width: 34px; color: #6b7280; font-family: ui-monospace, monospace; }
    .meaning { width: 52%; line-height: 1.4; }
    .blank { width: 42%; }
    .line { border-bottom: 1px solid #334155; height: 20px; width: 100%; }
    .ph { font-size: 11px; color: #64748b; font-family: ui-monospace, monospace; margin-top: 2px; }
    .ans-word { width: 40%; font-size: 13.5px; }
    .ans-meaning { width: 54%; color: #334155; }
    .page-break { page-break-before: always; break-before: page; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .sheet { box-shadow: none; border-radius: 0; margin: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span style="font-size:13px;color:#52525b">共 ${items.length} 词 · 第 1 页为默写自测卷，第 2 页为标准核对答案</span>
    <button onclick="window.print()">打印 / 另存为 PDF</button>
  </div>

  <section class="sheet">
    <div class="header">
      <div>
        <h1>${escapeHtml(title)} · 默写自测卷</h1>
        <div style="font-size:11px;color:#64748b;margin-top:4px">好好记单词 · 纸笔手写默写巩固</div>
      </div>
      <div class="meta">
        <span>日期：${today}</span>
        <span>词数：${items.length} 词</span>
        <span>得分：_____ / ${items.length}</span>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>中文释义${showPhonetic ? " & 音标提示" : ""}</th>
          <th>英文拼写（手写区）</th>
        </tr>
      </thead>
      <tbody>${testRows}</tbody>
    </table>
  </section>

  <section class="sheet page-break">
    <div class="header">
      <div>
        <h1>${escapeHtml(title)} · 标准核对答案</h1>
        <div style="font-size:11px;color:#64748b;margin-top:4px">默写完成后对照红笔订正</div>
      </div>
      <div class="meta">
        <span>日期：${today}</span>
        <span>共 ${items.length} 词</span>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>标准拼写 & 音标</th>
          <th>中文释义</th>
        </tr>
      </thead>
      <tbody>${answerRows}</tbody>
    </table>
  </section>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

export interface ExportSentenceItem {
  sentence: string;
  translation?: string;
  word?: string;
  reasons?: string[];
  wrong_count?: number;
}

/**
 * Export wrong / curated sentences as an Anki-ready .tsv deck.
 * Front: Chinese meaning + optional core-word cue; Back: Full English sentence.
 */
export function exportSentenceListAnkiTsv(
  items: ExportSentenceItem[],
  filenameBase: string
): void {
  if (!items.length) return;
  const cleanTab = (s: string) => String(s || "").replace(/[\t\r\n]+/g, " ").trim();
  const lines = [
    "#separator:tab",
    "#html:true",
    "#columns:Front\tBack\tTags",
    ...items.map((item) => {
      const front = `${escapeHtml(cleanTab(item.translation || "请听写/默写对应英文句子"))}${
        item.word
          ? `<br><span style="color:#0066d6;font-size:12px">核心词提示：${escapeHtml(cleanTab(item.word))}</span>`
          : ""
      }`;
      const back = `<b>${escapeHtml(cleanTab(item.sentence))}</b>${
        item.reasons?.length
          ? `<br><span style="color:#b45309;font-size:12px">归因：${escapeHtml(item.reasons.join(" · "))}</span>`
          : ""
      }`;
      return `${front}\t${back}\thaohao_sentences`;
    }),
  ];
  triggerDownload(
    lines.join("\n"),
    `${sanitizeFilename(filenameBase)}_anki.tsv`,
    "text/tab-separated-values;charset=utf-8"
  );
}

/**
 * Open a clean A4 Printable Bilingual Sentence Dictation Sheet
 * (Page 1: Chinese prompts + double writing lines; Page 2: English Answer Key).
 */
export function openPrintableSentenceSheet(
  items: ExportSentenceItem[],
  title: string
): boolean {
  if (!items.length || typeof window === "undefined") return false;
  const today = new Date().toISOString().slice(0, 10);

  const testBlocks = items
    .map(
      (item, idx) => `
      <div class="sent-item">
        <div class="sent-prompt">
          <span class="num">${idx + 1}.</span>
          <span>${escapeHtml(item.translation || "（听音默写完整英文句子）")}</span>
          ${item.word ? `<span class="cue">关键词：${escapeHtml(item.word)}</span>` : ""}
        </div>
        <div class="write-line"></div>
        <div class="write-line"></div>
      </div>`
    )
    .join("");

  const answerBlocks = items
    .map(
      (item, idx) => `
      <div class="ans-item">
        <div><span class="num">${idx + 1}.</span> <strong>${escapeHtml(item.sentence)}</strong></div>
        ${item.translation ? `<div class="ans-cn">${escapeHtml(item.translation)}</div>` : ""}
      </div>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} - 句子默写卷</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #111827; margin: 0; padding: 24px; background: #f3f4f6; }
    .toolbar { max-width: 820px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .toolbar button { background: #111827; color: #fff; border: none; border-radius: 999px; padding: 9px 20px; font-size: 13px; font-weight: 600; cursor: pointer; }
    .sheet { max-width: 820px; margin: 0 auto 24px; background: #fff; padding: 32px 36px; border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,0.06); }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 20px; }
    .meta { font-size: 12px; color: #4b5563; display: flex; gap: 16px; }
    .sent-item { margin-bottom: 16px; page-break-inside: avoid; }
    .sent-prompt { font-size: 13px; line-height: 1.5; margin-bottom: 6px; }
    .num { font-family: ui-monospace, monospace; font-weight: 700; color: #374151; margin-right: 4px; }
    .cue { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 11px; }
    .write-line { border-bottom: 1px solid #475569; height: 24px; width: 100%; }
    .ans-item { padding: 8px 0; border-bottom: 1px solid #e5e7eb; font-size: 13.5px; line-height: 1.5; page-break-inside: avoid; }
    .ans-cn { font-size: 12px; color: #4b5563; margin-top: 2px; padding-left: 20px; }
    .page-break { page-break-before: always; break-before: page; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .sheet { box-shadow: none; border-radius: 0; margin: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span style="font-size:13px;color:#52525b">共 ${items.length} 句 · 第 1 页为手写默写卷，第 2 页为标准英文答案</span>
    <button onclick="window.print()">打印 / 另存为 PDF</button>
  </div>
  <section class="sheet">
    <div class="header">
      <div>
        <h1>${escapeHtml(title)} · 精听错句默写卷</h1>
        <div style="font-size:11px;color:#64748b;margin-top:4px">好好记单词 · 整句手写巩固</div>
      </div>
      <div class="meta">
        <span>日期：${today}</span>
        <span>句数：${items.length} 句</span>
        <span>得分：_____ / ${items.length}</span>
      </div>
    </div>
    ${testBlocks}
  </section>
  <section class="sheet page-break">
    <div class="header">
      <div>
        <h1>${escapeHtml(title)} · 标准核对答案</h1>
        <div style="font-size:11px;color:#64748b;margin-top:4px">默写完成后红笔逐词订正</div>
      </div>
      <div class="meta">
        <span>日期：${today}</span>
        <span>共 ${items.length} 句</span>
      </div>
    </div>
    ${answerBlocks}
  </section>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
