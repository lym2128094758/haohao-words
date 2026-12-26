// Comprehensive Multi-Exam English Study Guides & Knowledge Base
// Covers: Scientific Memory, CET-4/6, Kaoyan, IELTS, TOEFL/GRE/Economist, Grammar & Spelling Pitfalls,
// plus 20 Complex Sentence Breakdown Templates & 32 Drillable High-Scoring Writing Frames.

import { EXTRA_STUDY_GUIDES } from "./study-guides-extra";

export interface GuideTable {
  headers: string[];
  rows: string[][];
}

export interface GuideActionLink {
  label: string;
  href: string;
  badge?: string;
}

export interface GuideSection {
  id: string;
  heading: string;
  summary: string;
  bullets: string[];
  tip?: string;
  table?: GuideTable;
  speakExamples?: { word: string; note: string }[];
  actions?: GuideActionLink[];
}

export interface GuideChapter {
  id: string;
  title: string;
  shortTitle: string;
  badge: string;
  accent: "blue" | "violet" | "amber" | "emerald" | "rose" | "slate";
  intro: string;
  readMinutes: number;
  sections: GuideSection[];
}

const BASE_STUDY_GUIDES: GuideChapter[] = [
  {
    id: "memory-science",
    title: "科学背词与记忆方法（全阶段通用）",
    shortTitle: "科学背词法",
    badge: "底层心法",
    accent: "blue",
    intro:
      "背了就忘不是记性差，而是大脑在用低效的「孤立死记」对抗遗忘曲线。掌握词源逻辑、FSRS 间隔复习与四步精听闭环，可以把记忆留存率提升 2–3 倍。",
    readMinutes: 5,
    sections: [
      {
        id: "etymology-method",
        heading: "1. 词源 + 词根词缀：从记 1 个词到串记 1 串词",
        summary:
          "英语 70% 以上的中高阶学术词来自拉丁语、希腊语和古法语词根。理解一个词最初的画面故事，比机械抄写 20 遍牢固得多。",
        bullets: [
          "先抓「核心意象」再记衍生义：比如 salary 来自拉丁语 salarium（古罗马士兵买盐的津贴），记住「盐=薪水」，就不会和 celery（芹菜）搞混。",
          "用前缀判断方向与正负：pre-（提前）、re-（再次/向后）、sub-（在下方）、counter-/anti-（反对）、mit-/mis-（送出）。",
          "把同根家族放在一起对比：看到 spect（看），一次串记 inspect（向里看=检查）、perspective（穿透看=视角）、retrospect（回头看=回顾）、conspicuous（一眼看见=显眼的）。",
        ],
        speakExamples: [
          { word: "alcohol", note: "阿拉伯语 al-kuhl（最初指描眉锑粉，后引申为提纯精华→酒精）" },
          { word: "salary", note: "拉丁语 salarium（古罗马军饷买盐钱→固定薪水）" },
          { word: "bankrupt", note: "意大利语 banca rotta（砸断钱庄长凳→破产）" },
          { word: "resilience", note: "re-（回）+ salire（跳）→ 受压后弹回的韧性" },
        ],
        tip: "每天花 2 分钟在词源博物馆看 1 个典故，再顺手点开「同根词家族」，30 天就能把高频拉丁词根摸透。",
        actions: [
          { label: "去词源博物馆看今日典故", href: "/etymology", badge: "0 API" },
          { label: "去 AI 情景剧场串记", href: "/ai-memory", badge: "7 大题材" },
        ],
      },
      {
        id: "fsrs-ebbinghaus",
        heading: "2. FSRS 间隔重复与「60 天防复习雪球」铁律",
        summary:
          "真正决定背词成败的不是一天新学多少，而是复习量有没有把你压垮。",
        bullets: [
          "为什么不建议把一本词书的新学周期拉长到 3–6 个月？因为新学战线拉得越长，旧词持续回流叠加，中后期每天复习量会滚成 3–4 倍雪球。",
          "黄金节奏：单本核心词书尽量在 35–60 天内完成首轮新学，之后转入高频冲刺复刷；每日总背词时间控制在 30–90 分钟最可持续。",
          "FSRS（自由间隔重复调度器）比固定 1/2/4/7 天艾宾浩斯更聪明：它会根据你每次点击「忘记 / 困难 / 良好 / 简单」的真实表现，动态计算每个词专属的稳定性（Stability）与遗忘阈值。",
        ],
        table: {
          headers: ["每日新学词数", "稳态每日复习约", "预计每日耗时", "负荷评估"],
          rows: [
            ["30 词 / 天", "约 70 词", "30–40 分钟", "轻松可持续（上班族/日常推荐）"],
            ["60 词 / 天", "约 140 词", "60–75 分钟", "标准备考节奏（四六级/考研主力）"],
            ["100 词 / 天", "约 240 词", "100–120 分钟", "考前冲刺节奏（需留整块时间）"],
            ["180+ 词 / 天", "约 430+ 词", "超过 3 小时", "高负荷预警（易中途弃坑，慎选）"],
          ],
        },
        actions: [
          { label: "测词汇量并生成防过载排期", href: "/vocab-test", badge: "双轨测算" },
          { label: "开启 FSRS 智能闪卡", href: "/flashcards", badge: "科学间隔" },
        ],
      },
      {
        id: "dictation-loop",
        heading: "3. 听写与精听的 4 步高留存闭环",
        summary:
          "「看得懂、听不出、拼不对」是哑巴英语的三大通病。用听写 + 语义挖空 + 标记归因把视觉词转化为听觉反射词。",
        bullets: [
          "第 1 步（过音形）：用「听写模式」按章节（每章 30 词）刷完，拼错的词会自动进入错词本。",
          "第 2 步（入语境）：切到「句子听默写 → 语义挖空听写」，只挖空核心答案词与转折/限定词，逼迫大脑在语流中抓关键词。",
          "第 3 步（找真因）：切到「标记式精听」，听完按 1 听懂 / 2 模糊 / 3 茫然，并勾选真实失分原因（词汇量不足 / 语法复杂 / 语速过快）。",
          "第 4 步（碎片磨耳朵）：睡前或通勤打开「随身听模式」自动连播当天错词，巩固声音记忆。",
        ],
        actions: [
          { label: "去练 9.1 万双语句精听/挖空", href: "/practice?mode=sentence", badge: "4 种模式" },
          { label: "去错词本复刷断点草稿", href: "/study-tools/wrong-words" },
        ],
      },
    ],
  },
  {
    id: "cet-guide",
    title: "四六级（CET-4 / CET-6）高分攻略",
    shortTitle: "四六级攻略",
    badge: "大学必过",
    accent: "emerald",
    intro:
      "四六级本质上是「高频词熟练度 + 听读定位速度 + 写作替换表达」的综合比拼。只要避开低效题海，45 天完全可以稳过甚至冲 550+。",
    readMinutes: 5,
    sections: [
      {
        id: "cet-listening",
        heading: "1. 四六级听力 3 大出题信号与「视听一致」原则",
        summary:
          "四级重「视听一致（听到什么选什么）」，六级重「同义替换（换个词说同一件事）」。",
        bullets: [
          "开头前 3 句与结尾最后 2 句：90% 的主旨题答案直接藏在首尾。",
          "强转折信号后必出答案：听到 but / however / yet / actually / in fact / instead / unfortunately 时立刻竖起耳朵。",
          "因果与强调信号：because / due to / result in / the key is / most importantly / what surprised us 后面紧跟核心考点。",
          "放音前 30 秒只扫选项中的「名词+动词差异项」，不要把相同主语从头读到尾浪费时间。",
        ],
        actions: [
          { label: "刷 CET-4 核心词库（5,164 词）", href: "/vocabulary/cet4-core" },
          { label: "刷 CET-6 核心词库（7,177 词）", href: "/vocabulary/cet6-core" },
        ],
      },
      {
        id: "cet-writing-upgrade",
        heading: "2. 写作与翻译高频「平庸词 → 高分词」升级对照表",
        summary:
          "四六级作文改卷每篇仅 30 秒，把最常见的 10 个初中基础词替换成精准学术词，立刻拉高印象分档位。",
        bullets: [
          "切忌堆砌生僻 GRE 怪词，优先使用考官一眼认得、搭配自然的地道六级/考研高频词。",
          "每段开头用清晰逻辑连接（To begin with / Equally important / Admittedly / Consequently）让结构一目了然。",
        ],
        table: {
          headers: ["常见平庸表达", "高分精准升级", "考场高频搭配"],
          rows: [
            ["very important", "vital / indispensable / pivotal", "play an indispensable role in..."],
            ["think / believe", "contend / maintain / argue", "Critics contend that..."],
            ["a lot of / many", "a proliferation of / numerous", "a proliferation of digital tools"],
            ["solve the problem", "tackle / address / mitigate", "mitigate the adverse impact"],
            ["make ... better", "enhance / elevate / foster", "foster mutual understanding"],
            ["bad / harmful", "detrimental / adverse / hazardous", "pose a detrimental effect on..."],
            ["more and more", "an increasing number of / ubiquitous", "have become ubiquitous in daily life"],
            ["use", "utilize / harness / adopt", "harness artificial intelligence responsibly"],
          ],
        },
        actions: [
          { label: "默写 30 句四六级/考研写作金句", href: "/practice?mode=sentence", badge: "直接套用" },
          { label: "刷 72 组同义替换词对", href: "/synonym-match" },
        ],
      },
    ],
  },
  {
    id: "kaoyan-guide",
    title: "考研英语（一 / 二）硬核备考文档",
    shortTitle: "考研英语",
    badge: "熟词僻义",
    accent: "amber",
    intro:
      "考研英语最大的坑不是不认识长词，而是「每个词都面熟，连起来却完全读不懂」——核心元凶就是高频熟词僻义与多重嵌套长难句。",
    readMinutes: 6,
    sections: [
      {
        id: "kaoyan-polysemy",
        heading: "1. 考研必考「熟词僻义」急救速查表",
        summary:
          "下面这些词在考研真题阅读和完形中反复以冷门词义作为解题题眼，建议直接背熟：",
        bullets: [
          "遇到熟悉单词但翻译不通时，立刻警惕词性转换（如名词当动词用：harbor / champion / shoulder / weather / desert）。",
          "把下面 12 个高频熟词僻义配合例句过一遍，阅读理解正确率立竿见影提升。",
        ],
        table: {
          headers: ["单词", "常见意思", "考研真题高频僻义", "真题风格例句"],
          rows: [
            ["address", "地址", "v. 处理；解决；发表演说", "address the underlying causes"],
            ["harbor", "港口", "v. 心怀（怨恨/疑虑）；庇护", "harbor doubts about the policy"],
            ["novel", "小说", "adj. 新颖的；新奇的", "a novel approach to data privacy"],
            ["observe", "观察", "v. 遵守（法律）；评论说", "observe strict safety regulations"],
            ["discipline", "纪律", "n. 学科；自制力", "across academic disciplines"],
            ["economy", "经济", "n. 节约；精简", "practice economy in public spending"],
            ["subject", "主题/科目", "adj. 易受…影响的；v. 使遭受", "be subject to sudden shocks"],
            ["weather", "天气", "v. 经受住；平安度过（危机）", "weather the financial downturn"],
            ["champion", "冠军", "v. 拥护；大力提倡", "champion educational equality"],
            ["compromise", "妥协", "v. 损害；危及（安全/信誉）", "compromise user privacy"],
            ["currency", "货币", "n. 流行；通用程度", "gain wide currency among scholars"],
            ["reserve", "预订", "n. 保留；谨慎；保护区", "accept the findings with reserve"],
          ],
        },
        speakExamples: [
          { word: "compromise", note: "考研极高频：除「妥协」外，常考「危及/损害」" },
          { word: "harbor", note: "作动词常考「心怀（疑虑/希望）」" },
          { word: "weather", note: "作动词常考「经受住（风暴/危机）」" },
        ],
        actions: [
          { label: "刷考研红宝书全库（6,833 词）", href: "/vocabulary/kaoyan-core" },
          { label: "去外刊提词练考研学术段", href: "/reader" },
        ],
      },
      {
        id: "kaoyan-reading-traps",
        heading: "2. 考研阅读 5 大干扰项识别规律",
        summary:
          "考研阅读四个选项里往往只有 1 个是原文的精准同义改写，其余 3 个几乎都落在以下 5 种经典陷阱里：",
        bullets: [
          "绝对化陷阱：原文说 may / tend to / some / partly，选项偷偷换成 always / never / all / solely / completely。",
          "偷换主语/因果倒置：原文是 A 导致 B，选项写成 B 导致 A，或者把「批评者的观点」安到「作者本人」头上。",
          "过度推断（无中生有）：选项听起来很有道理、符合日常常识，但原文根本没提。",
          "以偏概全：把文章某一段里的局部例子当成全文主旨。",
          "正话反说 / 忽略转折：抓着 however / yet / nevertheless 之前的让步内容当结论。",
        ],
        tip: "做完真题阅读后，把文章直接粘贴到本站「外刊提生词（/reader）」，一键筛出文中所有六级/考研难词并导出 A4 默写纸，真正做到「精读一篇顶泛读十篇」。",
      },
    ],
  },
  {
    id: "ielts-guide",
    title: "雅思（IELTS）四科全能实战手册",
    shortTitle: "雅思全科手册",
    badge: "听读写作口语",
    accent: "violet",
    intro:
      "雅思是一门极度讲「考试规则与同义替换」的能力测试。掌握 Part 1–4 预判铁律、阅读定位逻辑、写作四维评分与口语延展结构，可以少走半年弯路。",
    readMinutes: 7,
    sections: [
      {
        id: "ielts-listening-rules",
        heading: "1. 雅思听力：数字拼写铁律 + 答案词预判 6 大语法锁死规则",
        summary:
          "听录音前读题的 30 秒，决定了你能不能在高速语流中精准「抓到答案」。",
        bullets: [
          "铁律 1（冠词锁单复数）：空位前有 a / an → 100% 是单数可数名词；无冠词 → 优先锁复数名词或不可数名词。",
          "铁律 2（主谓一致锁单复）：空位作主语，后面动词带 -s（如 prevents / requires）→ 空位必为单数或不可数，绝不能填复数！",
          "铁律 3（less vs fewer）：看到 far less ___ → 语法严格锁定不可数名词（damage / breakage / cost）；看到 fewer ___ → 必为复数可数名词。",
          "铁律 4（much + 比较级）：看到 make sth. much ___ → 锁定形容词比较级（quieter / faster / cheaper）。",
          "铁律 5（数字/序数/单位）：看清题目字数限制（ONE WORD AND/OR A NUMBER）；序数词 1st / first 绝不能写成 1；英美拼写（colour/color, centre/center）均给分，但要保持准确拼写。",
          "铁律 6（听后 5 维复盘）：每错一题先归因——是「同义替换没听出」「转折否定没跟上」「定位丢了」「单词不会拼」还是「单复数漏 s」？",
        ],
        actions: [
          { label: "去练雅思答案词预判（26 题）", href: "/answer-prediction", badge: "Part 1–4" },
          { label: "去练雅思数字/单位专项（60 题）", href: "/practice?source=ielts_num", badge: "Section 1" },
          { label: "进入雅思一站式备考中心", href: "/ielts", badge: "算分+写+口" },
        ],
      },
      {
        id: "ielts-reading-writing-speaking",
        heading: "2. 雅思阅读、写作与口语提分核心公式",
        summary:
          "听力阅读靠定位与同义替换冲 7.5+，写作口语靠清晰结构与地道词伙稳 6.5–7.0。",
        bullets: [
          "阅读三大黄金法则：按题型先做「细节定位题（填空/判断）」再做「段落大意/配对题」；判断题严格区分 FALSE（原文明确矛盾）与 NOT GIVEN（原文未比较或未提及）。",
          "写作四维评分（各占 25%）：TR/TA（切题与论证充分）、CC（段落衔接与逻辑连贯）、LR（精准词伙与同义替换，不强求生僻词）、GRA（长短句交替与低语法错误率）。机考建议盲打速度达到 35+ WPM，留出 5 分钟检查拼写与三单。",
          "口语 Part 1–3 延展公式（P-R-E-C）：Point（直接亮观点）→ Reason（解释 1–2 个原因）→ Example（举一个具体生活细节）→ Contrast（可选：对比过去/他人）。Part 2 1 分钟准备卡片只写 6–8 个关键词，不要写整句！",
        ],
        actions: [
          { label: "打开雅思写作+口语模拟器", href: "/ielts", badge: "倒计时+录音" },
          { label: "测机考打字 WPM（目标 35+）", href: "/typing-game" },
          { label: "刷 72 组雅思高频同义替换", href: "/synonym-match" },
        ],
      },
    ],
  },
  {
    id: "toefl-gre-reader",
    title: "托福 / GRE / 外刊精读进阶指南",
    shortTitle: "托福/GRE/外刊",
    badge: "高阶学术",
    accent: "rose",
    intro:
      "迈过 6,000 词汇门槛后，提升瓶颈会从「认词」转向「学术背景知识 + 抽象逻辑句理解」。用外刊精读与高阶长难句拆解打通天花板。",
    readMinutes: 5,
    sections: [
      {
        id: "economist-3pass",
        heading: "1. 《经济学人》与学术论文「三遍精读法」",
        summary:
          "不要逐词查字典打断阅读流！按三遍节奏读外刊，效率和成就感最高：",
        bullets: [
          "第一遍（限时通读 5 分钟）：完全不查词，只抓每段首尾句和转折词，用一句话总结文章立场。",
          "第二遍（提词精析）：把原文粘贴到本站「外刊文章提词（/reader）」，自动按 COCA 词频滤出真正的高阶生词，点击高亮词听发音、看词源，一键收进自建词库。",
          "第三遍（输出固化）：挑出文中 2–3 个最精妙的句子，练一遍整句默写或导出 A4 默写纸，真正把外刊好词变成自己的主动写作词汇。",
        ],
        actions: [
          { label: "去外刊提生词（内置 6 篇样文）", href: "/reader", badge: "一键高亮" },
          { label: "刷托福/GRE 学术长难句（24 句）", href: "/practice?mode=sentence" },
        ],
      },
      {
        id: "gre-logic",
        heading: "2. GRE / 托福学术高频逻辑信号速查",
        summary:
          "高阶考试的填空与阅读题，本质上是「逻辑取同」与「逻辑取反」的精确推理。",
        bullets: [
          "取同信号（前后态度/含义一致）：colon（冒号解释）、similarly / likewise / corroborate / mirror / reinforce / consistent with。",
          "取反信号（前后态度/含义相反）：albeit / notwithstanding / paradoxically / far from / rather than / belie / undermine / ironic。",
          "时间对比取反（最隐蔽）：once / formerly / previously / initially ... now / recently / eventually（过去如何，如今相反）。",
        ],
        actions: [
          { label: "刷托福学术全库（11,382 词）", href: "/vocabulary/toefl-academic" },
          { label: "刷 GRE 核心全库（9,783 词）", href: "/vocabulary/gre-core" },
        ],
      },
    ],
  },
  {
    id: "spelling-phonetics",
    title: "英美拼写、易混词与听力连读避坑速查",
    shortTitle: "拼写与语音避坑",
    badge: "考场避坑",
    accent: "slate",
    intro:
      "很多时候明明想对了词，却因为少写一个字母、混淆形近词或没听懂弱读连读丢了冤枉分。把这些高频规律存进工具箱随时查阅。",
    readMinutes: 5,
    sections: [
      {
        id: "uk-us-spelling",
        heading: "1. 英式 vs 美式拼写 5 大系统规律",
        summary:
          "雅思/四六级/托福均同时认可英式和美式拼写（只需同一篇作文内尽量统一风格即可）：",
        bullets: [
          "记住下面 5 组规则，遇到同类派生词能成批判断正确拼写，不再靠死记硬背。",
        ],
        table: {
          headers: ["规律类别", "英式拼写（UK）", "美式拼写（US）", "高频考词示例"],
          rows: [
            ["-our vs -or", "colour / favour / neighbour", "color / favor / neighbor", "behaviour / behavior"],
            ["-re vs -er", "centre / theatre / metre / litre", "center / theater / meter / liter", "kilometre / kilometer"],
            ["-ise vs -ize", "organise / recognise / analyse", "organize / recognize / analyze", "prioritise / prioritize"],
            ["-logue vs -log", "catalogue / dialogue", "catalog / dialog", "analogue / analog"],
            ["双写 l 规则", "travelling / cancelled / modelling", "traveling / canceled / modeling", "labelled / labeled"],
          ],
        },
      },
      {
        id: "confusable-words",
        heading: "2. 10 组最高频「形近易混词」考场避坑表",
        summary:
          "写作与听力填空最容易写错的形近词对照，点击右侧喇叭可直接听辨发音差异：",
        bullets: [
          "建议重点区分发音几乎相同但词义完全不同的同音异形词（如 principal/principle, stationary/stationery, complement/compliment）。",
        ],
        table: {
          headers: ["词 A", "词 A 释义", "词 B", "词 B 释义"],
          rows: [
            ["adapt", "适应；改编", "adopt", "采纳；收养"],
            ["affect", "v. 影响", "effect", "n. 效果；影响"],
            ["complement", "补充；使完善", "compliment", "赞美；夸奖"],
            ["desert", "沙漠；v. 抛弃", "dessert", "甜点（双 s 更甜）"],
            ["principal", "校长；主要的", "principle", "原则；原理"],
            ["stationary", "静止不动的", "stationery", "文具（e=envelope 信封）"],
            ["economic", "经济的（宏观）", "economical", "省钱的；节俭的"],
            ["historic", "历史上著名的", "historical", "历史上的；史学的"],
            ["eminent", "杰出的；显赫的", "imminent", "迫在眉睫的"],
            ["ensure", "确保；保证", "insure", "为…投保"],
          ],
        },
        speakExamples: [
          { word: "desert", note: "重音在前 /ˈdezət/ 沙漠；作动词重音在后 /dɪˈzɜːt/ 抛弃" },
          { word: "dessert", note: "重音在后 /dɪˈzɜːt/ 甜点（注意两个 s）" },
          { word: "complement", note: "补充、相辅相成（含 complete 词根）" },
          { word: "compliment", note: "赞美、夸奖（记忆：I like compliments）" },
        ],
      },
      {
        id: "connected-speech",
        heading: "3. 为什么单词认识却听不出？3 大真实语音现象",
        summary:
          "自然语速下母语者不会一字一顿地朗读，掌握这 3 条规律，听力清晰度瞬间翻倍：",
        bullets: [
          "辅元连读（Linking）：前词辅音结尾 + 后词元音开头会连成一个音，如 an_apple、pick_it_up、not_at_all、for_a_while。",
          "失去爆破（Elision）：/p, b, t, d, k, g/ 紧跟另一个辅音时只做口型不爆破，如 next_day、good_morning、most_people、can't_believe。",
          "功能词弱读（Weak Forms）：to→/tə/、for→/fə/、of→/əv/、and→/ən/、can→/kən/；真实听力中大脑应优先捕捉重读的实词（名词、动词、形容词、数字、否定词）。",
        ],
        actions: [
          { label: "去练整句精听感受真实语流", href: "/practice?mode=sentence" },
          { label: "用 123 木头人练高频词拼写反射", href: "/typing-game" },
        ],
      },
    ],
  },
];

export const STUDY_GUIDES: GuideChapter[] = [
  ...BASE_STUDY_GUIDES,
  ...EXTRA_STUDY_GUIDES,
];
