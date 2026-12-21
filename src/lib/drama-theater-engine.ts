import crypto from "crypto";
import {
  AiBatchStoryRecord,
  buildChatCompletionsUrl,
  readDb,
  resolveAiConfig,
  writeDb,
} from "./db";
import { lookupExternalDictionary } from "./dictionary-lookup";
import { findConfusableWords, getBookWords, getWordById, searchAllWords } from "./vocab-store";
import { findCuratedDramaSpec } from "./curated-drama-bank";

export type DramaGenreId =
  | "palace_drama"
  | "workplace_drama"
  | "ancient_travel"
  | "sci_fi_magic"
  | "kids_fantasy"
  | "campus_life"
  | "daily_life";

export interface DramaGenreMeta {
  id: DramaGenreId;
  label: string;
  emoji: string;
  tagline: string;
  llmStylePrompt: string;
}

export const DRAMA_GENRES: DramaGenreMeta[] = [
  {
    id: "palace_drama",
    label: "宫廷风云",
    emoji: "🏯",
    tagline: "深宫权谋 · 步步惊心",
    llmStylePrompt:
      "古装清宫权谋剧风格（如甄嬛传/琅琊榜气韵），人物有太后、贵妃、侍卫、太医或掌事姑姑，对白典雅带机锋与反差幽默",
  },
  {
    id: "workplace_drama",
    label: "职场风云",
    emoji: "💼",
    tagline: "硅谷/陆家嘴 · 汇报博弈",
    llmStylePrompt:
      "现代都市高能职场剧风格，人物有产品总监、技术架构师、大客户或项目经理，场景为关键评审/危机公关/路演谈判，台词干练带职场梗",
  },
  {
    id: "ancient_travel",
    label: "长安穿越",
    emoji: "🏮",
    tagline: "大唐市井 · 锦囊奇遇",
    llmStylePrompt:
      "现代主角穿越回盛唐长安的轻松奇遇剧，人物有书肆掌柜、大理寺少卿、西域商旅，古今反差感强、轻松好记",
  },
  {
    id: "sci_fi_magic",
    label: "科幻星舰",
    emoji: "🚀",
    tagline: "星际跃迁 · 舰桥危机",
    llmStylePrompt:
      "硬核又幽默的太空歌剧/科幻星舰风格，人物有舰长、星舰 AI NOVA、量子工程师，场景为深空跃迁/异星探索/协议解码",
  },
  {
    id: "kids_fantasy",
    label: "奇趣童话",
    emoji: "✨",
    tagline: "魔法森林 · 画面感爆棚",
    llmStylePrompt:
      "宫崎骏/奇幻绘本风童话冒险，人物有猫头鹰教授、小狐狸、炼金学徒或会说话的云朵，画面奇幻温暖、记忆意象鲜明",
  },
  {
    id: "campus_life",
    label: "校园备考",
    emoji: "🎓",
    tagline: "图书馆/社团 · 真题语境",
    llmStylePrompt:
      "接地气的大学校园/考研留学备考轻喜剧，人物有学霸室友、外教、社团搭档，贴近四六级/雅思托福口语写作真实场景",
  },
  {
    id: "daily_life",
    label: "实用日常",
    emoji: "☕",
    tagline: "地道美剧 · 即学即用",
    llmStylePrompt:
      "自然地道的美剧日常对话（如老友记/摩登家庭质感），在咖啡馆、机场、旅行或聚会场景里自然说出地道英文表达",
  },
];

export const DRAMA_GENRE_MAP: Record<DramaGenreId, DramaGenreMeta> = Object.fromEntries(
  DRAMA_GENRES.map((g) => [g.id, g])
) as Record<DramaGenreId, DramaGenreMeta>;

export interface DramaLine {
  speaker: string;
  role_tag: string;
  stage_dir?: string;
  text: string;
  en_line?: string;
  is_challenge?: boolean;
}

export interface DramaChallengeOption {
  word: string;
  meaning_hint: string;
}

export interface DramaChallenge {
  prompt: string;
  sentence_with_blank: string;
  correct_word: string;
  options: DramaChallengeOption[];
  success_reaction: {
    speaker: string;
    role_tag: string;
    text: string;
  };
  fail_hint: string;
}

export interface DramaSceneResult {
  title: string;
  genre: DramaGenreId;
  genre_label: string;
  setting: string;
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  lines: DramaLine[];
  challenge: DramaChallenge;
  memory_anchor: string;
  source_type: string;
  cached: boolean;
  generated_at: string;
}

export interface DramaSceneInput {
  wordId?: number;
  word?: string;
  phonetic?: string;
  pos?: string;
  meaning?: string;
  example?: string;
  example_cn?: string;
  genre?: string;
  forceRefresh?: boolean;
  allowLlm?: boolean;
}

export interface BatchStoryWordInput {
  word: string;
  phonetic?: string;
  meaning?: string;
  word_id?: number | null;
}

function normalizeGenre(raw?: string): DramaGenreId {
  if (raw && raw in DRAMA_GENRE_MAP) return raw as DramaGenreId;
  return "palace_drama";
}

function hashWord(word: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function blankTargetWord(sentence: string, word: string): string {
  if (!sentence || !word) return `______`;
  const clean = word.trim();
  if (/^[a-zA-Z]+$/.test(clean) && clean.length >= 3) {
    const stemNoE = clean.endsWith("e") ? clean.slice(0, -1) : clean;
    const stemNoY = clean.endsWith("y") ? clean.slice(0, -1) : clean;
    const lastChar = clean[clean.length - 1];
    const forms = [
      `${escapeRegExp(clean)}(?:s|es|ed|d|ing|er|est)?`,
      `${escapeRegExp(stemNoE)}(?:ed|ing|er|est)`,
      clean.endsWith("y") ? `${escapeRegExp(stemNoY)}(?:ies|ied)` : "",
      /[bcdfghjklmnpqrstvwxz]/i.test(lastChar)
        ? `${escapeRegExp(clean + lastChar)}(?:ed|ing|er|est)`
        : "",
    ].filter(Boolean);
    const re = new RegExp(`\\b(?:${forms.join("|")})\\b`, "gi");
    if (re.test(sentence)) {
      return sentence.replace(re, "______");
    }
  }
  const loose = new RegExp(escapeRegExp(clean), "gi");
  if (loose.test(sentence)) {
    return sentence.replace(loose, "______");
  }
  return `${sentence} (______)`;
}

function pickDistractors(word: string, meaning: string, count = 3): DramaChallengeOption[] {
  const lower = word.trim().toLowerCase();
  const out: DramaChallengeOption[] = [];
  const seen = new Set<string>([lower]);

  // 1) Try real confusable words from vocab store first
  try {
    const confs = findConfusableWords(word, 8);
    for (const c of confs) {
      const lw = c.word.toLowerCase();
      if (seen.has(lw)) continue;
      seen.add(lw);
      out.push({
        word: c.word,
        meaning_hint: (c.meaning || "").split(/[；;。]/)[0].slice(0, 18),
      });
      if (out.length >= count) break;
    }
  } catch {}

  // 2) Top up from CET-4 / CET-6 words deterministically by word hash
  if (out.length < count) {
    const pool = getBookWords("cet4-core");
    const baseIdx = hashWord(lower, 17) % Math.max(1, pool.length);
    for (let step = 0; step < pool.length && out.length < count; step++) {
      const item = pool[(baseIdx + step * 37) % pool.length];
      if (!item?.word) continue;
      const lw = item.word.toLowerCase();
      if (seen.has(lw) || Math.abs(item.word.length - word.length) > 5) continue;
      seen.add(lw);
      out.push({
        word: item.word,
        meaning_hint: (item.meaning || "").split(/[；;。]/)[0].slice(0, 18),
      });
    }
  }

  // 3) Safety fallback
  const fallbackWords = [
    { word: "resolve", meaning_hint: "解决；决心" },
    { word: "observe", meaning_hint: "观察；遵守" },
    { word: "maintain", meaning_hint: "维持；主张" },
    { word: "sustain", meaning_hint: "支撑；持续" },
  ];
  for (const fw of fallbackWords) {
    if (out.length >= count) break;
    if (!seen.has(fw.word)) {
      seen.add(fw.word);
      out.push(fw);
    }
  }

  return out.slice(0, count);
}

function buildShuffledOptions(
  word: string,
  shortMeaning: string,
  distractors: DramaChallengeOption[],
  seed: number
): DramaChallengeOption[] {
  const arr: DramaChallengeOption[] = [
    { word, meaning_hint: shortMeaning.slice(0, 18) },
    ...distractors,
  ];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed + i * 13) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function detectPosKind(pos: string, meaning: string): "verb" | "adj" | "noun" {
  const combined = `${pos} ${meaning}`.toLowerCase();
  if (/\b(v\.|vt\.|vi\.)/.test(combined)) return "verb";
  if (/\b(adj\.|a\.)/.test(combined)) return "adj";
  return "noun";
}

function buildDynamicOfflineScene(params: {
  word: string;
  phonetic: string;
  pos: string;
  meaning: string;
  example: string;
  exampleCn: string;
  genre: DramaGenreId;
  seedOffset?: number;
}): DramaSceneResult {
  const { word, phonetic, pos, meaning, example, exampleCn, genre, seedOffset = 0 } = params;
  const meta = DRAMA_GENRE_MAP[genre];
  const shortMeaning =
    meaning
      .replace(/^[a-z./\s]+/i, "")
      .split(/[；;。]/)[0]
      .trim()
      .slice(0, 26) || meaning.slice(0, 26);
  const posKind = detectPosKind(pos, meaning);
  const h = hashWord(word.toLowerCase(), seedOffset * 97 + genre.length * 13);
  const variant = h % 3;
  const distractors = pickDistractors(word, meaning, 3);
  const options = buildShuffledOptions(word, shortMeaning, distractors, h);

  const naturalEn =
    example && example.toLowerCase().includes(word.toLowerCase())
      ? example
      : posKind === "verb"
      ? `We must ${word} the situation before it is too late.`
      : posKind === "adj"
      ? `Her response was unexpectedly ${word}, surprising everyone in the room.`
      : `Everyone realized that ${word} was the real turning point.`;

  const naturalCn =
    exampleCn ||
    (posKind === "verb"
      ? `在为时已晚之前，我们必须「${shortMeaning}」眼前的局势。`
      : posKind === "adj"
      ? `她的反应出人意料地「${shortMeaning}」，让在场所有人都愣住了。`
      : `众人都意识到，「${shortMeaning}」才是真正的转折点。`);

  const blankSentence = blankTargetWord(naturalEn, word);

  type PlotTemplate = {
    title: string;
    setting: string;
    lines: DramaLine[];
    prompt: string;
    reaction: { speaker: string; role_tag: string; text: string };
    anchor: string;
  };

  let plot: PlotTemplate;

  if (genre === "palace_drama") {
    const plots: PlotTemplate[] = [
      {
        title: `《养心殿密诏 · ${word}》`,
        setting: "子时 · 养心殿偏殿，烛影摇红，一封加急密折刚呈上御案",
        lines: [
          {
            speaker: "太后",
            role_tag: "太后",
            stage_dir: "轻叩玉盏，神色微沉",
            text: `「后宫与前朝牵一发而动全身，如今有人暗中生事，此事核心便在于『${shortMeaning}』。」`,
          },
          {
            speaker: "甄小主",
            role_tag: "主角",
            stage_dir: "款步上前，目光清亮",
            text: `「回太后娘娘，臣妾翻遍内务府旧档，早已识破其中玄机——洋人使臣的密信里正写了这句关键话！」`,
            en_line: naturalEn,
          },
          {
            speaker: "掌事姑姑",
            role_tag: "旁白",
            stage_dir: "压低声音递上锦囊",
            text: `「娘娘请看，密信里最紧要的那个词被墨迹遮住了，译成汉话正是『${shortMeaning}』，请小主亲自补全！」`,
            is_challenge: true,
          },
        ],
        prompt: `补全密信中代表「${shortMeaning}」的关键英文词：`,
        reaction: {
          speaker: "太后",
          role_tag: "太后",
          text: `「好一个 ${word}！小主不仅心思缜密，连洋文词义都拿捏得滴水不漏，赏！」`,
        },
        anchor: `养心殿密诏破局词：${word} ${phonetic} = 「${shortMeaning}」。记住密信那句：${naturalEn}`,
      },
      {
        title: `《御花园赏梅 · ${word}》`,
        setting: "雪后初霁 · 御花园梅林凉亭，各宫嫔妃围炉品茗暗流涌动",
        lines: [
          {
            speaker: "华妃",
            role_tag: "对手",
            stage_dir: "冷笑一声，拨弄护甲",
            text: `「哟，妹妹今日好雅兴，可懂什么叫『${shortMeaning}』？莫要在皇上面前露了怯。」`,
          },
          {
            speaker: "沈眉庄",
            role_tag: "盟友",
            stage_dir: "轻笑执壶斟茶，从容接话",
            text: `「姐姐说笑了，前日西洋画师入宫还特地用这词夸赞过这幅墨梅图呢，原话是这么说的——」`,
            en_line: naturalEn,
          },
          {
            speaker: "皇上",
            role_tag: "考官",
            stage_dir: "踏雪步入亭中，含笑问道",
            text: `「朕倒想考考你们，刚才那句洋文里，表达『${shortMeaning}』的究竟是哪个词？」`,
            is_challenge: true,
          },
        ],
        prompt: `替小主接驾答题，选出表示「${shortMeaning}」的词：`,
        reaction: {
          speaker: "皇上",
          role_tag: "考官",
          text: `「妙极！正是 ${word}！看来你们私下没少用功，这局眉庄与你占了上风。」`,
        },
        anchor: `御花园对答翻盘词：${word} ${phonetic} → 「${shortMeaning}」（${naturalCn}）。`,
      },
      {
        title: `《太医院秘方 · ${word}》`,
        setting: "暮色四合 · 太医院药香氤氲，一桩离奇药案亟待查清",
        lines: [
          {
            speaker: "温太医",
            role_tag: "太医",
            stage_dir: "展开脉案，眉头紧锁",
            text: `「小主千万当心！方才微臣核对番邦贡品清单，发现背后暗藏『${shortMeaning}』之局。」`,
          },
          {
            speaker: "小主",
            role_tag: "主角",
            stage_dir: "凝神细看洋文标签",
            text: `「难怪味道不对……清单批注上分明写着这样一句警示：」`,
            en_line: naturalEn,
          },
          {
            speaker: "温太医",
            role_tag: "太医",
            stage_dir: "指着被雨水晕开的字迹",
            text: `「此处字迹晕开了，唯有认准意为『${shortMeaning}』的原词，方能向圣上呈递铁证！」`,
            is_challenge: true,
          },
        ],
        prompt: `还原贡品清单中意为「${shortMeaning}」的关键词：`,
        reaction: {
          speaker: "温太医",
          role_tag: "太医",
          text: `「正是 ${word}！铁证如山，微臣这就随小主面圣禀明！」`,
        },
        anchor: `太医院铁证关键词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else if (genre === "workplace_drama") {
    const plots: PlotTemplate[] = [
      {
        title: `《Q4 评审惊魂 · ${word}》`,
        setting: "周五晚 19:30 · 38 楼玻璃会议室，大客户评审倒计时 10 分钟",
        lines: [
          {
            speaker: "总监 Kevin",
            role_tag: "总监",
            stage_dir: "手指轻敲桌面，盯着大屏指标",
            text: `「各位，海外客户刚刚发来质询邮件，整场汇报能不能稳住，就看我们怎么回应『${shortMeaning}』。」`,
          },
          {
            speaker: "架构师 Lin",
            role_tag: "技术搭档",
            stage_dir: "切出英文版复盘页",
            text: `「别慌，我在核心结论页已经写好了一句特别地道的回应：」`,
            en_line: naturalEn,
          },
          {
            speaker: "总监 Kevin",
            role_tag: "总监",
            stage_dir: "把激光笔递给你",
            text: `「主讲 PPT 这一空还没定稿——精准表达『${shortMeaning}』的英文词，你来拍板！」`,
            is_challenge: true,
          },
        ],
        prompt: `在客户路演 PPT 中填入表示「${shortMeaning}」的地道词汇：`,
        reaction: {
          speaker: "总监 Kevin",
          role_tag: "总监",
          text: `「${word} 用得太准了！客户当场点头，这季度绩效稳了！」`,
        },
        anchor: `高管评审封神词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《跨国谈判桌 · ${word}》`,
        setting: "伦敦连线会议 · 合同最后一条核心条款拉锯战",
        lines: [
          {
            speaker: "法务总监 Claire",
            role_tag: "法务",
            stage_dir: "拉低耳麦，小声提醒",
            text: `「对方把条款改得很隐晦，翻译过来其实就是围绕『${shortMeaning}』在博弈。」`,
          },
          {
            speaker: "项目负责人",
            role_tag: "主角",
            stage_dir: "迅速在共享文档批注",
            text: `「看清了，我直接把标准英文表述发到聊天框里：」`,
            en_line: naturalEn,
          },
          {
            speaker: "法务总监 Claire",
            role_tag: "法务",
            stage_dir: "指向高亮空缺处",
            text: `「发送前最后核对一次：代表『${shortMeaning}』的精准用词是哪个？」`,
            is_challenge: true,
          },
        ],
        prompt: `锁定跨国合同里意为「${shortMeaning}」的核心词：`,
        reaction: {
          speaker: "法务总监 Claire",
          role_tag: "法务",
          text: `「无懈可击！${word} 一发出去，对方立刻接受了我们的方案。」`,
        },
        anchor: `谈判桌精准措辞：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
      {
        title: `《上线前夜复盘 · ${word}》`,
        setting: "凌晨零点 · 研发作战室，咖啡香配监控大屏",
        lines: [
          {
            speaker: "产品经理 Maya",
            role_tag: "PM",
            stage_dir: "举着冰美式走过来",
            text: `「明早 Release Notes 要同步给国际版用户，这段更新说明的核心词是『${shortMeaning}』。」`,
          },
          {
            speaker: "你",
            role_tag: "主角",
            stage_dir: "敲下英文变更日志",
            text: `「刚写好一句干脆利落的英文版，你看看顺不顺：」`,
            en_line: naturalEn,
          },
          {
            speaker: "产品经理 Maya",
            role_tag: "PM",
            stage_dir: "指着空缺单词槽",
            text: `「这里选哪个词最地道、最符合『${shortMeaning}』？」`,
            is_challenge: true,
          },
        ],
        prompt: `补全国际版发布日志中表示「${shortMeaning}」的单词：`,
        reaction: {
          speaker: "产品经理 Maya",
          role_tag: "PM",
          text: `「就是 ${word}！合并 PR，顺利发版，收工！」`,
        },
        anchor: `发版文档高频词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else if (genre === "ancient_travel") {
    const plots: PlotTemplate[] = [
      {
        title: `《长安西市锦囊 · ${word}》`,
        setting: "开元盛世 · 长安西市胡商云集，丝绸与香料香气扑面",
        lines: [
          {
            speaker: "书肆掌柜",
            role_tag: "掌柜",
            stage_dir: "拂开竹简，神秘一笑",
            text: `「公子自千年后穿越而来，可知西域使者留下的通关暗语『${shortMeaning}』该如何应对？」`,
          },
          {
            speaker: "你",
            role_tag: "穿越者",
            stage_dir: "折扇轻摇，胸有成竹",
            text: `「掌柜放心，这放在后世英语里再常见不过了，整句话读来便是如此——」`,
            en_line: naturalEn,
          },
          {
            speaker: "大理寺少卿",
            role_tag: "考官",
            stage_dir: "抱拳而立，目光灼灼",
            text: `「若公子能当场点出意为『${shortMeaning}』的那个番邦真词，今日茶钱本官全包！」`,
            is_challenge: true,
          },
        ],
        prompt: `在长安西市亮出意为「${shortMeaning}」的现代英语真词：`,
        reaction: {
          speaker: "大理寺少卿",
          role_tag: "考官",
          text: `「痛快！正是 ${word}！公子果然博古通今，请上座！」`,
        },
        anchor: `长安通关暗语：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《曲江诗会奇遇 · ${word}》`,
        setting: "春日曲江池畔 · 才子佳人曲水流觞，忽遇异域游僧出题",
        lines: [
          {
            speaker: "波斯商旅",
            role_tag: "异域客",
            stage_dir: "捧出一枚鎏金罗盘",
            text: `「久闻长安才俊云集，谁能译出我故乡典籍里代表『${shortMeaning}』的妙词，这罗盘便赠予谁！」`,
          },
          {
            speaker: "同游书生",
            role_tag: "好友",
            stage_dir: "拉了拉你的衣袖",
            text: `「兄台快看他刻在木牌上的例句，这可全靠你解围了！」`,
            en_line: naturalEn,
          },
          {
            speaker: "波斯商旅",
            role_tag: "异域客",
            stage_dir: "指向牌面空白处",
            text: `「请阁下补全此词——其义正合『${shortMeaning}』！」`,
            is_challenge: true,
          },
        ],
        prompt: `赢得鎏金罗盘！选出对应「${shortMeaning}」的英文词：`,
        reaction: {
          speaker: "波斯商旅",
          role_tag: "异域客",
          text: `「分毫不差，正是 ${word}！大唐果然卧虎藏龙！」`,
        },
        anchor: `曲江夺魁妙词：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
      {
        title: `《朱雀街夜市 · ${word}》`,
        setting: "上元灯节 · 花灯如昼，猜灯谜摊前人头攒动",
        lines: [
          {
            speaker: "灯谜老板",
            role_tag: "摊主",
            stage_dir: "敲响铜锣吆喝",
            text: `「走过路过别错过！压轴洋文灯谜在此——谜面是『${shortMeaning}』！」`,
          },
          {
            speaker: "你",
            role_tag: "穿越者",
            stage_dir: "提灯照亮灯笼上的英文小字",
            text: `「嘿，灯笼背面还附了一句提示例句呢：」`,
            en_line: naturalEn,
          },
          {
            speaker: "灯谜老板",
            role_tag: "摊主",
            stage_dir: "笑眯眯递来毛笔",
            text: `「客官，哪一个词才是『${shortMeaning}』的谜底？」`,
            is_challenge: true,
          },
        ],
        prompt: `揭下上元灯谜！选出「${shortMeaning}」对应的单词：`,
        reaction: {
          speaker: "灯谜老板",
          role_tag: "摊主",
          text: `「中了！谜底正是 ${word}！这盏琉璃走马灯归客官啦！」`,
        },
        anchor: `上元灯谜谜底：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else if (genre === "sci_fi_magic") {
    const plots: PlotTemplate[] = [
      {
        title: `《深空跃迁协议 · ${word}》`,
        setting: "星历 3042 年 · 探索号星舰舰桥，曲率引擎蓝光闪烁",
        lines: [
          {
            speaker: "星舰 AI · NOVA",
            role_tag: "舰载 AI",
            stage_dir: "全息星图弹出黄色警报",
            text: `「舰长，前方星云传回一段高频语义信号，核心指令映射为『${shortMeaning}』。」`,
          },
          {
            speaker: "量子工程师",
            role_tag: "工程师",
            stage_dir: "滑动透明操控面板",
            text: `「信号日志已经解出大半，完整语句如下——」`,
            en_line: naturalEn,
          },
          {
            speaker: "星舰 AI · NOVA",
            role_tag: "舰载 AI",
            stage_dir: "语音倒计时启动",
            text: `「请舰长手动输入意为『${shortMeaning}』的协议密钥，完成跃迁校准！」`,
            is_challenge: true,
          },
        ],
        prompt: `输入意为「${shortMeaning}」的星舰跃迁密钥：`,
        reaction: {
          speaker: "星舰 AI · NOVA",
          role_tag: "舰载 AI",
          text: `「密钥 ${word} 校验通过！曲率通道已锁定，跃迁安全完成。」`,
        },
        anchor: `星舰跃迁密钥：${word} ${phonetic} ↔ 「${shortMeaning}」。`,
      },
      {
        title: `《异星语言实验室 · ${word}》`,
        setting: "泰坦前哨站 · 穹顶外流星划过，解码舱微光闪烁",
        lines: [
          {
            speaker: "首席语言官",
            role_tag: "语言官",
            stage_dir: "调出声纹波谱",
            text: `「我们终于破译了古代星际石碑里的一个核心词，含义是『${shortMeaning}』！」`,
          },
          {
            speaker: "AI 助手 Echo",
            role_tag: "AI",
            stage_dir: "投射双语对照流",
            text: `「已匹配地球经典语料库，对应语境如下：」`,
            en_line: naturalEn,
          },
          {
            speaker: "首席语言官",
            role_tag: "语言官",
            stage_dir: "转身看向你",
            text: `「帮我确认写入词库芯片的词条：哪一个词表示『${shortMeaning}』？」`,
            is_challenge: true,
          },
        ],
        prompt: `确认写入星际词库芯片的单词（「${shortMeaning}」）：`,
        reaction: {
          speaker: "首席语言官",
          role_tag: "语言官",
          text: `「同步成功！${word} 已永久刻入神经元记忆阵列！」`,
        },
        anchor: `异星石碑破译词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《太空电梯危机 · ${word}》`,
        setting: "近地轨道 200 公里 · 透明观光舱外地球弧线壮丽",
        lines: [
          {
            speaker: "控制台播报",
            role_tag: "系统",
            stage_dir: "机械女声平稳响起",
            text: `「提醒：安全验证需要乘客理解『${shortMeaning}』的准确英文指令。」`,
          },
          {
            speaker: "领航员 Leo",
            role_tag: "领航员",
            stage_dir: "轻松一笑指着屏幕",
            text: `「其实手册上写得很清楚，记住这句就行：」`,
            en_line: naturalEn,
          },
          {
            speaker: "控制台播报",
            role_tag: "系统",
            stage_dir: "弹出四选一光幕",
            text: `「请点选意为『${shortMeaning}』的词条以解除安全锁。」`,
            is_challenge: true,
          },
        ],
        prompt: `点选意为「${shortMeaning}」的安全指令解除轨道锁：`,
        reaction: {
          speaker: "领航员 Leo",
          role_tag: "领航员",
          text: `「干得漂亮，${word} 秒过验证！欢迎抵达天空之城。」`,
        },
        anchor: `轨道站验证词：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else if (genre === "kids_fantasy") {
    const plots: PlotTemplate[] = [
      {
        title: `《星光森林树洞 · ${word}》`,
        setting: "萤火虫漫天飞舞 · 魔法橡树下，发光树门轻轻旋转",
        lines: [
          {
            speaker: "猫头鹰教授",
            role_tag: "魔法导师",
            stage_dir: "推了推圆框小眼镜",
            text: `「小冒险家，想要点亮树洞里的彩虹水晶，必须懂得『${shortMeaning}』的魔法咒语！」`,
          },
          {
            speaker: "小狐狸帕克",
            role_tag: "伙伴",
            stage_dir: "翻开亮晶晶的绘本",
            text: `「我找到魔法书里记着的一句示范咒语啦，快听——」`,
            en_line: naturalEn,
          },
          {
            speaker: "猫头鹰教授",
            role_tag: "魔法导师",
            stage_dir: "挥动羽杖放出四个光球",
            text: `「快选出代表『${shortMeaning}』的那颗魔法光球，大门就会打开！」`,
            is_challenge: true,
          },
        ],
        prompt: `点亮代表「${shortMeaning}」的魔法光球：`,
        reaction: {
          speaker: "小狐狸帕克",
          role_tag: "伙伴",
          text: `「哇！念出 ${word} 的瞬间，整片森林都亮起金色星尘啦！」`,
        },
        anchor: `星光森林咒语：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《云端面包店 · ${word}》`,
        setting: "漂浮在棉花糖云上的小镇 · 刚出炉的可颂飘着黄油香",
        lines: [
          {
            speaker: "云朵烘焙师",
            role_tag: "烘焙师",
            stage_dir: "系好星星围裙",
            text: `「今天限定款彩虹蛋糕的秘密配方，名字就叫『${shortMeaning}』！」`,
          },
          {
            speaker: "松鼠学徒",
            role_tag: "学徒",
            stage_dir: "举着木勺眨眨眼",
            text: `「配方卡片上还用英文写了一句魔法提示呢：」`,
            en_line: naturalEn,
          },
          {
            speaker: "云朵烘焙师",
            role_tag: "烘焙师",
            stage_dir: "端出四个糖霜字母牌",
            text: `「猜猜哪一块字母牌写的是『${shortMeaning}』？」`,
            is_challenge: true,
          },
        ],
        prompt: `选出写着「${shortMeaning}」的魔法糖霜牌：`,
        reaction: {
          speaker: "云朵烘焙师",
          role_tag: "烘焙师",
          text: `「答对啦！就是 ${word}！奖励你一块会发光的星星可颂！」`,
        },
        anchor: `云端限定配方：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
      {
        title: `《会说话的怀表 · ${word}》`,
        setting: "钟楼阁楼 · 齿轮滴答作响，一只金怀表突然开口说话",
        lines: [
          {
            speaker: "时间怀表",
            role_tag: "奇物",
            stage_dir: "指针欢快地转了一圈",
            text: `「嘀嗒嘀嗒！帮我找回意为『${shortMeaning}』的发条词，我就带你去明天的彩虹桥！」`,
          },
          {
            speaker: "小黑猫",
            role_tag: "向导",
            stage_dir: "用爪子拍了拍羊皮纸",
            text: `「喵～线索就藏在这句古老童谣里：」`,
            en_line: naturalEn,
          },
          {
            speaker: "时间怀表",
            role_tag: "奇物",
            stage_dir: "表盖弹开显示选项",
            text: `「快告诉我，哪一个词的意思是『${shortMeaning}』？」`,
            is_challenge: true,
          },
        ],
        prompt: `帮时间怀表找回意为「${shortMeaning}」的发条词：`,
        reaction: {
          speaker: "时间怀表",
          role_tag: "奇物",
          text: `「叮咚！${word} 复位成功，彩虹桥出发咯！」`,
        },
        anchor: `时间怀表发条词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else if (genre === "campus_life") {
    const plots: PlotTemplate[] = [
      {
        title: `《图书馆冲刺夜 · ${word}》`,
        setting: "图书馆五楼靠窗自习座 · 窗外晚风轻拂，荧光笔排成一排",
        lines: [
          {
            speaker: "学霸室友小周",
            role_tag: "室友",
            stage_dir: "递来一杯冰美式和真题卷",
            text: `「救命！刚刷完近五年阅读理解，这个表示『${shortMeaning}』的高频词已经出现三次了！」`,
          },
          {
            speaker: "你",
            role_tag: "主角",
            stage_dir: "拿荧光笔划出原句",
            text: `「稳住，把它放进整句里看一眼就秒懂了：」`,
            en_line: naturalEn,
          },
          {
            speaker: "学霸室友小周",
            role_tag: "室友",
            stage_dir: "用手盖住试卷上的单词",
            text: `「来，考你一下——刚刚盖住的这个意为『${shortMeaning}』的词怎么选？」`,
            is_challenge: true,
          },
        ],
        prompt: `完成图书馆真题自测，选出意为「${shortMeaning}」的词：`,
        reaction: {
          speaker: "学霸室友小周",
          role_tag: "室友",
          text: `「${word} 一秒命中！这波考试阅读和作文都能直接用上！」`,
        },
        anchor: `考场真题高频词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《英语角破冰局 · ${word}》`,
        setting: "周五傍晚 · 校园草坪英语角，吉他声与笑声交织",
        lines: [
          {
            speaker: "外教 Sam",
            role_tag: "外教",
            stage_dir: "笑着竖起大拇指",
            text: `「刚才那位同学想表达『${shortMeaning}』，其实英语里有一个特别精准又加分的词！」`,
          },
          {
            speaker: "社团搭档",
            role_tag: "搭档",
            stage_dir: "在笔记本上记下例句",
            text: `「外教刚才给的例句太地道了，我赶紧记了下来：」`,
            en_line: naturalEn,
          },
          {
            speaker: "外教 Sam",
            role_tag: "外教",
            stage_dir: "眨眨眼看向你",
            text: `「轮到你造句啦！下面哪一个词正好对应『${shortMeaning}』？」`,
            is_challenge: true,
          },
        ],
        prompt: `在英语角接力表达「${shortMeaning}」：`,
        reaction: {
          speaker: "外教 Sam",
          role_tag: "外教",
          text: `「Spot on! ${word} 发音和语境都太自然了！」`,
        },
        anchor: `口语加分表达：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
      {
        title: `《早八听写急救 · ${word}》`,
        setting: "教学楼走廊 · 距早八随堂测验还有 3 分钟",
        lines: [
          {
            speaker: "同桌",
            role_tag: "同桌",
            stage_dir: "飞速翻着单词本",
            text: `「快快快！老师昨天划的重点里，『${shortMeaning}』对应的那个词我突然卡壳了！」`,
          },
          {
            speaker: "你",
            role_tag: "主角",
            stage_dir: "淡定指了指例句笔记",
            text: `「别背孤立中文，默念一遍这个句子瞬间就想起来了：」`,
            en_line: naturalEn,
          },
          {
            speaker: "同桌",
            role_tag: "同桌",
            stage_dir: "急切地确认",
            text: `「快帮我最后敲定一次，『${shortMeaning}』选哪个？」`,
            is_challenge: true,
          },
        ],
        prompt: `早八听写前最后一秒确认「${shortMeaning}」：`,
        reaction: {
          speaker: "同桌",
          role_tag: "同桌",
          text: `「对对对，${word}！这下早八满分保住了，请你喝奶茶！」`,
        },
        anchor: `早八急救记忆点：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  } else {
    // daily_life
    const plots: PlotTemplate[] = [
      {
        title: `《街角咖啡馆 · ${word}》`,
        setting: "周日下午 · 阳光洒进街角精品咖啡馆，背景放着轻爵士",
        lines: [
          {
            speaker: "Alex",
            role_tag: "好友",
            stage_dir: "端着拿铁坐到对面",
            text: `「刚看一集美剧，主角聊到『${shortMeaning}』时用了一个特别顺口的词，瞬间把我种草了。」`,
          },
          {
            speaker: "Mia",
            role_tag: "好友",
            stage_dir: "翻开手机收藏夹",
            text: `「是不是这句？母语者平时聊天真的超爱这么用——」`,
            en_line: naturalEn,
          },
          {
            speaker: "Alex",
            role_tag: "好友",
            stage_dir: "笑着卖了个关子",
            text: `「你猜猜看，句子里代表『${shortMeaning}』的那个高频词是哪个？」`,
            is_challenge: true,
          },
        ],
        prompt: `选出地道美剧对话里表示「${shortMeaning}」的词：`,
        reaction: {
          speaker: "Mia",
          role_tag: "好友",
          text: `「没错，就是 ${word}！下次和外国朋友聊天直接脱口而出！」`,
        },
        anchor: `日常高频口语：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
      {
        title: `《机场候机厅 · ${word}》`,
        setting: "国际航站楼登机口 · 落地窗外飞机正缓缓滑行",
        lines: [
          {
            speaker: "旅伴",
            role_tag: "旅伴",
            stage_dir: "指着英文播报屏",
            text: `「落地之后如果跟当地人聊到『${shortMeaning}』，用哪个词最自然不生硬？」`,
          },
          {
            speaker: "你",
            role_tag: "主角",
            stage_dir: "戴上耳机示范读了一遍",
            text: `「用这个就对了，放进日常句子里特别自然：」`,
            en_line: naturalEn,
          },
          {
            speaker: "旅伴",
            role_tag: "旅伴",
            stage_dir: "在备忘录里点选确认",
            text: `「我记进旅行清单里——表示『${shortMeaning}』的是哪一个？」`,
            is_challenge: true,
          },
        ],
        prompt: `把表示「${shortMeaning}」的地道词汇存入旅行清单：`,
        reaction: {
          speaker: "旅伴",
          role_tag: "旅伴",
          text: `「记牢了，${word}！这趟旅行口语安全感拉满！」`,
        },
        anchor: `出行实用表达：${word} ${phonetic} → 「${shortMeaning}」。`,
      },
      {
        title: `《周末播客闲聊 · ${word}》`,
        setting: "清晨散步 · 耳机里播放着原版英文播客",
        lines: [
          {
            speaker: "主播 Dan",
            role_tag: "主播",
            stage_dir: "语调轻松幽默",
            text: `「今天的每日一词超级实用，专门用来精准描述『${shortMeaning}』！」`,
          },
          {
            speaker: "嘉宾 Chloe",
            role_tag: "嘉宾",
            stage_dir: "顺手举了个生活例子",
            text: `「听听看在真实生活里怎么说最地道：」`,
            en_line: naturalEn,
          },
          {
            speaker: "主播 Dan",
            role_tag: "主播",
            stage_dir: "停顿留白互动",
            text: `「屏幕前的听众，刚刚表达『${shortMeaning}』的是下面哪个词？」`,
            is_challenge: true,
          },
        ],
        prompt: `完成播客互动：选出表达「${shortMeaning}」的词：`,
        reaction: {
          speaker: "嘉宾 Chloe",
          role_tag: "嘉宾",
          text: `「Bingo! 就是 ${word}！现在你已经彻底掌握它的语感了。」`,
        },
        anchor: `原版播客高频词：${word} ${phonetic} = 「${shortMeaning}」。`,
      },
    ];
    plot = plots[variant];
  }

  return {
    title: plot.title,
    genre,
    genre_label: meta.label,
    setting: plot.setting,
    word,
    phonetic,
    pos,
    meaning,
    lines: plot.lines,
    challenge: {
      prompt: plot.prompt,
      sentence_with_blank: blankSentence,
      correct_word: word,
      options,
      success_reaction: plot.reaction,
      fail_hint: `再想想：${word} 的核心意思是「${shortMeaning}」，音标 ${phonetic || "见卡片顶部"}，首字母是「${word[0]}」。`,
    },
    memory_anchor: plot.anchor,
    source_type: "local-dynamic-theater",
    cached: false,
    generated_at: new Date().toISOString(),
  };
}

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

export async function generateDramaScene(input: DramaSceneInput): Promise<DramaSceneResult> {
  const genre = normalizeGenre(input.genre);
  const meta = DRAMA_GENRE_MAP[genre];
  const forceRefresh = Boolean(input.forceRefresh);

  let localItem = input.wordId ? getWordById(input.wordId) : undefined;
  const rawWord = String(input.word || localItem?.word || "").trim();
  if (!localItem && rawWord) {
    localItem = searchAllWords(rawWord, 5).find((w) => w.word.toLowerCase() === rawWord.toLowerCase());
  }

  const word = localItem?.word || rawWord || "resilience";
  const cacheKey = `drama_v1:${word.toLowerCase()}:${genre}`;
  const db = readDb();

  // Tier 0: Human-crafted curated drama bank (instant, 0 API tokens; bypassed when forceRefresh=true!)
  if (!forceRefresh) {
    const curatedSpec = findCuratedDramaSpec(word, genre);
    if (curatedSpec) {
      const phonetic = input.phonetic || localItem?.phonetic || "";
      const pos = input.pos || localItem?.pos || "";
      const meaning = input.meaning || localItem?.meaning || "";
      const shortMeaning =
        meaning
          .replace(/^[a-z./\s]+/i, "")
          .split(/[；;。]/)[0]
          .trim()
          .slice(0, 26) || word;
      const distractors = pickDistractors(word, meaning, 3);
      const h = hashWord(word.toLowerCase(), genre.length * 19);
      return {
        title: curatedSpec.title,
        genre,
        genre_label: meta.label,
        setting: curatedSpec.setting,
        word,
        phonetic,
        pos,
        meaning,
        lines: curatedSpec.lines,
        challenge: {
          prompt: curatedSpec.challenge_prompt,
          sentence_with_blank: curatedSpec.sentence_with_blank,
          correct_word: word,
          options: buildShuffledOptions(word, shortMeaning, distractors, h),
          success_reaction: curatedSpec.success_reaction,
          fail_hint: `提示：目标词意为「${shortMeaning}」，首字母「${word[0]}」，共 ${word.length} 个字母。`,
        },
        memory_anchor: curatedSpec.memory_anchor,
        source_type: "curated-drama",
        cached: true,
        generated_at: new Date().toISOString(),
      };
    }
  }

  if (!forceRefresh && db.aiCache?.[cacheKey]) {
    try {
      const parsed = JSON.parse(db.aiCache[cacheKey].content) as DramaSceneResult;
      if (parsed?.word?.toLowerCase() === word.toLowerCase() && Array.isArray(parsed.lines)) {
        return {
          ...parsed,
          cached: true,
          source_type: db.aiCache[cacheKey].source_type,
          generated_at: db.aiCache[cacheKey].generated_at,
        };
      }
    } catch {}
  }

  const ext = await lookupExternalDictionary(word).catch(() => null);
  const phonetic = input.phonetic || localItem?.phonetic || ext?.phonetic || "";
  const pos = input.pos || localItem?.pos || ext?.pos || "";
  const meaning = input.meaning || localItem?.meaning || ext?.meaning || "暂无释义";
  const example = input.example || localItem?.example || ext?.example || "";
  const exampleCn = input.example_cn || localItem?.example_cn || ext?.example_cn || "";
  const shortMeaning =
    meaning
      .replace(/^[a-z./\s]+/i, "")
      .split(/[；;。]/)[0]
      .trim()
      .slice(0, 26) || meaning.slice(0, 26);

  const aiCfg = resolveAiConfig(db);
  const canCallLlm = Boolean(
    input.allowLlm !== false && aiCfg.baseUrl && aiCfg.apiKey && aiCfg.model
  );

  if (canCallLlm) {
    try {
      const endpoint = buildChatCompletionsUrl(aiCfg.baseUrl);
      const distractors = pickDistractors(word, meaning, 3);
      const h = hashWord(word.toLowerCase(), Date.now() % 997);

      const llmRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${aiCfg.apiKey}`,
        },
        signal: AbortSignal.timeout(40000),
        body: JSON.stringify({
          model: aiCfg.model,
          max_tokens: 1100,
          temperature: forceRefresh ? 0.92 : 0.78,
          ...(aiCfg.model.toLowerCase().includes("deepseek")
            ? { thinking: { type: "disabled" } }
            : {}),
          messages: [
            {
              role: "system",
              content:
                "你是顶级中英文创意编剧兼英语记忆教练。你必须只输出严格合法的 JSON（不要输出多余解释文字），为指定英文单词创作独一无二、贴合该词词义与语感的短剧互动剧本，绝不能套用泛泛模板。",
            },
            {
              role: "user",
              content: `请用「${meta.label}」风格（${meta.llmStylePrompt}），为英文词条 "${word}"（音标 ${phonetic}，词性 ${pos}，释义 ${meaning}）编写一幕 3 轮互动情景短剧。
要求：
1. 剧情必须紧扣 "${word}" 的真实含义（绝不能把别的词套进来也能讲通！）。
2. 第 2 句必须包含一句自然地道的英文例句 en_line，里面明确用到 "${word}"（或其常见变形）。
3. 第 3 句为互动闯关引子（is_challenge: true），请设计一句挖空题 sentence_with_blank（把 "${word}" 替换成 ______），且不要在 prompt 或第 3 句里直接剧透 "${word}" 拼写。
4. 只返回以下结构的 JSON：
{
  "title": "《短剧标题》",
  "setting": "一句极具画面感的场景描写（15-35字）",
  "lines": [
    { "speaker": "角色名", "role_tag": "身份标签2-4字", "stage_dir": "动作神态", "text": "中文台词（自然引出词义情境，不要剧透英文拼写）" },
    { "speaker": "角色名", "role_tag": "身份标签", "stage_dir": "动作神态", "text": "中文台词", "en_line": "自然包含目标词 ${word} 的地道英文台词" },
    { "speaker": "角色名", "role_tag": "身份标签", "stage_dir": "动作神态", "text": "抛出互动挖空挑战的台词（不剧透英文拼写）", "is_challenge": true }
  ],
  "challenge_prompt": "一句简短有趣的作答提示",
  "sentence_with_blank": "包含 ______ 的英文句子（挖掉的正是 ${word}）",
  "success_speaker": "夸奖角色名",
  "success_role_tag": "身份标签",
  "success_text": "玩家答对后角色的趣味剧情推进台词（包含 ${word}）",
  "memory_anchor": "一句话强画面感记忆锚点（绑定 ${word} 与核心词义）"
}`,
            },
          ],
        }),
      });

      if (llmRes.ok) {
        const data = await llmRes.json().catch(() => null);
        const content = data?.choices?.[0]?.message?.content || "";
        const parsed = extractJsonObject(content);
        if (parsed && Array.isArray(parsed.lines) && parsed.lines.length >= 2) {
          const rawBlank = String(parsed.sentence_with_blank || "");
          const sentenceWithBlank = rawBlank.includes("______")
            ? rawBlank
            : blankTargetWord(
                String(parsed.lines.find((l: any) => l?.en_line)?.en_line || example || `We need ${word} here.`),
                word
              );

          const result: DramaSceneResult = {
            title: String(parsed.title || `《${meta.label} · ${word}》`),
            genre,
            genre_label: meta.label,
            setting: String(parsed.setting || meta.tagline),
            word,
            phonetic,
            pos,
            meaning,
            lines: parsed.lines.slice(0, 4).map((l: any, idx: number) => ({
              speaker: String(l?.speaker || `角色${idx + 1}`),
              role_tag: String(l?.role_tag || "角色"),
              stage_dir: l?.stage_dir ? String(l.stage_dir) : undefined,
              text: String(l?.text || ""),
              en_line: l?.en_line ? String(l.en_line) : undefined,
              is_challenge: Boolean(l?.is_challenge || idx === parsed.lines.length - 1),
            })),
            challenge: {
              prompt: String(parsed.challenge_prompt || `补全句中意为「${shortMeaning}」的关键英文词：`),
              sentence_with_blank: sentenceWithBlank,
              correct_word: word,
              options: buildShuffledOptions(word, shortMeaning, distractors, h),
              success_reaction: {
                speaker: String(parsed.success_speaker || parsed.lines[0]?.speaker || "主角"),
                role_tag: String(parsed.success_role_tag || parsed.lines[0]?.role_tag || "角色"),
                text: String(
                  parsed.success_text || `漂亮！正是 ${word}，剧情顺理成章推进！`
                ),
              },
              fail_hint: `提示：目标词意为「${shortMeaning}」，首字母「${word[0]}」，共 ${word.length} 个字母。`,
            },
            memory_anchor: String(
              parsed.memory_anchor || `${word} ${phonetic} = 「${shortMeaning}」`
            ),
            source_type: `llm:${aiCfg.model}`,
            cached: false,
            generated_at: new Date().toISOString(),
          };

          const freshDb = readDb();
          if (!freshDb.aiCache) freshDb.aiCache = {};
          freshDb.aiCache[cacheKey] = {
            content: JSON.stringify(result),
            generated_at: result.generated_at,
            source_type: result.source_type,
          };
          writeDb(freshDb);
          return result;
        }
      }
    } catch {}
  }

  // Dynamic POS/hash-varied offline theater (never caches permanently over LLM, only serves instant rich fallback)
  return buildDynamicOfflineScene({
    word,
    phonetic,
    pos,
    meaning,
    example,
    exampleCn,
    genre,
    seedOffset: forceRefresh ? Math.floor(Date.now() / 1000) % 100 : 0,
  });
}

function buildOfflineBatchStory(
  words: { word: string; phonetic: string; meaning: string }[],
  genre: DramaGenreId
): { title: string; content: string } {
  const meta = DRAMA_GENRE_MAP[genre];
  const short = (m: string) =>
    m
      .replace(/^[a-z./\s]+/i, "")
      .split(/[；;。]/)[0]
      .trim()
      .slice(0, 22) || m.slice(0, 22);

  const genreFrames: Record<
    DramaGenreId,
    { title: string; opener: string; roles: string[]; closer: string }
  > = {
    palace_drama: {
      title: `《深宫记词传 · 第 ${words.length} 卷》`,
      opener: "【紫禁城 · 暮雪初降】储秀宫内灯火微摇，一桩牵动六宫的密案刚刚揭开序幕：",
      roles: ["太后", "甄小主", "温太医", "掌事姑姑", "御前侍卫", "皇上"],
      closer: "一盏清茶饮尽，这几枚深宫密语已尽数化作破局筹码，牢记于心！",
    },
    workplace_drama: {
      title: `《陆家嘴复盘夜 · ${words.length} 词连击》`,
      opener: "【38 楼玻璃会议室 · 晚 8:00】大客户终审在即，核心团队围在白板前展开头脑风暴：",
      roles: ["总监 Kevin", "架构师 Lin", "产品经理 Maya", "法务 Claire", "增长负责人", "海外客户"],
      closer: "白板落笔，核心表达全部串成完整英文汇报，全票通过！",
    },
    ancient_travel: {
      title: `《大唐长安奇遇记 · ${words.length} 词锦囊》`,
      opener: "【长安西市 · 华灯初上】你手握现代词汇锦囊，与西域商旅、大理寺少卿展开一场跨时空斗智：",
      roles: ["书肆掌柜", "穿越者", "大理寺少卿", "波斯商旅", "茶楼说书人", "胡姬"],
      closer: "长安鼓声渐远，锦囊里这串英文词也随之刻进了盛唐夜色里。",
    },
    sci_fi_magic: {
      title: `《星舰航行日志 #3042 · ${words.length} 词解码》`,
      opener: "【探索号星舰舰桥 · 深空跃迁前夜】全息屏幕蓝光闪烁，一段关乎星系命运的密电正在逐段解码：",
      roles: ["星舰 AI NOVA", "舰长", "量子工程师", "首席语言官", "领航员 Leo", "异星使者"],
      closer: "全部语义坐标锁定成功，曲率引擎轰鸣启动，下一站——星辰大海！",
    },
    kids_fantasy: {
      title: `《星光森林奇幻冒险 · ${words.length} 颗魔法词》`,
      opener: "【星光森林 · 彩虹树洞】萤火虫点亮了小路，猫头鹰教授和小狐狸帕克踏上了收集词汇水晶的旅程：",
      roles: ["猫头鹰教授", "小狐狸帕克", "云朵烘焙师", "时间怀表", "小黑猫", "星尘精灵"],
      closer: "当最后一颗水晶亮起，整片森林下起了金色的字母流星雨！",
    },
    campus_life: {
      title: `《图书馆冲刺实录 · ${words.length} 词串记》`,
      opener: "【图书馆五楼自习室 · 考前一周】咖啡杯旁摊开真题卷，你和室友用一段脑洞情景剧把今天的硬骨头一口气串起来：",
      roles: ["学霸室友小周", "你", "外教 Sam", "社团搭档", "研友阿杰", "助教"],
      closer: "合上笔记本，这一串高频词不再是零散孤岛，而是考场上的组合拳！",
    },
    daily_life: {
      title: `《老友记式周末闲聊 · ${words.length} 词速刷》`,
      opener: "【街角阳光咖啡馆 · 周日下午】几杯拿铁下肚，大家聊着最近的新鲜事，顺手把这几个地道英文词全用活了：",
      roles: ["Alex", "Mia", "主播 Dan", "嘉宾 Chloe", "咖啡师", "旅伴"],
      closer: "聊完这一局，原来背单词也能像和朋友喝咖啡聊天一样轻松！",
    },
  };

  const frame = genreFrames[genre];
  const beats = words.map((w, idx) => {
    const role = frame.roles[idx % frame.roles.length];
    const sm = short(w.meaning);
    const connectors = [
      `率先打破沉默，点出关键所在`,
      `顺势接过话头，神情陡然一亮`,
      `翻开手中的线索，补充了最关键的一环`,
      `微微一笑，把局势推向新的高潮`,
      `紧接着抛出反转，引得众人连连点头`,
      `一锤定音，揭开了最后的悬念`,
    ];
    const conn = connectors[idx % connectors.length];
    return `**${role}**（${conn}）：「眼下最要紧的，正是 **${w.word}** ${w.phonetic ? `(${w.phonetic})` : ""}——说到底就是要拿捏住『${sm}』的分寸！」`;
  });

  const vocabRecap = words
    .map((w, i) => `${i + 1}. **${w.word}** ${w.phonetic} — ${short(w.meaning)}`)
    .join("\n");

  const content = [
    `## ${frame.title}`,
    `> ${frame.opener}`,
    ...beats,
    `> ${frame.closer}`,
    `## 本集串烧词表（共 ${words.length} 词）\n\n${vocabRecap}`,
    `*提示：当前为离线动态编剧模式；配置你的大模型 API Key 后，AI 将为你把这 ${words.length} 个词编织成真正情节跌宕、带双语台词的专属原创短剧！*`,
  ].join("\n\n");

  return { title: frame.title, content };
}

export function createBatchStorySseResponse(params: {
  userId: number;
  words: BatchStoryWordInput[];
  genre?: string;
}): Response {
  const genre = normalizeGenre(params.genre);
  const meta = DRAMA_GENRE_MAP[genre];
  const encoder = new TextEncoder();

  // Deduplicate and enrich words from local vocab store
  const cleanedWords: { word: string; phonetic: string; meaning: string; word_id: number | null }[] = [];
  const seen = new Set<string>();
  for (const w of params.words.slice(0, 10)) {
    const raw = String(w.word || "").trim();
    if (!raw || seen.has(raw.toLowerCase())) continue;
    seen.add(raw.toLowerCase());
    let localItem = w.word_id ? getWordById(w.word_id) : undefined;
    if (!localItem) {
      localItem = searchAllWords(raw, 3).find((x) => x.word.toLowerCase() === raw.toLowerCase());
    }
    cleanedWords.push({
      word: localItem?.word || raw,
      phonetic: w.phonetic || localItem?.phonetic || "",
      meaning: w.meaning || localItem?.meaning || "请结合语境理解",
      word_id: localItem?.id ?? w.word_id ?? null,
    });
  }

  const db = readDb();
  const aiCfg = resolveAiConfig(db);
  const canCallLlm = Boolean(aiCfg.baseUrl && aiCfg.apiKey && aiCfg.model);

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      if (cleanedWords.length === 0) {
        send("error", { message: "请至少选择 1 个单词再生成串烧微短剧" });
        controller.close();
        return;
      }

      send("start", {
        genre,
        genre_label: meta.label,
        word_count: cleanedWords.length,
        using_llm: canCallLlm,
      });

      let fullText = "";
      let sourceType = "local-dynamic-theater";
      let title = `《${meta.label} · ${cleanedWords.length} 词串烧剧》`;

      if (canCallLlm) {
        try {
          const endpoint = buildChatCompletionsUrl(aiCfg.baseUrl);
          const wordListPrompt = cleanedWords
            .map((w, i) => `${i + 1}. ${w.word} ${w.phonetic}（${w.meaning}）`)
            .join("\n");

          const llmRes = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              Authorization: `Bearer ${aiCfg.apiKey}`,
            },
            signal: AbortSignal.timeout(45000),
            body: JSON.stringify({
              model: aiCfg.model,
              stream: true,
              max_tokens: 1600,
              temperature: 0.85,
              ...(aiCfg.model.toLowerCase().includes("deepseek")
                ? { thinking: { type: "disabled" } }
                : {}),
              messages: [
                {
                  role: "system",
                  content:
                    "你是极具才华的中文爆款微短剧编剧兼英语记忆导师。你会把用户给定的多个英文单词自然串联进一整集起承转合、风趣好记的中文情景短剧（穿插地道英文金句），每个目标单词首次出现时用 **word**（中文核心义）标出，且所有给定词必须全部自然用上。",
                },
                {
                  role: "user",
                  content: `请以「${meta.label}」（${meta.llmStylePrompt}）为题材，将以下 ${cleanedWords.length} 个英文单词串联成一集完整的微短剧（400-700 字，格式用 Markdown：` +
                    "`## 《剧集标题》`" +
                    `、引用块场景描写、角色对话、结尾附「本集记忆串线复盘」）：\n\n${wordListPrompt}`,
                },
              ],
            }),
          });

          if (llmRes.ok && llmRes.body) {
            const reader = llmRes.body.getReader();
            const decoder = new TextDecoder();
            let buf = "";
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
                    fullText += delta;
                    send("chunk", { delta });
                  }
                } catch {}
              }
            }
            if (fullText.trim()) {
              sourceType = `llm:${aiCfg.model}`;
              const m = fullText.match(/^##\s+(.+)$/m);
              if (m) title = m[1].trim();
            }
          }
        } catch {}
      }

      if (!fullText.trim()) {
        const offline = buildOfflineBatchStory(cleanedWords, genre);
        title = offline.title;
        fullText = offline.content;
        for (let i = 0; i < fullText.length; i += 18) {
          send("chunk", { delta: fullText.slice(i, i + 18) });
          await new Promise((r) => setTimeout(r, 8));
        }
      }

      const storyRecord: AiBatchStoryRecord = {
        id: `story_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        user_id: params.userId,
        title,
        genre,
        genre_label: meta.label,
        words: cleanedWords,
        content: fullText,
        source_type: sourceType,
        created_at: new Date().toISOString(),
      };

      const freshDb = readDb();
      if (!freshDb.aiStories) freshDb.aiStories = [];
      freshDb.aiStories.unshift(storyRecord);
      // Keep last 40 stories per db cleanly
      if (freshDb.aiStories.length > 40) {
        freshDb.aiStories = freshDb.aiStories.slice(0, 40);
      }
      writeDb(freshDb);

      send("done", {
        success: true,
        data: storyRecord,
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
