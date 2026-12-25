import { NextRequest, NextResponse } from "next/server";
import { getBookWords, getVocabularyBooks } from "@/lib/vocab-store";

export interface TopicDef {
  id: string;
  name: string;
  tagline: string;
  pattern: RegExp;
}

const TOPIC_DEFS: TopicDef[] = [
  {
    id: "all",
    name: "全库去重真句总池",
    tagline: "横跨 24 本词库去重后的全部双语例句",
    pattern: /./,
  },
  {
    id: "daily",
    name: "日常口语与生活场景",
    tagline: "家庭、社交、餐饮、购物、出行高频句",
    pattern: /\b(family|friend|home|house|dinner|food|coffee|morning|weekend|phone|shop|buy|wear|movie|music|happy|room|kitchen|sleep)\b/i,
  },
  {
    id: "biz",
    name: "经济、商业与消费",
    tagline: "市场、物价、金融、贸易、企业运营句",
    pattern: /\b(company|business|market|economy|economic|price|cost|money|bank|profit|trade|industry|investment|financial|tax|consumer|pay|budget)\b/i,
  },
  {
    id: "law",
    name: "社会治理、政策与法律",
    tagline: "政府政策、法规、权利、公共议题句",
    pattern: /\b(law|legal|court|government|policy|rule|regulation|public|citizen|crime|police|vote|rights|justice|official|society|social)\b/i,
  },
  {
    id: "work",
    name: "职场、面试与项目管理",
    tagline: "工作、团队、薪资、合同、截止期高频句",
    pattern: /\b(job|work|career|office|manager|employee|salary|team|project|meeting|interview|skill|deadline|client|contract|staff|report)\b/i,
  },
  {
    id: "env",
    name: "环保、自然与气候",
    tagline: "能源、生态、动物、污染、天气学术句",
    pattern: /\b(environment|climate|energy|water|forest|ocean|river|animal|plant|wildlife|pollution|carbon|nature|weather|earth|green|species|soil)\b/i,
  },
  {
    id: "history",
    name: "历史、艺术与文化",
    tagline: "文明、建筑、文学、博物馆与传统句",
    pattern: /\b(history|historical|century|ancient|culture|cultural|art|music|book|novel|museum|tradition|heritage|war|king|empire|paint|theatre)\b/i,
  },
  {
    id: "travel",
    name: "旅游、交通与城市",
    tagline: "机场、酒店、铁路、租房、城市导览句",
    pattern: /\b(travel|trip|flight|airport|hotel|train|bus|road|traffic|city|street|tour|museum|ticket|station|park|village|coast|island)\b/i,
  },
  {
    id: "health",
    name: "医疗、健康与心理",
    tagline: "诊所、疾病、饮食、睡眠与大脑认知句",
    pattern: /\b(health|medical|doctor|hospital|patient|disease|medicine|diet|exercise|sleep|mental|stress|body|brain|treatment|pain|drug)\b/i,
  },
  {
    id: "edu",
    name: "校园、学术与科研",
    tagline: "大学、课程、图书馆、论文与实验句",
    pattern: /\b(school|student|university|college|teacher|study|exam|course|lecture|research|library|degree|academic|campus|professor|class)\b/i,
  },
  {
    id: "tech",
    name: "科技、互联网与科学",
    tagline: "数据、软件、系统、工程与前沿发现句",
    pattern: /\b(computer|software|data|digital|internet|technology|system|network|science|scientist|machine|robot|algorithm|device|online|space|electric)\b/i,
  },
  {
    id: "ielts_num",
    name: "数字、日期与数据对比",
    tagline: "时间、年份、百分比、倍数与量化描述句",
    pattern: /\b(\d+|percent|per cent|million|thousand|hundred|quarter|half|double|twice|average|rate|ratio|decade|annual|monthly|weekly)\b/i,
  },
];

interface SentenceRecord {
  id: number;
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  example_cn: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoUniqueSentences: SentenceRecord[] | undefined;
  // eslint-disable-next-line no-var
  var __haohaoTopicCounts: { id: string; name: string; tagline: string; count: number }[] | undefined;
}

function isCleanSentence(example?: string, exampleCn?: string): boolean {
  if (!example || !exampleCn) return false;
  const trimmed = example.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 5 || words.length > 26) return false;
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  if (exampleCn.trim().length < 2) return false;
  return true;
}

function getUniqueSentencePool(): {
  all: SentenceRecord[];
  topicCounts: { id: string; name: string; tagline: string; count: number }[];
} {
  if (globalThis.__haohaoUniqueSentences && globalThis.__haohaoTopicCounts) {
    return {
      all: globalThis.__haohaoUniqueSentences,
      topicCounts: globalThis.__haohaoTopicCounts,
    };
  }

  const books = getVocabularyBooks();
  const seen = new Set<string>();
  const all: SentenceRecord[] = [];

  for (const b of books) {
    const words = getBookWords(b.id);
    for (const w of words) {
      if (!isCleanSentence(w.example, w.example_cn)) continue;
      const ex = (w.example || "").trim();
      const key = ex.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      all.push({
        id: w.id,
        word: w.word,
        phonetic: w.phonetic || "",
        pos: w.pos || "",
        meaning: w.meaning || "",
        example: ex,
        example_cn: (w.example_cn || "").trim(),
      });
    }
  }

  const topicCounts = TOPIC_DEFS.map((t) => ({
    id: t.id,
    name: t.name,
    tagline: t.tagline,
    count: t.id === "all" ? all.length : all.filter((s) => t.pattern.test(s.example)).length,
  }));

  globalThis.__haohaoUniqueSentences = all;
  globalThis.__haohaoTopicCounts = topicCounts;
  return { all, topicCounts };
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const meta = (sp.get("meta") || "").trim();

  if (meta === "topics") {
    const { all, topicCounts } = getUniqueSentencePool();
    return NextResponse.json({
      success: true,
      data: {
        total_unique_sentences: all.length,
        topics: topicCounts,
      },
    });
  }

  const topic = (sp.get("topic") || "").trim();
  const q = (sp.get("q") || "").trim().toLowerCase();
  const mode = (sp.get("mode") || "chapter").trim(); // "chapter" | "random"
  const chapterIndex = Math.max(1, Number(sp.get("chapter") || 1));
  const chapterSize = Math.max(5, Math.min(50, Number(sp.get("chapterSize") || 15)));
  const limit = Math.max(5, Math.min(50, Number(sp.get("limit") || 15)));

  // Mode A: Topic / Keyword search across the full 12,463+ deduplicated bilingual pool
  if (topic || q) {
    const { all } = getUniqueSentencePool();
    const def = TOPIC_DEFS.find((t) => t.id === topic) || TOPIC_DEFS[0];
    let pool = def.id === "all" ? all : all.filter((s) => def.pattern.test(s.example));
    if (q) {
      pool = pool.filter(
        (s) =>
          s.example.toLowerCase().includes(q) ||
          s.example_cn.toLowerCase().includes(q) ||
          s.word.toLowerCase().includes(q)
      );
    }

    const totalSentences = pool.length;
    const totalChapters = Math.max(1, Math.ceil(totalSentences / chapterSize));
    let selected = pool;
    if (mode === "random") {
      const copy = [...pool];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      selected = copy.slice(0, limit);
    } else {
      const clamped = Math.min(chapterIndex, totalChapters);
      const start = (clamped - 1) * chapterSize;
      selected = pool.slice(start, start + chapterSize);
    }

    return NextResponse.json({
      success: true,
      data: {
        vocab_id: topic ? `topic:${def.id}` : `search:${q}`,
        book_name: q ? `关键词「${q}」双语句` : def.name,
        total_sentences: totalSentences,
        total_chapters: totalChapters,
        chapter_index: Math.min(chapterIndex, totalChapters),
        chapter_size: chapterSize,
        items: selected,
      },
    });
  }

  // Mode B: Book-scoped sentences (deduplicated within book)
  const vocabId = (sp.get("vocab") || "ielts-high").trim();
  const books = getVocabularyBooks();
  const book = books.find((b) => b.id === vocabId) || books[0];
  if (!book) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "未找到词库" } },
      { status: 404 }
    );
  }

  const allWords = getBookWords(book.id);
  const seen = new Set<string>();
  const sentenceWords: SentenceRecord[] = [];
  for (const w of allWords) {
    if (!isCleanSentence(w.example, w.example_cn)) continue;
    const ex = (w.example || "").trim();
    const k = ex.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    sentenceWords.push({
      id: w.id,
      word: w.word,
      phonetic: w.phonetic || "",
      pos: w.pos || "",
      meaning: w.meaning || "",
      example: ex,
      example_cn: (w.example_cn || "").trim(),
    });
  }

  const totalSentences = sentenceWords.length;
  const totalChapters = Math.max(1, Math.ceil(totalSentences / chapterSize));

  let selected = sentenceWords;
  if (mode === "random") {
    const copy = [...sentenceWords];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    selected = copy.slice(0, limit);
  } else {
    const clampedChapter = Math.min(chapterIndex, totalChapters);
    const start = (clampedChapter - 1) * chapterSize;
    selected = sentenceWords.slice(start, start + chapterSize);
  }

  return NextResponse.json({
    success: true,
    data: {
      vocab_id: book.id,
      book_name: book.name,
      total_sentences: totalSentences,
      total_chapters: totalChapters,
      chapter_index: Math.min(chapterIndex, totalChapters),
      chapter_size: chapterSize,
      items: selected,
    },
  });
}
