import { CLASSIC_LINEAGE_EXPANSION } from "./etymology-pack-classic";
import { WORLD_LINEAGE_PACK } from "./etymology-pack-world";
import { MODERN_LINEAGE_PACK } from "./etymology-pack-modern";

export interface EtymologyMorpheme {
  part: string;
  gloss: string;
  origin: string;
}

export interface EtymologyTimelineStep {
  era: string;
  form: string;
  sense: string;
  is_modern?: boolean;
}

export interface EtymologyCollocation {
  phrase: string;
  meaning: string;
}

export interface EtymologyEntry {
  word: string;
  phonetic: string;
  meaning: string;
  tags: string[];
  lineage_id?: string;
  lineage_label?: string;
  hook: string;
  morphemes: EtymologyMorpheme[];
  english_etymology: string;
  chinese_story: string;
  timeline: EtymologyTimelineStep[];
  cognates: { word: string; meaning: string }[];
  collocations: EtymologyCollocation[];
  source_type: string;
  cached?: boolean;
  generated_at?: string;
}

export interface EtymologyLineageMeta {
  id: string;
  title: string;
  subtitle: string;
  badgeColor: string;
  words: string[];
}

export const ETYMOLOGY_LINEAGES: EtymologyLineageMeta[] = [
  {
    id: "greek_myth",
    title: "希腊神话一脉",
    subtitle: "泰坦、海妖、缪斯、奥德修斯与梦神留在现代英语里的永恒回响",
    badgeColor: "blue",
    words: [
      "atlas",
      "atlantis",
      "chaos",
      "echo",
      "museum",
      "narcissism",
      "panic",
      "siren",
      "tantalize",
      "odyssey",
      "nemesis",
      "labyrinth",
      "chronicle",
      "morphine",
    ],
  },
  {
    id: "arabic",
    title: "阿拉伯语一脉",
    subtitle: "中世纪巴格达智慧宫、炼金术、港口税表与数学典籍跨海传入欧洲",
    badgeColor: "emerald",
    words: [
      "alcohol",
      "algebra",
      "algorithm",
      "assassin",
      "zero",
      "zenith",
      "alchemy",
      "magazine",
      "admiral",
      "tariff",
      "coffee",
    ],
  },
  {
    id: "roman_myth",
    title: "罗马神话与古罗马一脉",
    subtitle: "罗马军饷、门神历法、火神岛、广场辩论与残酷军法",
    badgeColor: "purple",
    words: [
      "cereal",
      "fortune",
      "salary",
      "candidate",
      "trivial",
      "disaster",
      "january",
      "volcano",
      "martial",
      "decimate",
      "forum",
    ],
  },
  {
    id: "latin_root",
    title: "同源暗网与词根奇变",
    subtitle: "肌肉是「小老鼠」、威望原是「障眼法」、nice 最初竟骂人无知",
    badgeColor: "amber",
    words: [
      "inspect",
      "companion",
      "resilience",
      "spontaneous",
      "peculiar",
      "muscle",
      "sarcasm",
      "nice",
      "calculate",
      "prestige",
    ],
  },
  {
    id: "eponym_history",
    title: "人名与历史奇遇一脉",
    subtitle: "真实人物、伯爵牌桌、吝啬财政大臣与文学谐音梗凝固成高频词",
    badgeColor: "rose",
    words: [
      "quarantine",
      "mentor",
      "boycott",
      "sabotage",
      "serendipity",
      "sandwich",
      "silhouette",
      "maverick",
      "draconian",
      "utopia",
    ],
  },
  {
    id: "medieval_war",
    title: "中世纪江湖、酷刑与战争一脉",
    subtitle: "旅行源自三叉刑架、deadline 原是战俘死线、宵禁只是晚间盖火铃",
    badgeColor: "crimson",
    words: [
      "travel",
      "deadline",
      "freelance",
      "curfew",
      "ostracize",
      "scapegoat",
      "blackmail",
      "hazard",
      "chivalry",
      "clue",
    ],
  },
  {
    id: "nordic_sea",
    title: "北欧维京、凯尔特与大航海一脉",
    subtitle: "风之眼、雷神之日、高地战吼、加勒比烤肉海盗与幕府「大君」",
    badgeColor: "cyan",
    words: [
      "window",
      "husband",
      "thursday",
      "sky",
      "berserk",
      "slogan",
      "whiskey",
      "hurricane",
      "buccaneer",
      "tycoon",
    ],
  },
  {
    id: "orient_silkroad",
    title: "丝绸、香料与东方传来的英语词",
    subtitle: "古汉语「丝」、闽南语茶与鱼露、梵语阿凡达与古波斯高墙花园",
    badgeColor: "orange",
    words: [
      "silk",
      "tea",
      "ketchup",
      "orange",
      "paradise",
      "avatar",
      "shampoo",
      "guru",
      "juggernaut",
      "pajamas",
    ],
  },
  {
    id: "academy_thought",
    title: "学术、哲学与思想殿堂一脉",
    subtitle: "学校原意竟是「闲暇」、研讨会是「一起喝酒」、怀旧曾是医学病名",
    badgeColor: "indigo",
    words: [
      "school",
      "academy",
      "symposium",
      "cynic",
      "stoic",
      "nostalgia",
      "clinic",
      "hypothesis",
      "paradigm",
      "dilemma",
    ],
  },
  {
    id: "commerce_tech",
    title: "商业暗史、金融与现代科技一脉",
    subtitle: "破产是砸断板凳、房贷是「死契」、机器人原指农奴苦役、广播原是撒种子",
    badgeColor: "slate",
    words: [
      "bankrupt",
      "mortgage",
      "budget",
      "capital",
      "credit",
      "robot",
      "bug",
      "camera",
      "broadcast",
      "podcast",
    ],
  },
];

const CORE_CURATED_ETYMOLOGIES: Record<string, EtymologyEntry> = {
  alcohol: {
    word: "alcohol",
    phonetic: "/ˈælkəhɒl/",
    meaning: "酒精；酒",
    tags: ["阿拉伯语", "词义漂移", "炼金术"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "它最初不是酒，是中东妇女描眉的眼粉。",
    morphemes: [
      { part: "al-", gloss: "定冠词「这、那」", origin: "阿拉伯语" },
      { part: "kuḥl", gloss: "描眼的锑粉", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Medieval Latin alcohol 'powdered ore of antimony', from Arabic al-kuḥl 'the kohl', fine metallic powder used to darken eyelids; extended by alchemists to any finely sublimated essence, then specifically to alcohol vini 'essence of wine'.",
    chinese_story:
      "在古代中东，妇女用细腻的锑粉 kuḥl 描黑眼睑、画眉，这就是今天化妆品 kohl 的来源。阿拉伯语 al- 是定冠词（algebra、alchemy 里也是它），al-kuḥl 就是「那眼粉」。词经西班牙进入欧洲炼金术士的拉丁语后，意思悄悄发生了漂移：他们借它指代「研磨到极细、提纯到极致的精华」。16 世纪，医学家帕拉塞尔苏斯把蒸馏出的葡萄酒精华称作 alcohol vini——「酒的精华」。后来 vini 被省略，只剩 alcohol 专指酒精。从描眉眼粉到烈酒，中间隔着炼金术士对「纯粹」的执念。",
    timeline: [
      { era: "古代", form: "kuḥl", sense: "描眉眼粉（锑粉）" },
      { era: "1278 西班牙语", form: "alcohol", sense: "极细的锑粉、升华细粉" },
      { era: "16世纪 拉丁语", form: "alcohol vini", sense: "酒的精华（蒸馏液）" },
      { era: "现代", form: "alcohol", sense: "酒精；含酒精饮料", is_modern: true },
    ],
    cognates: [
      { word: "algebra", meaning: "代数（同源前缀 al-）" },
      { word: "algorithm", meaning: "算法（阿拉伯语传译）" },
      { word: "assassin", meaning: "刺客（阿拉伯语借词）" },
    ],
    collocations: [
      { phrase: "rubbing alcohol", meaning: "外用消毒酒精" },
      { phrase: "alcohol-free", meaning: "不含酒精的" },
      { phrase: "alcohol consumption", meaning: "酒精摄入量" },
    ],
    source_type: "curated",
  },

  algebra: {
    word: "algebra",
    phonetic: "/ˈældʒɪbrə/",
    meaning: "代数；代数学",
    tags: ["阿拉伯语", "数学史", "隐喻"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "代数原是「接骨术」——把断处还原。",
    morphemes: [
      { part: "al-", gloss: "定冠词", origin: "阿拉伯语" },
      { part: "jabr", gloss: "接骨、还原", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Arabic al-jabr 'the reunion of broken parts', from the title of al-Khwārizmī's 9th-century book on calculation; jabr originally meant setting broken bones.",
    chinese_story:
      "9 世纪，波斯数学家花拉子米在巴格达写下名著《还原与对消计算概要》，书名中的 al-jabr 原意是外科医生「把断裂的骨头接回去」。在解方程时，把等号一边的负项移到另一边变成正项，就像把残缺断裂的部分重新接骨复原一样。中世纪欧洲学者把书名里的 al-jabr 音译为拉丁语 algebra，甚至在西班牙语里 algebrista 很长一段时间还兼指「正骨师」。数学的抽象之美，竟始于最朴素的接骨隐喻。",
    timeline: [
      { era: "9世纪 阿拉伯语", form: "al-jabr", sense: "接骨术；方程中的「移项还原」" },
      { era: "12世纪 拉丁译本", form: "algebra", sense: "解方程的系统方法" },
      { era: "16世纪 英语", form: "algebra", sense: "一度兼指「正骨术」与「代数」" },
      { era: "现代", form: "algebra", sense: "代数学", is_modern: true },
    ],
    cognates: [
      { word: "algorithm", meaning: "算法（同出自花拉子米）" },
      { word: "alcohol", meaning: "酒精（同源前缀 al-）" },
      { word: "zero", meaning: "零（阿拉伯语 ṣifr）" },
    ],
    collocations: [
      { phrase: "linear algebra", meaning: "线性代数" },
      { phrase: "abstract algebra", meaning: "抽象代数" },
      { phrase: "Boolean algebra", meaning: "布尔代数" },
    ],
    source_type: "curated",
  },

  algorithm: {
    word: "algorithm",
    phonetic: "/ˈælɡərɪðəm/",
    meaning: "算法；解决一类问题的有限明确步骤序列",
    tags: ["人名", "阿拉伯语", "词义漂移", "历史"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "algorithm 不是希腊词根拼出来的，而是一位 9 世纪波斯学者的名字被念成了一套方法。",
    morphemes: [
      { part: "al-Khwārizmī", gloss: "来自花剌子模的人（学者人名）", origin: "阿拉伯语" },
      { part: "Algoritmi", gloss: "花剌子模的拉丁化译名", origin: "拉丁语" },
      { part: "arithmos (ἀριθμός)", gloss: "数字；后被民间联想并影响拼写，并非真正源头", origin: "希腊语" },
    ],
    english_etymology:
      "From Medieval Latin algorismus, a mangled transliteration of Arabic al-Khwārizmī 'native of Khwarazm', the 9th-century Persian mathematician; later altered in spelling by association with Greek arithmos 'number'.",
    chinese_story:
      "9 世纪，波斯学者穆罕默德·伊本·穆萨·花剌子模在巴格达写下《印度算术书》，系统介绍十进制位值计算。12 世纪初，该书被译成拉丁语，译本以 “Dixit Algoritmi” 开头，意为「阿尔戈里特米说」——Algoritmi 正是「来自花剌子模的人」的拉丁化拼写。于是 algorism 进入英语，专指用印度—阿拉伯数字进行计算。15–16 世纪，人们误以为它与希腊语 arithmos（数字）有关，硬是把拼写改成了 algorithmus，1596 年英语里出现 algorithm。一个人的名字，就这样演变成了统治计算机世界的规则。",
    timeline: [
      { era: "9世纪", form: "al-Khwārizmī", sense: "波斯学者花剌子模的人名" },
      { era: "12世纪初", form: "Algoritmi", sense: "拉丁译本中他的名字" },
      { era: "约1225年", form: "algorism", sense: "用印度—阿拉伯数字进行位值计算" },
      { era: "15–16世纪", form: "algorithmus → algorithm", sense: "受希腊语 arithmos 影响改拼，指计算方法" },
      { era: "现代", form: "algorithm", sense: "解决问题的有限、明确指令序列", is_modern: true },
    ],
    cognates: [
      { word: "algebra", meaning: "代数（同为花剌子模著作）" },
      { word: "zero", meaning: "零（同期传入欧洲）" },
      { word: "alcohol", meaning: "酒精（阿拉伯语定冠词 al-）" },
    ],
    collocations: [
      { phrase: "search algorithm", meaning: "搜索算法" },
      { phrase: "recommendation algorithm", meaning: "推荐算法" },
      { phrase: "sorting algorithm", meaning: "排序算法" },
      { phrase: "machine learning algorithm", meaning: "机器学习算法" },
    ],
    source_type: "curated",
  },

  assassin: {
    word: "assassin",
    phonetic: "/əˈsæsɪn/",
    meaning: "刺客；暗杀者",
    tags: ["阿拉伯语", "历史传说", "词义漂移"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "「刺客」的字面原意并不是拿刀的人，而是十字军口中的「吸食草药者」。",
    morphemes: [
      { part: "ḥashīsh", gloss: "干草、大麻脂", origin: "阿拉伯语" },
      { part: "ḥashīshiyyīn", gloss: "吸食大麻者（对中世纪教派的蔑称）", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Medieval Latin assassinus, from Arabic ḥashīshiyyīn 'hashish-eaters', a nickname applied by Sunni Muslims and Crusaders to the Nizari Ismaili sect active in 11th–13th century Persia and Syria.",
    chinese_story:
      "11 至 13 世纪，中东波斯与叙利亚山堡中活跃着一支以精准政治暗杀震慑敌手的神秘教派（阿萨辛派）。反对者和十字军东征的慢性子记录者蔑称他们为 ḥashīshiyyīn（意为「嚼草药/吸大麻的人」），流传出他们借迷幻药物无惧生死的传奇故事——虽然现代史学家认为这多半是敌对宣传，但这个外号却经意大利语和法语流传全欧，最终在 16 世纪进入英语成为 assassin，专指政治刺客。",
    timeline: [
      { era: "11–13世纪 阿拉伯语", form: "ḥashīshiyyīn", sense: "对山中神秘暗杀教派的蔑称" },
      { era: "13世纪 意大利语", form: "assassino", sense: "受雇行刺的杀手" },
      { era: "16世纪 英语", form: "assassin", sense: "政治刺客；暗杀者", is_modern: true },
    ],
    cognates: [
      { word: "alcohol", meaning: "酒精（阿拉伯语借词）" },
      { word: "algebra", meaning: "代数（阿拉伯语借词）" },
    ],
    collocations: [
      { phrase: "hired assassin", meaning: "职业雇佣杀手" },
      { phrase: "character assassination", meaning: "人格谋杀；恶意诋毁名誉" },
    ],
    source_type: "curated",
  },

  zero: {
    word: "zero",
    phonetic: "/ˈzɪərəʊ/",
    meaning: "零；零度；毫无",
    tags: ["阿拉伯语", "梵语", "数学史"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "「零」和「密码 cipher」竟然是亲兄弟，源头都是阿拉伯语里的「空」。",
    morphemes: [
      { part: "śūnya", gloss: "空、虚无", origin: "梵语" },
      { part: "ṣifr", gloss: "空、零", origin: "阿拉伯语" },
      { part: "zephirum → zefiro", gloss: "中世纪拉丁与威尼斯音译", origin: "意大利语" },
    ],
    english_etymology:
      "From French zéro, from Italian zero, contracted from Medieval Latin zephirum, from Arabic ṣifr 'cipher, empty', translating Sanskrit śūnya 'void'.",
    chinese_story:
      "古印度数学家把代表「空位」的符号叫作梵语 śūnya（空）。阿拉伯学者直译为 ṣifr（空），13 世纪意大利数学家斐波那契把它拉丁化成 zephirum，威尼斯商人口语里越念越短，缩成了 zero。而同一颗阿拉伯词 ṣifr 走另一条路进入法语和英语时，变成了 cipher——因为当时欧洲人觉得用「0」记账像天书一样神秘，cipher 干脆衍生出了「密码」的意思！",
    timeline: [
      { era: "古印度 梵语", form: "śūnya", sense: "空、虚无" },
      { era: "9世纪 阿拉伯语", form: "ṣifr", sense: "空位；数字零" },
      { era: "13世纪 意大利语", form: "zephirum → zero", sense: "威尼斯商人的简写读音" },
      { era: "现代", form: "zero", sense: "零；归零", is_modern: true },
    ],
    cognates: [
      { word: "algebra", meaning: "代数（阿拉伯数学传译）" },
      { word: "algorithm", meaning: "算法（十进制算术传译）" },
    ],
    collocations: [
      { phrase: "zero tolerance", meaning: "零容忍" },
      { phrase: "from zero to one", meaning: "从零到一" },
      { phrase: "below zero", meaning: "零度以下" },
    ],
    source_type: "curated",
  },

  zenith: {
    word: "zenith",
    phonetic: "/ˈzenɪθ/",
    meaning: "天顶；顶峰；全盛时期",
    tags: ["阿拉伯语", "抄写误读", "天文学"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "「天顶 zenith」竟是一场中世纪抄写员的笔误——把字母 m 错看成了 ni。",
    morphemes: [
      { part: "samt (ar-ra's)", gloss: "头顶正上方的路径", origin: "阿拉伯语" },
      { part: "cemt → cenit", gloss: "把字母 m 误抄成 ni", origin: "中世纪拉丁语" },
    ],
    english_etymology:
      "From Old French cenith, from Medieval Latin cenit, a scribal misreading of Spanish zemt, from Arabic samt (ar-ra's) 'path (over the head)'.",
    chinese_story:
      "阿拉伯天文学家把观察者头顶正上方的天球点称为 samt ar-ra's（头顶之路）。传入西班牙与中世纪拉丁语时，简写为 zemt 或 cemt。偏偏中世纪哥特手写体里，字母 m 的三竖和 ni 几乎一模一样！粗心的抄写员把 cemt 错抄成了 cenit，一路传进法语和英语就成了 zenith。一场跨越千年的手写笔误，造就了英语里最优雅的「巅峰」一词。",
    timeline: [
      { era: "中世纪 阿拉伯语", form: "samt ar-ra's", sense: "头顶正上方的路径" },
      { era: "13世纪 西班牙语", form: "zemt / cemt", sense: "天顶" },
      { era: "14世纪 拉丁/法语", form: "cenit → cenith", sense: "抄写员把 m 误看成 ni" },
      { era: "现代", form: "zenith", sense: "天顶；事业/文明的鼎盛期", is_modern: true },
    ],
    cognates: [
      { word: "alcohol", meaning: "酒精（阿拉伯语借词）" },
      { word: "zero", meaning: "零（阿拉伯语借词）" },
    ],
    collocations: [
      { phrase: "at the zenith of one's career", meaning: "处于事业的巅峰" },
      { phrase: "reach its zenith", meaning: "达到顶峰" },
    ],
    source_type: "curated",
  },

  atlas: {
    word: "atlas",
    phonetic: "/ˈætləs/",
    meaning: "地图集；第一颈椎（寰椎）",
    tags: ["希腊神话", "地理史", "解剖学"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "地图集扛在肩上——像扛天的巨人。",
    morphemes: [
      { part: "Atlas (Ἄτλας)", gloss: "被罚扛天的泰坦巨人", origin: "古希腊语" },
      { part: "tla- (τλάω)", gloss: "忍受、承载", origin: "古希腊语" },
    ],
    english_etymology:
      "From Atlas, the Titan condemned to hold up the sky. Cartographer Gerardus Mercator put his image on the title page of his 1595 map collection, and atlas came to mean a book of maps.",
    chinese_story:
      "希腊神话里，泰坦巨人阿特拉斯战败后被宙斯罚站在世界西端，用双肩永远扛起整个天穹。16 世纪著名制图家墨卡托出版世界地图集时，在卷首画上了阿特拉斯托举天球的版画，并以 Atlas 命名此书——从此神名就变成了「地图集」。更妙的是，人体解剖学里稳稳托着头颅的第一节颈椎也叫 atlas（寰椎）：它默默扛着你的整个脑袋，正如阿特拉斯扛着天空。大西洋 Atlantic，字面也是「阿特拉斯之海」。",
    timeline: [
      { era: "古希腊", form: "Atlas", sense: "扛起天穹的泰坦巨人" },
      { era: "1595 墨卡托", form: "Atlas (Mercator)", sense: "以阿特拉斯命名的世界地图集" },
      { era: "现代", form: "atlas", sense: "地图集；托起头颅的第一颈椎（寰椎）", is_modern: true },
    ],
    cognates: [
      { word: "atlantis", meaning: "亚特兰蒂斯（阿特拉斯之女/之岛）" },
      { word: "chaos", meaning: "混沌（同出希腊神话）" },
      { word: "museum", meaning: "博物馆（缪斯神庙）" },
    ],
    collocations: [
      { phrase: "world atlas", meaning: "世界地图集" },
      { phrase: "road atlas", meaning: "公路地图集" },
    ],
    source_type: "curated",
  },

  atlantis: {
    word: "atlantis",
    phonetic: "/ətˈlæntɪs/",
    meaning: "亚特兰蒂斯；失落的先进文明象征",
    tags: ["希腊神话", "柏拉图", "词义漂移", "历史传说"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "最意外的是，亚特兰蒂斯字面上不是「沉没之岛」，而是「擎天者阿特拉斯的女儿」。",
    morphemes: [
      { part: "Atlant-", gloss: "阿特拉斯（擎天泰坦的词干形式）", origin: "古希腊语" },
      { part: "-is (-ίς)", gloss: "阴性后缀，表示「属于……的、……之女」", origin: "古希腊语" },
      { part: "tla- (τλάω)", gloss: "忍受、承载", origin: "古希腊语" },
    ],
    english_etymology:
      "From Greek Atlantis (nēsos) 'island of Atlas', feminine adjective from Atlas, first described in Plato's dialogues Timaeus and Critias (c. 360 BCE).",
    chinese_story:
      "亚特兰蒂斯源于古希腊语 Ἀτλαντίς，字面是「属于阿特拉斯的 / 阿特拉斯之女」（省略了阴性名词「岛屿」nēsos）。公元前 360 年左右，柏拉图在《蒂迈欧篇》和《克里底亚斯篇》中讲述：海格力斯之柱以西曾有一座强大岛国，由海神波塞冬之子阿特拉斯为初代君王，却因傲慢贪婪触怒神明，在一昼夜的地震洪水中沉入海底。多数历史学者认为这是柏拉图警示雅典的政治寓言；经拉丁学术传统传入英语后，它逐渐漂移为「失落的高度文明」的代称。",
    timeline: [
      { era: "公元前4世纪", form: "Ἀτλαντίς (Atlantis)", sense: "柏拉图笔下「阿特拉斯之岛」" },
      { era: "1730年前后 英语", form: "Atlantis", sense: "传说中沉没于大西洋的神秘古国" },
      { era: "现代", form: "Atlantis", sense: "失落的先进文明或乌托邦隐喻", is_modern: true },
    ],
    cognates: [
      { word: "atlas", meaning: "地图集；擎天巨人" },
      { word: "siren", meaning: "警报器；海妖塞壬" },
    ],
    collocations: [
      { phrase: "the lost city of Atlantis", meaning: "失落之城亚特兰蒂斯" },
    ],
    source_type: "curated",
  },

  chaos: {
    word: "chaos",
    phonetic: "/ˈkeɪɒs/",
    meaning: "混沌；大混乱；无序状态",
    tags: ["希腊神话", "宇宙观", "词义漂移"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "最初的 chaos 并不是「乱成一团」，而是宇宙诞生前张开大口的「虚空深渊」。",
    morphemes: [
      { part: "khaos (χάος)", gloss: "裂口、深渊、无垠虚空", origin: "古希腊语" },
      { part: "khainein", gloss: "张大嘴、打哈欠", origin: "古希腊语" },
    ],
    english_etymology:
      "From Greek khaos 'abyss, vast chasm, void', from PIE *gheu- 'to gape, yawn'; later used by Ovid and Renaissance writers for the formless primordial mass before creation, and by 17th c. for 'utter confusion'.",
    chinese_story:
      "在古希腊诗人赫西俄德的《神谱》里，世界万物诞生之前最先出现的不是一团乱麻，而是一片裂开的、深不见底的虚空（khaos），词根甚至和「张嘴打哈欠」同源！到了古罗马诗人奥维德的《变形记》，他把宇宙初开描绘成泥沙水火不分彼此的「无序原始大杂烩」，chaos 的意思才悄悄转向了「混乱」。今天从交通拥堵到物理学的「混沌理论」，都在借用这口远古深渊的名字。",
    timeline: [
      { era: "古希腊", form: "khaos (χάος)", sense: "创世前的无垠虚空与深渊" },
      { era: "古罗马 奥维德", form: "chaos", sense: "天地未分前的原始无序状态" },
      { era: "17世纪 英语", form: "chaos", sense: "彻底的混乱；无序", is_modern: true },
    ],
    cognates: [
      { word: "atlas", meaning: "地图集（希腊神话）" },
      { word: "panic", meaning: "恐慌（希腊神话）" },
    ],
    collocations: [
      { phrase: "chaos theory", meaning: "混沌理论" },
      { phrase: "in complete chaos", meaning: "陷入彻底混乱" },
      { phrase: "economic chaos", meaning: "经济混乱" },
    ],
    source_type: "curated",
  },

  echo: {
    word: "echo",
    phonetic: "/ˈekəʊ/",
    meaning: "回声；回响；共鸣；附和",
    tags: ["希腊神话", "拟声词", "悲剧传说"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "「回声」是一位被罚只能重复别人最后几个字的林中仙女的名字。",
    morphemes: [
      { part: "Ēkhō (Ἠχώ)", gloss: "回声仙女；声响", origin: "古希腊语" },
      { part: "ēkhē", gloss: "声音、回响", origin: "古希腊语" },
    ],
    english_etymology:
      "From Latin echo, from Greek ēkhō 'sound, echo', personified in Greek mythology as a mountain nymph cursed by Hera to repeat only the last words spoken to her.",
    chinese_story:
      "希腊神话里，山林仙女厄科（Echo）天生健谈，因帮宙斯打掩护惹怒天后赫拉，被施下诅咒：从此不能主动开口，只能机械地重复别人话尾的几个字。后来她爱上俊美却只爱自己倒影的纳西索斯（Narcissus），却无法倾诉心意，最终在山谷中郁郁消瘦，身躯化作岩石，只留下空谷里不断回荡的声音——这就是 echo 的由来。",
    timeline: [
      { era: "古希腊神话", form: "Ēkhō (Ἠχώ)", sense: "只能复述话尾的山林仙女" },
      { era: "14世纪 英语", form: "echo", sense: "山谷回声" },
      { era: "现代", form: "echo", sense: "回响；观点共鸣；随声附和", is_modern: true },
    ],
    cognates: [
      { word: "narcissism", meaning: "自恋（同出厄科与纳西索斯神话）" },
      { word: "siren", meaning: "警报器（希腊神话海妖）" },
    ],
    collocations: [
      { phrase: "echo chamber", meaning: "回音室效应；信息茧房" },
      { phrase: "echo someone's views", meaning: "附和/呼应某人的观点" },
    ],
    source_type: "curated",
  },

  museum: {
    word: "museum",
    phonetic: "/mjuːˈziːəm/",
    meaning: "博物馆",
    tags: ["希腊神话", "艺术史", "文化"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "博物馆最初不是摆古董的大楼，而是供奉艺术女神缪斯的「灵感神庙」。",
    morphemes: [
      { part: "Mousa (Μοῦσα)", gloss: "掌管诗乐史学的缪斯女神", origin: "古希腊语" },
      { part: "-eion", gloss: "表示「……的殿堂/场所」", origin: "古希腊语" },
    ],
    english_etymology:
      "From Latin museum 'library, study', from Greek mouseion 'seat of the Muses', especially the famous scholarly institution founded in Alexandria in the 3rd century BCE.",
    chinese_story:
      "古希腊语里，Mouseion 字面是「缪斯女神的殿堂」。公元前 3 世纪，托勒密王朝在埃及亚历山大港建立了举世闻名的博学院（Mouseion），里面有大图书馆、植物园、天文台，学者们在那里辩论哲学、研究几何——更像是古代研究院！文艺复兴时期，欧洲贵族开始用 museum 称呼自己的书房和珍奇陈列室，直到 17 世纪牛津阿什莫林博物馆向公众开放，它才正式成为我们今天熟悉的「博物馆」。而 music（音乐）和 amuse（娱乐）也和缪斯女神同源！",
    timeline: [
      { era: "古希腊", form: "Mouseion", sense: "缪斯神庙；亚历山大港学术研究院" },
      { era: "文艺复兴", form: "museum", sense: "学者的书房与珍奇收藏室" },
      { era: "17世纪至今", form: "museum", sense: "向公众开放的博物馆", is_modern: true },
    ],
    cognates: [
      { word: "atlas", meaning: "地图集（希腊神话）" },
      { word: "chaos", meaning: "混沌（希腊神话）" },
    ],
    collocations: [
      { phrase: "art museum", meaning: "美术馆" },
      { phrase: "natural history museum", meaning: "自然历史博物馆" },
    ],
    source_type: "curated",
  },

  narcissism: {
    word: "narcissism",
    phonetic: "/ˈnɑːsɪsɪzəm/",
    meaning: "自恋；自我陶醉",
    tags: ["希腊神话", "心理学", "植物"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "「自恋」源于爱上水中倒影的少年，他死后化成了低头照水的水仙花。",
    morphemes: [
      { part: "Narkissos", gloss: "水仙花美少年纳西索斯", origin: "古希腊语" },
      { part: "narkē", gloss: "麻木、沉醉（与麻醉 narcotic 同源）", origin: "古希腊语" },
      { part: "-ism", gloss: "表示「主义、心理倾向」", origin: "英语后缀" },
    ],
    english_etymology:
      "Coined in 1899 by German psychiatrist Paul Näcke (Narzissmus), from Greek myth of Narcissus, the youth who fell in love with his own reflection in a pool and wasted away into the narcissus flower.",
    chinese_story:
      "希腊神话里的美少年纳西索斯（Narcissus）拒绝了所有爱慕者（包括回声仙女 Echo）。复仇女神惩罚他：当他俯身在清泉边喝水时，竟无可救药地爱上了水里自己的倒影，日夜凝视不肯离去，最终憔悴而死，岸边开出了一朵低头垂望水面的洁白水仙花（narcissus）。1899 年，精神病学家借用他的名字造出了「自恋（narcissism）」一词，后来经弗洛伊德推广成为心理学核心概念。",
    timeline: [
      { era: "古希腊神话", form: "Narkissos", sense: "沉迷水中倒影的美少年与水仙花" },
      { era: "1899 德语心理学", form: "Narzissmus", sense: "自我迷恋的心理状态" },
      { era: "现代", form: "narcissism", sense: "自恋；极度自我中心", is_modern: true },
    ],
    cognates: [
      { word: "echo", meaning: "回声（爱上纳西索斯的仙女）" },
      { word: "panic", meaning: "恐慌（希腊神话）" },
    ],
    collocations: [
      { phrase: "narcissistic personality", meaning: "自恋型人格" },
      { phrase: "digital narcissism", meaning: "社交媒体时代的自恋" },
    ],
    source_type: "curated",
  },

  panic: {
    word: "panic",
    phonetic: "/ˈpænɪk/",
    meaning: "恐慌；惊慌失措",
    tags: ["希腊神话", "心理学", "战争史"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "「恐慌」是牧神潘（Pan）在幽暗森林里突然发出的一声尖啸。",
    morphemes: [
      { part: "Pan (Πάν)", gloss: "半人半羊的森林与牧羊之神", origin: "古希腊语" },
      { part: "-ikos (-ic)", gloss: "表示「属于……的」", origin: "古希腊语" },
    ],
    english_etymology:
      "From Greek panikos 'of Pan', originally in panikon deima 'panic fear' — sudden, groundless terror in lonely woods attributed to the goat-footed god Pan.",
    chinese_story:
      "古希腊人相信，长着山羊角和羊蹄的牧神潘（Pan）喜欢在寂静的山野树林里午睡，谁吵醒了他，他就会发出一声令人毛骨悚然的怪叫，让独行旅人或整支军队在毫无征兆的情况下瞬间陷入莫名其妙的集体惊恐。古希腊语把这种找不到原因的突发恐惧叫 panikon deima（潘神引发的恐惧）。传说马拉松战役中潘神就曾这样吓溃波斯大军——后来形容词干脆独立成了名词 panic。",
    timeline: [
      { era: "古希腊", form: "Pan (Πάν)", sense: "山林牧神" },
      { era: "古典希腊语", form: "panikon deima", sense: "山野中突如其来的莫名惊恐" },
      { era: "17世纪 英语", form: "panic", sense: "恐慌；惊慌失措", is_modern: true },
    ],
    cognates: [
      { word: "chaos", meaning: "混沌（希腊神话）" },
      { word: "siren", meaning: "警报器（希腊神话）" },
    ],
    collocations: [
      { phrase: "panic attack", meaning: "惊恐发作" },
      { phrase: "panic buying", meaning: "恐慌性抢购" },
      { phrase: "in a panic", meaning: "惊慌失措地" },
    ],
    source_type: "curated",
  },

  siren: {
    word: "siren",
    phonetic: "/ˈsaɪərən/",
    meaning: "警报器；汽笛；塞壬（海妖）",
    tags: ["希腊神话", "物理学", "词义漂移"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "消防车和救护车刺耳的警笛，名字竟来自用致命歌声诱惑水手的海妖塞壬。",
    morphemes: [
      { part: "Seirēn (Σειρήν)", gloss: "以歌声诱惑船员触礁的海妖", origin: "古希腊语" },
    ],
    english_etymology:
      "From Greek Seirēn, mythological half-bird, half-woman creatures whose enchanting singing lured sailors onto rocks; applied in 1819 to an acoustic instrument capable of sounding underwater, later to foghorns and warning sirens.",
    chinese_story:
      "《奥德赛》里，海妖塞壬（Siren）栖息在暗礁岛上，用天籁般的歌声诱惑过往船员撞礁沉没，奥德修斯不得不命水手用蜂蜡堵住耳朵、把自己绑在桅杆上才逃过一劫。1819 年，法国物理学家发明了一种能在空气和水中都发出嘹亮哨音的声学测频仪，浪漫地给它取名 sirène（海妖）。后来这种发声装置被装在灯塔、工厂、消防车和警车上，致命的魅惑歌声就这样变成了刺耳的警报器！",
    timeline: [
      { era: "古希腊 《奥德赛》", form: "Seirēn", sense: "以歌声引诱水手的海妖" },
      { era: "1819 法国物理学", form: "sirène", sense: "能在水中发声的声学仪器" },
      { era: "19世纪末至今", form: "siren", sense: "雾笛；消防车/警车警报器", is_modern: true },
    ],
    cognates: [
      { word: "panic", meaning: "恐慌（希腊神话）" },
      { word: "tantalize", meaning: "吊胃口（希腊神话）" },
    ],
    collocations: [
      { phrase: "police siren", meaning: "警笛" },
      { phrase: "siren song", meaning: "诱人却危险的诱惑" },
    ],
    source_type: "curated",
  },

  tantalize: {
    word: "tantalize",
    phonetic: "/ˈtæntəlaɪz/",
    meaning: "逗弄；吊胃口；使可望而不可即",
    tags: ["希腊神话", "冥界酷刑", "画面感"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "「吊胃口」来自冥界被罚站在水池里、低头水退、抬头果缩的国王坦塔罗斯。",
    morphemes: [
      { part: "Tantalos", gloss: "受罚于冥界的吕底亚国王坦塔罗斯", origin: "古希腊语" },
      { part: "-ize", gloss: "动词后缀「使……遭受」", origin: "英语后缀" },
    ],
    english_etymology:
      "Coined in 1597 from Greek Tantalos, a king punished in Hades by standing in water beneath fruit trees that receded whenever he tried to drink or eat.",
    chinese_story:
      "国王坦塔罗斯触怒众神，被打入冥界接受一场最折磨人的酷刑：他被罚站在齐下巴深的清澈水池里，头顶垂着触手可及的甜美果枝。可每当他口渴低头喝水，池水就瞬间退干；每当他饥饿伸手摘果，狂风就把树枝吹向高空。永远差一寸、永远够不着——1597 年英语里据此造出 tantalize，精准形容「让你看得见、闻得着，偏偏得不到」的极致吊胃口！",
    timeline: [
      { era: "古希腊神话", form: "Tantalos", sense: "水退果缩、永受饥渴折磨的国王" },
      { era: "1597 英语", form: "tantalize", sense: "以可望而不可即之物折磨、逗弄", is_modern: true },
    ],
    cognates: [
      { word: "atlas", meaning: "扛天巨人（同出希腊冥界/神罚）" },
      { word: "siren", meaning: "海妖塞壬" },
    ],
    collocations: [
      { phrase: "tantalizing aroma", meaning: "勾人食欲的诱人香气" },
      { phrase: "tantalizingly close", meaning: "近在咫尺却差一步" },
    ],
    source_type: "curated",
  },

  cereal: {
    word: "cereal",
    phonetic: "/ˈsɪəriəl/",
    meaning: "谷物；麦片早餐",
    tags: ["罗马神话", "农业", "日常"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "你每天早上泡牛奶吃的麦片 cereal，其实是以罗马农业女神谷神刻瑞斯命名的。",
    morphemes: [
      { part: "Ceres", gloss: "掌管农耕与丰收的罗马女神刻瑞斯", origin: "拉丁语" },
      { part: "-alis (-al)", gloss: "形容词后缀「属于……的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin Cerealis 'of Ceres', the Roman goddess of agriculture and grain (from PIE *ker- 'to grow', also source of create and increase).",
    chinese_story:
      "在古罗马，掌管土地丰收与五谷生长的女神叫刻瑞斯（Ceres），她的名字本身就源自印欧语「生长」（和 create 创造、increase 增长同源！）。拉丁语 Cerealis 意为「属于谷神的、谷物的」。19 世纪初，英语借用 cereal 统称小麦、燕麦、玉米等谷类作物，到了 1890 年代随着玉米片早餐风靡欧美，女神的名字就天天出现在餐桌的麦片盒上了。",
    timeline: [
      { era: "古罗马", form: "Ceres → Cerealis", sense: "农业与丰收女神刻瑞斯的" },
      { era: "1818 英语", form: "cereal", sense: "谷类作物、粮食" },
      { era: "1890s至今", form: "cereal", sense: "早餐谷物麦片", is_modern: true },
    ],
    cognates: [
      { word: "fortune", meaning: "命运女神福尔图娜（罗马神话）" },
      { word: "salary", meaning: "薪水（古罗马食盐津贴）" },
    ],
    collocations: [
      { phrase: "breakfast cereal", meaning: "早餐麦片" },
      { phrase: "cereal crops", meaning: "谷类农作物" },
    ],
    source_type: "curated",
  },

  fortune: {
    word: "fortune",
    phonetic: "/ˈfɔːtʃən/",
    meaning: "命运；运气；巨额财富",
    tags: ["罗马神话", "词义漂移", "商业"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「财富」原本和钱无关，它来自蒙着双眼、转动命运之轮的罗马女神福尔图娜。",
    morphemes: [
      { part: "Fortuna", gloss: "手握命运之轮的罗马命运女神", origin: "拉丁语" },
      { part: "fors", gloss: "偶然、机遇", origin: "拉丁语" },
    ],
    english_etymology:
      "From Old French fortune, from Latin fortuna 'chance, fate, good luck', personified as the blindfolded Roman goddess Fortuna spinning the Wheel of Fortune.",
    chinese_story:
      "古罗马的命运女神福尔图娜（Fortuna）常常蒙着双眼，一手握着源源不断倒出金币的丰饶之角，一手转动着「命运之轮」——谁也猜不到下一个被转上云端或摔落谷底的是谁。因此拉丁语 fortuna 原本是中性的「机遇、命运」（好运坏运都算，所以今天仍有 misfortune 不幸）。后来人们越来越偏爱向她祈求好彩头与滚滚财源，fortune 便顺理成章漂移出了「巨额财富」的意思。",
    timeline: [
      { era: "古罗马", form: "Fortuna", sense: "掌管偶然与机遇的命运女神" },
      { era: "14世纪 英语", form: "fortune", sense: "命运、机缘（好坏皆可）" },
      { era: "16世纪至今", form: "fortune", sense: "好运；一大笔财富", is_modern: true },
    ],
    cognates: [
      { word: "cereal", meaning: "谷物（罗马女神刻瑞斯）" },
      { word: "disaster", meaning: "灾难（星象不祥）" },
    ],
    collocations: [
      { phrase: "make a fortune", meaning: "发大财" },
      { phrase: "cost a fortune", meaning: "花一大笔钱" },
      { phrase: "fortune cookie", meaning: "幸运饼干" },
    ],
    source_type: "curated",
  },

  salary: {
    word: "salary",
    phonetic: "/ˈsæləri/",
    meaning: "薪水；固定工资",
    tags: ["古罗马", "拉丁语", "社会史"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "你每个月领的「薪水 salary」，字面上其实是古罗马士兵的「买盐钱」。",
    morphemes: [
      { part: "sal", gloss: "盐（与 salad 沙拉同源）", origin: "拉丁语" },
      { part: "-arium", gloss: "表示「用于……的津贴/物品」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Anglo-French salarie, from Latin salarium 'money given to Roman soldiers to buy salt', from sal 'salt' (also the root of salad and sauce).",
    chinese_story:
      "在没有冰箱的古代，食盐是保存肉类、维持生命不可或缺的战略物资，珍贵到堪比硬通货。古罗马政府发给军团士兵和公职人员的「买盐津贴」，在拉丁语里叫 salarium（来自 sal「盐」）。后来发的不只是盐钱，而是所有固定俸禄，但「盐」这颗词根却永久留在了 salary 里。顺带一提，英语习语 worth one's salt（称职、对得起工资）和 salad（加盐拌的生菜）、sauce（咸味酱汁）全都是「盐」的亲戚！",
    timeline: [
      { era: "古罗马", form: "sal → salarium", sense: "发给士兵买盐的津贴" },
      { era: "罗马帝国后期", form: "salarium", sense: "官员的固定年俸" },
      { era: "14世纪 英语", form: "salary", sense: "固定薪水；工资", is_modern: true },
    ],
    cognates: [
      { word: "candidate", meaning: "候选人（古罗马白袍竞选）" },
      { word: "trivial", meaning: "琐碎的（古罗马三岔路口）" },
    ],
    collocations: [
      { phrase: "annual salary", meaning: "年薪" },
      { phrase: "base salary", meaning: "基本工资" },
      { phrase: "worth one's salt", meaning: "称职；物有所值" },
    ],
    source_type: "curated",
  },

  candidate: {
    word: "candidate",
    phonetic: "/ˈkændɪdət/",
    meaning: "候选人；应试者；求职者",
    tags: ["古罗马", "拉丁语", "政治史"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「候选人 candidate」在古罗马字面意思是「穿白袍的人」。",
    morphemes: [
      { part: "candidus", gloss: "洁白的、发亮的（与 candid 坦率、candle 蜡烛同源）", origin: "拉丁语" },
      { part: "-atus", gloss: "表示「穿着……的、具备……的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin candidatus 'white-robed', from candidus 'glittering white', because office-seekers in ancient Rome wore chalk-whitened togas to symbolize purity and integrity.",
    chinese_story:
      "古罗马共和国时期，凡是竞选执政官或元老院席位的人，都要穿上一件用白垩粉漂得雪白发亮的长袍（toga candida）走上广场拉票，借此向选民宣告自己「清白无瑕、光明磊落」。罗马人管这些穿白袍竞选的人叫 candidatus。流传到现代英语里，它就成了选举、求职和考试里的「候选人 / 考生」candidate；而同一词根的 candid 则保留了「坦白直率」的原意！",
    timeline: [
      { era: "古罗马共和国", form: "candidus → candidatus", sense: "穿雪白长袍公开拉票的竞选者" },
      { era: "17世纪 英语", form: "candidate", sense: "公职候选人" },
      { era: "现代", form: "candidate", sense: "候选人；求职者；应试考生", is_modern: true },
    ],
    cognates: [
      { word: "salary", meaning: "薪水（古罗马军饷）" },
      { word: "trivial", meaning: "琐碎的（古罗马街头）" },
    ],
    collocations: [
      { phrase: "job candidate", meaning: "求职候选人" },
      { phrase: "presidential candidate", meaning: "总统候选人" },
    ],
    source_type: "curated",
  },

  trivial: {
    word: "trivial",
    phonetic: "/ˈtrɪviəl/",
    meaning: "琐碎的；微不足道的；平常的",
    tags: ["古罗马", "拉丁语", "词义漂移"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「琐碎的 trivial」字面是「三条路交汇的地方」——古罗马街口最爱聊八卦的集散地。",
    morphemes: [
      { part: "tri-", gloss: "三", origin: "拉丁语" },
      { part: "via", gloss: "道路（英语里仍用作「经由」）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin trivialis 'found everywhere, commonplace', literally 'of the crossroads', from trivium 'place where three roads meet' (tri- 'three' + via 'road'); also linked to the medieval trivium (basic three liberal arts).",
    chinese_story:
      "拉丁语 trivium 由 tri-（三）和 via（路）拼成，原意是「三条道路交汇的十字/三岔路口」。古罗马的街口人来人往，什么寻常小道消息都能听见，于是 trivialis 渐渐指「大街上随处可见的、平庸琐碎的」。巧的是，中世纪大学把最基础的三门通识课（语法、逻辑、修辞）也叫 trivium（三艺），比高阶的「四艺」简单得多，这层意思也一起把 trivial 推向了「微不足道、浅显琐碎」。",
    timeline: [
      { era: "古罗马", form: "trivium", sense: "三条道路交汇的街头路口" },
      { era: "古典拉丁语", form: "trivialis", sense: "街头巷尾随处可见的、寻常的" },
      { era: "16世纪 英语", form: "trivial", sense: "琐碎的；不重要的", is_modern: true },
    ],
    cognates: [
      { word: "salary", meaning: "薪水（古罗马生活）" },
      { word: "candidate", meaning: "候选人（古罗马政治）" },
    ],
    collocations: [
      { phrase: "trivial matter", meaning: "鸡毛蒜皮的小事" },
      { phrase: "trivial pursuit", meaning: "冷知识问答；琐碎消遣" },
    ],
    source_type: "curated",
  },

  disaster: {
    word: "disaster",
    phonetic: "/dɪˈzɑːstə(r)/",
    meaning: "灾难；灾祸；彻底失败",
    tags: ["占星术", "意大利语", "古希腊语"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「灾难 disaster」字面是「坏星星」——古人深信横祸来自不祥的星象。",
    morphemes: [
      { part: "dis-", gloss: "否定、不祥、偏离", origin: "拉丁/意大利语" },
      { part: "astro (astron)", gloss: "星星（与 astronomy 天文学、astronaut 宇航员同源）", origin: "古希腊语" },
    ],
    english_etymology:
      "From Middle French désastre, from Italian disastro 'ill-starred event', from dis- (pejorative) + astro 'star', from Latin astrum, Greek astron.",
    chinese_story:
      "文艺复兴时期的意大利人极其迷信占星术，认为人间的一切兴衰都写在天上的星辰里。星位不好、星象不祥，在意大利语里就是 dis-（坏）+ astro（星）= disastro，字面意思是「命中犯了恶星」。16 世纪末传入英语后，disaster 脱离了星象学，成为今天表示地震、海啸或项目彻底翻车的「灾难」。下次看到 astronomy（天文学）和 disaster，别忘了它们中间藏着同一颗星！",
    timeline: [
      { era: "古希腊/拉丁", form: "astron → astrum", sense: "星辰" },
      { era: "16世纪 意大利语", form: "disastro", sense: "不祥的星象；厄运" },
      { era: "16世纪末 英语", form: "disaster", sense: "大灾难；彻底失败", is_modern: true },
    ],
    cognates: [
      { word: "fortune", meaning: "命运（命运之轮）" },
      { word: "zenith", meaning: "天顶（天文学词源）" },
    ],
    collocations: [
      { phrase: "natural disaster", meaning: "自然灾害" },
      { phrase: "disaster relief", meaning: "救灾" },
      { phrase: "recipe for disaster", meaning: "酿成大祸的导火索" },
    ],
    source_type: "curated",
  },

  inspect: {
    word: "inspect",
    phonetic: "/ɪnˈspekt/",
    meaning: "检查；视察；仔细审视",
    tags: ["拉丁词根", "同源暗网", "词义漂移"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "谁能想到，严肃的「检查」inspect 与香料 spice、间谍 spy 竟同源，源头都是「看」。",
    morphemes: [
      { part: "in-", gloss: "向内、深入", origin: "拉丁语" },
      { part: "specere (spect-)", gloss: "看、凝视（与 respect、spectacle、spy、spice 同源）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin inspectus, past participle of inspicere 'to look at, examine', from in- 'into' + specere 'to look' (from PIE *spek- 'to observe', ancestor of spy, species, spice, respect, and telescope).",
    chinese_story:
      "拉丁语词根 specere（看）是英语里最庞大也最神奇的家族之一：往里细看（in- + spect）就是 inspect（检查）；回头再看一眼（re- + spect）是 respect（尊重）；暗中偷看演变成了 spy（间谍）。最出人意料的是 spice（香料）：拉丁语 species 原意是「看起来的样子 → 种类」，中世纪商人用它特指珍贵的「各类货品」，最后在法语和英语里缩成 spice，专指那些珍稀昂贵的东方香料！",
    timeline: [
      { era: "原始印欧语", form: "*spek-", sense: "观察、注视" },
      { era: "古罗马 拉丁语", form: "inspicere", sense: "往里看、仔细审视" },
      { era: "17世纪 英语", form: "inspect", sense: "检查；视察；检阅", is_modern: true },
    ],
    cognates: [
      { word: "spontaneous", meaning: "自发的（拉丁语词源）" },
      { word: "resilience", meaning: "韧性（拉丁语动词词根）" },
      { word: "companion", meaning: "同伴（拉丁语生活词根）" },
    ],
    collocations: [
      { phrase: "inspect closely", meaning: "仔细检查" },
      { phrase: "safety inspection", meaning: "安全检查" },
      { phrase: "customs inspector", meaning: "海关稽查员" },
    ],
    source_type: "curated",
  },

  companion: {
    word: "companion",
    phonetic: "/kəmˈpænjən/",
    meaning: "同伴；伴侣；指南",
    tags: ["拉丁语", "饮食文化", "温暖词源"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「同伴 companion」和「公司 company」的字面意思，竟然都是「一起分面包吃的人」。",
    morphemes: [
      { part: "com-", gloss: "共同、一起", origin: "拉丁语" },
      { part: "panis", gloss: "面包（法语 pain、西班牙语 pan 仍是它）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Old French compaignon, from Late Latin companionem 'bread-fellow, messmate', from com- 'with' + panis 'bread'; the exact same root gives company.",
    chinese_story:
      "晚期拉丁语里，com-（一起）加上 panis（面包）拼出了 companio——直译就是「同吃一块面包的人」。行军打仗的战友、围桌吃饭的家人、并肩创业的合伙人，最深的信任往往从分食一块面包开始。同一个词根也生出了 company（陪伴 / 公司）和 accompany（陪伴）。下次读到 company，不妨想起它最初的温度：一群一起分面包的人。",
    timeline: [
      { era: "晚期拉丁语", form: "com- + panis → companio", sense: "一起分面包吃的人" },
      { era: "古法语", form: "compaignon", sense: "同袍、好友、伙伴" },
      { era: "现代英语", form: "companion", sense: "同伴；伴侣；配套手册", is_modern: true },
    ],
    cognates: [
      { word: "salary", meaning: "薪水（古罗马食盐）" },
      { word: "cereal", meaning: "谷物（罗马谷神）" },
    ],
    collocations: [
      { phrase: "travel companion", meaning: "旅伴" },
      { phrase: "constant companion", meaning: "形影不离的伙伴" },
    ],
    source_type: "curated",
  },

  resilience: {
    word: "resilience",
    phonetic: "/rɪˈzɪliəns/",
    meaning: "韧性；恢复力；弹性",
    tags: ["拉丁词根", "物理学", "心理学"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「韧性 resilience」最初不是硬扛不弯，而是像弹簧一样「被打下去后猛地弹回来」。",
    morphemes: [
      { part: "re-", gloss: "向回、再次", origin: "拉丁语" },
      { part: "salire (-sil-)", gloss: "跳跃、弹跳（与 salient 显著的、somersault 翻跟头同源）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin resilientem, present participle of resilire 'to rebound, recoil', from re- 'back' + salire 'to jump, leap'; originally a physics term for elasticity before entering psychology.",
    chinese_story:
      "拉丁语动词 resilire 由 re-（回）和 salire（跳）组成，字面画面非常鲜活：「弹回去、一跃而起」。17 世纪哲学家培根最先在英语里用它形容回声反弹，19 世纪材料力学借它描述金属或橡胶受压变形后「迅速回弹复原」的能力。直到 20 世纪，心理学把这股物理弹力借来形容人类在逆境与创伤后的心理韧性——真正的 resilience 不是绝不弯折，而是压弯之后还能弹回原状。",
    timeline: [
      { era: "古罗马 拉丁语", form: "resilire", sense: "向后跳回、弹起" },
      { era: "19世纪 物理学", form: "resilience", sense: "材料受外力后的回弹性能" },
      { era: "20世纪至今", form: "resilience", sense: "心理韧性；系统抗压恢复力", is_modern: true },
    ],
    cognates: [
      { word: "inspect", meaning: "检查（拉丁动词词根）" },
      { word: "spontaneous", meaning: "自发的（拉丁形容词）" },
    ],
    collocations: [
      { phrase: "emotional resilience", meaning: "情绪韧性" },
      { phrase: "build resilience", meaning: "培养抗逆力" },
    ],
    source_type: "curated",
  },

  spontaneous: {
    word: "spontaneous",
    phonetic: "/spɒnˈteɪniəs/",
    meaning: "自发的；自然的；脱口而出的",
    tags: ["拉丁语", "词根拆解", "高频词"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「自发的 spontaneous」骨子里藏着拉丁语「出自本人意愿（sua sponte）」的自由劲儿。",
    morphemes: [
      { part: "sponte", gloss: "出于自愿、主动地", origin: "拉丁语" },
      { part: "-aneous", gloss: "形容词后缀「具有……性质的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Late Latin spontaneus 'of one's own free will, voluntary', from Latin (sua) sponte 'of one's own accord', ultimately linked to PIE *spen- 'to draw, spin'.",
    chinese_story:
      "拉丁语短语 sua sponte 至今还常出现在英美法庭判决书里，意思是「无需任何人催促、完全出于自身主动意愿」。17 世纪中期，英语从晚期拉丁语 spontaneus 吸收了 spontaneous，形容发自内心、未经排练、自然流露的掌声、微笑或即兴决定，也用来描述化学里的「自燃（spontaneous combustion）」。",
    timeline: [
      { era: "古典拉丁语", form: "sua sponte", sense: "完全出于个人自愿" },
      { era: "1650s 英语", form: "spontaneous", sense: "自发产生的、不由外力强迫的" },
      { era: "现代", form: "spontaneous", sense: "自发的；率真即兴的", is_modern: true },
    ],
    cognates: [
      { word: "resilience", meaning: "韧性（拉丁语词源）" },
      { word: "inspect", meaning: "检查（拉丁语词源）" },
    ],
    collocations: [
      { phrase: "spontaneous applause", meaning: "自发响起的掌声" },
      { phrase: "spontaneous combustion", meaning: "自燃" },
    ],
    source_type: "curated",
  },

  peculiar: {
    word: "peculiar",
    phonetic: "/pɪˈkjuːliə(r)/",
    meaning: "奇特的；古怪的；特有的",
    tags: ["拉丁语", "游牧时代", "词义漂移"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「古怪的 peculiar」最初一点也不怪，它在古罗马意思是「你的私家牛羊」。",
    morphemes: [
      { part: "pecu", gloss: "牲畜、牛羊（古代的财富单位）", origin: "拉丁语" },
      { part: "peculium", gloss: "个人私有财产（尤其指私产牛羊）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin peculiaris 'of one's own, private, special', from peculium 'private property', from pecu 'cattle, flock' — because livestock was the primary measure of wealth in early Rome.",
    chinese_story:
      "在货币尚未普及的古罗马，一个人富不富有，全看家里养了多少头牛羊——拉丁语 pecu 就是「牲畜」，由此派生出 peculium（私产）和 pecuniary（金钱的）。peculiaris 原本只是中性词「属于某人私有的、独特的」（所以今天英语仍有 be peculiar to「为……所特有」）。可一个人如果太「独特」、太「只属于自己」，在旁人眼里就慢慢显得「怪异」了——于是 17 世纪以后，peculiar 漂移成了「奇特古怪的」。",
    timeline: [
      { era: "古罗马", form: "pecu → peculium", sense: "牛羊牲畜 → 个人私有财产" },
      { era: "15世纪 英语", form: "peculiar", sense: "专属于某人/某地的、特有的" },
      { era: "17世纪至今", form: "peculiar", sense: "奇特的；古怪的；特有的", is_modern: true },
    ],
    cognates: [
      { word: "salary", meaning: "薪水（古罗马实物经济）" },
      { word: "companion", meaning: "同伴（一起分面包）" },
    ],
    collocations: [
      { phrase: "be peculiar to", meaning: "为……所特有" },
      { phrase: "a peculiar smell", meaning: "一股奇特的气味" },
    ],
    source_type: "curated",
  },

  quarantine: {
    word: "quarantine",
    phonetic: "/ˈkwɒrəntiːn/",
    meaning: "隔离检疫；隔离期",
    tags: ["意大利语", "历史", "数字词源"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "「隔离 quarantine」的字面意思就是一个数字：「四十天」。",
    morphemes: [
      { part: "quaranta", gloss: "数字四十（来自拉丁语 quadraginta）", origin: "威尼斯意大利语" },
      { part: "-ina", gloss: "表示「大约……的时段」", origin: "意大利语" },
    ],
    english_etymology:
      "From Venetian Italian quarantena 'forty days', the period ships arriving in Venice from plague-stricken ports had to lie at anchor before passengers or cargo could come ashore (14th–15th century).",
    chinese_story:
      "14 世纪黑死病席卷欧洲，作为地中海贸易枢纽的威尼斯为了阻止瘟疫随商船登岸，颁布了一项铁律：凡是从疫区驶来的船只，必须在港外锚地整整停泊四十天，确认船上无人发病才能靠岸卸货。威尼斯方言里，「四十天」叫 quarantena（来自拉丁语「四十」）。后来这个充满海风与焦虑的四十天期限，成了全世界通用的医学隔离词 quarantine。",
    timeline: [
      { era: "古罗马 拉丁语", form: "quadraginta", sense: "数字四十" },
      { era: "14–15世纪 威尼斯", form: "quarantena", sense: "商船在港外必须停泊的「四十天」" },
      { era: "17世纪至今 英语", form: "quarantine", sense: "检疫隔离；隔离期", is_modern: true },
    ],
    cognates: [
      { word: "boycott", meaning: "抵制（历史事件词）" },
      { word: "sabotage", meaning: "蓄意破坏（历史词源）" },
    ],
    collocations: [
      { phrase: "in quarantine", meaning: "处于隔离中" },
      { phrase: "quarantine period", meaning: "隔离期" },
    ],
    source_type: "curated",
  },

  mentor: {
    word: "mentor",
    phonetic: "/ˈmentɔː(r)/",
    meaning: "导师；良师益友",
    tags: ["人名", "希腊神话", "文学"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "「导师 mentor」原本是荷马史诗《奥德赛》里一位忠厚老友的名字。",
    morphemes: [
      { part: "Mentōr (Μέντωρ)", gloss: "奥德修斯托孤的老友门托耳", origin: "古希腊语" },
      { part: "men-", gloss: "思考、心智（与 mental、mind 同源）", origin: "原始印欧语" },
    ],
    english_etymology:
      "From Greek Mentōr, the loyal elder friend to whom Odysseus entrusted the education of his son Telemachus in Homer's Odyssey (often impersonated by Athena, goddess of wisdom); popularized as a common noun via Fénelon's 1699 novel Télémaque.",
    chinese_story:
      "特洛伊战争爆发前，英雄奥德修斯远征离家，把年幼的儿子忒勒马科斯托付给忠诚睿智的老友门托耳（Mentor）照料教导；故事里智慧女神雅典娜也多次化身为门托耳的模样指点少年成长。1699 年法国畅销小说《忒勒马科斯历险记》把「门托耳式智者」推向全欧，1750 年后英语里直接把人名小写，mentor 就成了「人生导师、良师益友」。",
    timeline: [
      { era: "古希腊 《奥德赛》", form: "Mentōr", sense: "受托教导王子的睿智老友" },
      { era: "1699 法国文学", form: "Mentor", sense: "智慧引路人的象征" },
      { era: "1750s至今 英语", form: "mentor", sense: "导师；职场/人生引路人", is_modern: true },
    ],
    cognates: [
      { word: "siren", meaning: "警报器（同出《奥德赛》）" },
      { word: "boycott", meaning: "抵制（人名演化的词）" },
    ],
    collocations: [
      { phrase: "career mentor", meaning: "职业导师" },
      { phrase: "mentorship program", meaning: "导师辅导计划" },
    ],
    source_type: "curated",
  },

  boycott: {
    word: "boycott",
    phonetic: "/ˈbɔɪkɒt/",
    meaning: "联合抵制；拒绝参与",
    tags: ["人名", "爱尔兰历史", "社会运动"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "因为一个人太刻薄被全镇人集体冷暴力，他的姓氏在短短几周内变成了英语动词「抵制」。",
    morphemes: [
      { part: "Boycott", gloss: "1880年爱尔兰庄园管家查尔斯·博伊科特", origin: "英语姓氏" },
    ],
    english_etymology:
      "Named after Captain Charles C. Boycott (1832–1897), an English land agent in County Mayo, Ireland, who in 1880 was systematically ostracized by local tenants and merchants after refusing to lower rents.",
    chinese_story:
      "1880 年爱尔兰闹饥荒，英国退役上尉查尔斯·博伊科特（Charles Boycott）替大地主收租，不仅拒绝减租，还强行驱逐佃户。当地农民听从倡议，没有动用暴力，而是对他展开彻底的「社会孤立」：没人替他收庄稼、邮差不送信、商店不卖东西、连洗衣妇都辞工。事件登上《泰晤士报》轰动全英，不到几个月，他的姓氏 Boycott 就成了全世界通用的「联合抵制」一词！",
    timeline: [
      { era: "1880年9月 爱尔兰", form: "Captain Boycott", sense: "遭全镇居民联合孤立的庄园管家" },
      { era: "1880年11月 伦敦报界", form: "to boycott", sense: "迅速流行的新动词「联合抵制」" },
      { era: "现代", form: "boycott", sense: "抵制（商品、活动、会议等）", is_modern: true },
    ],
    cognates: [
      { word: "mentor", meaning: "导师（人名演化）" },
      { word: "algorithm", meaning: "算法（学者人名演化）" },
    ],
    collocations: [
      { phrase: "consumer boycott", meaning: "消费者抵制" },
      { phrase: "call for a boycott", meaning: "呼吁联合抵制" },
    ],
    source_type: "curated",
  },

  sabotage: {
    word: "sabotage",
    phonetic: "/ˈsæbətɑːʒ/",
    meaning: "蓄意破坏；暗中阻挠",
    tags: ["法语", "工业革命", "词义漂移"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "「蓄意破坏 sabotage」来自法语的「木底鞋 sabot」——像穿着笨重木鞋故意磨洋工一样。",
    morphemes: [
      { part: "sabot", gloss: "法国农民和工人穿的笨重木鞋", origin: "法语" },
      { part: "-age", gloss: "表示「行为、状态」的名词后缀", origin: "法语" },
    ],
    english_etymology:
      "From French sabotage, from saboter 'to walk noisily in wooden shoes, bungle, deliberately damage', from sabot 'wooden clog'. (The famous tale of workers throwing clogs into gears is likely later folklore, though it vividly cemented the meaning.)",
    chinese_story:
      "法语里，sabot 是法国劳工穿的笨重木鞋。动词 saboter 最初形容「穿木鞋咣当乱踩、干活粗手粗脚、故意敷衍磨洋工」。19 世纪末工业劳资冲突爆发时，工会借用 sabotage 指代怠工或蓄意弄坏机器。至于流传很广的「工人把木鞋扔进纺织机齿轮里卡死机器」的故事，语言学家考证多半是后人附会的戏剧化传说——但这幅画面实在太有冲击力，反而让所有人一秒记住了 sabotage。",
    timeline: [
      { era: "中世纪 法语", form: "sabot", sense: "笨重的木底鞋" },
      { era: "19世纪 法语", form: "saboter → sabotage", sense: "故意敷衍怠工；蓄意破坏生产" },
      { era: "1910 英语", form: "sabotage", sense: "蓄意破坏；暗中拆台", is_modern: true },
    ],
    cognates: [
      { word: "quarantine", meaning: "隔离（欧洲历史词）" },
      { word: "boycott", meaning: "抵制（劳工与社会史）" },
    ],
    collocations: [
      { phrase: "self-sabotage", meaning: "自我破坏；自己绊倒自己" },
      { phrase: "act of sabotage", meaning: "蓄意破坏行为" },
    ],
    source_type: "curated",
  },

  serendipity: {
    word: "serendipity",
    phonetic: "/ˌserənˈdɪpəti/",
    meaning: "意外发现珍奇事物的运气；机缘巧合",
    tags: ["文学造词", "斯里兰卡", "浪漫词源"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "英语里最浪漫的词之一，源自 18 世纪一位英国作家看完《锡兰三王子》童话后灵机一动的造词。",
    morphemes: [
      { part: "Serendip", gloss: "波斯语对斯里兰卡（锡兰）的古称", origin: "波斯/阿拉伯语" },
      { part: "-ity", gloss: "表示「特质、能力」的名词后缀", origin: "英语后缀" },
    ],
    english_etymology:
      "Coined in 1754 by English author Horace Walpole in a letter to Horace Mann, inspired by the Persian fairy tale 'The Three Princes of Serendip' (old name for Sri Lanka), whose heroes were always making fortunate discoveries by accident and sagacity.",
    chinese_story:
      "1754 年 1 月，英国作家霍勒斯·沃波尔在给好友的信里兴奋地造了一个新词 serendipity。灵感来自一则波斯童话《锡兰三王子》（Serendip 是古波斯人对斯里兰卡的称呼）：三位王子游历四方，总能凭借敏锐的观察力和一点好运，意外发现他们原本没在找的宝贵之物。就像青霉素的发现、或是转角遇见挚友，serendipity 形容的正是那种「无心插柳却撞见美好」的机缘巧合。",
    timeline: [
      { era: "古代波斯语", form: "Serendip", sense: "斯里兰卡（锡兰）的古称" },
      { era: "1754 英国书信", form: "serendipity", sense: "沃波尔受童话启发首创的新词" },
      { era: "现代", form: "serendipity", sense: "意外惊喜的机缘巧合", is_modern: true },
    ],
    cognates: [
      { word: "mentor", meaning: "导师（文学作品造词）" },
      { word: "fortune", meaning: "命运与幸运" },
    ],
    collocations: [
      { phrase: "pure serendipity", meaning: "纯粹的机缘巧合" },
      { phrase: "serendipitous discovery", meaning: "意外的惊喜发现" },
    ],
    source_type: "curated",
  },
};

export const CURATED_ETYMOLOGIES: Record<string, EtymologyEntry> = {
  ...CORE_CURATED_ETYMOLOGIES,
  ...CLASSIC_LINEAGE_EXPANSION,
  ...WORLD_LINEAGE_PACK,
  ...MODERN_LINEAGE_PACK,
};

export const CURATED_WORD_LIST: EtymologyEntry[] = Object.values(CURATED_ETYMOLOGIES);

export function getCuratedEtymology(word: string): EtymologyEntry | null {
  const key = (word || "").trim().toLowerCase();
  return CURATED_ETYMOLOGIES[key] || null;
}

export function getDailyEtymologyWord(now: Date = new Date()): {
  dateLabel: string;
  entry: EtymologyEntry;
} {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dayNumber = Math.floor(Date.UTC(y, now.getMonth(), now.getDate()) / 86400_000);
  const idx = Math.abs(dayNumber) % CURATED_WORD_LIST.length;
  return {
    dateLabel: `${y}-${m}-${d}`,
    entry: CURATED_WORD_LIST[idx],
  };
}
