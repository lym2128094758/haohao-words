// Stratified 6-Band Vocabulary Size Test Bank (60 words, 10 per band)
// Supports both Reading (visual) and Listening (audio-only) tracks + IELTS/Exam score mapping

export interface VocabTestItem {
  id: number;
  band: 1 | 2 | 3 | 4 | 5 | 6;
  word: string;
  phonetic: string;
  correct: string;
  distractors: [string, string, string];
}

export const VOCAB_BAND_META: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  { name: string; weightWords: number; level: string }
> = {
  1: { name: "Band 1 · 基础核心", weightWords: 1500, level: "初中/高中基础" },
  2: { name: "Band 2 · 四级高频", weightWords: 1800, level: "CET-4 达标" },
  3: { name: "Band 3 · 六级考研", weightWords: 2000, level: "CET-6 / 考研" },
  4: { name: "Band 4 · 雅思 6.5–7.0", weightWords: 2200, level: "IELTS 6.5–7.0" },
  5: { name: "Band 5 · 雅思 7.5–8.0", weightWords: 2300, level: "IELTS 7.5+ / TOEFL" },
  6: { name: "Band 6 · 外刊学术高阶", weightWords: 2500, level: "GRE / 经济学人" },
};

export const VOCAB_TEST_BANK: VocabTestItem[] = [
  // Band 1 (~1500)
  { id: 101, band: 1, word: "schedule", phonetic: "/ˈskedʒuːl/", correct: "日程表；时间表", distractors: ["奖学金", "雕塑品", "手稿"] },
  { id: 102, band: 1, word: "afford", phonetic: "/əˈfɔːd/", correct: "负担得起；买得起", distractors: ["避免；躲开", "承认；供认", "吸引；引起"] },
  { id: 103, band: 1, word: "ancient", phonetic: "/ˈeɪnʃənt/", correct: "古老的；古代的", distractors: ["焦虑的；急切的", "每年的；年度的", "明显的；显而易见的"] },
  { id: 104, band: 1, word: "purpose", phonetic: "/ˈpɜːpəs/", correct: "目的；意图", distractors: ["提议；求婚", "购买；采购", "惩罚；处罚"] },
  { id: 105, band: 1, word: "crowded", phonetic: "/ˈkraʊdɪd/", correct: "拥挤的；人满为患的", distractors: ["残酷的；残忍的", "好奇的；稀奇的", "弯曲的；歪斜的"] },
  { id: 106, band: 1, word: "regular", phonetic: "/ˈreɡjələ(r)/", correct: "有规律的；常规的", distractors: ["稀有的；罕见的", "最近的；新近的", "可靠的；可信赖的"] },
  { id: 107, band: 1, word: "improve", phonetic: "/ɪmˈpruːv/", correct: "改善；提高", distractors: ["进口；输入", "强加；征税", "暗示；意味"] },
  { id: 108, band: 1, word: "average", phonetic: "/ˈævərɪdʒ/", correct: "平均的；普通的", distractors: ["充足的；丰富的", "敏锐的；剧烈的", "荒谬的；可笑的"] },
  { id: 109, band: 1, word: "luggage", phonetic: "/ˈlʌɡɪdʒ/", correct: "行李；皮箱", distractors: ["语言；措辞", "休闲；闲暇", "地标；里程碑"] },
  { id: 110, band: 1, word: "prevent", phonetic: "/prɪˈvent/", correct: "阻止；预防", distractors: ["假装；装作", "预测；预言", "保存；维护"] },

  // Band 2 (~3300)
  { id: 201, band: 2, word: "efficient", phonetic: "/ɪˈfɪʃnt/", correct: "高效率的；有能力的", distractors: ["足够的；充分的", "情感的；情绪的", "基本的；必要的"] },
  { id: 202, band: 2, word: "deposit", phonetic: "/dɪˈpɒzɪt/", correct: "押金；存款；沉淀物", distractors: ["出发；离开", "绝望；无望", "设备；装置"] },
  { id: 203, band: 2, word: "hesitate", phonetic: "/ˈhezɪteɪt/", correct: "犹豫；踌躇", distractors: ["继承；遗传", "说明；阐明", "模仿；仿效"] },
  { id: 204, band: 2, word: "domestic", phonetic: "/dəˈmestɪk/", correct: "国内的；家庭的", distractors: ["戏剧性的；急剧的", "动态的；有活力的", "主导的；占优势的"] },
  { id: 205, band: 2, word: "essential", phonetic: "/ɪˈsenʃl/", correct: "必不可少的；本质的", distractors: ["永恒的；不朽的", "外部的；外面的", "过度的；极端的"] },
  { id: 206, band: 2, word: "guarantee", phonetic: "/ˌɡærənˈtiː/", correct: "保证；担保", distractors: ["产生；发电", "聚集；收集", "支配；统治"] },
  { id: 207, band: 2, word: "preserve", phonetic: "/prɪˈzɜːv/", correct: "保护；保存；腌制", distractors: ["说服；劝说", "坚持；持续", "感知；察觉"] },
  { id: 208, band: 2, word: "flexible", phonetic: "/ˈfleksəbl/", correct: "灵活的；易弯曲的", distractors: ["易碎的；脆弱的", "可行的；行得通的", "肥沃的；富饶的"] },
  { id: 209, band: 2, word: "landscape", phonetic: "/ˈlændskeɪp/", correct: "风景；地形；格局", distractors: ["地标建筑", "地震灾害", "温室效应"] },
  { id: 210, band: 2, word: "volunteer", phonetic: "/ˌvɒlənˈtɪə(r)/", correct: "志愿者；自愿做", distractors: ["退伍军人；老手", "受害者；牺牲品", "售货员；摊贩"] },

  // Band 3 (~5300)
  { id: 301, band: 3, word: "sustainable", phonetic: "/səˈsteɪnəbl/", correct: "可持续的；能维持的", distractors: ["易受影响的；敏感的", "相当大的；实质的", "可替代的；替补的"] },
  { id: 302, band: 3, word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", correct: "模棱两可的；有歧义的", distractors: ["雄心勃勃的", "匿名的；无名的", "类似的；可比拟的"] },
  { id: 303, band: 3, word: "cultivate", phonetic: "/ˈkʌltɪveɪt/", correct: "培养；耕作；栽培", distractors: ["计算；核算", "流通；循环", "补偿；赔偿"] },
  { id: 304, band: 3, word: "inevitable", phonetic: "/ɪnˈevɪtəbl/", correct: "不可避免的；必然的", distractors: ["不可见；隐形的", "不可替代的", "不可靠的；多变的"] },
  { id: 305, band: 3, word: "perspective", phonetic: "/pəˈspektɪv/", correct: "视角；观点；透视法", distractors: ["毅力；坚持不懈", "说服力；劝导", "感知；认知能力"] },
  { id: 306, band: 3, word: "allocate", phonetic: "/ˈæləkeɪt/", correct: "分配；拨出（资金/时间）", distractors: ["提倡；拥护", "缓解；减轻", "交替；轮流"] },
  { id: 307, band: 3, word: "coherent", phonetic: "/kəʊˈhɪərənt/", correct: "连贯的；条理清晰的", distractors: ["巧合的；同时发生的", "合作的；协作的", "兼容的；能共存的"] },
  { id: 308, band: 3, word: "vulnerable", phonetic: "/ˈvʌlnərəbl/", correct: "脆弱的；易受攻击的", distractors: ["多才多艺的；多用途的", "生动的；鲜活的", "易挥发的；反复无常的"] },
  { id: 309, band: 3, word: "incentive", phonetic: "/ɪnˈsentɪv/", correct: "激励；刺激因素", distractors: ["直觉；直觉力", "倡议；主动性", "事件；插曲"] },
  { id: 310, band: 3, word: "deteriorate", phonetic: "/dɪˈtɪəriəreɪt/", correct: "恶化；退化；变坏", distractors: ["决定；测定", "演示；论证", "偏离；背离"] },

  // Band 4 (~7500)
  { id: 401, band: 4, word: "mitigate", phonetic: "/ˈmɪtɪɡeɪt/", correct: "减轻；缓和（痛苦/风险）", distractors: ["迁徙；移居", "煽动；鼓动", "导航；驾驶"] },
  { id: 402, band: 4, word: "resilience", phonetic: "/rɪˈzɪljəns/", correct: "韧性；复原力；弹性", distractors: ["阻力；抵抗力", "依赖；信赖", "相关性；切题"] },
  { id: 403, band: 4, word: "pragmatic", phonetic: "/præɡˈmætɪk/", correct: "务实的；讲究实效的", distractors: ["教条的；武断的", "戏剧性的；引人注目的", "悲观的；消极的"] },
  { id: 404, band: 4, word: "paradigm", phonetic: "/ˈpærədaɪm/", correct: "范式；典范；思维模式", distractors: ["悖论；自相矛盾", "平行线；相似物", "寄生虫；食客"] },
  { id: 405, band: 4, word: "indispensable", phonetic: "/ˌɪndɪˈspensəbl/", correct: "不可或缺的；绝对必要的", distractors: ["难以区分的", "无动于衷的；漠然的", "不可逆转的"] },
  { id: 406, band: 4, word: "empirical", phonetic: "/ɪmˈpɪrɪkl/", correct: "实证的；以经验为依据的", distractors: ["帝国的；皇家的", "伦理的；道德的", "短暂的；瞬息的"] },
  { id: 407, band: 4, word: "consolidate", phonetic: "/kənˈsɒlɪdeɪt/", correct: "巩固；加强；合并", distractors: ["深思熟虑；注视", "污染；弄脏", "补偿；抵消"] },
  { id: 408, band: 4, word: "precedent", phonetic: "/ˈpresɪdənt/", correct: "先例；惯例", distractors: ["预测；预报", "偏见；成见", "前提；假定"] },
  { id: 409, band: 4, word: "unprecedented", phonetic: "/ʌnˈpresɪdentɪd/", correct: "史无前例的；空前的", distractors: ["不可预测的", "未经授权的", "无条件的；绝对的"] },
  { id: 410, band: 4, word: "consensus", phonetic: "/kənˈsensəs/", correct: "共识；一致意见", distractors: ["人口普查", "后果；影响", "良心；道德心"] },

  // Band 5 (~9800)
  { id: 501, band: 5, word: "ubiquitous", phonetic: "/juːˈbɪkwɪtəs/", correct: "无处不在的；随处可见的", distractors: ["模棱两可的", "独一无二的", "异想天开的"] },
  { id: 502, band: 5, word: "complacency", phonetic: "/kəmˈpleɪsnsi/", correct: "自满；安于现状", distractors: ["顺从；遵守", "复杂性；错综", "同情；怜悯"] },
  { id: 503, band: 5, word: "proliferate", phonetic: "/prəˈlɪfəreɪt/", correct: "激增；迅速扩散", distractors: ["拖延；耽搁", "宣布；声明", "延长；拖长"] },
  { id: 504, band: 5, word: "volatility", phonetic: "/ˌvɒləˈtɪləti/", correct: "剧烈波动；易变性", distractors: ["活力；生命力", "合法性；有效性", "脆弱性；弱点"] },
  { id: 505, band: 5, word: "serendipity", phonetic: "/ˌserənˈdɪpəti/", correct: "机缘巧合；意外发现", distractors: ["宁静；安详", "严厉；严重性", "团结；一致"] },
  { id: 506, band: 5, word: "jurisdiction", phonetic: "/ˌdʒʊərɪsˈdɪkʃn/", correct: "司法管辖权；权限范围", distractors: ["正当理由；辩护", "判断力；判决", "并列；并置"] },
  { id: 507, band: 5, word: "catalyst", phonetic: "/ˈkætəlɪst/", correct: "催化剂；促成因素", distractors: ["灾难；大祸", "目录；编目", "类别；范畴"] },
  { id: 508, band: 5, word: "inertia", phonetic: "/ɪˈnɜːʃə/", correct: "惯性；惰性；停滞", distractors: ["洞察力；顿悟", "完整；正直", "推理；推断"] },
  { id: 509, band: 5, word: "culprit", phonetic: "/ˈkʌlprɪt/", correct: "罪魁祸首；肇事者", distractors: ["教派；狂热崇拜", "培养物；文化", "顶点；高潮"] },
  { id: 510, band: 5, word: "ephemeral", phonetic: "/ɪˈfemərəl/", correct: "短暂的；转瞬即逝的", distractors: ["微妙的；超凡脱俗的", "外围的；次要的", "经验主义的"] },

  // Band 6 (~12300)
  { id: 601, band: 6, word: "obfuscate", phonetic: "/ˈɒbfʌskeɪt/", correct: "使模糊；故意混淆", distractors: ["迫使；施恩于", "遵守；奉行", "消除；彻底抹去"] },
  { id: 602, band: 6, word: "recalcitrant", phonetic: "/rɪˈkælsɪtrənt/", correct: "桀骜不驯的；顽固不化的", distractors: ["多余的；冗长的", "有弹性的；能复原的", "怀旧的；追忆的"] },
  { id: 603, band: 6, word: "equivocal", phonetic: "/ɪˈkwɪvəkl/", correct: "含糊其辞的；可作双解的", distractors: ["等价的；相等的", "平衡的；均衡的", "公平的；公正的"] },
  { id: 604, band: 6, word: "ostentatious", phonetic: "/ˌɒstenˈteɪʃəs/", correct: "炫耀的；卖弄的", distractors: ["顽固的；固执的", "表面上的；佯装的", "令人厌恶的"] },
  { id: 605, band: 6, word: "magnanimous", phonetic: "/mæɡˈnænɪməs/", correct: "宽宏大量的；大度的", distractors: ["一致同意的", "恶毒的；怀恶意的", "宏伟的；壮丽的"] },
  { id: 606, band: 6, word: "pernicious", phonetic: "/pəˈnɪʃəs/", correct: "极具破坏性的；暗中危害的", distractors: ["精确的；一丝不苟的", "坚持不懈的", "有洞察力的"] },
  { id: 607, band: 6, word: "sycophant", phonetic: "/ˈsɪkəfænt/", correct: "马屁精；阿谀奉承者", distractors: ["交响乐指挥", "怀疑论者", "慈善家；博爱者"] },
  { id: 608, band: 6, word: "capricious", phonetic: "/kəˈprɪʃəs/", correct: "反复无常的；善变的", distractors: ["宽敞的；容量大的", "谨慎的；小心的", "贪婪的；贪财的"] },
  { id: 609, band: 6, word: "quixotic", phonetic: "/kwɪkˈsɒtɪk/", correct: "不切实际的；堂吉诃德式的", distractors: ["机智敏锐的", "沉默寡言的", "充满异域风情的"] },
  { id: 610, band: 6, word: "ameliorate", phonetic: "/əˈmiːliəreɪt/", correct: "改善；改良（恶劣处境）", distractors: ["恶化；加剧", "融合；同化", "累计；积聚"] },
];

export interface VocabEstimate {
  estimatedWords: number;
  ieltsBand: string;
  examMatch: string;
  bandScores: { band: 1 | 2 | 3 | 4 | 5 | 6; correct: number; total: number; rate: number }[];
}

export function estimateVocabularySize(
  results: { band: 1 | 2 | 3 | 4 | 5 | 6; isCorrect: boolean }[]
): VocabEstimate {
  const bands: (1 | 2 | 3 | 4 | 5 | 6)[] = [1, 2, 3, 4, 5, 6];
  let totalEst = 0;
  const bandScores = bands.map((b) => {
    const items = results.filter((r) => r.band === b);
    const correct = items.filter((r) => r.isCorrect).length;
    const rate = items.length ? correct / items.length : 0;
    totalEst += Math.round(VOCAB_BAND_META[b].weightWords * rate);
    return { band: b, correct, total: items.length, rate: Math.round(rate * 100) };
  });

  const estimatedWords = Math.max(500, Math.round(totalEst / 50) * 50);

  let ieltsBand = "5.0";
  let examMatch = "高中 / 四级起步";
  if (estimatedWords >= 10500) {
    ieltsBand = "8.0–8.5";
    examMatch = "GRE / 专八 / 外刊无障碍";
  } else if (estimatedWords >= 8500) {
    ieltsBand = "7.5";
    examMatch = "托福 100+ / 雅思 7.5 水平";
  } else if (estimatedWords >= 6800) {
    ieltsBand = "7.0";
    examMatch = "雅思 7.0 / 考研高分水平";
  } else if (estimatedWords >= 5200) {
    ieltsBand = "6.5";
    examMatch = "六级高分 / 雅思 6.5 水平";
  } else if (estimatedWords >= 3800) {
    ieltsBand = "6.0";
    examMatch = "CET-4 熟练 / CET-6 达标";
  } else if (estimatedWords >= 2500) {
    ieltsBand = "5.5";
    examMatch = "CET-4 基础达标";
  }

  return { estimatedWords, ieltsBand, examMatch, bandScores };
}
