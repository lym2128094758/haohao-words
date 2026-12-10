import fs from "fs";
import path from "path";
import os from "os";
import { execFileSync } from "child_process";

const OUT_DIR = path.join(process.cwd(), "data", "vocabularies");
const TMP_DIR = path.join(os.tmpdir(), "haohao_kajweb_zips");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const QWERTY_RAW = "https://raw.githubusercontent.com/RealKai42/qwerty-learner/master/public/dicts/";
const KYLE_RAW = "https://raw.githubusercontent.com/KyleBing/english-vocabulary/master/json/";
const KAJWEB_RAW = "https://raw.githubusercontent.com/kajweb/dict/master/book/";

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "haohao-words-fetcher" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function formatPhonetic(us, uk) {
  const p = String(us || uk || "").trim();
  if (!p) return "";
  return p.startsWith("/") ? p : `/${p}/`;
}

function inferPosFromTrans(transArr) {
  const first = String(transArr[0] || "").trim();
  const m = /^([a-z]+\.)/i.exec(first);
  return m ? m[1] : "";
}

async function buildKajwebEnrichment() {
  console.log("1/3 Downloading kajweb/dict rich sentence & mnemonic packs...");
  const zips = [
    "1521164635506_CET4_2.zip",
    "1521164633851_CET6_3.zip",
    "1521164654696_KaoYan_2.zip",
    "1521164624473_IELTSluan_2.zip",
    "1521164640451_TOEFL_2.zip",
    "1521164637271_GRE_2.zip",
    "1521164636496_SAT_3.zip",
    "1521164650006_Level8luan_2.zip",
    "1521164652700_ChuZhong_3.zip",
    "1521164649506_BEC_3.zip",
  ];

  const map = new Map();
  for (const zipName of zips) {
    try {
      const zipPath = path.join(TMP_DIR, zipName);
      const extractDir = path.join(TMP_DIR, zipName.replace(".zip", ""));
      if (!fs.existsSync(extractDir)) {
        const res = await fetch(KAJWEB_RAW + zipName, {
          headers: { "User-Agent": "haohao-words-fetcher" },
        });
        if (!res.ok) {
          console.warn("  Skip kajweb:", zipName, res.status);
          continue;
        }
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(zipPath, buf);
        fs.mkdirSync(extractDir, { recursive: true });
        execFileSync(
          "powershell",
          [
            "-NoProfile",
            "-Command",
            `Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
          ],
          { stdio: "ignore" }
        );
      }

      const jsonFiles = fs.readdirSync(extractDir).filter((f) => f.endsWith(".json"));
      for (const jf of jsonFiles) {
        const lines = fs.readFileSync(path.join(extractDir, jf), "utf8").split(/\r?\n/);
        for (const line of lines) {
          if (!line.trim()) continue;
          let obj;
          try {
            obj = JSON.parse(line);
          } catch {
            continue;
          }
          const word = String(obj.headWord || obj.content?.word?.wordHead || "").trim().toLowerCase();
          if (!word) continue;
          const c = obj.content?.word?.content || {};
          const existing = map.get(word) || {};

          if (!existing.phonetic && (c.usphone || c.ukphone)) {
            existing.phonetic = formatPhonetic(c.usphone, c.ukphone);
          }
          if (!existing.example) {
            const sents = c.sentence?.sentences;
            if (Array.isArray(sents) && sents.length && sents[0].sContent) {
              existing.example = String(sents[0].sContent).trim();
              existing.example_cn = String(sents[0].sCn || "").trim();
            } else {
              const exam = c.realExamSentence?.sentences;
              if (Array.isArray(exam) && exam.length && exam[0].sContent) {
                existing.example = String(exam[0].sContent).trim();
                existing.example_cn = exam[0].sourceInfo
                  ? `${exam[0].sourceInfo.level || ""} ${exam[0].sourceInfo.year || ""} 真题例句`.trim()
                  : "";
              }
            }
          }
          if (!existing.mnemonic && c.remMethod?.val) {
            existing.mnemonic = String(c.remMethod.val).trim();
          }
          if (!existing.phrases && Array.isArray(c.phrase?.phrases) && c.phrase.phrases.length) {
            existing.phrases = c.phrase.phrases.slice(0, 4).map((p) => ({
              phrase: String(p.pContent || "").trim(),
              meaning: String(p.pCn || "").trim(),
            }));
          }
          if (!existing.pos && Array.isArray(c.trans) && c.trans.length) {
            const types = [...new Set(c.trans.map((t) => t.pos).filter(Boolean))];
            if (types.length) {
              existing.pos = types.map((t) => (t.endsWith(".") ? t : `${t}.`)).join("/");
            }
            existing.meaning = c.trans
              .map((t) => (t.pos ? `${t.pos}. ${String(t.tranCn || "").trim()}` : String(t.tranCn || "").trim()))
              .filter(Boolean)
              .join("；");
          }
          if (!existing.confusions && Array.isArray(c.syno?.synos) && c.syno.synos.length) {
            const hwds = c.syno.synos
              .flatMap((s) => (s.hwds || []).map((h) => ({ word: String(h.w || "").trim(), difference: String(s.tran || "").trim() })))
              .filter((x) => x.word && x.word.toLowerCase() !== word)
              .slice(0, 3);
            if (hwds.length) existing.confusions = hwds;
          }
          map.set(word, existing);
        }
      }
      console.log(`  Loaded ${zipName} -> enrichment index now ${map.size.toLocaleString()} words`);
    } catch (err) {
      console.warn(`  Warning on ${zipName}:`, err.message);
    }
  }
  return map;
}

async function buildKyleBingEnrichment(enrichMap) {
  console.log("2/3 Downloading KyleBing full syllabus dictionaries...");
  const files = [
    { key: "chuzhong", file: "1-%E5%88%9D%E4%B8%AD-%E9%A1%BA%E5%BA%8F.json" },
    { key: "gaozhong", file: "2-%E9%AB%98%E4%B8%AD-%E9%A1%BA%E5%BA%8F.json" },
    { key: "cet4", file: "3-CET4-%E9%A1%BA%E5%BA%8F.json" },
    { key: "cet6", file: "4-CET6-%E9%A1%BA%E5%BA%8F.json" },
    { key: "kaoyan", file: "5-%E8%80%83%E7%A0%94-%E9%A1%BA%E5%BA%8F.json" },
    { key: "toefl", file: "6-%E6%89%98%E7%A6%8F-%E9%A1%BA%E5%BA%8F.json" },
    { key: "sat", file: "7-SAT-%E9%A1%BA%E5%BA%8F.json" },
  ];
  const kyleBooks = {};
  const results = await Promise.all(
    files.map(async (f) => {
      const list = await fetchJson(KYLE_RAW + f.file).catch(() => []);
      return { key: f.key, list };
    })
  );
  for (const { key, list } of results) {
    kyleBooks[key] = list;
    for (const entry of list) {
      const w = String(entry.word || "").trim().toLowerCase();
      if (!w) continue;
      const existing = enrichMap.get(w) || {};
      if (!existing.pos && Array.isArray(entry.translations) && entry.translations.length) {
        const types = [...new Set(entry.translations.map((t) => t.type).filter(Boolean))];
        existing.pos = types.map((t) => (t.endsWith(".") ? t : `${t}.`)).join("/");
        existing.meaning = entry.translations
          .map((t) => (t.type ? `${t.type}. ${t.translation}` : t.translation))
          .join("；");
      }
      if (!existing.phrases && Array.isArray(entry.phrases) && entry.phrases.length) {
        existing.phrases = entry.phrases.slice(0, 4).map((p) => ({
          phrase: String(p.phrase || "").trim(),
          meaning: String(p.translation || "").trim(),
        }));
      }
      enrichMap.set(w, existing);
    }
  }
  console.log(`  Combined enrichment index: ${enrichMap.size.toLocaleString()} unique words.`);
  return kyleBooks;
}

const BOOK_SPECS = [
  // 中小学与剑桥
  {
    id: "pep-xiaoxue",
    group_id: "school",
    name: "人教版小学英语全集",
    subtitle: "三至六年级上下册课标全库",
    description: "完整收录人教版小学英语 3-6 年级全部单元单词，配音标、释义与例句。",
    level: "小学",
    cover_color: "#16a34a",
    qwerty: [
      "PEPXiaoXue3_1_T.json", "PEPXiaoXue3_2_T.json",
      "PEPXiaoXue4_1_T.json", "PEPXiaoXue4_2_T.json",
      "PEPXiaoXue5_1_T.json", "PEPXiaoXue5_2_T.json",
      "PEPXiaoXue6_1_T.json", "PEPXiaoXue6_2_T.json",
    ],
  },
  {
    id: "chuzhong-core",
    group_id: "school",
    name: "初中英语全大纲词库",
    subtitle: "中考大纲完整必背词汇",
    description: "合并中考顺序全库与高频核心词，附真题例句、搭配与记忆口诀。",
    level: "初中",
    cover_color: "#0284c7",
    kyle: "chuzhong",
    qwerty: ["ChuZhongluan_2_T.json"],
  },
  {
    id: "highschool-core",
    group_id: "school",
    name: "高中课标 / 高考 3500 全库",
    subtitle: "高考完整大纲与课标词汇",
    description: "融合高考 3500 大纲词表与高中必修/选修全量词汇，冲刺高考阅读写作。",
    level: "高中",
    cover_color: "#be123c",
    kyle: "gaozhong",
    qwerty: ["GaoKao_3500.json", "GaoZhongluan_2_T.json"],
  },
  {
    id: "ket-pet",
    group_id: "school",
    name: "剑桥 KET / PET 核心全库",
    subtitle: "剑桥通用英语五级基础与进阶",
    description: "完整覆盖剑桥 KET 与 PET 官方词汇表，适配青少年英语考级。",
    level: "剑桥",
    cover_color: "#0d9488",
    qwerty: ["ket2021.json", "pet-vacabulary-list-2024.json"],
  },

  // 大学与考研
  {
    id: "cet4-core",
    group_id: "exam",
    name: "CET-4 大学英语四级全大纲",
    subtitle: "四级完整词汇 + 星火巧记",
    description: "合并四级全量大纲词库、核心高频词与星火巧记四级，覆盖全部考点词汇与例句。",
    level: "四级",
    cover_color: "#2563eb",
    kyle: "cet4",
    qwerty: ["CET4_T.json", "xinghuoqiaoji_4.json"],
  },
  {
    id: "cet6-core",
    group_id: "exam",
    name: "CET-6 大学英语六级全大纲",
    subtitle: "六级完整词汇 + 星火巧记",
    description: "合并六级全量大纲词库、核心高频词与星火巧记六级，附真题例句、搭配与助记口诀。",
    level: "六级",
    cover_color: "#4f46e5",
    kyle: "cet6",
    qwerty: ["CET6_T.json", "xinghuoqiaoji_6.json"],
  },
  {
    id: "kaoyan-core",
    group_id: "exam",
    name: "考研英语全大纲 + 红宝书",
    subtitle: "考研顺序全库 + 2025/2026 红宝书",
    description: "合并考研完整大纲与 2025/2026 考研红宝书全量词汇，强化学术阅读与熟词僻义。",
    level: "考研",
    cover_color: "#7c3aed",
    kyle: "kaoyan",
    qwerty: ["2025KaoYanHongBaoShu.json", "hongbaoshu-2026.json", "KaoYan_3_T.json"],
  },
  {
    id: "tem4-core",
    group_id: "exam",
    name: "英语专四（TEM-4）全库",
    subtitle: "英语专业四级大纲完整词表",
    description: "面向英语专业四级备考的完整词汇表，涵盖文学、新闻与专业表达。",
    level: "专四",
    cover_color: "#9333ea",
    qwerty: ["Level4luan_2_T.json"],
  },
  {
    id: "tem8-core",
    group_id: "exam",
    name: "英语专八（TEM-8）全库",
    subtitle: "英语专业八级万词完整大库",
    description: "高阶英语专业八级完整词库，大幅拓展地道书面语与高级学术词汇量。",
    level: "专八",
    cover_color: "#6d28d9",
    qwerty: ["Level8luan_2_T.json"],
  },
  {
    id: "zhuanshengben",
    group_id: "exam",
    name: "专升本 / 自考 / PETS-3 全库",
    subtitle: "统招专升本、自考与公共英语三级",
    description: "整合专插本/专升本、自考英语与 PETS-3 核心词库，一站式备考。",
    level: "专升本",
    cover_color: "#0891b2",
    qwerty: ["zhuan-cha-ben.json", "adult-self-study-examination.json", "PETS3-2023.json"],
  },

  // 留学与出国
  {
    id: "ielts-high",
    group_id: "abroad",
    name: "雅思 IELTS 全量词库",
    subtitle: "雅思顺序全库 + 新东方 7000 + 核心词",
    description: "合并雅思完整大纲、新东方 7000 词与听力阅读场景高频词，附例句与搭配。",
    level: "雅思",
    cover_color: "#0f766e",
    qwerty: ["IELTS_order.json", "IELTS_XDF_7000.json", "IELTS_3_T.json"],
  },
  {
    id: "toefl-academic",
    group_id: "abroad",
    name: "托福 TOEFL 全量学术词库",
    subtitle: "托福完整全库 + 张红岩分类词",
    description: "合并托福万词全库与张红岩托福分类词表，全面覆盖理工与人文讲座学科词汇。",
    level: "托福",
    cover_color: "#b45309",
    kyle: "toefl",
    qwerty: ["TOEFL_ZhangHongYan.json", "TOEFL_3_T.json"],
  },
  {
    id: "gre-core",
    group_id: "abroad",
    name: "GRE 核心全量词库",
    subtitle: "GRE 全库 + 要你命 3000 + 词以类记",
    description: "合并 GRE 核心词库、再要你命 3000 与词以类记，系统攻克填空与阅读。",
    level: "GRE",
    cover_color: "#c2410c",
    qwerty: ["GRE_3_T.json", "GRE3000_3_T.json", "gre-ciyileiji.json"],
  },
  {
    id: "sat-core",
    group_id: "abroad",
    name: "SAT 全量学术词库",
    subtitle: "美国本科入学考试完整词汇",
    description: "合并 SAT 顺序全库与高频核心词，覆盖阅读长难句与修辞分析词汇。",
    level: "SAT",
    cover_color: "#d97706",
    kyle: "sat",
    qwerty: ["SAT_3_T.json"],
  },
  {
    id: "gmat-core",
    group_id: "abroad",
    name: "GMAT 商科核心词库",
    subtitle: "GMAT 逻辑、阅读与商科高频词",
    description: "专为 GMAT 备考打造的商科逻辑与批判性阅读高频核心词汇。",
    level: "GMAT",
    cover_color: "#b91c1c",
    qwerty: ["GMAT_3_T.json"],
  },
  {
    id: "pte-core",
    group_id: "abroad",
    name: "PTE 学术英语全量词库",
    subtitle: "PTE 基础 + 高阶 + WFD 高频词",
    description: "整合 PTE 初高阶完整词表与听写高频词，适配澳洲/英国留学移民备考。",
    level: "PTE",
    cover_color: "#0284c7",
    qwerty: ["PTE_junior.json", "PTE_senior.json", "PTE_WFDgaopinci.json"],
  },

  // 新概念英语
  {
    id: "nce-1",
    group_id: "nce",
    name: "新概念英语第一册",
    subtitle: "英语初阶 · 夯实语音与基础句型",
    description: "完整收录新概念英语第一册全部课文词汇，适合零基础与入门夯实。",
    level: "新概念1",
    cover_color: "#059669",
    qwerty: ["nce-new-1.json", "NCE_1.json"],
  },
  {
    id: "nce-2",
    group_id: "nce",
    name: "新概念英语第二册",
    subtitle: "实践与进步 · 构筑实用语言骨架",
    description: "完整收录新概念英语第二册全部课文词汇，巩固常用句型与语法表达。",
    level: "新概念2",
    cover_color: "#10b981",
    qwerty: ["nce-new-2.json", "NCE_2.json"],
  },
  {
    id: "nce-3",
    group_id: "nce",
    name: "新概念英语第三册",
    subtitle: "培养技能 · 进阶地道书面表达",
    description: "完整收录新概念英语第三册全部课文词汇，打通高级阅读与写作能力。",
    level: "新概念3",
    cover_color: "#047857",
    qwerty: ["nce-new-3.json", "NCE_3.json"],
  },
  {
    id: "nce-4",
    group_id: "nce",
    name: "新概念英语第四册",
    subtitle: "流利英语 · 原版精读与思辨表达",
    description: "完整收录新概念英语第四册经典散文与学术论述高频词汇。",
    level: "新概念4",
    cover_color: "#065f46",
    qwerty: ["nce-new-4.json", "NCE_4.json"],
  },

  // 权威词频与通用
  {
    id: "oxford-5000",
    group_id: "general",
    name: "牛津 5000 核心词库",
    subtitle: "Oxford 5000 (CEFR A1–C1)",
    description: "牛津词典权威分级核心 5000 词，覆盖日常与学术英语绝大多数高频表达。",
    level: "牛津5000",
    cover_color: "#1d4ed8",
    qwerty: ["Oxford5000.json"],
  },
  {
    id: "coca-20000",
    group_id: "general",
    name: "COCA 20000 权威词频全集",
    subtitle: "美国当代英语语料库前 20,000 词",
    description: "按真实语料使用频率排序的 2 万词大库，原版书阅读与母语级词汇进阶利器。",
    level: "COCA 2万",
    cover_color: "#1e293b",
    qwerty: ["coca20000.json"],
  },

  // 职场与行业
  {
    id: "bec-business",
    group_id: "business",
    name: "BEC 商务英语 + 托业 TOEIC 全库",
    subtitle: "职场沟通、财会管理与商务谈判",
    description: "合并 BEC 中高级与托业 TOEIC 完整词汇，适配外企邮件、会议与商务考试。",
    level: "商务",
    cover_color: "#0369a1",
    qwerty: ["BEC_2_T.json", "BEC_3_T.json", "TOEIC.json"],
  },
  {
    id: "it-programmer",
    group_id: "business",
    name: "程序员与计算机专业英语",
    subtitle: "研发、架构与英文技术文档高频词",
    description: "精选软件工程、算法、系统与开源文档高频专业术语，轻松读懂一手英文资料。",
    level: "IT/研发",
    cover_color: "#334155",
    qwerty: ["itVocabulary.json"],
  },
];

async function main() {
  const enrichMap = await buildKajwebEnrichment();
  const kyleBooks = await buildKyleBingEnrichment(enrichMap);

  console.log("3/3 Building 24 complete wordbooks...");
  const catalog = [];
  let nextId = 1000;

  for (const spec of BOOK_SPECS) {
    const seen = new Set();
    const words = [];

    const addEntry = (rawWord, transArr, usphone, ukphone, fallbackPhrases) => {
      const w = String(rawWord || "").trim();
      if (!w || w.length > 64) return;
      const lower = w.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);

      const en = enrichMap.get(lower);
      const pos = en?.pos || inferPosFromTrans(transArr);
      const meaning = (transArr.length ? transArr.join("；") : "") || en?.meaning || "";
      if (!meaning) return;

      const phonetic = formatPhonetic(usphone, ukphone) || en?.phonetic || "";
      const collocations = en?.phrases?.length ? en.phrases : fallbackPhrases?.length ? fallbackPhrases : undefined;
      const example = en?.example || (collocations?.[0]?.phrase || "");
      const exampleCn = en?.example_cn || (collocations?.[0]?.meaning || "");

      words.push({
        id: nextId++,
        vocabulary_id: spec.id,
        word: w,
        phonetic,
        pos,
        meaning,
        example,
        example_cn: exampleCn,
        category: spec.level,
        mnemonic: en?.mnemonic || undefined,
        collocations,
        confusions: en?.confusions || undefined,
      });
    };

    // 1. Add Qwerty Learner sources first (often cleaner order/phonetics)
    for (const src of spec.qwerty || []) {
      const list = await fetchJson(QWERTY_RAW + src).catch((err) => {
        console.warn(`  Skip ${src}:`, err.message);
        return [];
      });
      for (const item of list) {
        const transArr = Array.isArray(item.trans) ? item.trans.filter(Boolean).map(String) : [];
        addEntry(item.name || item.word, transArr, item.usphone, item.ukphone, null);
      }
    }

    // 2. Merge KyleBing full syllabus entries so no syllabus word is missed
    if (spec.kyle && Array.isArray(kyleBooks[spec.kyle])) {
      for (const entry of kyleBooks[spec.kyle]) {
        const transArr = Array.isArray(entry.translations)
          ? entry.translations.map((t) => (t.type ? `${t.type}. ${t.translation}` : t.translation)).filter(Boolean)
          : [];
        const phrases = Array.isArray(entry.phrases)
          ? entry.phrases.slice(0, 4).map((p) => ({
              phrase: String(p.phrase || "").trim(),
              meaning: String(p.translation || "").trim(),
            }))
          : null;
        addEntry(entry.word, transArr, "", "", phrases);
      }
    }

    fs.writeFileSync(path.join(OUT_DIR, `${spec.id}.json`), JSON.stringify(words), "utf8");
    catalog.push({
      id: spec.id,
      group_id: spec.group_id,
      name: spec.name,
      subtitle: spec.subtitle,
      description: spec.description,
      level: spec.level,
      total_words: words.length,
      cover_color: spec.cover_color,
    });
    console.log(`  -> ${spec.id}: ${words.length.toLocaleString()} words`);
  }

  fs.writeFileSync(path.join(OUT_DIR, "catalog.json"), JSON.stringify(catalog, null, 2), "utf8");
  const total = catalog.reduce((s, b) => s + b.total_words, 0);
  console.log(`\nALL DONE! Built ${catalog.length} complete books with ${total.toLocaleString()} total entries.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
