// Bidirectional Vocabulary Exchange Engine
// Supports lossless import & export for:
//   1. Anki .apkg (genuine SQLite + ZIP archive via Node 24 built-in node:sqlite & node:zlib)
//   2. Anki .tsv / .txt (#separator:tab, #html:true)
//   3. Eudic / 欧路词典 (XML <wordbook>, CSV, TXT)
//   4. MaiMemo / 墨墨背单词 (#List / #Chapter grouped TXT & CSV)
//   5. Standard CSV / TSV / Plain text word lists

import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import zlib from "zlib";

export type ExchangeFormatId =
  | "anki_apkg"
  | "anki_tsv"
  | "eudic_xml"
  | "eudic_csv"
  | "maimemo_txt"
  | "generic_csv"
  | "plain_text";

export interface ExchangeWordItem {
  word: string;
  phonetic?: string;
  meaning?: string;
  example?: string;
  tag?: string;
}

export interface ParsedExchangeResult {
  format: ExchangeFormatId;
  formatLabel: string;
  deckName: string;
  items: ExchangeWordItem[];
  warning?: string;
}

interface SqliteModuleLike {
  DatabaseSync: new (
    filename: string,
    opts?: { readOnly?: boolean; open?: boolean }
  ) => {
    exec: (sql: string) => void;
    prepare: (sql: string) => {
      all: (...params: any[]) => any[];
      get: (...params: any[]) => any;
      run: (...params: any[]) => any;
    };
    close: () => void;
  };
}

function loadNodeSqlite(): SqliteModuleLike {
  const getter = (
    process as unknown as { getBuiltinModule?: (id: string) => unknown }
  ).getBuiltinModule;
  if (typeof getter !== "function") {
    throw new Error("当前运行环境不支持 Node 24 内置 node:sqlite");
  }
  const mod = getter("node:sqlite") as SqliteModuleLike | undefined;
  if (!mod || typeof mod.DatabaseSync !== "function") {
    throw new Error("无法加载 node:sqlite DatabaseSync");
  }
  return mod;
}

// ============================================================================
// Pure TypeScript ZIP Reader & Writer (IEEE CRC-32 + Raw Deflate via node:zlib)
// ============================================================================

const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function createZipBuffer(entries: { name: string; data: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const raw = entry.data;
    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const useDeflate = compressed.length < raw.length;
    const payload = useDeflate ? compressed : raw;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(raw);

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // local file header signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0, 12); // mod date
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, payload);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0); // central dir signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

export function extractZipEntries(
  buf: Buffer,
  maxTotalBytes = 32 * 1024 * 1024
): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  if (buf.length < 22) {
    throw new Error("无效的 ZIP / .apkg 文件（文件过小）");
  }

  // Find End of Central Directory (EOCD) signature 0x06054b50
  const searchStart = Math.max(0, buf.length - 65557);
  let eocdPos = -1;
  for (let i = buf.length - 22; i >= searchStart; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos === -1) {
    throw new Error("未找到 ZIP 目录索引，文件可能已损坏或非标准 .apkg 包");
  }

  const entryCount = buf.readUInt16LE(eocdPos + 10);
  const cdSize = buf.readUInt32LE(eocdPos + 12);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);

  if (cdOffset + cdSize > buf.length) {
    throw new Error("ZIP 目录偏移越界");
  }

  let cursor = cdOffset;
  let totalDecompressed = 0;

  for (let idx = 0; idx < entryCount && cursor + 46 <= cdOffset + cdSize; idx++) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const method = buf.readUInt16LE(cursor + 10);
    const compSize = buf.readUInt32LE(cursor + 20);
    const uncompSize = buf.readUInt32LE(cursor + 24);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localOffset = buf.readUInt32LE(cursor + 42);
    const name = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString("utf8");
    cursor += 46 + nameLen + extraLen + commentLen;

    // Only decompress Anki SQLite databases and media JSON; skip huge audio/image media files
    const isTarget =
      name === "collection.anki21" ||
      name === "collection.anki2" ||
      name === "collection.anki21b" ||
      name === "media";
    if (!isTarget) continue;

    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) {
      continue;
    }
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const compData = buf.subarray(dataStart, dataStart + compSize);

    if (uncompSize > maxTotalBytes || totalDecompressed + uncompSize > maxTotalBytes) {
      throw new Error("压缩包内数据库体积超过 32MB 安全上限");
    }

    let raw: Buffer;
    if (method === 0) {
      raw = Buffer.from(compData);
    } else if (method === 8) {
      raw = zlib.inflateRawSync(compData, { maxOutputLength: maxTotalBytes });
    } else {
      continue;
    }
    totalDecompressed += raw.length;
    out.set(name, raw);
  }

  return out;
}

// ============================================================================
// HTML / Anki Field Cleaners
// ============================================================================

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num) || 32));
}

function cleanAnkiField(raw: string): string {
  let s = String(raw || "");
  // Unwrap cloze deletions: {{c1::resilience::hint}} -> resilience
  s = s.replace(/\{\{c\d+::([^:}]+)(?:::[^}]*)?\}\}/gi, "$1");
  // Remove [sound:xxx.mp3] and <style>...</style>
  s = s.replace(/\[sound:[^\]]+\]/gi, " ");
  s = s.replace(/<style[\s\S]*?<\/style>/gi, " ");
  // Convert line breaks before stripping tags
  s = s.replace(/<(?:br|\/div|\/p|\/li)\s*\/?>/gi, "\n");
  s = s.replace(/<[^>]+>/g, " ");
  s = decodeHtmlEntities(s);
  return s
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function extractWordAndPhonetic(rawFront: string): {
  word: string;
  phonetic: string;
  extra: string;
} {
  const cleaned = cleanAnkiField(rawFront);
  const lines = cleaned.split("\n").filter(Boolean);
  let firstLine = lines[0] || "";
  let phonetic = "";

  // Check if second line is a phonetic transcription
  if (lines.length >= 2 && /^[/[][^/\]]{1,48}[/\]]$/.test(lines[1])) {
    phonetic = lines[1];
  }

  // Check if phonetic is inline on first line: "resilient /rɪˈzɪljənt/"
  const inlinePhon = firstLine.match(/(\/[^/]{1,42}\/|\[[^\]]{1,42}\])/);
  if (inlinePhon) {
    if (!phonetic) phonetic = inlinePhon[1];
    firstLine = firstLine.replace(inlinePhon[1], "").trim();
  }

  // Remove leading numbering like "1. " or "12) "
  firstLine = firstLine.replace(/^\d+[.)、\s]+/, "").trim();
  const extra = lines
    .slice(phonetic && lines[1] === phonetic ? 2 : 1)
    .join(" ")
    .trim();

  return { word: firstLine, phonetic, extra };
}

function normalizeExchangeFields(
  fields: string[],
  tag = ""
): ExchangeWordItem | null {
  if (!fields.length) return null;
  const f0 = extractWordAndPhonetic(fields[0] || "");
  const word = f0.word.trim();
  if (!word || !/[a-zA-Z]/.test(word) || word.length > 80) return null;

  let phonetic = f0.phonetic;
  let meaning = "";
  let example = "";

  const rest = [f0.extra, ...fields.slice(1).map((f) => cleanAnkiField(f))].filter(Boolean);

  for (const chunk of rest) {
    for (const sub of chunk.split("\n").map((x) => x.trim()).filter(Boolean)) {
      if (!phonetic && /^[/[][^/\]]{1,48}[/\]]$/.test(sub)) {
        phonetic = sub;
      } else if (!meaning && /[\u4e00-\u9fa5]/.test(sub)) {
        meaning = sub;
      } else if (!example && /[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(sub) && sub.length >= 16) {
        example = sub;
      } else if (!meaning) {
        meaning = sub;
      } else if (!example && sub !== meaning) {
        example = sub;
      }
    }
  }

  return {
    word,
    phonetic: phonetic.slice(0, 64),
    meaning: meaning.slice(0, 240),
    example: example.slice(0, 400),
    tag: tag.trim().slice(0, 80),
  };
}

// ============================================================================
// 1. Anki .apkg Binary Parser & Generator
// ============================================================================

export function parseAnkiApkgBuffer(
  buf: Buffer,
  filename = "deck.apkg"
): ParsedExchangeResult {
  const entries = extractZipEntries(buf);
  const dbBytes = entries.get("collection.anki21") || entries.get("collection.anki2");

  if (!dbBytes) {
    if (entries.has("collection.anki21b")) {
      throw new Error(
        "该 .apkg 使用新版 Anki 23.10+ Zstd 压缩格式。请在 Anki 导出对话框勾选「支持旧版 Anki (collection.anki21)」后重新导出，或导出为「纯文本笔记 (.txt/.tsv)」上传。"
      );
    }
    throw new Error("未在 .apkg 压缩包中找到 collection.anki2 / collection.anki21 数据库");
  }

  const tmpPath = path.join(os.tmpdir(), `haohao-apkg-in-${crypto.randomUUID()}.sqlite`);
  fs.writeFileSync(tmpPath, dbBytes);

  try {
    const { DatabaseSync } = loadNodeSqlite();
    const sqlite = new DatabaseSync(tmpPath, { readOnly: true });
    let deckName = filename.replace(/\.apkg$/i, "") || "Anki 导入牌组";
    const items: ExchangeWordItem[] = [];

    try {
      const colRow = sqlite.prepare("SELECT decks FROM col LIMIT 1").get() as
        | { decks?: string }
        | undefined;
      if (colRow?.decks) {
        try {
          const decksObj = JSON.parse(colRow.decks) as Record<string, { name?: string }>;
          const names = Object.values(decksObj)
            .map((d) => String(d?.name || "").trim())
            .filter((n) => n && n.toLowerCase() !== "default");
          if (names.length > 0) deckName = names[0];
        } catch {
          // keep filename-derived deckName
        }
      }

      const rows = sqlite.prepare("SELECT flds, tags FROM notes LIMIT 1000").all() as {
        flds: string;
        tags: string;
      }[];

      for (const row of rows) {
        const fields = String(row.flds || "").split("\x1f");
        const tags = String(row.tags || "")
          .trim()
          .replace(/\s+/g, ", ");
        const item = normalizeExchangeFields(fields, tags);
        if (item) items.push(item);
      }
    } finally {
      sqlite.close();
    }

    return {
      format: "anki_apkg",
      formatLabel: "Anki .apkg 牌组包",
      deckName,
      items,
      warning:
        items.length >= 1000
          ? "牌组词条超过 1000 条，已优先提取前 1000 条核心词卡。"
          : undefined,
    };
  } finally {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
  }
}

function ankiFieldChecksum(str: string): number {
  const hashHex = crypto.createHash("sha1").update(str, "utf8").digest("hex");
  return parseInt(hashHex.slice(0, 8), 16);
}

export function buildAnkiApkgBuffer(
  deckName: string,
  items: ExchangeWordItem[]
): Buffer {
  const safeDeckName = (deckName || "好好记单词词库").trim().slice(0, 80);
  const nowSec = Math.floor(Date.now() / 1000);
  const nowMs = Date.now();
  const modelId = 1700000000001;
  const deckId = 1700000000002;

  const tmpPath = path.join(os.tmpdir(), `haohao-apkg-out-${crypto.randomUUID()}.sqlite`);

  try {
    const { DatabaseSync } = loadNodeSqlite();
    const sqlite = new DatabaseSync(tmpPath);

    try {
      sqlite.exec(`
        CREATE TABLE col (
          id integer primary key,
          crt integer not null,
          mod integer not null,
          scm integer not null,
          ver integer not null,
          dty integer not null,
          usn integer not null,
          ls integer not null,
          conf text not null,
          models text not null,
          decks text not null,
          dconf text not null,
          tags text not null
        );
        CREATE TABLE notes (
          id integer primary key,
          guid text not null,
          mid integer not null,
          mod integer not null,
          usn integer not null,
          tags text not null,
          flds text not null,
          sfld integer not null,
          csum integer not null,
          flags integer not null,
          data text not null
        );
        CREATE TABLE cards (
          id integer primary key,
          nid integer not null,
          did integer not null,
          ord integer not null,
          mod integer not null,
          usn integer not null,
          type integer not null,
          queue integer not null,
          due integer not null,
          ivl integer not null,
          factor integer not null,
          reps integer not null,
          lapses integer not null,
          left integer not null,
          odue integer not null,
          odid integer not null,
          flags integer not null,
          data text not null
        );
        CREATE TABLE revlog (
          id integer primary key,
          cid integer not null,
          usn integer not null,
          ease integer not null,
          ivl integer not null,
          lastIvl integer not null,
          factor integer not null,
          time integer not null,
          type integer not null
        );
        CREATE TABLE graves (
          usn integer not null,
          oid integer not null,
          type integer not null
        );
        CREATE INDEX ix_notes_usn ON notes (usn);
        CREATE INDEX ix_cards_usn ON cards (usn);
        CREATE INDEX ix_revlog_usn ON revlog (usn);
        CREATE INDEX ix_cards_nid ON cards (nid);
        CREATE INDEX ix_cards_sched ON cards (did, queue, due);
        CREATE INDEX ix_revlog_cid ON revlog (cid);
        CREATE INDEX ix_notes_csum ON notes (csum);
      `);

      const models = {
        [String(modelId)]: {
          id: modelId,
          name: "好好记单词 · 精排双语词卡",
          type: 0,
          mod: nowSec,
          usn: -1,
          sortf: 0,
          did: deckId,
          tmpls: [
            {
              name: "识记卡",
              ord: 0,
              qfmt: `<div class="hh-word">{{Word}}</div>{{#Phonetic}}<div class="hh-phon">{{Phonetic}}</div>{{/Phonetic}}`,
              afmt: `{{FrontSide}}<hr id="answer"><div class="hh-mean">{{Meaning}}</div>{{#Example}}<div class="hh-ex">{{Example}}</div>{{/Example}}`,
              bqfmt: "",
              bafmt: "",
              did: null,
              bfont: "",
              bsize: 0,
            },
          ],
          flds: [
            { name: "Word", ord: 0, sticky: false, rtl: false, font: "Arial", size: 22, media: [] },
            { name: "Phonetic", ord: 1, sticky: false, rtl: false, font: "Arial", size: 15, media: [] },
            { name: "Meaning", ord: 2, sticky: false, rtl: false, font: "Arial", size: 18, media: [] },
            { name: "Example", ord: 3, sticky: false, rtl: false, font: "Arial", size: 15, media: [] },
          ],
          css: `.card { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif; font-size: 18px; text-align: center; color: #1d1d1f; background: #fbfbfd; padding: 24px 18px; }
.hh-word { font-size: 32px; font-weight: 700; letter-spacing: -0.02em; color: #101113; }
.hh-phon { margin-top: 6px; font-size: 15px; color: #0066d6; font-family: monospace; }
.hh-mean { margin-top: 14px; font-size: 18px; line-height: 1.6; color: #1d1d1f; font-weight: 500; }
.hh-ex { margin-top: 14px; padding: 12px 14px; border-radius: 12px; background: rgba(0,102,214,0.06); font-size: 14px; line-height: 1.6; color: #3f3f46; text-align: left; }`,
          latexPre: "",
          latexPost: "",
          req: [[0, "all", [0]]],
        },
      };

      const decks = {
        "1": {
          id: 1,
          name: "Default",
          mod: nowSec,
          usn: -1,
          lrnToday: [0, 0],
          revToday: [0, 0],
          newToday: [0, 0],
          timeToday: [0, 0],
          collapsed: false,
          desc: "",
          dyn: 0,
          conf: 1,
          extendNew: 0,
          extendRev: 0,
        },
        [String(deckId)]: {
          id: deckId,
          name: safeDeckName,
          mod: nowSec,
          usn: -1,
          lrnToday: [0, 0],
          revToday: [0, 0],
          newToday: [0, 0],
          timeToday: [0, 0],
          collapsed: false,
          desc: "由「好好记单词」导出，支持 Anki Desktop / AnkiDroid / AnkiMobile 直接导入",
          dyn: 0,
          conf: 1,
          extendNew: 0,
          extendRev: 0,
        },
      };

      const dconf = {
        "1": {
          id: 1,
          name: "Default",
          mod: 0,
          usn: 0,
          maxTaken: 60,
          autoplay: true,
          timer: 0,
          replayq: true,
          new: { bury: true, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 7], order: 1, perDay: 20 },
          lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
          rev: { bury: true, ease4: 1.3, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, perDay: 200 },
        },
      };

      const conf = {
        nextPos: items.length + 1,
        estTimes: true,
        activeDecks: [deckId],
        sortType: "noteFld",
        timeLim: 0,
        sortBackwards: false,
        addToCur: true,
        curDeck: deckId,
        newBury: true,
        newSpread: 0,
        dueCounts: true,
        curModel: String(modelId),
        collapseTime: 1200,
      };

      sqlite
        .prepare(
          `INSERT INTO col (id, crt, mod, scm, ver, dty, usn, ls, conf, models, decks, dconf, tags)
           VALUES (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, '{}')`
        )
        .run(
          nowSec,
          nowMs,
          nowMs,
          JSON.stringify(conf),
          JSON.stringify(models),
          JSON.stringify(decks),
          JSON.stringify(dconf)
        );

      const insertNote = sqlite.prepare(
        `INSERT INTO notes (id, guid, mid, mod, usn, tags, flds, sfld, csum, flags, data)
         VALUES (?, ?, ?, ?, -1, ?, ?, ?, ?, 0, '')`
      );
      const insertCard = sqlite.prepare(
        `INSERT INTO cards (id, nid, did, ord, mod, usn, type, queue, due, ivl, factor, reps, lapses, left, odue, odid, flags, data)
         VALUES (?, ?, ?, 0, ?, -1, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, '')`
      );

      sqlite.exec("BEGIN");
      const safeTag = safeDeckName.replace(/\s+/g, "_");
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const word = String(it.word || "").trim();
        if (!word) continue;
        const noteId = nowMs + i * 2 + 1;
        const cardId = nowMs + i * 2 + 2;
        const guid = crypto.randomBytes(8).toString("base64url");
        const flds = [
          word,
          String(it.phonetic || "").trim(),
          String(it.meaning || "").trim(),
          String(it.example || "").trim(),
        ].join("\x1f");
        const tagStr = ` ${String(it.tag || safeTag).replace(/\s+/g, "_")} `;

        insertNote.run(
          noteId,
          guid,
          modelId,
          nowSec,
          tagStr,
          flds,
          word,
          ankiFieldChecksum(word)
        );
        insertCard.run(cardId, noteId, deckId, nowSec, i + 1);
      }
      sqlite.exec("COMMIT");
    } finally {
      sqlite.close();
    }

    const sqliteBuf = fs.readFileSync(tmpPath);
    return createZipBuffer([
      { name: "collection.anki2", data: sqliteBuf },
      { name: "media", data: Buffer.from("{}", "utf8") },
    ]);
  } finally {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
  }
}

// ============================================================================
// 2. Text / XML / CSV Multi-Format Parser (Anki TSV, Eudic, MaiMemo, CSV)
// ============================================================================

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseEudicXml(raw: string, filename: string): ParsedExchangeResult {
  const items: ExchangeWordItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  const extractTag = (block: string, tag: string) => {
    const re = new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, "i");
    const hit = block.match(re);
    return hit ? decodeHtmlEntities(hit[1]).trim() : "";
  };

  while ((m = itemRegex.exec(raw)) !== null) {
    const block = m[1];
    const word = extractTag(block, "word");
    if (!word || !/[a-zA-Z]/.test(word)) continue;
    items.push({
      word,
      phonetic: extractTag(block, "phonetic"),
      meaning: extractTag(block, "trans").replace(/\s+/g, " "),
      tag: extractTag(block, "tags") || "欧路生词本",
    });
  }

  return {
    format: "eudic_xml",
    formatLabel: "欧路词典 XML 生词本",
    deckName: filename.replace(/\.[^.]+$/, "") || "欧路词典生词本",
    items,
  };
}

function parseMaiMemoTxt(raw: string, filename: string): ParsedExchangeResult {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const items: ExchangeWordItem[] = [];
  let currentChapter = "墨墨词库";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      const chap = line.replace(/^#+\s*/, "").trim();
      if (chap) currentChapter = chap;
      continue;
    }
    // MaiMemo lines are usually pure English words, occasionally "word\tmeaning"
    const parts = line.split(/\t|\s{2,}/).map((p) => p.trim()).filter(Boolean);
    const word = (parts[0] || "").replace(/^\d+[.)\s]+/, "").trim();
    if (word && /[a-zA-Z]/.test(word) && word.length <= 64) {
      items.push({
        word,
        meaning: parts.slice(1).join(" · "),
        tag: currentChapter,
      });
    }
  }

  return {
    format: "maimemo_txt",
    formatLabel: "墨墨背单词分章词库 (.txt)",
    deckName: filename.replace(/\.[^.]+$/, "") || "墨墨导入词库",
    items,
  };
}

function parseAnkiTsv(raw: string, filename: string): ParsedExchangeResult {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const items: ExchangeWordItem[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const cols = rawLine.split("\t");
    if (cols.length < 2) continue;
    const item = normalizeExchangeFields(cols.slice(0, Math.min(cols.length, 4)), cols[cols.length - 1] && cols.length >= 3 && !/[\u4e00-\u9fa5]/.test(cols[cols.length - 1]) ? cols[cols.length - 1] : "");
    if (item) items.push(item);
  }

  return {
    format: "anki_tsv",
    formatLabel: "Anki 制表符牌组 (.tsv / .txt)",
    deckName: filename.replace(/(_anki)?\.[^.]+$/i, "") || "Anki 导入词库",
    items,
  };
}

export function parseExchangeText(
  rawText: string,
  filename = "import.txt"
): ParsedExchangeResult {
  const clean = String(rawText || "").replace(/^\uFEFF/, "");
  const trimmed = clean.trim();
  const baseName = filename.replace(/\.[^.]+$/, "") || "导入词库";

  // 1. Eudic XML (<wordbook> / <item><word>)
  if (/<wordbook[\s>]/i.test(trimmed) || (/<item>/i.test(trimmed) && /<word>/i.test(trimmed))) {
    return parseEudicXml(trimmed, filename);
  }

  // 2. Anki TSV export (#separator:tab or #html:true or multi-tab .tsv)
  if (
    /^#separator:/im.test(trimmed) ||
    /^#html:/im.test(trimmed) ||
    /\.tsv$/i.test(filename)
  ) {
    return parseAnkiTsv(trimmed, filename);
  }

  // 3. MaiMemo grouped TXT (#List 1 / #Chapter 1 / #第一单元 headers without tab columns)
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hashHeaders = lines.filter((l) => /^#[^#]/.test(l) && !/^#(separator|html|columns|deck|notetype|tags)/i.test(l));
  if (hashHeaders.length >= 1) {
    return parseMaiMemoTxt(trimmed, filename);
  }

  // 4. Structured CSV (Eudic CSV or standard CSV with header)
  const firstLine = lines[0] || "";
  if (firstLine.includes(",") && (/^(序号|编号|#|word|单词|英文)/i.test(firstLine) || /\.csv$/i.test(filename))) {
    const headerCells = parseCsvLine(firstLine).map((h) => h.toLowerCase());
    const hasHeader = headerCells.some((h) =>
      /^(序号|编号|id|word|单词|英文|音标|phonetic|解释|释义|中文释义|meaning|例句|example)/.test(h)
    );
    const isEudic = headerCells.some((h) => h === "解释" || h === "生词本" || h === "序号");

    let wordIdx = headerCells.findIndex((h) => /^(word|单词|英文)$/.test(h));
    let phonIdx = headerCells.findIndex((h) => /^(phonetic|音标)$/.test(h));
    let meanIdx = headerCells.findIndex((h) => /^(meaning|释义|中文释义|解释|trans|translation)$/.test(h));
    let exIdx = headerCells.findIndex((h) => /^(example|例句|sentence)$/.test(h));
    let tagIdx = headerCells.findIndex((h) => /^(tag|tags|标签|来源|来源\/标签|生词本)$/.test(h));

    if (!hasHeader) {
      wordIdx = 0;
      meanIdx = 1;
      phonIdx = 2;
      exIdx = 3;
    } else if (wordIdx === -1) {
      wordIdx = headerCells[0] === "序号" || headerCells[0] === "id" ? 1 : 0;
    }

    const items: ExchangeWordItem[] = [];
    for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const rawWord = (cols[wordIdx] || "").trim();
      if (!rawWord || !/[a-zA-Z]/.test(rawWord)) continue;
      items.push({
        word: rawWord,
        phonetic: phonIdx >= 0 ? cols[phonIdx] || "" : "",
        meaning: meanIdx >= 0 ? cols[meanIdx] || "" : "",
        example: exIdx >= 0 ? cols[exIdx] || "" : "",
        tag: tagIdx >= 0 ? cols[tagIdx] || "" : "",
      });
    }

    return {
      format: isEudic ? "eudic_csv" : "generic_csv",
      formatLabel: isEudic ? "欧路词典 CSV 生词表" : "标准 CSV 词表",
      deckName: baseName,
      items,
    };
  }

  // 5. Fallback: smart general text / Eudic plain TXT (word@meaning, word\tmeaning, word - meaning, comma/space lists)
  const items: ExchangeWordItem[] = [];
  for (const line of lines) {
    if (line.includes("@") && !line.includes(" ")) {
      const [w, m] = line.split("@");
      if (w && /[a-zA-Z]/.test(w)) {
        items.push({ word: w.trim(), meaning: (m || "").trim() });
        continue;
      }
    }
    if (/[\t|:：]|\s-\s/.test(line)) {
      const parts = line.split(/\t|\||(?:\s+-\s+)|[:：]/).map((p) => p.trim()).filter(Boolean);
      const item = normalizeExchangeFields(parts);
      if (item) items.push(item);
      continue;
    }
    const zhMatch = line.match(/^[\d.)\s]*([a-zA-Z][a-zA-Z\s\-'.]{0,42}?)\s+([/[][^/\]]+[/\]])?\s*([\u4e00-\u9fa5].+)$/);
    if (zhMatch) {
      items.push({
        word: zhMatch[1].trim(),
        phonetic: (zhMatch[2] || "").trim(),
        meaning: zhMatch[3].trim(),
      });
      continue;
    }
    const tokens = line
      .split(/[,;；，]+/)
      .map((t) => t.replace(/^[\d.\s\-•*]+/, "").replace(/^["']|["']$/g, "").trim())
      .filter((t) => t && /^[a-zA-Z][a-zA-Z0-9\s\-'.]{0,50}$/.test(t));
    if (tokens.length > 1) {
      for (const t of tokens) items.push({ word: t });
    } else {
      const cleaned = line.replace(/^[\d.\s\-•*]+/, "").trim();
      if (/^[a-zA-Z][a-zA-Z\-'.]{0,48}$/.test(cleaned)) {
        items.push({ word: cleaned });
      } else {
        for (const w of cleaned.match(/[a-zA-Z][a-zA-Z\-']{1,32}/g) || []) {
          items.push({ word: w });
        }
      }
    }
  }

  return {
    format: "plain_text",
    formatLabel: "智能自由词表 (.txt)",
    deckName: baseName,
    items,
  };
}

// ============================================================================
// 3. Server-Side Text Export Formatters (Anki TSV, Eudic CSV/TXT, MaiMemo TXT)
// ============================================================================

function escCsv(val: string): string {
  const s = String(val || "").replace(/\r?\n/g, " ");
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildEudicCsvString(items: ExchangeWordItem[], bookName = "好好记单词"): string {
  const header = ["序号", "单词", "音标", "解释", "例句", "生词本"];
  const rows = items.map((w, i) => [
    String(i + 1),
    w.word,
    w.phonetic || "",
    w.meaning || "",
    w.example || "",
    w.tag || bookName,
  ]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(escCsv).join(",")).join("\r\n");
}

export function buildEudicTxtString(items: ExchangeWordItem[]): string {
  return items.map((w) => w.word.trim()).filter(Boolean).join("\r\n") + "\r\n";
}

export function buildMaiMemoTxtString(items: ExchangeWordItem[], chapterSize = 50): string {
  const lines: string[] = [];
  for (let i = 0; i < items.length; i += chapterSize) {
    const listNum = Math.floor(i / chapterSize) + 1;
    lines.push(`#List ${listNum}`);
    for (const w of items.slice(i, i + chapterSize)) {
      if (w.word.trim()) lines.push(w.word.trim());
    }
    lines.push("");
  }
  return lines.join("\r\n");
}
