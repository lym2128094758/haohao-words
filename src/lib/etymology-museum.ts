import { buildChatCompletionsUrl, readDb, resolveAiConfig, writeDb } from "./db";
import { lookupExternalDictionary } from "./dictionary-lookup";
import { EtymologyEntry, getCuratedEtymology } from "./etymology-curated";
import { analyzeWordMorphemes, findRootFamilyWords } from "./etymology-morphemes";
import { getWordById, searchAllWords } from "./vocab-store";
import {
  buildWarmOfflineCuratorAnswer,
  getCuratedCuratorAnswer,
} from "./curated-curator-qa";

function extractJsonObject(raw: string): any | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function buildRichLocalFallbackEntry(params: {
  word: string;
  phonetic: string;
  meaning: string;
  ext: Awaited<ReturnType<typeof lookupExternalDictionary>>;
  quotaNotice?: string;
}): EtymologyEntry {
  const { word, phonetic, meaning, ext } = params;
  const shortMeaning =
    meaning
      .replace(/^[a-z./\s]+/i, "")
      .split(/[；;。]/)[0]
      .trim() || meaning;
  const etymText = ext?.etymology?.value || "";
  const morph = analyzeWordMorphemes(word);

  const morphemes: EtymologyEntry["morphemes"] = [];

  if (etymText) {
    const re =
      /(?:^|[\s,，;；(（])(-[a-zA-Z]{2,10}|[a-zA-Z]{2,10}-)\s*[,，:：]\s*([^,，。.;；()（）"“”]{1,18})/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(etymText)) !== null && morphemes.length < 4) {
      if (/[\u4e00-\u9fff]/.test(m[2])) {
        morphemes.push({ part: m[1].trim(), gloss: m[2].trim(), origin: "词典词源" });
      }
    }
  }

  if (morphemes.length === 0 && morph.morphemes.length > 0) {
    for (const item of morph.morphemes) {
      morphemes.push({
        part: item.part,
        gloss: item.gloss,
        origin: item.origin,
      });
    }
  }

  if (morphemes.length === 0) {
    morphemes.push({
      part: word,
      gloss: shortMeaning.slice(0, 20),
      origin: "现代英语词条",
    });
  }

  // Merge cognates from dictionary rel_words + local root-family scanner
  const cognates: { word: string; meaning: string }[] = [];
  const seenCog = new Set<string>([word.toLowerCase()]);

  for (const wf of ext?.rel_words || []) {
    const lw = String(wf.word || "").toLowerCase();
    if (!lw || seenCog.has(lw)) continue;
    seenCog.add(lw);
    cognates.push({ word: wf.word, meaning: wf.meaning || "" });
    if (cognates.length >= 6) break;
  }

  if (cognates.length < 6 && morph.primaryRoot) {
    const fam = findRootFamilyWords(morph.primaryRoot.matchedPattern, word, 8);
    for (const fw of fam.words) {
      const lw = fw.word.toLowerCase();
      if (seenCog.has(lw)) continue;
      seenCog.add(lw);
      cognates.push({
        word: fw.word,
        meaning: fw.meaning.split(/[；;]/)[0].slice(0, 18),
      });
      if (cognates.length >= 6) break;
    }
  }

  const collocations = (ext?.collocations || []).slice(0, 4).map((c) => ({
    phrase: c.phrase,
    meaning: c.meaning || "",
  }));

  const tags: string[] = [];
  if (etymText) tags.push("词典语源");
  if (morph.primaryRoot) {
    if (morph.primaryRoot.origin.includes("希腊")) tags.push("古希腊语");
    else if (morph.primaryRoot.origin.includes("拉丁")) tags.push("拉丁语");
    else tags.push("构词拆解");
    tags.push(`词根 ${morph.primaryRoot.part}`);
  } else if (morph.morphemes.length > 0) {
    tags.push("词缀构词");
  }
  if (tags.length === 0) tags.push("词典溯源");

  const hook = etymText
    ? `拆开 ${word} 的语素脉络，就能看懂它为何演化出「${shortMeaning}」这层含义。`
    : morph.primaryRoot
    ? `${word} 的核心基因是「${morph.primaryRoot.part}（${morph.primaryRoot.gloss}）」，顺着词根就能把同族词一网打尽。`
    : morph.summaryZh
    ? `${word} 由「${morph.morphemes.map((m) => m.part).join(" + ")}」组合而成，从构词逻辑理解「${shortMeaning}」更牢靠。`
    : `结合词典释义、同族词与高频搭配，系统掌握 ${word}（${shortMeaning}）的用法脉络。`;

  const storyPieces: string[] = [];
  if (etymText) storyPieces.push(etymText);
  if (morph.summaryZh) {
    storyPieces.push(
      `【构词基因拆解】${word} 可拆解为：${morph.summaryZh}。点击上方任意词根卡片，可直接展开全库同根高频词族进行串联记忆。`
    );
  }
  if (!etymText && ext?.ai_definition) {
    storyPieces.push(ext.ai_definition.slice(0, 260));
  }
  if (storyPieces.length === 0) {
    storyPieces.push(
      `${word}（${phonetic}）的核心释义为「${meaning}」。点击右上角「AI 重讲」或下方「追问馆长」，可随时深度考证它的历史演化典故与易混词辨析。`
    );
  }

  const timeline: EtymologyEntry["timeline"] = [];
  if (morph.primaryRoot) {
    timeline.push({
      era: morph.primaryRoot.origin,
      form: morph.primaryRoot.part,
      sense: `核心词根原意：${morph.primaryRoot.gloss}`,
    });
  }
  if (etymText) {
    timeline.push({
      era: "词典词源记录",
      form: morphemes.map((x) => x.part).join(" + "),
      sense: etymText.slice(0, 64),
    });
  } else if (morph.morphemes.length > 1) {
    timeline.push({
      era: "构词组合",
      form: morph.morphemes.map((x) => x.part).join(" + "),
      sense: morph.morphemes.map((x) => x.gloss).join(" + "),
    });
  }
  timeline.push({
    era: "现代英语",
    form: word,
    sense: shortMeaning,
    is_modern: true,
  });

  return {
    word,
    phonetic,
    meaning,
    tags: tags.slice(0, 4),
    hook,
    morphemes,
    english_etymology:
      ext?.etymology?.desc ||
      (morph.primaryRoot
        ? `Built on the classical element "${morph.primaryRoot.part}" (${morph.primaryRoot.origin}), combined as ${morph.morphemes
            .map((m) => m.part)
            .join(" + ")} → "${word}".`
        : `English entry "${word}" (${shortMeaning}). Click "AI 重讲" for a full historical OED/Etymonline narrative.`),
    chinese_story: storyPieces.join("\n\n"),
    timeline,
    cognates,
    collocations,
    source_type: morph.morphemes.length > 0 ? "local-morpheme" : ext ? "dict-etym" : "local-basic",
    cached: false,
    generated_at: new Date().toISOString(),
  };
}

/**
 * Resolve Chinese queries or simple inflections (e.g. "算法" -> "algorithm") cleanly
 */
export function resolveTargetEnglishWord(rawInput: string, wordId?: number): {
  word: string;
  localItem: ReturnType<typeof getWordById>;
} {
  let localItem = wordId ? getWordById(wordId) : undefined;
  const raw = String(rawInput || localItem?.word || "").trim();

  if (!localItem && raw) {
    const hits = searchAllWords(raw, 12);
    // If user typed Chinese (e.g., "算法" or "酒精"), pick the best dictionary match
    if (/[\u4e00-\u9fff]/.test(raw)) {
      localItem = hits[0];
    } else {
      localItem = hits.find((w) => w.word.toLowerCase() === raw.toLowerCase());
    }
  }

  const word = localItem?.word || raw || "alcohol";
  return { word, localItem };
}

export async function lookupOrGenerateEtymology(input: {
  word?: string;
  wordId?: number;
  phonetic?: string;
  meaning?: string;
  forceRefresh?: boolean;
  allowLlm?: boolean;
}): Promise<{ entry: EtymologyEntry; usedLlm: boolean }> {
  const forceRefresh = Boolean(input.forceRefresh);
  const allowLlm = input.allowLlm !== false;
  const { word, localItem } = resolveTargetEnglishWord(input.word || "", input.wordId);
  const lower = word.toLowerCase();

  // 1) Curated museum entry (instant, 0ms, 100% scholarly verified!)
  const curated = getCuratedEtymology(lower);
  if (curated && !forceRefresh) {
    return { entry: { ...curated, cached: true }, usedLlm: false };
  }

  // 2) Cached AI museum entry (shared across all users, 0 API calls!)
  const cacheKey = `etym_v1:${lower}`;
  const db = readDb();
  if (!forceRefresh && db.aiCache?.[cacheKey]) {
    try {
      const parsed = JSON.parse(db.aiCache[cacheKey].content) as EtymologyEntry;
      if (parsed?.word?.toLowerCase() === lower && parsed.hook && Array.isArray(parsed.timeline)) {
        return {
          entry: {
            ...parsed,
            cached: true,
            source_type: db.aiCache[cacheKey].source_type,
            generated_at: db.aiCache[cacheKey].generated_at,
          },
          usedLlm: false,
        };
      }
    } catch {}
  }

  // 3) Authoritative dictionary + local morphological grounding
  const ext = await lookupExternalDictionary(word).catch(() => null);
  const morph = analyzeWordMorphemes(word);
  const rootSiblings = morph.primaryRoot
    ? findRootFamilyWords(morph.primaryRoot.matchedPattern, word, 6).words
    : [];

  const phonetic = input.phonetic || localItem?.phonetic || ext?.phonetic || "";
  const meaning = input.meaning || localItem?.meaning || ext?.meaning || "暂无释义";

  // 4) Real LLM museum-grade etymology generation (grounded in real dictionary & root analysis)
  const aiCfg = resolveAiConfig(db);
  const canCallLlm = Boolean(allowLlm && aiCfg.baseUrl && aiCfg.apiKey && aiCfg.model);

  if (canCallLlm) {
    try {
      const endpoint = buildChatCompletionsUrl(aiCfg.baseUrl);
      const groundingLines = [
        ext?.etymology?.value ? `参考词典词源线索：${ext.etymology.value}` : "",
        morph.summaryZh ? `参考本地构词分析：${morph.summaryZh}` : "",
        rootSiblings.length
          ? `同根参考词：${rootSiblings
              .slice(0, 5)
              .map((w) => `${w.word}(${w.meaning.split("；")[0]})`)
              .join("；")}`
          : "",
        ext?.collocations?.length
          ? `参考搭配：${ext.collocations
              .slice(0, 4)
              .map((c) => `${c.phrase} (${c.meaning})`)
              .join("；")}`
          : "",
        ext?.rel_words?.length
          ? `参考同族词：${ext.rel_words
              .slice(0, 5)
              .map((w) => `${w.word}(${w.meaning})`)
              .join("；")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const llmRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${aiCfg.apiKey}`,
        },
        signal: AbortSignal.timeout(40000),
        body: JSON.stringify({
          model: aiCfg.model,
          max_tokens: 1300,
          temperature: forceRefresh ? 0.65 : 0.42,
          ...(aiCfg.model.toLowerCase().includes("deepseek")
            ? { thinking: { type: "disabled" } }
            : {}),
          messages: [
            {
              role: "system",
              content:
                "你是精通历史语言学、印欧词源学（参考 Etymonline / OED）与人文科普写作的词源博物馆馆长。无论用户查询日常高频词、学术专业词、缩写词还是人名地名词，你都必须考证其真实历史来源（如果是合成词、缩略词、拟声词、借词或现代造词，如实讲明其诞生过程），绝不编造虚假词根或谐音梗；如果某词存在广为流传的民间误传词源，可顺带辟谣。只输出严格合法的 JSON，不要任何多余文本。",
            },
            {
              role: "user",
              content: `请为英文词条 "${word}"（音标 ${phonetic || "待补全"}，核心释义：${meaning}）编写一张「词源博物馆」深度卡片。
${groundingLines}

请严格按以下 JSON 格式返回：
{
  "phonetic": "如已知音标请保留，否则补充标准英/美音标如 /.../",
  "meaning": "简洁精准的中文核心释义（若已知释义不完整请补全）",
  "tags": ["2-4个简短文化/语言标签，如 拉丁语、古希腊语、古英语、词义漂移、科技史、缩写词、人名"],
  "hook": "一句极有反差感或洞察力的中文金句（15-40字，让人看完一秒记住这个词的来历）",
  "morphemes": [
    { "part": "真实词根/词缀/古语原形或缩写成分", "gloss": "简洁中文原意", "origin": "来源语种，如 古希腊语/拉丁语/古法语/古英语/阿拉伯语/现代缩写" }
  ],
  "english_etymology": "一段地道简洁的英文词源摘要（30-60词，风格类似 OED/Etymonline）",
  "chinese_story": "一段富有散文质感与人文故事性的中文讲述（180-300字），讲清楚这个词最初是什么意思、经历了怎样的历史事件或隐喻演变，才变成今天的用法",
  "timeline": [
    { "era": "时代与语种，如 古罗马 拉丁语 / 14世纪 古法语", "form": "当时词形", "sense": "当时含义" },
    { "era": "现代", "form": "${word}", "sense": "现代核心含义", "is_modern": true }
  ],
  "cognates": [
    { "word": "真实同源词或密切衍生词（3-6个）", "meaning": "简短中文义" }
  ],
  "collocations": [
    { "phrase": "高频地道英文搭配（3-4个）", "meaning": "中文释义" }
  ]
}`,
            },
          ],
        }),
      });

      if (llmRes.ok) {
        const data = await llmRes.json().catch(() => null);
        const content = data?.choices?.[0]?.message?.content || "";
        const parsed = extractJsonObject(content);
        if (parsed && parsed.hook && parsed.chinese_story && Array.isArray(parsed.timeline)) {
          const finalPhonetic = phonetic || String(parsed.phonetic || "");
          const finalMeaning =
            meaning && meaning !== "暂无释义"
              ? meaning
              : String(parsed.meaning || meaning);
          const entry: EtymologyEntry = {
            word,
            phonetic: finalPhonetic,
            meaning: finalMeaning,
            tags: Array.isArray(parsed.tags)
              ? parsed.tags.slice(0, 4).map((x: any) => String(x))
              : ["词源考证"],
            hook: String(parsed.hook),
            morphemes: Array.isArray(parsed.morphemes)
              ? parsed.morphemes.slice(0, 5).map((m: any) => ({
                  part: String(m?.part || word),
                  gloss: String(m?.gloss || ""),
                  origin: String(m?.origin || "古典语源"),
                }))
              : [],
            english_etymology: String(parsed.english_etymology || ""),
            chinese_story: String(parsed.chinese_story),
            timeline: parsed.timeline.slice(0, 6).map((t: any, idx: number, arr: any[]) => ({
              era: String(t?.era || ""),
              form: String(t?.form || word),
              sense: String(t?.sense || ""),
              is_modern: Boolean(t?.is_modern || idx === arr.length - 1),
            })),
            cognates: Array.isArray(parsed.cognates)
              ? parsed.cognates
                  .slice(0, 6)
                  .filter((c: any) => c?.word && String(c.word).toLowerCase() !== lower)
                  .map((c: any) => ({
                    word: String(c.word),
                    meaning: String(c.meaning || ""),
                  }))
              : [],
            collocations: Array.isArray(parsed.collocations)
              ? parsed.collocations.slice(0, 5).map((c: any) => ({
                  phrase: String(c?.phrase || ""),
                  meaning: String(c?.meaning || ""),
                }))
              : [],
            source_type: `llm:${aiCfg.model}`,
            cached: false,
            generated_at: new Date().toISOString(),
          };

          const freshDb = readDb();
          if (!freshDb.aiCache) freshDb.aiCache = {};
          freshDb.aiCache[cacheKey] = {
            content: JSON.stringify(entry),
            generated_at: entry.generated_at!,
            source_type: entry.source_type,
          };
          writeDb(freshDb);
          return { entry, usedLlm: true };
        }
      }
    } catch {}
  }

  return {
    entry: buildRichLocalFallbackEntry({ word, phonetic, meaning, ext }),
    usedLlm: false,
  };
}

export const CURATOR_QA_PRESETS: Record<
  string,
  { label: string; prompt: (word: string) => string }
> = {
  confusables: {
    label: "易混词词源辨析",
    prompt: (w) =>
      `请从词源和核心意象出发，挑选 2-4 个最容易和 "${w}" 混淆的近义词或形近词，用对比清单讲清它们的本质区别，并各给一句精炼例句。`,
  },
  root_family: {
    label: "同根考纲词一网打尽",
    prompt: (w) =>
      `请围绕 "${w}" 最核心的词根/语源，串联 5-8 个四六级/考研/雅思/托福/GRE 高频同源词，按「词形演变 + 本义如何推导出考纲义」的逻辑讲清楚，让学习者一次记牢一串词。`,
  },
  spelling: {
    label: "拼写与读音冷知识",
    prompt: (w) =>
      `请解释 "${w}" 的拼写特征、重音规律、不发音字母或奇特字母组合的历史成因（如拉丁化改拼、大元音推移、法语借入等），给出最实用的拼写记忆锚点。`,
  },
  examples: {
    label: "从本义造 3 个地道例句",
    prompt: (w) =>
      `请结合 "${w}" 的词源本义与现代引申义，写 3 个不同语境（日常交流 / 职场或外刊 / 写作亮眼句）的英文地道例句，附中文翻译并点明本义是如何自然过渡到句意的。`,
  },
};

export async function askCuratorAboutWord(input: {
  word: string;
  question: string;
  preset?: string;
  meaning?: string;
  hook?: string;
  allowLlm?: boolean;
}): Promise<{ answer: string; cached: boolean; source_type: string }> {
  const word = (input.word || "").trim();
  const lower = word.toLowerCase();
  const presetKey = input.preset && CURATOR_QA_PRESETS[input.preset] ? input.preset : "";
  const effectiveQuestion = presetKey
    ? CURATOR_QA_PRESETS[presetKey].prompt(word)
    : (input.question || "").trim();

  const db = readDb();
  const cacheKey = presetKey ? `etym_qa_v1:${lower}:${presetKey}` : "";

  // Tier 0: Curated pre-authored human-toned Q&A bank (instant, 0 API tokens!)
  if (presetKey) {
    const curatedHit = getCuratedCuratorAnswer({ word, preset: presetKey });
    if (curatedHit) {
      return {
        answer: curatedHit.answer,
        cached: true,
        source_type: curatedHit.source_type,
      };
    }
  }

  if (cacheKey && db.aiCache?.[cacheKey]?.content) {
    return {
      answer: db.aiCache[cacheKey].content,
      cached: true,
      source_type: db.aiCache[cacheKey].source_type,
    };
  }

  const aiCfg = resolveAiConfig(db);
  const canCallLlm = Boolean(
    input.allowLlm !== false && aiCfg.baseUrl && aiCfg.apiKey && aiCfg.model
  );

  if (canCallLlm) {
    try {
      const endpoint = buildChatCompletionsUrl(aiCfg.baseUrl);
      const llmRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${aiCfg.apiKey}`,
        },
        signal: AbortSignal.timeout(35000),
        body: JSON.stringify({
          model: aiCfg.model,
          max_tokens: 900,
          temperature: 0.45,
          ...(aiCfg.model.toLowerCase().includes("deepseek")
            ? { thinking: { type: "disabled" } }
            : {}),
          messages: [
            {
              role: "system",
              content:
                "你是「好好记单词」词源博物馆馆长，精通历史语言学、词源学与英语教学。请用清晰、克制、有启发性的中文 Markdown 回答用户的追问（200-420字为宜），严守词源史实、拒绝编造假词根。",
            },
            {
              role: "user",
              content: `当前正在研读的单词：${word}${input.meaning ? `（${input.meaning}）` : ""}${
                input.hook ? `\n词源主旨：${input.hook}` : ""
              }\n\n用户追问：${effectiveQuestion}`,
            },
          ],
        }),
      });

      if (llmRes.ok) {
        const data = await llmRes.json().catch(() => null);
        const content = String(data?.choices?.[0]?.message?.content || "").trim();
        if (content) {
          const sourceType = `llm:${aiCfg.model}`;
          if (cacheKey) {
            const freshDb = readDb();
            if (!freshDb.aiCache) freshDb.aiCache = {};
            freshDb.aiCache[cacheKey] = {
              content,
              generated_at: new Date().toISOString(),
              source_type: sourceType,
            };
            writeDb(freshDb);
          }
          return { answer: content, cached: false, source_type: sourceType };
        }
      }
    } catch {}
  }

  // Local 0-API fallback using warm pre-authored curator synthesis + external dictionary
  const warmFallback = buildWarmOfflineCuratorAnswer({
    word,
    preset: presetKey,
    question: input.question,
    meaning: input.meaning,
    hook: input.hook,
  });
  const ext = await lookupExternalDictionary(word).catch(() => null);

  const lines: string[] = [warmFallback];
  if (ext?.syno_groups?.length && presetKey === "confusables") {
    lines.push(
      `**词典近义词组参考**：\n` +
        ext.syno_groups
          .slice(0, 3)
          .map((g) => `- ${g.pos} ${g.meaning}：${g.words.join(" / ")}`)
          .join("\n")
    );
  }
  return {
    answer: lines.join("\n\n"),
    cached: false,
    source_type: "local-curator",
  };
}
