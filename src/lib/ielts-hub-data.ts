// IELTS All-in-One Hub Data:
// 1. Official Academic & General 40-question Band Score Conversion Tables
// 2. Listening 5-Dimension Error Diagnosis Checklist
// 3. IELTS Writing Task 1 & Task 2 Prompt Bank (24 full prompts) + Local Heuristic Analyzer
// 4. IELTS Speaking Part 1 / Part 2 / Part 3 Seasonal Cue Cards (30 cards with Band 6 vs Band 7.5 upgrades)

import {
  EXTRA_IELTS_SPEAKING_TOPICS,
  EXTRA_IELTS_WRITING_PROMPTS,
} from "./ielts-expansion-data";

export interface BandRange {
  min: number;
  max: number;
  band: number;
}

export const IELTS_ACADEMIC_BAND_TABLE: BandRange[] = [
  { min: 39, max: 40, band: 9.0 },
  { min: 37, max: 38, band: 8.5 },
  { min: 35, max: 36, band: 8.0 },
  { min: 33, max: 34, band: 7.5 },
  { min: 30, max: 32, band: 7.0 },
  { min: 27, max: 29, band: 6.5 },
  { min: 23, max: 26, band: 6.0 },
  { min: 20, max: 22, band: 5.5 },
  { min: 16, max: 19, band: 5.0 },
  { min: 13, max: 15, band: 4.5 },
  { min: 10, max: 12, band: 4.0 },
  { min: 6, max: 9, band: 3.5 },
  { min: 4, max: 5, band: 3.0 },
  { min: 3, max: 3, band: 2.5 },
  { min: 2, max: 2, band: 2.0 },
  { min: 1, max: 1, band: 1.0 },
];

export const IELTS_GENERAL_READING_TABLE: BandRange[] = [
  { min: 40, max: 40, band: 9.0 },
  { min: 39, max: 39, band: 8.5 },
  { min: 38, max: 38, band: 8.0 },
  { min: 36, max: 37, band: 7.5 },
  { min: 34, max: 35, band: 7.0 },
  { min: 32, max: 33, band: 6.5 },
  { min: 30, max: 31, band: 6.0 },
  { min: 26, max: 29, band: 5.5 },
  { min: 23, max: 25, band: 5.0 },
  { min: 19, max: 22, band: 4.5 },
  { min: 15, max: 18, band: 4.0 },
  { min: 12, max: 14, band: 3.5 },
  { min: 8, max: 11, band: 3.0 },
  { min: 5, max: 7, band: 2.5 },
  { min: 2, max: 4, band: 2.0 },
  { min: 1, max: 1, band: 1.0 },
];

export function scoreIeltsRaw(correct: number, kind: "listening" | "reading_a" | "reading_g"): number {
  const n = Math.max(0, Math.min(40, Math.round(correct)));
  if (n === 0) return 0;
  const table = kind === "reading_g" ? IELTS_GENERAL_READING_TABLE : IELTS_ACADEMIC_BAND_TABLE;
  for (const r of table) {
    if (n >= r.min && n <= r.max) return r.band;
  }
  return 0;
}

export function computeOverallBand(l: number, r: number, w: number, s: number): number {
  const avg = (l + r + w + s) / 4;
  return Math.round(avg * 2) / 2;
}

export interface ListeningDiagnosisItem {
  id: string;
  title: string;
  symptom: string;
  fixAction: string;
  href: string;
  cta: string;
}

export const LISTENING_DIAGNOSIS_ITEMS: ListeningDiagnosisItem[] = [
  {
    id: "synonym",
    title: "同义替换未反应",
    symptom: "题面写的是 book in advance，录音说的是 reserve beforehand，听完才发现早过了。",
    fixAction: "每天刷 15 组高频同义替换词对，训练听觉瞬间映射。",
    href: "/synonym-match",
    cta: "去刷同义替换 (150组)",
  },
  {
    id: "signal",
    title: "转折 / 否定 / 自我纠正漏听",
    symptom: "说话人先报了一个时间或价格，随后用 actually / oh sorry, I meant 改口，选了干扰项。",
    fixAction: "在「语义挖空」里专勾选「转折/否定信号」强化敏感度。",
    href: "/practice?mode=sentence",
    cta: "去练语义挖空精听",
  },
  {
    id: "prediction",
    title: "审题定位丢失 / 词性预判失误",
    symptom: "没提前看清空位前后的 a / less / much 或谓语单复数，导致填错词性或漏掉 -s。",
    fixAction: "专门刷一遍 Part 1–4 答案词预判训练，把 6 大语法锁死规则练成本能。",
    href: "/answer-prediction",
    cta: "去练答案词预判 (60题)",
  },
  {
    id: "numbers",
    title: "数字 / 日期 / 单位 / 拼写丢分",
    symptom: "听懂意思了，但 15/50、1st/first、5 kg、colour/centre 或长单词拼写错了 1 个字母。",
    fixAction: "用 60 题雅思数字/单位专项 + 123 木头人高频词打字强化拼写反射。",
    href: "/practice?source=ielts_num",
    cta: "去刷数字/单位 (60题)",
  },
  {
    id: "speed",
    title: "语速跟不上 / 连读辨音模糊",
    symptom: "单个词看文本都认识，放到 Part 3/4 连续语流中就变成一团糊。",
    fixAction: "用「标记式精听」1.25x 倍速听雅思 8,040 句库，听不清的词点开逐词听辨。",
    href: "/practice?mode=sentence",
    cta: "去练标记式精听",
  },
];

// ============================================================================
// Writing Task 1 & Task 2 Bank + Local Instant Quality Checker
// ============================================================================

export interface IeltsWritingPrompt {
  id: string;
  task: "Task 2" | "Task 1";
  category: string;
  minWords: number;
  recommendedMinutes: number;
  title: string;
  prompt: string;
  keyVocab: string[];
  outline: string[];
}

const BASE_IELTS_WRITING_PROMPTS: IeltsWritingPrompt[] = [
  {
    id: "t2_remote_work",
    task: "Task 2",
    category: "职场与科技",
    minWords: 250,
    recommendedMinutes: 40,
    title: "远程办公利弊权衡",
    prompt:
      "In many countries, more employees are choosing to work remotely from home rather than commuting to a traditional office. Do the advantages of this trend outweigh the disadvantages?",
    keyVocab: ["flexibility", "commuting emissions", "spontaneous mentorship", "team cohesion", "work-life equilibrium"],
    outline: [
      "引言：改写题干现象 + 明确亮出立场（利大于弊，但需制度护航）。",
      "主体段 1（核心优势）：节省通勤时间与碳排放、提升自主专注效率、扩宽全球人才招聘池。",
      "主体段 2（潜在弊端与化解）：新人指导弱化与职业孤独感 → 企业可通过混合办公与定期线下协作缓解。",
      "结论：重申平衡立场，呼应开头。",
    ],
  },
  {
    id: "t2_ai_education",
    task: "Task 2",
    category: "人工智能与教育",
    minWords: 250,
    recommendedMinutes: 40,
    title: "AI 辅导是否会取代人类教师",
    prompt:
      "Some people believe that artificial intelligence tutors will eventually replace human teachers in schools, while others argue that human educators remain irreplaceable. Discuss both views and give your own opinion.",
    keyVocab: ["personalized feedback", "indispensable", "emotional intelligence", "critical thinking", "complement"],
    outline: [
      "引言：背景引入 + 概括双边观点 + 个人立场（AI 是强力助手，但无法取代人类育人角色）。",
      "主体段 1（支持 AI 理由）：24 小时个性化答疑、实时批改作业、缩小偏远地区教育资源鸿沟。",
      "主体段 2（人类教师不可替代）：情感共鸣、课堂价值观引导、激发好奇心与合作社交能力。",
      "结论：最优解是人机协同，让教师从机械重复中解放出来专注启发思维。",
    ],
  },
  {
    id: "t2_public_transit",
    task: "Task 2",
    category: "环保与城市交通",
    minWords: 250,
    recommendedMinutes: 40,
    title: "提高油价还是投资公共交通",
    prompt:
      "The most effective way to reduce urban traffic congestion and air pollution is to raise the price of petrol. To what extent do you agree or disagree?",
    keyVocab: ["alleviate congestion", "disproportionately", "viable alternative", "public infrastructure", "incentive"],
    outline: [
      "引言：承认提价短期有遏制作用，但明确指出其并非「最有效」手段。",
      "主体段 1（单纯涨油价的局限）：对低收入通勤群体不公、在缺乏替代出行方式时刚需难降。",
      "主体段 2（更根本的组合拳）：扩建高频准点的地铁/公交网、建设安全自行车道、补贴新能源出行。",
      "结论：经济杠杆必须与高质量公共交通供给配套，才能实现持久减排。",
    ],
  },
  {
    id: "t2_museums_free",
    task: "Task 2",
    category: "文化与政府支出",
    minWords: 250,
    recommendedMinutes: 40,
    title: "公立博物馆是否应当免费开放",
    prompt:
      "Public museums and art galleries should be free to enter for all visitors, funded entirely by taxpayers. Do you agree or disagree?",
    keyVocab: ["cultural heritage", "democratize", "maintenance costs", "equitable access", "voluntary donations"],
    outline: [
      "引言：支持常设展览免费开放，同时建议特展适度收费以维持运营。",
      "主体段 1（免费的社会价值）：消除低收入家庭与学生的文化门槛、提升国民审美与历史认同、带动周边旅游消费。",
      "主体段 2（财政平衡方案）：完全依赖财政可能加重预算压力 → 常设展免费 + 热门特展售票 + 企业/个人捐赠。",
      "结论：公共文化资源应以普惠为核心，辅以多元化筹资机制。",
    ],
  },
  {
    id: "t1_energy_chart",
    task: "Task 1",
    category: "A类 · 数据趋势描述",
    minWords: 150,
    recommendedMinutes: 20,
    title: "三类发电来源占比变化（2000–2025）",
    prompt:
      "Summarize the main trends of a country's electricity generation from 2000 to 2025: Coal declined steadily from 58% to 18%; Natural Gas fluctuated around 30%; Renewable energy (wind and solar) surged dramatically from 12% in 2000 to 52% in 2025, overtaking coal in 2019.",
    keyVocab: ["accounted for", "declined steadily", "surged dramatically", "overtook", "fluctuated modestly"],
    outline: [
      "改写题干（1 句）：说明统计对象、指标与 2000–2025 时间跨度。",
      "Overview 总览段（极其关键！2 句）：指出最显著结构反转——可再生能源大幅跃升成为主力，煤炭持续萎缩，天然气相对平稳。",
      "细节段 1：对比煤炭（58% → 18%）与可再生能源（12% → 52%，2019 年完成反超）的关键节点数据。",
      "细节段 2：补充天然气围绕 30% 窄幅波动的稳定特征。",
    ],
  },
  {
    id: "t1_library_map",
    task: "Task 1",
    category: "A类 · 地图改造对比",
    minWords: 150,
    recommendedMinutes: 20,
    title: "大学图书馆改造前后对比（2010 vs 2025）",
    prompt:
      "Describe the main changes to a university library between 2010 and 2025: In 2010, the ground floor had a large reception desk in the center, printed catalogue shelves on the west, and individual quiet desks on the east. By 2025, the printed shelves were replaced by collaborative group study pods, self-service kiosks replaced half of the reception desk, and a rooftop café was added.",
    keyVocab: ["underwent major renovation", "was replaced by", "converted into", "adjacent to", "modernized"],
    outline: [
      "改写题干：介绍图书馆 2010 与 2025 年的布局变化。",
      "Overview 总览段：整体从传统纸质藏书型转向数字化、协作式学习空间。",
      "细节段 1（西侧与中央区域）：纸质目录架改为小组协作舱，前台缩减并引入自助借还机。",
      "细节段 2（东侧与新增设施）：保留安静学习区并新增屋顶咖啡区。",
    ],
  },
  {
    id: "t2_housing_cities",
    task: "Task 2",
    category: "城市规划与住房",
    minWords: 250,
    recommendedMinutes: 40,
    title: "大城市住房短缺：建高楼还是建卫星城",
    prompt:
      "To solve the housing shortage in major cities, some argue governments should build taller apartment blocks in urban centers, while others believe creating new satellite towns in the countryside is better. Discuss both views and give your opinion.",
    keyVocab: ["urban density", "infrastructure strain", "satellite towns", "greenbelt", "viable compromise"],
    outline: [
      "引言：引入城市住房压力背景 + 亮出平衡立场。",
      "主体段 1（市中心高密度住宅）：缩短通勤距离、依托既有地铁与医疗设施，但易加剧绿地缩减与拥堵。",
      "主体段 2（郊区卫星城）：居住空间更宽敞、房价更友好，但前提是配套高速轨道与就业机会。",
      "结论：结合公共交通导向开发（TOD），双向并举最为务实。",
    ],
  },
  {
    id: "t2_screen_children",
    task: "Task 2",
    category: "儿童成长与电子设备",
    minWords: 250,
    recommendedMinutes: 40,
    title: "儿童过度使用电子屏幕的原因与对策",
    prompt:
      "Children today spend far more hours looking at screens than playing outdoors. What are the main causes of this shift, and what practical measures can parents and schools take to address it?",
    keyVocab: ["sedentary lifestyle", "algorithmic design", "outdoor recreation", "cognitive fatigue", "screen-free rituals"],
    outline: [
      "引言：点出屏幕时长激增现象，预告将剖析成因并提出家庭+学校对策。",
      "主体段 1（成因）：算法强反馈短视频吸引、双职工家长无暇陪伴、城市安全户外空间不足。",
      "主体段 2（对策）：家庭设立无屏晚餐与睡前习惯；学校增加每日户外体育与社团活动。",
      "结论：唯有家庭示范与校园环境双管齐下，才能帮孩子重拾线下探索。",
    ],
  },
  {
    id: "t2_tourism_heritage",
    task: "Task 2",
    category: "旅游与文化遗产保护",
    minWords: 250,
    recommendedMinutes: 40,
    title: "大众旅游对古迹保护利大于弊还是弊大于利",
    prompt:
      "International tourism brings significant revenue to historic cities, yet massive crowds often damage fragile monuments and displace local residents. Do the benefits outweigh the drawbacks?",
    keyVocab: ["overtourism", "conservation funding", "fragile heritage", "timed entry quotas", "sustainable tourism"],
    outline: [
      "引言：承认旅游收入助力修复古迹，但强调无序扩张会导致不可逆破坏。",
      "主体段 1（经济与文化收益）：门票与消费直接反哺文物修缮、创造服务业岗位、促进跨文化交流。",
      "主体段 2（过度旅游隐患与治理）：拥挤磨损古建筑、推高本地房租 → 通过分时预约限流与淡季分流化解。",
      "结论：只要辅以科学限流监管，旅游业即可实现经济与遗产双赢。",
    ],
  },
  {
    id: "t2_fast_fashion",
    task: "Task 2",
    category: "消费与环保责任",
    minWords: 250,
    recommendedMinutes: 40,
    title: "快时尚污染应由企业还是消费者负责",
    prompt:
      "The fast-fashion industry generates enormous textile waste every year. Some believe clothing manufacturers should bear primary responsibility, whereas others think consumers must change their shopping habits. Discuss both views and give your opinion.",
    keyVocab: ["textile waste", "planned obsolescence", "supply-chain accountability", "mindful consumption", "circular economy"],
    outline: [
      "引言：指出快时尚引发的纺织垃圾问题，提出「企业负主责、消费者共同推动」的观点。",
      "主体段 1（制造商责任）：企业主导廉价化纤生产与高频上新营销，理应强制回收与标注碳足迹。",
      "主体段 2（消费者力量）：消费者的购买投票决定市场方向，理性购买耐穿衣物与二手循环能倒逼转型。",
      "结论：监管约束企业生产端 + 消费者转向品质消费，缺一不可。",
    ],
  },
  {
    id: "t1_recycling_process",
    task: "Task 1",
    category: "A类 · 流程图 Process",
    minWords: 150,
    recommendedMinutes: 20,
    title: "塑料瓶回收再造流程图（7 个步骤）",
    prompt:
      "Describe the process by which used plastic bottles are recycled into new products: Collection from bins → Sorting by colour and resin type → Compressing into blocks → Crushing into small flakes → Washing and drying → Heating into pellets → Moulding into new bottles or textiles.",
    keyVocab: ["collected and transported", "sorted according to", "compressed into bales", "washed thoroughly", "melted into pellets"],
    outline: [
      "改写题干：说明该图展示废旧塑料瓶从回收到再造的完整闭环流程。",
      "Overview 总览段：共 7 个主要线性步骤，可分为「分类清洗」与「热熔重塑」两大阶段。",
      "细节段 1（步骤 1–4）：收集、按颜色材质分拣、压块运输、粉碎成薄片并清洗烘干。",
      "细节段 2（步骤 5–7）：高温熔化造粒，最终注塑成型为新瓶或再生纤维（注意全程多用被动语态！）。",
    ],
  },
  {
    id: "t1_transport_table",
    task: "Task 1",
    category: "A类 · 表格数据对比",
    minWords: 150,
    recommendedMinutes: 20,
    title: "四座城市通勤方式占比对比表",
    prompt:
      "Compare weekday commuting shares across four cities: Tokyo (Rail 64%, Bus 12%, Car 14%, Bike/Walk 10%); Amsterdam (Bike/Walk 46%, Rail 24%, Car 22%, Bus 8%); London (Rail 42%, Car 28%, Bus 18%, Bike/Walk 12%); Houston (Car 82%, Bus 9%, Rail 5%, Bike/Walk 4%).",
    keyVocab: ["dominated by", "by stark contrast", "highest proportion", "accounted for merely", "sustainable commuting"],
    outline: [
      "改写题干：对比四座国际化城市工作日通勤方式的结构差异。",
      "Overview 总览段：东京和伦敦高度依赖轨道交通，阿姆斯特丹慢行比例一枝独秀，而休斯顿几乎完全由私家车主导。",
      "细节段 1（轨交与慢行主导城市）：重点对比东京 64% 轨交、伦敦 42% 轨交与阿姆斯特丹 46% 步行/骑行。",
      "细节段 2（私家车极端对比）：突出休斯顿 82% 私家车占比与仅 4% 慢行比例的强烈反差。",
    ],
  },
];

export const IELTS_WRITING_PROMPTS: IeltsWritingPrompt[] = [
  ...BASE_IELTS_WRITING_PROMPTS,
  ...EXTRA_IELTS_WRITING_PROMPTS,
];

export const WRITING_REVIEW_TAGS = [
  "语法/拼写错误",
  "用词不当",
  "审题偏差",
  "论证断层",
  "论据无力",
  "好词积累",
] as const;

const LINKING_WORDS = [
  "however", "moreover", "furthermore", "therefore", "consequently", "nevertheless",
  "although", "whereas", "while", "despite", "in addition", "for instance", "for example",
  "on the other hand", "in conclusion", "admittedly", "ultimately", "specifically",
];

export interface WritingDiagnostics {
  wordCount: number;
  paragraphCount: number;
  avgSentenceLen: number;
  lexicalDiversity: number; // %
  linkingHits: string[];
  targetVocabHits: string[];
  estimatedBandHint: string;
  suggestions: string[];
}

export function analyzeIeltsWriting(
  essay: string,
  minWords: number,
  keyVocab: string[]
): WritingDiagnostics {
  const trimmed = essay.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : [];
  const paragraphCount = paragraphs.length;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3)
    : [];
  const avgSentenceLen = sentences.length
    ? Math.round(wordCount / sentences.length)
    : 0;

  const lowerWords = words.map((w) => w.toLowerCase().replace(/[^a-z'-]/g, "")).filter(Boolean);
  const uniqueSet = new Set(lowerWords);
  const lexicalDiversity = lowerWords.length
    ? Math.round((uniqueSet.size / lowerWords.length) * 100)
    : 0;

  const lowerFull = trimmed.toLowerCase();
  const linkingHits = LINKING_WORDS.filter((lw) =>
    new RegExp(`\\b${lw.replace(/\s+/g, "\\s+")}\\b`, "i").test(lowerFull)
  );
  const targetVocabHits = keyVocab.filter((kv) => lowerFull.includes(kv.toLowerCase()));

  const suggestions: string[] = [];
  if (wordCount < minWords) {
    suggestions.push(`当前 ${wordCount} 词，未达到最低要求 ${minWords} 词，考场会直接扣 TR/TA 分数。`);
  } else {
    suggestions.push(`词数已达标（${wordCount} / ${minWords}+ 词），篇幅充足。`);
  }
  if (paragraphCount < 3) {
    suggestions.push("建议分段至 4 段（引言 + 2 个主体段 + 结论），让 CC 逻辑结构更清晰。");
  }
  if (linkingHits.length < 3) {
    suggestions.push("逻辑连接词偏少，建议自然穿插 however / furthermore / consequently / for instance 等过渡表达。");
  }
  if (avgSentenceLen > 0 && avgSentenceLen < 12) {
    suggestions.push(`平均句长偏短（约 ${avgSentenceLen} 词/句），可适当合并定语从句或让步状语从句拉高 GRA 句式丰富度。`);
  } else if (avgSentenceLen > 28) {
    suggestions.push(`平均句长偏长（约 ${avgSentenceLen} 词/句），注意长短句错落，避免超长复合句出错。`);
  }
  if (lexicalDiversity < 48 && wordCount >= 120) {
    suggestions.push(`词汇多样性偏低（${lexicalDiversity}%），检查是否反复使用同一高频词，可参考同义替换库升级。`);
  }

  let score = 5.5;
  if (wordCount >= minWords) score += 0.5;
  if (paragraphCount >= 4) score += 0.5;
  if (linkingHits.length >= 3) score += 0.5;
  if (lexicalDiversity >= 54 && avgSentenceLen >= 14 && avgSentenceLen <= 26) score += 0.5;
  if (targetVocabHits.length >= 2) score += 0.5;
  if (wordCount < Math.round(minWords * 0.6)) score = Math.min(score, 5.0);
  const clamped = Math.min(8.0, Math.max(4.5, score));

  return {
    wordCount,
    paragraphCount,
    avgSentenceLen,
    lexicalDiversity,
    linkingHits,
    targetVocabHits,
    estimatedBandHint: `${clamped.toFixed(1)}（本地结构参考分）`,
    suggestions,
  };
}

// ============================================================================
// Speaking Part 1 / Part 2 / Part 3 Seasonal Cue Cards
// ============================================================================

export interface IeltsSpeakingTopic {
  id: string;
  part: "Part 1" | "Part 2" | "Part 3";
  category: string;
  title: string;
  prompt: string;
  bullets: string[];
  followUps?: string[];
  band6Idea: string;
  band75Idea: string;
  usefulCollocations: { phrase: string; meaning: string }[];
}

const BASE_IELTS_SPEAKING_TOPICS: IeltsSpeakingTopic[] = [
  {
    id: "sp_p2_quiet_place",
    part: "Part 2",
    category: "地点类题卡",
    title: "Describe a quiet place you like to go",
    prompt: "Describe a quiet place you like to spend time in.",
    bullets: [
      "Where it is",
      "How you knew about it",
      "How often you go there",
      "And explain why you enjoy spending time there",
    ],
    followUps: [
      "Why do many people find it hard to locate quiet places in modern cities?",
      "Do older people and young people need different kinds of quiet environments?",
    ],
    band6Idea:
      "可以讲学校图书馆顶楼角落或家附近的植物园，说那里人少、安静，适合看书和放松。",
    band75Idea:
      "用具体感官细节（sunlit reading corner / gentle rustling of leaves）+ 对比都市喧嚣（a welcome refuge from constant notifications），升华到它如何帮你恢复专注力与内心秩序。",
    usefulCollocations: [
      { phrase: "a welcome refuge", meaning: "难得的避风港" },
      { phrase: "unwind and recharge", meaning: "放松充电" },
      { phrase: "free from distractions", meaning: "远离干扰" },
      { phrase: "soak up the peaceful atmosphere", meaning: "沉浸在宁静氛围中" },
    ],
  },
  {
    id: "sp_p2_skill_learned",
    part: "Part 2",
    category: "事件/技能题卡",
    title: "Describe a practical skill you learned recently",
    prompt: "Describe a useful skill you learned recently (such as cooking, coding, or public speaking).",
    bullets: [
      "What the skill is",
      "Who taught you or how you learned it",
      "How long it took to get comfortable with it",
      "And explain why this skill is valuable to you",
    ],
    followUps: [
      "Are online tutorials replacing traditional face-to-face classes for practical skills?",
      "What skills should schools prioritize teaching teenagers today?",
    ],
    band6Idea:
      "讲自己最近学会了做菜或写 Python 脚本，通过看视频练习了两周，现在能节省很多时间。",
    band75Idea:
      "设计「遇挫→突破」的小弧光（steep learning curve at first → broke it into bite-sized daily rituals），强调这个技能给你带来的掌控感（sense of agency）与长期复利。",
    usefulCollocations: [
      { phrase: "a steep learning curve", meaning: "陡峭的学习曲线" },
      { phrase: "trial and error", meaning: "反复试错" },
      { phrase: "pick up the fundamentals", meaning: "掌握基础要领" },
      { phrase: "pay off in the long run", meaning: "长远来看非常值得" },
    ],
  },
  {
    id: "sp_p2_person_admire",
    part: "Part 2",
    category: "人物类题卡",
    title: "Describe someone who inspired you to do something interesting",
    prompt: "Describe a person who inspired you to try a new activity or way of thinking.",
    bullets: [
      "Who this person is",
      "How you know them",
      "What they inspired you to do",
      "And explain how this experience changed you",
    ],
    followUps: [
      "What qualities make a mentor truly inspiring rather than merely strict?",
      "Do young people today look up to different role models than past generations?",
    ],
    band6Idea:
      "讲一位大学老师或学长，鼓励你参加英语演讲或马拉松，虽然一开始紧张但最后收获了自信。",
    band75Idea:
      "突出对方「以身作则」的细节（led by example rather than lecturing），描述一个具体对话瞬间如何打破你的自我设限（step outside my comfort zone）。",
    usefulCollocations: [
      { phrase: "lead by example", meaning: "以身作则" },
      { phrase: "step outside my comfort zone", meaning: "走出舒适区" },
      { phrase: "spark my curiosity", meaning: "点燃我的好奇心" },
      { phrase: "broaden my horizons", meaning: "开阔我的眼界" },
    ],
  },
  {
    id: "sp_p1_routine",
    part: "Part 1",
    category: "日常与作息",
    title: "Morning Routines & Time Management",
    prompt: "Do you prefer mornings or evenings? What is a typical weekday morning like for you?",
    bullets: [
      "Are you an early bird or a night owl?",
      "What is the first thing you usually do after waking up?",
      "Has your morning routine changed compared with a few years ago?",
    ],
    band6Idea:
      "用 2–3 句话直接回答：我是早起型/夜猫子，早上通常喝杯咖啡看 15 分钟单词，比中学时更自律。",
    band75Idea:
      "使用自然口语连接词（To be honest / By and large / Compared with my high school days），加一个鲜活小习惯（squeeze in a ten-minute dictation session on the subway）。",
    usefulCollocations: [
      { phrase: "an early bird / a night owl", meaning: "早起的人 / 夜猫子" },
      { phrase: "hit the ground running", meaning: "一早立刻进入高效状态" },
      { phrase: "squeeze in a quick review", meaning: "抽空快速复习一下" },
    ],
  },
  {
    id: "sp_p1_reading",
    part: "Part 1",
    category: "阅读与科技",
    title: "Reading Habits & Digital Books",
    prompt: "Do you prefer reading paper books or e-books? How often do you read in English?",
    bullets: [
      "What kinds of articles or books do you enjoy most?",
      "Do you think print books will disappear in the future?",
      "How do you usually deal with unfamiliar words when reading?",
    ],
    band6Idea:
      "平时通勤用手机看电子书更方便，周末在家喜欢翻纸质书，遇到生词会记下来复习。",
    band75Idea:
      "用「分场景对比」展现思辨（It really boils down to context: e-books win hands down for commuting, whereas print books offer tactile focus without screen fatigue）。",
    usefulCollocations: [
      { phrase: "it boils down to context", meaning: "归根结底看场景" },
      { phrase: "win hands down", meaning: "毫无悬念地胜出" },
      { phrase: "screen fatigue", meaning: "屏幕视觉疲劳" },
    ],
  },
  {
    id: "sp_p3_tech_society",
    part: "Part 3",
    category: "深度思辨追问",
    title: "Technology, Work & Future Skills",
    prompt: "How is automation changing the skills employers value most? Should universities adapt their curricula faster?",
    bullets: [
      "先给直接观点（Point），再讲 1–2 个结构性原因（Reason）",
      "举一个真实行业例子（Example，如设计、医疗或编程）",
      "加一层正反平衡（Contrast：技术提效但不能丢掉基础思维）",
    ],
    band6Idea:
      "自动化取代了很多重复工作，所以公司更看重创造力和沟通能力，大学应该多开实践课。",
    band75Idea:
      "从「Routine tasks vs. Judgment-intensive work」切入，指出大学不仅要教最新工具（which turn obsolete quickly），更要打牢跨学科迁移能力与批判性思维。",
    usefulCollocations: [
      { phrase: "render routine tasks obsolete", meaning: "让重复性工作被淘汰" },
      { phrase: "transferable skills", meaning: "可迁移能力" },
      { phrase: "strike a pragmatic balance", meaning: "取得务实的平衡" },
    ],
  },
  {
    id: "sp_p2_book_movie",
    part: "Part 2",
    category: "物品/作品题卡",
    title: "Describe a book or documentary that changed your perspective",
    prompt: "Describe a book, article, or documentary that made you see a topic differently.",
    bullets: [
      "What it was about",
      "When and why you came across it",
      "What surprised you the most",
      "And explain how it influenced your thinking",
    ],
    followUps: [
      "Why do documentaries often feel more memorable than textbook chapters?",
      "Do people today have shorter attention spans for long-form reading?",
    ],
    band6Idea:
      "讲一部关于海洋塑料污染或人工智能历史的纪录片，画面很震撼，看完开始减少使用一次性塑料。",
    band75Idea:
      "点出它打破了你原本的单一假设（challenged my naive assumption），并用具体一幕镜头支撑观点，再自然过渡到日常生活中的微小改变（sparked a lasting shift in my daily habits）。",
    usefulCollocations: [
      { phrase: "challenge my assumption", meaning: "颠覆我原本的预设" },
      { phrase: "an eye-opening narrative", meaning: "令人大开眼界的叙事" },
      { phrase: "stick with me ever since", meaning: "自那以后一直铭记在心" },
    ],
  },
  {
    id: "sp_p2_journey",
    part: "Part 2",
    category: "事件/旅行题卡",
    title: "Describe a memorable journey or trip that didn't go as planned",
    prompt: "Describe a trip or journey that involved an unexpected change of plan.",
    bullets: [
      "Where you were going",
      "What went wrong unexpectedly",
      "How you handled the situation",
      "And explain how you felt about it afterwards",
    ],
    followUps: [
      "Do you prefer carefully planned itineraries or spontaneous travel?",
      "How has navigation technology changed the way people travel?",
    ],
    band6Idea:
      "讲一次去海边旅游遇到暴雨误了火车，临时改去附近古镇住了一晚，反而发现一家很好吃的小馆。",
    band75Idea:
      "用「A blessing in disguise（塞翁失马）」贯穿故事线，先渲染当时的手忙脚乱（caught completely off guard），再转折到意外邂逅的温暖细节。",
    usefulCollocations: [
      { phrase: "a blessing in disguise", meaning: "因祸得福 / 塞翁失马" },
      { phrase: "caught off guard", meaning: "措手不及" },
      { phrase: "make the most of a setback", meaning: "化挫折为转机" },
    ],
  },
  {
    id: "sp_p2_goal_achieved",
    part: "Part 2",
    category: "经历/成就题卡",
    title: "Describe a long-term goal you worked hard to achieve",
    prompt: "Describe an ambitious goal you set for yourself and managed to accomplish.",
    bullets: [
      "What the goal was",
      "Why it mattered to you",
      "What obstacles you encountered along the way",
      "And explain how achieving it felt",
    ],
    band6Idea:
      "讲坚持每天背单词或跑步备战半程马拉松，一开始很累想放弃，最后坚持下来很有成就感。",
    band75Idea:
      "分享具体拆解策略（reverse-engineered the deadline into manageable daily sprints），强调复利效应（quiet compounding）带来的踏实自信而非一时兴奋。",
    usefulCollocations: [
      { phrase: "break it into manageable milestones", meaning: "拆解为可控里程碑" },
      { phrase: "hit a plateau", meaning: "遇到平台期/瓶颈" },
      { phrase: "a deep sense of fulfilment", meaning: "深沉的成就感" },
    ],
  },
  {
    id: "sp_p1_hometown",
    part: "Part 1",
    category: "家乡与居住地",
    title: "Hometown, Neighbourhood & Local Changes",
    prompt: "Where are you from? What do you like most about your neighbourhood, and how has it changed recently?",
    bullets: [
      "Is your hometown a good place for young people to live?",
      "What has changed the most in your city over the past five years?",
      "Would you like to live there in the future?",
    ],
    band6Idea:
      "介绍家乡地理位置、美食和交通便利，最近几年修了很多公园和地铁，生活越来越舒服。",
    band75Idea:
      "用「Fast-paced yet liveable（快节奏却宜居）」精准定调，举一个身边小变化（tree-lined riverside walkways），自然带出新旧交融的城市质感。",
    usefulCollocations: [
      { phrase: "a vibrant blend of old and new", meaning: "新旧交融的活力风貌" },
      { phrase: "within easy reach", meaning: "近在咫尺 / 交通便利" },
      { phrase: "undergo rapid transformation", meaning: "经历快速蜕变" },
    ],
  },
  {
    id: "sp_p1_music_focus",
    part: "Part 1",
    category: "音乐与专注",
    title: "Music, Podcasts & Concentration",
    prompt: "What kind of music do you usually listen to? Do you listen to audio while studying or commuting?",
    bullets: [
      "Has your taste in music changed since you were a teenager?",
      "Do you prefer live concerts or listening with headphones?",
      "What helps you stay focused when noise is around you?",
    ],
    band6Idea:
      "学习时喜欢听没有歌词的轻音乐，通勤时听播客或英文精听，现场演唱会气氛更好。",
    band75Idea:
      "区分不同任务的听觉需求（instrumental lo-fi beats for deep focus vs. upbeat tracks for jogging），表达自然且富有画面感。",
    usefulCollocations: [
      { phrase: "drown out background noise", meaning: "隔绝背景噪音" },
      { phrase: "get me in the zone", meaning: "让我迅速进入专注状态" },
      { phrase: "eclectic taste in music", meaning: "涉猎广泛的音乐品味" },
    ],
  },
  {
    id: "sp_p3_urban_env",
    part: "Part 3",
    category: "城市与环保思辨",
    title: "Urban Green Spaces & Environmental Responsibility",
    prompt: "Should cities reserve prime downtown land for parks even when housing is expensive? Who should pay for green infrastructure?",
    bullets: [
      "先给核心立场：公园不是奢侈品，而是隐形公共健康基础设施",
      "从长期经济账分析（降低热岛效应、减少医疗支出、提升区域吸引力）",
      "提出政府主导 + 企业赞助/绿债的多元融资方案",
    ],
    band6Idea:
      "虽然市中心地价很贵，但公园能让大家散步放松、净化空气，政府应该留出绿化空间。",
    band75Idea:
      "把公园重新定义为「Essential civic infrastructure rather than a decorative luxury」，指出短视开发透支长期宜居度，展现成熟的政策思辨。",
    usefulCollocations: [
      { phrase: "short-sighted urban development", meaning: "短视的城市开发" },
      { phrase: "mitigate the urban heat island effect", meaning: "缓解城市热岛效应" },
      { phrase: "essential civic infrastructure", meaning: "不可或缺的市政基础设施" },
    ],
  },
];

export const IELTS_SPEAKING_TOPICS: IeltsSpeakingTopic[] = [
  ...BASE_IELTS_SPEAKING_TOPICS,
  ...EXTRA_IELTS_SPEAKING_TOPICS,
];
