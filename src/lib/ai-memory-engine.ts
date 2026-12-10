import { buildChatCompletionsUrl, readDb, resolveAiConfig, writeDb } from "./db";
import { ExternalDictEntry, lookupExternalDictionary } from "./dictionary-lookup";
import { WordItem } from "./seed-words";
import { findConfusableWords, findWordBooks, getCocaRank, getWordById, searchAllWords } from "./vocab-store";

export interface MemoryTargetInput {
  wordId?: number;
  word?: string;
  phonetic?: string;
  meaning?: string;
  example?: string;
  example_cn?: string;
  storyStyle?: string;
  forceRefresh?: boolean;
}

const STYLE_PROMPTS: Record<string, string> = {
  basic_memory:
    "词根词缀与全方位速记卡（必须包含：核心一句话速记、`## 词根词缀` Markdown 表格与记忆口诀、`## 固定搭配` 含例句、`## 易混词` Markdown 对比表格）",
  palace_drama: "清宫/古装「宫廷风云」多轮情景对话（3-4轮人物对白，自然嵌入目标词并附记忆锚点）",
  daily_life: "轻松真实「实用日常」英文+中文情景对话（3-4轮生活对话，附地道用法与记忆锚点）",
  kids_fantasy: "奇幻魔法世界「奇趣童话」冒险对话故事（生动画面感，附记忆锚点）",
  workplace_drama: "现代都市「职场剧」会议/复盘情景对话（地道商务语境，附记忆锚点）",
  campus_life: "大学自习室/备考「校园生活」情景对话（贴近四六级/考研/雅思场景）",
  ancient_travel: "「古代穿越」长安奇遇趣味对话故事",
  sci_fi_magic: "未来星际「科幻魔法」飞船 AI 航行情景对话",
};

function escapeCell(s: string): string {
  return String(s || "")
    .replace(/\|/g, "｜")
    .replace(/\r?\n/g, " ")
    .trim();
}

function extractAcronymExpansion(word: string, meaning: string): { letter: string; full: string }[] {
  const cleanWord = word.trim();
  if (!/^[A-Za-z]{2,8}$/.test(cleanWord)) return [];
  // Match parenthetical English full expansion e.g. （Uniform Resource Locator） or (Application Programming Interface)
  const m = meaning.match(/[（(]([A-Za-z][A-Za-z0-9\s\-]{4,80})[）)]/);
  if (!m) return [];
  const parts = m[1].trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 8) return [];
  const letters = cleanWord.toUpperCase().split("");
  if (parts.length === letters.length) {
    return letters.map((l, i) => ({ letter: l, full: parts[i] }));
  }
  return parts.map((p) => ({ letter: p[0].toUpperCase(), full: p }));
}

function extractEtymMorphemes(etymValue: string): { part: string; meaning: string }[] {
  if (!etymValue) return [];
  const out: { part: string; meaning: string }[] = [];
  // Only match genuine hyphenated morphemes (e.g. pro-, -be, re-, -sil) followed by a Chinese gloss!
  const re = /(?:^|[\s,，;；(（])(-[a-zA-Z]{2,10}|[a-zA-Z]{2,10}-)\s*[,，:：]\s*([^,，。.;；()（）"“”]{1,14})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(etymValue)) !== null && out.length < 5) {
    const part = m[1].trim();
    const meaning = m[2].trim();
    if (!/[\u4e00-\u9fff]/.test(meaning)) continue;
    if (!out.some((x) => x.part.toLowerCase() === part.toLowerCase())) {
      out.push({ part, meaning });
    }
  }
  return out;
}

export function buildRichMarkdown(params: {
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  exampleCn: string;
  localItem?: WordItem;
  ext?: ExternalDictEntry | null;
  style: string;
  variantSeed?: number;
}): string {
  const { word, phonetic, pos, meaning, example, exampleCn, localItem, ext, style, variantSeed = 0 } = params;
  const cocaRank = getCocaRank(word);
  const examBooks = findWordBooks(word);
  const examLabels = [...new Set(examBooks.map((b) => b.level))].slice(0, 6);

  const bestExample = example || ext?.example || localItem?.example || "";
  const bestExampleCn = exampleCn || ext?.example_cn || localItem?.example_cn || "";
  const bestExLine = bestExample
    ? `*${bestExample}*${bestExampleCn ? `（${bestExampleCn}）` : ""}`
    : `结合语境反复朗读 **${word}**（${meaning}）`;

  if (style === "basic_memory") {
    const sections: string[] = [];

    // 1. Core Summary / AI Definition
    const badgeLineParts: string[] = [];
    if (cocaRank < 999999) badgeLineParts.push(`COCA 词频 #${cocaRank}`);
    if (examLabels.length) badgeLineParts.push(`考纲覆盖：${examLabels.join(" / ")}`);
    const metaLine = badgeLineParts.length ? `\n\n> ${badgeLineParts.join(" · ")}` : "";

    if (ext?.ai_definition) {
      sections.push(`${ext.ai_definition}${metaLine}`);
    } else {
      sections.push(
        `**${word}** ${phonetic}${pos ? `（${pos}）` : ""}核心释义为「**${meaning}**」。${metaLine}`
      );
    }

    // 2. ## 词根词缀 (Structured Table + Etymology + Mnemonic + Word Family)
    const rootParts: string[] = [];
    const acronymRows = extractAcronymExpansion(word, meaning);
    const localRoots = localItem?.roots || [];
    const etymMorphemes = ext?.etymology?.value ? extractEtymMorphemes(ext.etymology.value) : [];
    const homoSegs = ext?.homophone_mnemonic?.segments || [];

    if (acronymRows.length > 0) {
      rootParts.push(
        `| 字母 | 英文全称 | 记忆拆解 |\n| --- | --- | --- |\n` +
          acronymRows
            .map((r) => `| **${escapeCell(r.letter)}** | \`${escapeCell(r.full)}\` | 构成缩略词 **${word}** 的核心成分 |`)
            .join("\n")
      );
    } else if (localRoots.length > 0) {
      rootParts.push(
        `| 词根 / 词缀 | 核心含义 | 构词说明 |\n| --- | --- | --- |\n` +
          localRoots
            .map((r) => `| **${escapeCell(r.part)}** | ${escapeCell(r.meaning)} | 组合构成 **${word}** |`)
            .join("\n")
      );
    } else if (etymMorphemes.length > 0) {
      rootParts.push(
        `| 词根 / 词缀 | 词源本义 | 引申逻辑 |\n| --- | --- | --- |\n` +
          etymMorphemes
            .map((r) => `| **${escapeCell(r.part)}** | ${escapeCell(r.meaning)} | 共同演化出「${escapeCell(meaning.slice(0, 26))}」 |`)
            .join("\n")
      );
    } else if (homoSegs.length > 0) {
      rootParts.push(
        `| 拆分字母 | 趣味联想 | 拼写定位 |\n| --- | --- | --- |\n` +
          homoSegs
            .map((s) => `| **${escapeCell(s.letters)}** | ${escapeCell(s.association)} | 拼读串联 **${word}** |`)
            .join("\n")
      );
    }

    if (ext?.etymology?.value) {
      rootParts.push(`- **词源脉络**：${ext.etymology.value}`);
    }
    if (ext?.homophone_mnemonic?.story) {
      rootParts.push(`- **画面记忆法**：${ext.homophone_mnemonic.story}`);
    } else if (localItem?.mnemonic) {
      rootParts.push(`- **巧记口诀**：${localItem.mnemonic}`);
    } else if (!rootParts.length) {
      rootParts.push(
        `- **结构与音节速记**：将 **${word}** ${phonetic} 按重音节奏拆读 3 遍，并把拼写画面直接绑定到「${meaning.slice(0, 42)}」。`
      );
    }

    if (ext?.rel_words?.length) {
      const familyTable =
        `| 同根派生词 | 词性 | 中文释义 |\n| --- | --- | --- |\n` +
        ext.rel_words
          .slice(0, 6)
          .map((rw) => `| **${escapeCell(rw.word)}** | \`${escapeCell(rw.pos || "—")}\` | ${escapeCell(rw.meaning)} |`)
          .join("\n");
      rootParts.push(familyTable);
    }

    sections.push(`## 词根词缀\n\n${rootParts.join("\n\n")}`);

    // 3. ## 固定搭配 & 真题语境
    const mergedColls: { phrase: string; meaning: string }[] = [];
    const seenPhrase = new Set<string>();
    for (const c of [...(localItem?.collocations || []), ...(ext?.collocations || [])]) {
      const k = c.phrase.toLowerCase();
      if (!seenPhrase.has(k)) {
        seenPhrase.add(k);
        mergedColls.push(c);
      }
    }

    const collLines: string[] = [];
    if (mergedColls.length) {
      collLines.push(
        `| 高频搭配 | 中文释义 |\n| --- | --- |\n` +
          mergedColls
            .slice(0, 6)
            .map((c) => `| **${escapeCell(c.phrase)}** | ${escapeCell(c.meaning)} |`)
            .join("\n")
      );
    }
    if (ext?.web_trans?.length) {
      collLines.push(`- **常用专业/场景译法**：${ext.web_trans.join(" · ")}`);
    }
    const exList = ext?.examples?.length
      ? ext.examples.slice(0, 2)
      : bestExample
      ? [{ en: bestExample, cn: bestExampleCn }]
      : [];
    for (const ex of exList) {
      collLines.push(`> ${ex.en}\n> ${ex.cn || ""}`);
    }
    if (collLines.length) {
      sections.push(`## 固定搭配\n\n${collLines.join("\n\n")}`);
    }

    // 4. ## 易混词 & 近义词辨析表
    const confRows: { word: string; meaning: string; diff: string }[] = [];
    const seenConf = new Set<string>([word.toLowerCase()]);

    for (const c of localItem?.confusions || []) {
      const k = c.word.toLowerCase();
      if (!seenConf.has(k)) {
        seenConf.add(k);
        confRows.push({ word: c.word, meaning: "高频易混", diff: c.difference });
      }
    }
    for (const c of findConfusableWords(word, 4)) {
      const k = c.word.toLowerCase();
      if (!seenConf.has(k)) {
        seenConf.add(k);
        confRows.push({
          word: `${c.word} ${c.phonetic}`,
          meaning: c.meaning.slice(0, 32),
          diff: c.distance === 1 ? "仅 1 个字母之差（高危形近词）" : "拼写相近（注意词形区分）",
        });
      }
    }
    for (const sg of ext?.syno_groups || []) {
      for (const sw of sg.words.slice(0, 2)) {
        const k = sw.toLowerCase();
        if (!seenConf.has(k) && confRows.length < 6) {
          seenConf.add(k);
          confRows.push({
            word: sw,
            meaning: `${sg.pos ? sg.pos + " " : ""}${sg.meaning}`.slice(0, 32),
            diff: "同近义替换词（注意语域与搭配差异）",
          });
        }
      }
    }

    if (confRows.length) {
      const confTable =
        `| 易混 / 近义词 | 核心词义 | 辨析要点 |\n| --- | --- | --- |\n` +
        confRows
          .slice(0, 6)
          .map((r) => `| **${escapeCell(r.word)}** | ${escapeCell(r.meaning)} | ${escapeCell(r.diff)} |`)
          .join("\n");
      sections.push(`## 易混词\n\n${confTable}`);
    }

    return sections.join("\n\n");
  }

  // Scenario Dialogue Modes (7 rich multi-turn scenes)
  const shortMeaning = meaning.split(/[；;。]/)[0].slice(0, 40) || meaning;
  const altHook =
    variantSeed % 2 === 1
      ? `把「${shortMeaning}」直接和对话中角色的情绪动作绑定，脱口而出 **${word}**！`
      : `复述一遍上面这句台词，**${word}** ${phonetic} 的画面感就会牢牢刻进大脑。`;

  switch (style) {
    case "palace_drama":
      return [
        `## 宫廷风云 · 情景对话`,
        `**太后**（轻抿清茶，目光如炬）：「深宫之中步步惊心，今日这桩案子若不彻底 **${word}**（${shortMeaning}），只怕后患无穷。」`,
        `**甄小主**（微微欠身，从容应答）：「回太后娘娘，臣妾已命人暗中查验，正所谓 *${bestExample || `We must ${word} the truth carefully.`}*——${bestExampleCn || `我们必须谨慎地去面对「${shortMeaning}」`}。」`,
        `**掌事姑姑**（低声附和）：「小主心思缜密，牢记 **${word}** 之道，方能在这紫禁城立于不败之地！」`,
        `## 记忆锚点\n\n- 宫廷权谋对白里，**${word}** ${phonetic} 就是破局关键：**${shortMeaning}**。\n- ${altHook}`,
      ].join("\n\n");

    case "daily_life":
      return [
        `## 实用日常 · 情景对话`,
        `**Alex**（端着热美式坐下）：「Hey, have you ever noticed how often native speakers use **${word}** in everyday talk?」`,
        `**Mia**（点头笑着翻开手机备忘录）：「Right! 它其实就是『${shortMeaning}』的意思。你看今天刚刷到的一句地道表达：」`,
        `> ${bestExample || `Try using "${word}" naturally when chatting with friends.`}\n> ${bestExampleCn || `试着在和朋友聊天时自然地用上「${word}」（${shortMeaning}）。`}`,
        `**Alex**：「这么一放进聊天场景里，**${word}** 瞬间就活起来了！」`,
        `## 记忆锚点\n\n- 日常高频口语直接套用：**${word}** = **${shortMeaning}**。\n- ${altHook}`,
      ].join("\n\n");

    case "kids_fantasy":
      return [
        `## 奇趣童话 · 情景对话`,
        `**猫头鹰教授**（拍拍发光的羽毛）：「欢迎来到星光森林！想要打开彩虹树洞的机关，必须大声念出魔法词 **${word}** ${phonetic}！」`,
        `**小狐狸帕克**（歪着脑袋问）：「教授，念出 **${word}** 会发生什么奇妙的事情呀？」`,
        `**猫头鹰教授**（指着空中的金色星尘）：「它会唤醒『**${shortMeaning}**』的神奇魔力！魔法书上还写着示例咒语呢：${bestExLine}。」`,
        `## 记忆锚点\n\n- 想象星光森林里的魔法徽章刻着 **${word}**，闪耀出「${shortMeaning}」的光芒！\n- ${altHook}`,
      ].join("\n\n");

    case "workplace_drama":
      return [
        `## 职场剧 · 情景对话`,
        `**总监 Kevin**（点击投影仪切换到 Q3 复盘页）：「各位，这次项目复盘有一个绕不开的核心词——**${word}**（${shortMeaning}）。」`,
        `**产品经理 Lin**（打开数据看板）：「没错，我把关键结论直接写进英文汇报里了：」`,
        `> ${bestExample || `Our team will focus on ${word} during the next sprint.`}\n> ${bestExampleCn || `我们团队将在下个迭代重点关注「${shortMeaning}」。`}`,
        `**总监 Kevin**：「非常精准！明天向海外客户汇报时，大家就用 **${word}** 这个地道表达。」`,
        `## 记忆锚点\n\n- 职场汇报高分表达：**${word}** ${phonetic} → **${shortMeaning}**。\n- ${altHook}`,
      ].join("\n\n");

    case "campus_life":
      return [
        `## 校园生活 · 情景对话`,
        `**同桌小周**（递来一杯冰美式和荧光笔）：「救命！明天早八听写和真题阅读都压中了这个高频词：**${word}** ${phonetic}！」`,
        `**你**（用荧光笔圈出核心义）：「别慌，记住它最常考的意思就是『**${shortMeaning}**』，真题语境我帮你标出来了：」`,
        `> ${bestExample || `This high-frequency word "${word}" appears often in exams.`}\n> ${bestExampleCn || `高频词「${word}」（${shortMeaning}）常出现在阅读和写作中。`}`,
        `**同桌小周**：「稳了！顺手放进今天的听写本再刷两遍！」`,
        `## 记忆锚点\n\n- 考场直觉反应：看到 **${word}**，秒出「**${shortMeaning}**」。\n- ${altHook}`,
      ].join("\n\n");

    case "ancient_travel":
      return [
        `## 古代穿越 · 情景对话`,
        `**长安书肆掌柜**（展开一卷泛黄竹简）：「公子从千年之后穿越而来，可知锦囊里这枚 **${word}** 印记作何解？」`,
        `**你**（提笔蘸墨，潇洒写下注脚）：「掌柜请看，此词读作 ${phonetic || word}，放在今朝便是『**${shortMeaning}**』之意！若要入文，可写为：${bestExLine}。」`,
        `**书肆掌柜**（抚须大笑）：「妙哉！妙哉！这 **${word}** 一词当真意蕴深远！」`,
        `## 记忆锚点\n\n- 长安锦囊里的穿越暗语：**${word}** = **${shortMeaning}**。\n- ${altHook}`,
      ].join("\n\n");

    case "sci_fi_magic":
    default:
      return [
        `## 科幻魔法 · 情景对话`,
        `**星舰 AI · NOVA**（全息舱蓝光闪烁）：「舰长，星历 3042 年深空词频信号已解码：目标词条 **${word}** ${phonetic}。」`,
        `**舰长**（注视着星图）：「汇报它的核心语义坐标与实战例句。」`,
        `**星舰 AI · NOVA**：「语义锁定：**${shortMeaning}**。舰桥日志已同步：」`,
        `> ${bestExample || `Starship sensors logged "${word}" in deep space.`}\n> ${bestExampleCn || `星舰日志已记录「${word}」（${shortMeaning}）。`}`,
        `## 记忆锚点\n\n- 神经记忆链同步完成：**${word}** ↔ **${shortMeaning}**。\n- ${altHook}`,
      ].join("\n\n");
  }
}

export async function createAiMemorySseResponse(input: MemoryTargetInput): Promise<Response> {
  const style = String(input.storyStyle || "basic_memory");
  const forceRefresh = Boolean(input.forceRefresh);

  let localItem: WordItem | undefined = input.wordId ? getWordById(input.wordId) : undefined;
  const rawWord = String(input.word || localItem?.word || "").trim();
  if (!localItem && rawWord) {
    localItem = searchAllWords(rawWord, 5).find((w) => w.word.toLowerCase() === rawWord.toLowerCase());
  }

  if (!rawWord) {
    return new Response(
      JSON.stringify({ success: false, error: { code: "INVALID_WORD", message: "请提供有效的单词" } }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const cacheKey = `v5:${localItem ? localItem.id : rawWord.toLowerCase()}:${style}`;
  const db = readDb();
  const rawCached = !forceRefresh ? db.aiCache?.[cacheKey] : undefined;
  // Runtime sanity guard: never serve a cached entry that doesn't even contain the target word!
  const targetCheck = (localItem?.word || rawWord).toLowerCase();
  const cachedEntry =
    rawCached && String(rawCached.content || "").toLowerCase().includes(targetCheck)
      ? rawCached
      : undefined;
  const aiCfg = resolveAiConfig(db);
  const canCallLlm = Boolean(!cachedEntry && aiCfg.baseUrl && aiCfg.apiKey && aiCfg.model);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send("start", {
        word_id: localItem?.id || 0,
        word: localItem?.word || rawWord,
        style,
        cached: Boolean(cachedEntry),
      });

      if (cachedEntry) {
        const txt = cachedEntry.content;
        for (let i = 0; i < txt.length; i += 18) {
          send("chunk", { delta: txt.slice(i, i + 18) });
          await new Promise((r) => setTimeout(r, 6));
        }
        send("done", {
          success: true,
          data: {
            word_id: localItem?.id || 0,
            word: localItem?.word || rawWord,
            style,
            content: txt,
            meta: {
              cached: true,
              generated_at: cachedEntry.generated_at,
              source_type: cachedEntry.source_type,
            },
          },
        });
        controller.close();
        return;
      }

      // Enrich with authoritative live dictionary data (etymology, rel_word, phrs, syno, aiDefinition, examples)
      const ext = await lookupExternalDictionary(localItem?.word || rawWord);
      const word = localItem?.word || ext?.word || rawWord;
      const phonetic = input.phonetic || localItem?.phonetic || ext?.phonetic || "";
      const pos = localItem?.pos || ext?.pos || "";
      const meaning = input.meaning || localItem?.meaning || ext?.meaning || "暂无释义";
      const example = input.example || localItem?.example || ext?.example || "";
      const exampleCn = input.example_cn || localItem?.example_cn || ext?.example_cn || "";

      // Optional real OpenAI-compatible LLM streaming
      if (canCallLlm && aiCfg) {
        try {
          const endpoint = buildChatCompletionsUrl(aiCfg.baseUrl);
          const styleDesc = STYLE_PROMPTS[style] || STYLE_PROMPTS.basic_memory;
          const contextHints = [
            ext?.etymology?.value ? `参考词源：${ext.etymology.value}` : "",
            ext?.collocations?.length
              ? `参考搭配：${ext.collocations.slice(0, 4).map((c) => `${c.phrase}(${c.meaning})`).join("；")}`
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
            signal: AbortSignal.timeout(35000),
            body: JSON.stringify({
              model: aiCfg.model,
              stream: true,
              temperature: forceRefresh ? 0.85 : 0.65,
              messages: [
                {
                  role: "system",
                  content:
                    "你是顶级的英语词源与速记专家。请用清晰美观的中文 Markdown（含加粗、`##` 二级标题、Markdown 表格、引用块）帮助学习者深度记住英文单词或专业术语。",
                },
                {
                  role: "user",
                  content: `请用「${styleDesc}」风格，为词条 "${word}"（音标 ${phonetic}，释义 ${meaning}）生成高质量助记内容。\n${contextHints}`,
                },
              ],
            }),
          });

          if (llmRes.ok && llmRes.body) {
            const reader = llmRes.body.getReader();
            const decoder = new TextDecoder();
            let buf = "";
            let full = "";
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split("\n");
              buf = lines.pop() || "";
              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === "[DONE]") continue;
                try {
                  const j = JSON.parse(payload);
                  const delta = j.choices?.[0]?.delta?.content;
                  if (delta) {
                    full += delta;
                    send("chunk", { delta });
                  }
                } catch {}
              }
            }
            if (full.trim()) {
              const freshDb = readDb();
              if (!freshDb.aiCache) freshDb.aiCache = {};
              const ts = new Date().toISOString();
              freshDb.aiCache[cacheKey] = {
                content: full,
                generated_at: ts,
                source_type: `llm:${aiCfg.model}`,
              };
              writeDb(freshDb);
              send("done", {
                success: true,
                data: {
                  word_id: localItem?.id || 0,
                  word,
                  style,
                  content: full,
                  meta: { cached: false, generated_at: ts, source_type: `llm:${aiCfg.model}` },
                },
              });
              controller.close();
              return;
            }
          }
        } catch {}
      }

      // Rich authoritative dictionary + etymology + confusables + dialogue generator
      const fullText = buildRichMarkdown({
        word,
        phonetic,
        pos,
        meaning,
        example,
        exampleCn,
        localItem,
        ext,
        style,
        variantSeed: forceRefresh ? Date.now() : 0,
      });

      for (let i = 0; i < fullText.length; i += 14) {
        send("chunk", { delta: fullText.slice(i, i + 14) });
        await new Promise((r) => setTimeout(r, 9));
      }

      const freshDb = readDb();
      if (!freshDb.aiCache) freshDb.aiCache = {};
      const ts = new Date().toISOString();
      freshDb.aiCache[cacheKey] = {
        content: fullText,
        generated_at: ts,
        source_type: ext ? "dict-etym-engine" : "local-sse-generator",
      };
      writeDb(freshDb);

      send("done", {
        success: true,
        data: {
          word_id: localItem?.id || 0,
          word,
          style,
          content: fullText,
          meta: {
            cached: false,
            generated_at: ts,
            source_type: ext ? "dict-etym-engine" : "local-sse-generator",
          },
        },
      });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
