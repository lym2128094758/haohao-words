// Collocation Lab Master Dataset (Part 1: Tracks 1-3, 105 Collocations)
// Combined with collocations-extra.ts (Tracks 4-6, 105 Collocations) = 210 Exam Collocations

import { COLLOCATIONS_EXTRA } from "./collocations-extra";

export type CollocationTrackId =
  | "academic_writing"
  | "phrasal_verbs"
  | "ielts_listening"
  | "kaoyan_cloze"
  | "business_bec"
  | "science_tech";

export interface CollocationItem {
  id: string;
  track: CollocationTrackId;
  phrase: string;
  blanked: string;
  promptTemplate: string;
  meaningCn: string;
  distractors: [string, string, string];
  example: string;
  exampleCn: string;
  examTip: string;
  level: "四六级" | "雅思/托福" | "考研" | "商务/外刊" | "GRE/科研";
}

export interface CollocationTrackMeta {
  id: CollocationTrackId;
  name: string;
  short: string;
  tagline: string;
  badgeCls: string;
}

export const COLLOCATION_TRACKS: CollocationTrackMeta[] = [
  {
    id: "academic_writing",
    name: "学术写作高分搭配",
    short: "学术写作",
    tagline: "雅思/考研/托福大作文地道动宾搭配，告别中式直译",
    badgeCls: "bg-[#0066d6]/12 text-[#0055b8]",
  },
  {
    id: "phrasal_verbs",
    name: "一词多义动词短语",
    short: "动词短语",
    tagline: "put / turn / break / carry 等高频短语动词辨析",
    badgeCls: "bg-violet-500/12 text-violet-800",
  },
  {
    id: "ielts_listening",
    name: "雅思听口高频场景",
    short: "雅思听口",
    tagline: "校园、租房、旅游与日常地道习语搭配",
    badgeCls: "bg-emerald-500/12 text-emerald-800",
  },
  {
    id: "kaoyan_cloze",
    name: "考研完形介词陷阱",
    short: "考研完形",
    tagline: "adhere to vs. comply with 等完形/阅读高频固定介词",
    badgeCls: "bg-amber-500/14 text-amber-900",
  },
  {
    id: "business_bec",
    name: "商务职场与外刊",
    short: "商务外刊",
    tagline: "经济学人 / HBR / BEC 商业战略与运营高频搭配",
    badgeCls: "bg-sky-500/12 text-sky-800",
  },
  {
    id: "science_tech",
    name: "托福 GRE 科研实验",
    short: "科研实验",
    tagline: "Nature / 论文摘要高频实验动词与学科搭配",
    badgeCls: "bg-rose-500/12 text-rose-800",
  },
];

// Compact tuple builder to keep 210 entries crystal clear and strongly typed
export type RawCollocationTuple = [
  id: string,
  track: CollocationTrackId,
  phrase: string,
  blanked: string,
  promptTemplate: string,
  meaningCn: string,
  distractors: [string, string, string],
  exampleCn: string,
  examTip: string,
  level: CollocationItem["level"]
];

export function hydrateCollocations(rows: RawCollocationTuple[]): CollocationItem[] {
  return rows.map(([id, track, phrase, blanked, promptTemplate, meaningCn, distractors, exampleCn, examTip, level]) => ({
    id,
    track,
    phrase,
    blanked,
    promptTemplate,
    meaningCn,
    distractors,
    example: promptTemplate.replace("___", blanked),
    exampleCn,
    examTip,
    level,
  }));
}

const PART_1_TUPLES: RawCollocationTuple[] = [
  // ==================== 1. ACADEMIC WRITING (35) ====================
  ["aw-01", "academic_writing", "mitigate risks", "mitigate", "Practical policies are urgently needed to ___ the risks of rapid urban expansion.", "减轻/缓解风险", ["aggravate", "imitate", "migrate"], "亟需切实可行的政策来减轻城市快速扩张带来的风险。", "mitigate 后常接 risks / impacts / damage，切忌与形近词 migrate（迁徙）混淆。", "雅思/托福"],
  ["aw-02", "academic_writing", "attribute A to B", "attribute", "Analysts frequently ___ corporate stagnation to purely technical bottlenecks.", "把 A 归因于 B", ["contribute", "distribute", "tribute"], "分析师常把企业停滞归因于纯粹的技术瓶颈。", "attribute A to B（把 A 归因于 B）；contribute to 则是「促成、导致」，方向相反。", "考研"],
  ["aw-03", "academic_writing", "exert an influence on", "exert", "Peer communities ___ a profound influence on adolescents' career aspirations.", "对…施加深远影响", ["insert", "assert", "desert"], "同伴群体对青少年的职业志向施加着深远影响。", "地道搭配用 exert an influence / pressure on，替代低分表达 give an influence。", "雅思/托福"],
  ["aw-04", "academic_writing", "stem from", "stem", "Many chronic health problems ___ from sedentary lifestyles and processed diets.", "源于；由…引起", ["steer", "stream", "strip"], "许多慢性健康问题源于久坐生活方式与加工饮食。", "stem from = originate from，写作因果段极佳的动词短语。", "四六级"],
  ["aw-05", "academic_writing", "bridge the gap", "bridge", "Open online courses can help ___ the educational gap between urban and rural regions.", "弥合鸿沟/差距", ["break", "bring", "broaden"], "开放网络课程有助于弥合城乡之间的教育鸿沟。", "缩小差距地道说 bridge / narrow the gap，切忌直译 shorten the gap。", "四六级"],
  ["aw-06", "academic_writing", "strike a balance", "strike", "Regulators must ___ a pragmatic balance between innovation and privacy protection.", "在…之间取得平衡", ["hit", "beat", "knock"], "监管机构必须在创新与隐私保护之间取得务实平衡。", "strike a balance between A and B 为英语母语者最高频固定搭配。", "雅思/托福"],
  ["aw-07", "academic_writing", "pose a threat to", "pose", "Unchecked plastic runoff continues to ___ a severe threat to coastal ecosystems.", "对…构成威胁", ["post", "expose", "impose"], "不受控制的塑料径流持续对沿海生态系统构成严重威胁。", "构成威胁固定用 pose a threat / challenge / risk to，不可用 make a threat。", "四六级"],
  ["aw-08", "academic_writing", "pave the way for", "pave", "Early battery breakthroughs helped ___ the way for affordable electric aviation.", "为…铺平道路", ["pace", "paint", "pass"], "早期的电池突破为平价电动航空铺平了道路。", "pave 本义「铺路」，常用于科技与历史突破意义段。", "四六级"],
  ["aw-09", "academic_writing", "yield insights", "yield", "Longitudinal field studies often ___ valuable insights into consumer behavior.", "产出/提供深刻洞见", ["yell", "wield", "shield"], "纵向实地研究往往能产出关于消费者行为的宝贵洞见。", "yield 在学术文中作动词表「产出（结果/数据/洞见）」，远比 give 高级。", "GRE/科研"],
  ["aw-10", "academic_writing", "undermine confidence", "undermine", "Fabricated citations can severely ___ public confidence in scientific publishing.", "削弱/破坏信心", ["undertake", "underline", "underestimate"], "伪造引用会严重削弱公众对科学出版的信心。", "undermine（暗中挖墙脚/削弱）常搭配 confidence / trust / credibility。", "雅思/托福"],
  ["aw-11", "academic_writing", "bolster resilience", "bolster", "Diversified regional suppliers help ___ supply-chain resilience during crises.", "增强/巩固韧性", ["blister", "boast", "bother"], "多元化区域供应商有助于在危机期间巩固供应链韧性。", "bolster（加固支撑）是替代 strengthen / boost 的高分写作动词。", "商务/外刊"],
  ["aw-12", "academic_writing", "foster innovation", "foster", "Collaborative research environments ___ enduring innovation across disciplines.", "孕育/促进创新", ["fasten", "flatter", "falter"], "协作型研究环境能跨学科孕育持久创新。", "foster 常接 innovation / empathy / trust / growth，表达「培育滋养」。", "雅思/托福"],
  ["aw-13", "academic_writing", "alleviate poverty", "alleviate", "Targeted vocational training can effectively ___ rural poverty over the long run.", "缓解贫困/痛苦", ["elevate", "alienate", "allocate"], "精准职业培训能在长期内有效缓解乡村贫困。", "alleviate（减轻痛苦/贫困）注意别与 elevate（提升）拼混。", "雅思/托福"],
  ["aw-14", "academic_writing", "curb emissions", "curb", "Carbon pricing mechanisms are designed to ___ industrial greenhouse emissions.", "遏制/控制排放", ["curve", "cure", "carve"], "碳定价机制旨在遏制工业温室气体排放。", "curb（勒住马缰→遏制）高频搭配 emissions / inflation / spending。", "商务/外刊"],
  ["aw-15", "academic_writing", "reconcile differences", "reconcile", "Coordinated coastal policies seek to ___ ecological goals with local fisheries.", "调和/协调分歧", ["recognize", "recommend", "recollect"], "协同海岸政策力求协调生态目标与当地渔业生计。", "reconcile A with B：使看似矛盾的 A 与 B 达成和谐统一。", "GRE/科研"],
  ["aw-16", "academic_writing", "warrant scrutiny", "warrant", "Unexplained statistical anomalies always ___ closer independent scrutiny.", "值得/需要严格审视", ["warn", "wander", "weaken"], "无法解释的统计异常总是值得更严密的独立审视。", "warrant 作动词意为「使有必要、值得」，常接 scrutiny / attention / investigation。", "GRE/科研"],
  ["aw-17", "academic_writing", "carry weight", "carry", "Practical mastery should ___ equal weight alongside formal university diplomas.", "有分量/受重视", ["bear", "hold", "bring"], "实操精通应当与正规大学文凭具有同等分量。", "carry weight 是经济学人与考研真题常见地道短语，切忌直译 have weight。", "考研"],
  ["aw-18", "academic_writing", "at the expense of", "expense", "Economic prosperity should never come at the ___ of sustainable ecosystems.", "以牺牲…为代价", ["expand", "expert", "exposure"], "经济繁荣绝不应以牺牲可持续生态系统为代价。", "at the expense of = at the cost of，雅思环保与经济对比句必备。", "四六级"],
  ["aw-19", "academic_writing", "in light of", "light", "In ___ of recent climate data, coastal cities are revising flood barriers.", "鉴于；考虑到", ["sight", "line", "spite"], "鉴于近期气候数据，沿海城市正在修订防洪堤标准。", "in light of（鉴于新信息/证据）；in spite of 则是「尽管」，意思完全相反。", "考研"],
  ["aw-20", "academic_writing", "hinge on", "hinge", "Long-term profitability increasingly ___ on ecosystem coherence rather than isolated features.", "取决于；以…为关键", ["hang", "hint", "heal"], "长期盈利能力越来越取决于生态协同，而非孤立功能。", "hinge 原意「门铰链」，hinge on 比 depend on 更具学术分量。", "商务/外刊"],
  ["aw-21", "academic_writing", "give rise to", "rise", "Algorithmic echo chambers can give ___ to acute social polarization.", "引发；催生", ["raise", "arise", "reason"], "算法回音室可能催生剧烈的社会极化。", "固定搭配 give rise to + 名词，切忌错写成 give raise to。", "四六级"],
  ["aw-22", "academic_writing", "be conducive to", "conducive", "Quiet, distraction-free libraries are highly ___ to sustained deep reading.", "有助于；有利于", ["conclusive", "conductive", "consecutive"], "安静无干扰的图书馆非常有助于持续深度阅读。", "be conducive to（to 为介词，后接名词或动名词），辨析 consecutive（连续的）。", "雅思/托福"],
  ["aw-23", "academic_writing", "draw a distinction", "draw", "Philosophers ___ a sharp distinction between correlation and true causation.", "划清界限/做出区分", ["drag", "drop", "draft"], "哲学家在相关性与真正因果关系之间划清了界限。", "做出区分固定用 draw / make a distinction between A and B。", "考研"],
  ["aw-24", "academic_writing", "shed light on", "shed", "Ancient pollen grains ___ new light on prehistoric monsoon shifts.", "阐明；揭示新线索", ["shade", "shield", "share"], "远古花粉颗粒为史前季风变迁揭示了新线索。", "shed light on（投下光芒→阐明解释），科研与历史阅读极高频。", "雅思/托福"],
  ["aw-25", "academic_writing", "hold accountable", "accountable", "Transparent audit trails ___ autonomous systems accountable for factual errors.", "要求…承担责任", ["acceptable", "accessible", "adaptable"], "透明审计轨迹让自主系统对事实错误负责。", "hold sb./sth. accountable for sth. 是治理与 AI 伦理高频表达。", "商务/外刊"],
  ["aw-26", "academic_writing", "exacerbate inequality", "exacerbate", "Unregulated credential inflation can ___ existing socioeconomic inequality.", "加剧不平等/恶化问题", ["exaggerate", "excavate", "accelerate"], "不受控的学历通胀可能加剧既有的社会经济不平等。", "exacerbate（使恶化）≠ exaggerate（夸大），拼写极像，作文务必分清！", "GRE/科研"],
  ["aw-27", "academic_writing", "impose constraints on", "impose", "Flammable liquid electrolytes ___ strict constraints on fast-charging safety.", "对…施加限制", ["expose", "compose", "propose"], "易燃液态电解质对快充安全性施加了严格限制。", "impose constraints / limits / taxes on sth.：强加限制或规定。", "雅思/托福"],
  ["aw-28", "academic_writing", "reap the benefits", "reap", "Cities investing in rail corridors will ___ the long-term benefits of lower congestion.", "收获…的红利/益处", ["leap", "heap", "rip"], "投资轨交走廊的城市将收获拥堵降低的长期红利。", "reap the benefits / rewards of（原意收割庄稼→收获回报）。", "雅思/托福"],
  ["aw-29", "academic_writing", "weather the storm", "weather", "Firms with healthy cash reserves are better positioned to ___ economic storms.", "安然度过危机/风暴", ["whether", "wither", "wander"], "现金储备充裕的企业更有能力安然度过经济风暴。", "weather 作动词表「经受住、安然度过」，熟词僻义兼高分比喻。", "商务/外刊"],
  ["aw-30", "academic_writing", "level the playing field", "level", "Accessible digital libraries help ___ the playing field for first-generation scholars.", "创造公平竞争环境", ["leave", "lift", "lower"], "普惠数字图书馆有助于为初代大学生学者创造公平竞争环境。", "level 作动词表「使平坦、拉平」，英语评论最爱的公平隐喻。", "商务/外刊"],
  ["aw-31", "academic_writing", "tip the scales", "tip", "Lower battery costs could finally ___ the scales in favor of heavy electric freight.", "打破平衡/起决定作用", ["tap", "top", "trip"], "更低的电池成本最终可能打破天平，使重型电动货运占据优势。", "tip the scales in favor of：使天平向某方倾斜。", "商务/外刊"],
  ["aw-32", "academic_writing", "stand the test of time", "stand", "Well-crafted foundational monographs often ___ the test of time across decades.", "经受住时间考验", ["stay", "stick", "stop"], "潜心撰写的奠基性专著往往能跨越数十年经受住时间考验。", "stand the test of time 为地道固定表达，切忌直译 pass the test of time。", "四六级"],
  ["aw-33", "academic_writing", "err on the side of caution", "err", "When evaluating clinical AI tools, doctors rightly ___ on the side of caution.", "宁可谨慎行事", ["earn", "edge", "enter"], "在评估临床 AI 工具时，医生理应宁可审慎行事。", "err on the side of caution：宁偏谨慎毋冒进，高分议论文点睛短语。", "GRE/科研"],
  ["aw-34", "academic_writing", "catalyze transformation", "catalyze", "Open-source models can ___ rapid transformation across small research labs.", "催化/加速变革", ["categorize", "criticize", "centralize"], "开源模型能催化小型研究实验室的快速变革。", "catalyze（催化）源自 catalyst，比 speed up 更具学术张力。", "GRE/科研"],
  ["aw-35", "academic_writing", "entail trade-offs", "entail", "Every ambitious climate transition inevitably ___ complex economic trade-offs.", "必然牵涉/意味着权衡", ["retail", "detail", "curtail"], "每一场雄心勃勃的气候转型都必然牵涉复杂的经济权衡。", "entail（必然带来/需要）后常接 costs / risks / trade-offs / effort。", "GRE/科研"],

  // ==================== 2. PHRASAL VERBS (35) ====================
  ["pv-01", "phrasal_verbs", "put off", "off", "Heavy coastal gales forced organizers to put ___ the outdoor concert until Sunday.", "推迟；使反感", ["out", "away", "down"], "强海岸大风迫使主办方将户外音乐会推迟到周日。", "put off = postpone（推迟）；put out 则是「扑灭/发布」。", "四六级"],
  ["pv-02", "phrasal_verbs", "put up with", "up with", "Commuters refused to put ___ frequent train cancellations without transparent alerts.", "忍受；容忍", ["down to", "out of", "off with"], "通勤者拒绝在没有透明通知的情况下忍受频繁的列车取消。", "put up with = tolerate，雅思听力和完形超高频三词短语。", "四六级"],
  ["pv-03", "phrasal_verbs", "put forward", "forward", "The committee put ___ a practical proposal to expand community bike lanes.", "提出（建议/方案）", ["backward", "away", "through"], "委员会提出了一项扩建社区自行车道的务实提案。", "put forward = propose，学术写作和雅思口语皆适用。", "四六级"],
  ["pv-04", "phrasal_verbs", "carry out", "out", "Marine biologists carried ___ a decade-long restoration project in the estuary.", "执行；开展（实验/调查）", ["on", "over", "away"], "海洋生物学家在河口开展了一项长达十年的修复项目。", "carry out（执行任务/实验）≠ carry on（继续做某事）。", "四六级"],
  ["pv-05", "phrasal_verbs", "bring about", "about", "Widespread literacy brought ___ profound shifts in civic participation.", "引起；促成（变化）", ["up", "out", "down"], "识字率的普及引发了公民参与的深刻变革。", "bring about = cause / lead to；bring up 则是「抚养/提出话题」。", "四六级"],
  ["pv-06", "phrasal_verbs", "account for", "for", "Renewable sources now account ___ nearly thirty percent of regional electricity.", "占（比例）；解释原因", ["to", "with", "on"], "可再生能源目前占区域电力的近百分之三十。", "雅思小作文描述饼图占比必用 account for，同时还可表「解释说明」。", "雅思/托福"],
  ["pv-07", "phrasal_verbs", "turn down", "down", "She turned ___ a lucrative consulting offer to launch an independent lab.", "拒绝；调低（音量）", ["off", "away", "over"], "她拒绝了一份高薪咨询工作邀约，转而创办独立实验室。", "turn down = reject / decline，注意与 turn out（结果证明是）区分。", "四六级"],
  ["pv-08", "phrasal_verbs", "turn out", "out", "The seemingly minor software glitch turned ___ to stem from a leap-year bug.", "结果是；证明是", ["up", "in", "over"], "那个看似微小的软件故障结果源于一个闰年漏洞。", "turn out (to be) 表「出乎意料地证明是」，阅读叙事高频。", "四六级"],
  ["pv-09", "phrasal_verbs", "break down", "down", "Specialized microbes break ___ organic waste into reusable soil nutrients.", "分解；抛锚；崩溃", ["out", "into", "off"], "特定微生物将有机废物分解为可再利用的土壤养分。", "break down 在生物/化学文章中常考「分解」，口语中表「故障/情绪崩溃」。", "四六级"],
  ["pv-10", "phrasal_verbs", "break through", "through", "After years of dead ends, the team finally broke ___ the thermal noise barrier.", "突破（障碍/瓶颈）", ["out", "away", "up"], "历经多年瓶颈后，团队终于突破了热噪声壁垒。", "名词形式 breakthrough 即由该动词短语转化而来。", "四六级"],
  ["pv-11", "phrasal_verbs", "call off", "off", "Inspectors had to call ___ the bridge launch after spotting structural fatigue.", "取消（活动/计划）", ["out", "on", "for"], "检查员在发现结构疲劳后不得不取消了大桥通车仪式。", "call off = cancel；call for 则是「呼吁/需要」，完形常设互为干扰项！", "四六级"],
  ["pv-12", "phrasal_verbs", "come across", "across", "Archivists came ___ an unpublished medieval portolan chart in the basement.", "偶然发现；给人的印象", ["about", "around", "over"], "档案管理员在地下室偶然发现了一幅未发表的中世纪波特兰海图。", "come across = encounter by chance，也表「给人留下某种印象」。", "四六级"],
  ["pv-13", "phrasal_verbs", "come up with", "up with", "Students collaborated to come ___ an affordable passive-cooling roof design.", "想出（主意/方案）", ["down with", "out of", "in for"], "学生们协作想出了一种平价被动降温屋顶设计。", "come up with（提出方案）≠ come down with（染上小病）。", "四六级"],
  ["pv-14", "phrasal_verbs", "cut back on", "back on", "Households are cutting ___ single-use packaging to trim municipal landfill waste.", "削减；减少使用", ["off from", "out of", "down with"], "家庭正在减少一次性包装使用，以削减市政填埋垃圾。", "cut back on = cut down on，表「主动缩减开支或消耗」。", "雅思/托福"],
  ["pv-15", "phrasal_verbs", "fall through", "through", "The cross-border merger fell ___ after antitrust regulators raised objections.", "落空；失败告终", ["out", "behind", "apart"], "在反垄断监管机构提出异议后，这起跨境并购最终告吹。", "计划/交易泡汤用 fall through；人际闹翻用 fall out；落后用 fall behind。", "考研"],
  ["pv-16", "phrasal_verbs", "get across", "across", "Clear diagrams help scientists get complex climate models ___ to non-specialists.", "清楚传达；使被理解", ["along", "over", "away"], "清晰的图表有助于科学家将复杂的气候模型清楚传达给非专业读者。", "get sth. across (to sb.)：把核心观点讲明白。", "四六级"],
  ["pv-17", "phrasal_verbs", "give in to", "in to", "Editors refused to give ___ clickbait pressure at the cost of investigative depth.", "向…屈服/妥协", ["up on", "out to", "away to"], "编辑们拒绝为了点击量压力而屈服、牺牲深度调查。", "give in (to) 表「屈服」；give up 表「放弃」，完形常考二者差异。", "考研"],
  ["pv-18", "phrasal_verbs", "hold back", "back", "Fear of public embarrassment often holds junior engineers ___ from flagging risks.", "阻碍；抑制；退缩", ["on", "out", "up"], "对当众出丑的担忧常常阻碍初级工程师及时报告风险。", "hold sb. back from doing sth.：牵制/阻碍某人做某事。", "四六级"],
  ["pv-19", "phrasal_verbs", "keep up with", "up with", "Traditional curricula struggle to keep ___ the rapid cadence of AI research.", "跟上（节奏/步伐）", ["on with", "away from", "out of"], "传统课程体系难以跟上人工智能研究的飞速节奏。", "keep up with = keep pace with，写作与听力高频。", "四六级"],
  ["pv-20", "phrasal_verbs", "lay off", "off", "Rather than laying ___ veteran technicians, the factory retrained them for robotics.", "裁员；解雇", ["out", "down", "aside"], "工厂没有裁掉资深技师，而是重新培训他们操作机器人。", "lay off（裁员）≠ lay out（布局/规划）≠ lay down（制定规则）。", "商务/外刊"],
  ["pv-21", "phrasal_verbs", "look into", "into", "Independent auditors were appointed to look ___ the sudden surge in outage logs.", "调查；深入了解", ["after", "over", "up"], "独立审计员受命调查故障日志的突然激增。", "look into = investigate；look up 则是「查阅词典/好转」。", "四六级"],
  ["pv-22", "phrasal_verbs", "make up for", "up for", "Consistent daily review can easily make ___ a modest starting vocabulary.", "弥补；补偿", ["out of", "off with", "down to"], "坚持每日复盘完全可以弥补起步词汇量不高的不足。", "make up for = compensate for，作文励志/权衡段极实用。", "四六级"],
  ["pv-23", "phrasal_verbs", "pass down", "down", "Polynesian navigators passed ___ swell-reading techniques across generations.", "代代相传", ["out", "away", "off"], "波利尼西亚航海家将辨识海浪折射的技艺代代相传。", "pass down（传承）≠ pass out（昏倒/分发）≠ pass off（冒充）。", "雅思/托福"],
  ["pv-24", "phrasal_verbs", "phase out", "out", "Several European capitals plan to phase ___ diesel buses before 2030.", "逐步淘汰", ["in", "off", "over"], "多个欧洲首都计划在 2030 年前逐步淘汰柴油公交车。", "phase out（分阶段退出淘汰）对应反义词 phase in（分阶段引入）。", "商务/外刊"],
  ["pv-25", "phrasal_verbs", "pull off", "off", "Few observers expected the small crew to pull ___ a flawless orbital landing.", "成功完成（高难度之事）", ["out", "down", "over"], "很少有观察者预料到这支小团队能漂亮完成完美轨道着陆。", "pull off 口语与新闻极地道：历尽困难最终搞定。", "商务/外刊"],
  ["pv-26", "phrasal_verbs", "rule out", "out", "Early negative tests cannot completely rule ___ subtle environmental interference.", "排除（可能性）", ["over", "in", "off"], "早期的阴性检测结果无法完全排除细微的环境干扰。", "rule out = exclude the possibility of，科研与推理阅读常客。", "考研"],
  ["pv-27", "phrasal_verbs", "run into", "into", "Prototype solid-state cells frequently run ___ dendrite growth during fast charging.", "遭遇（困难）；偶遇", ["out of", "over", "down"], "固态电池原型在快充时常常遭遇枝晶生长难题。", "run into problems / obstacles：碰上棘手障碍。", "四六级"],
  ["pv-28", "phrasal_verbs", "set aside", "aside", "Disciplined learners set ___ twenty uninterrupted minutes each morning for dictation.", "拨出（时间/资金）；搁置", ["off", "out", "up"], "自律的学习者每天早晨都会拨出二十分钟不被打扰的时间进行听写。", "set aside time / budget：专门预留时间或资金。", "四六级"],
  ["pv-29", "phrasal_verbs", "spell out", "out", "The syllabus spells ___ grading rubrics and academic integrity policies clearly.", "详细阐明；讲清楚", ["off", "up", "over"], "课程大纲清晰阐明了评分细则与学术诚信政策。", "spell out = explain explicitly in detail，绝不仅是「拼写单词」。", "雅思/托福"],
  ["pv-30", "phrasal_verbs", "stand out", "out", "Coherent structure makes an argument stand ___ immediately to busy examiners.", "脱颖而出；显眼", ["by", "for", "up"], "连贯的结构能让论点在忙碌的考官面前立刻脱颖而出。", "stand out（突出）≠ stand for（代表/容忍）≠ stand by（袖手旁观/支持）。", "四六级"],
  ["pv-31", "phrasal_verbs", "take over", "over", "Automated routing tools gradually took ___ routine customer triage tasks.", "接管；取代", ["off", "up", "in"], "自动化路由工具逐渐接管了常规客户分流任务。", "take over（接管）≠ take up（开始从事/占据时间空间）。", "四六级"],
  ["pv-32", "phrasal_verbs", "take up", "up", "Learning a musical instrument takes ___ patience but strengthens adult neuroplasticity.", "占据（时间/精力）；开始学习", ["over", "after", "down"], "学习乐器耗费耐心，但能增强成人神经可塑性。", "take up 一词双义：既可表「开始新爱好」，也可表「占用空间/时间」。", "四六级"],
  ["pv-33", "phrasal_verbs", "wear off", "off", "The novelty of passive flashcards quickly wears ___ without active recall challenges.", "逐渐消退（药效/新鲜感）", ["out", "down", "away"], "如果没有主动回忆挑战，被动刷闪卡的新鲜感很快就会消退。", "wear off（感觉/药效褪去）≠ wear out（穿破/筋疲力尽）。", "考研"],
  ["pv-34", "phrasal_verbs", "work out", "out", "Engineers worked ___ a hybrid calibration formula that cut sensor drift in half.", "制定出；算出；锻炼", ["off", "over", "up"], "工程师推导出一种混合校准公式，将传感器漂移减半。", "work out 在科技语境表「解决/推算出」，口语表「健身」或「进展顺利」。", "四六级"],
  ["pv-35", "phrasal_verbs", "zero in on", "in on", "Diagnostic analytics allow students to zero ___ their exact recurring spelling traps.", "精准锁定；聚焦于", ["out on", "up to", "off at"], "诊断分析能让学生精准锁定自己反复踩坑的拼写陷阱。", "zero in on（原指瞄准镜归零→精准聚焦），外刊高频表达。", "商务/外刊"],

  // ==================== 3. IELTS LISTENING & SPEAKING (35) ====================
  ["il-01", "ielts_listening", "book in advance", "advance", "Adult day tickets cost only eighteen dollars if you book in ___ online.", "提前预订", ["ahead", "front", "prior"], "如果提前网上预订，成人日票仅需十八美元。", "雅思 Part 1/2 高频同义替换：book in advance = reserve beforehand。", "雅思/托福"],
  ["il-02", "ielts_listening", "refundable deposit", "refundable", "Visitors pay a small ___ deposit of forty-five dollars when renting an audio locker.", "可退还押金", ["returnable", "renewable", "reducible"], "访客租用储物柜时需支付四十五美元的可退还押金。", "押金可退固定搭配 refundable deposit（不可退 non-refundable）。", "雅思/托福"],
  ["il-03", "ielts_listening", "guided tour", "guided", "The museum offers a free ___ tour departing from the east foyer every hour.", "有导游讲解的游览", ["guiding", "directed", "led"], "博物馆每小时有一场从东门厅出发的免费导览游。", "注意用过去分词 guided tour，雅思 Part 2 景点介绍必考词组。", "雅思/托福"],
  ["il-04", "ielts_listening", "peak season", "peak", "Coastal ferries run twice as frequently during the summer ___ season.", "旺季（反义 off-peak）", ["top", "high", "crown"], "夏季旅游旺季期间，沿海渡轮班次翻倍。", "peak season / peak hours（高峰时段）与 off-peak（淡季/非高峰）成对出现。", "雅思/托福"],
  ["il-05", "ielts_listening", "opening hours", "opening", "Please check winter ___ hours before driving out to the botanical garden.", "开放/营业时间", ["open", "started", "working"], "驱车前往植物园前，请先核对冬季开放时间。", "英式英语说 opening hours，美式常说 business hours。", "雅思/托福"],
  ["il-06", "ielts_listening", "be eligible for", "eligible", "Full-time postgraduate students are ___ for a fifty-percent transit discount.", "有资格享有…", ["legible", "capable", "reliable"], "全日制研究生有资格享受五折公共交通优惠。", "eligible（符合资格的）≠ legible（字迹清晰可读的），极易拼混！", "雅思/托福"],
  ["il-07", "ielts_listening", "submit an application", "submit", "Candidates must ___ an online application before the tenth of May.", "提交申请", ["admit", "permit", "commit"], "申请人必须在五月十日前提交在线申请。", "提交表格/作业固定用 submit / hand in，不可用 send an application。", "四六级"],
  ["il-08", "ielts_listening", "within walking distance", "walking", "The new student hall lies within ___ distance of the central science library.", "步行可达范围内", ["walk", "walked", "foot"], "新建的学生宿舍位于中心科学图书馆步行可达范围内。", "雅思租房与地图题常考同义替换：nearby = within walking distance。", "雅思/托福"],
  ["il-09", "ielts_listening", "free of charge", "charge", "Parking around the community sports centre is completely free of ___ on Sundays.", "免费", ["cost", "fee", "price"], "周日社区体育中心周边停车完全免费。", "固定搭配 free of charge = complimentary，切忌写成 free of cost。", "雅思/托福"],
  ["il-10", "ielts_listening", "hand in an assignment", "hand in", "Remember to ___ your lab assignment electronically before Friday noon.", "上交（作业/报告）", ["hand out", "hand over", "hand down"], "请记得在周五中午前提交你的电子版实验作业。", "hand in（上交）vs. hand out（分发讲义），校园听力常考。", "四六级"],
  ["il-11", "ielts_listening", "conduct a survey", "conduct", "The undergraduate sociology group decided to ___ a survey on campus cycling habits.", "开展问卷调查", ["produce", "make", "construct"], "本科社会学小组决定就校园骑行习惯开展一项调查。", "开展调查/实验地道用 conduct / carry out a survey，忌用 do/make。", "雅思/托福"],
  ["il-12", "ielts_listening", "make an appointment", "make", "International students should ___ an appointment with the housing advisor first.", "预约会面", ["take", "set", "build"], "国际学生应先与住宿顾问预约会面。", "预约医生/顾问固定用 make an appointment（取消 cancel an appointment）。", "四六级"],
  ["il-13", "ielts_listening", "lost property", "property", "Anyone who left a raincoat on the shuttle should contact the ___ office.", "失物招领（英式）", ["belonging", "object", "luggage"], "在摆渡车上遗落雨衣的乘客请联系失物招领处。", "英式雅思听力常用 lost property office（美式用 lost and found）。", "雅思/托福"],
  ["il-14", "ielts_listening", "carry out fieldwork", "fieldwork", "Geography majors spent two weeks in Scotland carrying out coastal ___.", "开展实地考察", ["homework", "teamwork", "groundwork"], "地理专业学生在苏格兰花了两周时间开展海岸实地考察。", "fieldwork 为不可数名词，雅思 Part 3 师生讨论课题高频词。", "雅思/托福"],
  ["il-15", "ielts_listening", "broaden one's horizons", "horizons", "Living abroad during an exchange semester can genuinely broaden your ___.", "开阔眼界", ["borders", "views", "visions"], "交换学期在海外生活能真正开阔你的眼界。", "雅思口语旅游与教育话题经典高分搭配，注意 horizon 用复数。", "雅思/托福"],
  ["il-16", "ielts_listening", "strike up a conversation", "strike up", "Sitting at a shared cafe table makes it easy to ___ a conversation with locals.", "搭话/开启交谈", ["break up", "make up", "bring up"], "坐在咖啡馆共享长桌旁，很容易和当地人聊起来。", "strike up a conversation / friendship：自然地聊起来、结下友谊。", "雅思/托福"],
  ["il-17", "ielts_listening", "get the hang of", "hang", "Touch-typing feels awkward on day one, but you quickly get the ___ of it.", "掌握诀窍；摸清门道", ["hand", "hold", "hook"], "第一天练盲打会觉得别扭，但你很快就能摸清门道。", "雅思口语 Part 2 描述「学会一项新技能」极自然地道习语。", "雅思/托福"],
  ["il-18", "ielts_listening", "catch up with", "catch up", "I met an old college roommate over coffee to ___ with her recent research.", "叙旧；追赶上进度", ["keep up", "come up", "pick up"], "我和大学老室友喝咖啡叙旧，了解她最近的研究进展。", "口语表「久别叙旧」用 catch up with sb.，学习中表「补上落下的进度」。", "四六级"],
  ["il-19", "ielts_listening", "cost an arm and a leg", "leg", "Renting a studio right next to the financial district can cost an arm and a ___.", "极其昂贵；花一大笔钱", ["foot", "hand", "head"], "在金融区紧邻租一间单身公寓贵得离谱。", "雅思口语地道表达「太贵了」，替代单调的 very expensive。", "雅思/托福"],
  ["il-20", "ielts_listening", "once in a blue moon", "moon", "With busy hospital shifts, she only gets a full free weekend once in a blue ___.", "千载难逢；极少", ["sky", "night", "star"], "由于医院倒班繁忙，她极少能享有一个完整的空闲周末。", "雅思口语 Part 1 频率题替换 rarely 的地道习语。", "雅思/托福"],
  ["il-21", "ielts_listening", "play it by ear", "ear", "Because alpine weather shifts fast, hikers prefer to play it by ___ after lunch.", "见机行事；随机应变", ["eye", "hand", "heart"], "由于高山天气变化无常，徒步者更倾向于午饭后见机行事。", "原指音乐家不看谱凭耳朵即兴演奏，口语中表「不死板计划、随机应变」。", "雅思/托福"],
  ["il-22", "ielts_listening", "burn the midnight oil", "oil", "Before thesis submission, many postgraduates end up burning the midnight ___.", "挑灯夜战；熬夜苦读", ["lamp", "fire", "light"], "论文提交前，许多研究生最后都免不了熬夜挑灯夜战。", "口语学习类话题高分习语，注意用 oil 而非 lamp。", "雅思/托福"],
  ["il-23", "ielts_listening", "be on the same page", "page", "A five-minute morning huddle keeps the entire design team on the same ___.", "达成共识；步调一致", ["line", "side", "sheet"], "五分钟的晨会能让整个设计团队保持步调一致。", "口语职场与团队合作话题高频地道短语。", "商务/外刊"],
  ["il-24", "ielts_listening", "lose track of time", "track", "Whenever I get absorbed in a gripping novel, I completely lose ___ of time.", "忘记时间流逝", ["trace", "trail", "count"], "每当我沉浸在一本扣人心弦的小说里，就会完全忘记时间流逝。", "lose track of time / sth.：失去对时间/线索的追踪。", "雅思/托福"],
  ["il-25", "ielts_listening", "keep an eye on", "eye", "Could you keep an ___ on my backpack while I grab a boarding pass?", "照看；密切留意", ["ear", "arm", "edge"], "我去取登机牌时，你能帮我照看一下背包吗？", "日常与商务均可：照看行李，或密切关注市场动态。", "四六级"],
  ["il-26", "ielts_listening", "make ends meet", "ends", "Rising housing costs have made it harder for young graduates to make ___ meet.", "勉强维持生计；收支平衡", ["both", "edges", "bills"], "不断攀升的住房成本让年轻毕业生更难维持收支平衡。", "固定习语 make ends meet（首尾相接→收支打平），注意 ends 用复数。", "雅思/托福"],
  ["il-27", "ielts_listening", "out of the question", "question", "Without an external grant, renovating the historic auditorium was out of the ___.", "绝不可能；免谈", ["doubt", "problem", "answer"], "如果没有外部资助，翻修这座历史悠久的礼堂绝无可能。", "警惕陷阱！out of the question = impossible；out of question 才是「毫无疑问」！", "考研"],
  ["il-28", "ielts_listening", "spare time", "spare", "In her ___ time, she volunteers at an urban wetland bird-ringing station.", "业余空闲时间", ["empty", "extra", "blank"], "业余时间里，她在城市湿地鸟类环志站做志愿者。", "in one's spare / free time，切忌直译 in empty time。", "四六级"],
  ["il-29", "ielts_listening", "cancel a reservation", "reservation", "Guests may cancel a hotel ___ without penalty up to forty-eight hours beforehand.", "取消预订", ["preservation", "conservation", "observation"], "宾客可在入住前四十八小时内免费取消酒店预订。", "辨析四胞胎：reservation（预订）、preservation（保存）、conservation（环保）。", "雅思/托福"],
  ["il-30", "ielts_listening", "membership fee", "membership", "Families enjoy a discounted annual ___ fee at the neighbourhood swimming pool.", "会员费", ["member", "members", "belonging"], "家庭在社区游泳馆可享受折扣年度会员费。", "雅思 Part 1 俱乐部报名高频复合名词：membership fee / registration fee。", "雅思/托福"],
  ["il-31", "ielts_listening", "public transport", "transport", "Expanding reliable public ___ is the quickest way to curb urban rush-hour traffic.", "公共交通", ["transfer", "transmit", "translate"], "扩展可靠的公共交通是缓解城市高峰拥堵的最快途径。", "英式用 public transport（不可数），美式常用 public transportation。", "四六级"],
  ["il-32", "ielts_listening", "take notes", "notes", "Active listeners ___ structured notes instead of transcribing every single word.", "记笔记", ["write", "put", "draw"], "主动倾听者会记结构化笔记，而不是逐字抄录每个词。", "记笔记固定用 take / make notes（notes 通常用复数）。", "四六级"],
  ["il-33", "ielts_listening", "deadline for registration", "deadline", "The strict ___ for early conference registration falls on the twelfth of July.", "报名截止日期", ["endline", "timeline", "headline"], "会议早鸟报名的严格截止日期在七月十二日。", "搭配 meet / miss / extend a deadline（赶上/错过/延长截止日期）。", "雅思/托福"],
  ["il-34", "ielts_listening", "hit the books", "books", "With finals two weeks away, everyone in the dorm started hitting the ___.", "开始用功读书", ["desk", "notes", "library"], "离期末考试还有两周，宿舍里所有人都开始发奋苦读了。", "口语地道短语 hit the books = study intensely。", "雅思/托福"],
  ["il-35", "ielts_listening", "check in", "in", "Online passengers can check ___ twenty-four hours prior to international departure.", "办理登机/入住手续", ["out", "up", "off"], "国际航班乘客可在起飞前二十四小时网上办理值机。", "check in（办理入住/值机）vs. check out（退房/结账查看）。", "四六级"],
];

export const COLLOCATIONS_PART_1: CollocationItem[] = hydrateCollocations(PART_1_TUPLES);
export const ALL_COLLOCATIONS: CollocationItem[] = [
  ...COLLOCATIONS_PART_1,
  ...COLLOCATIONS_EXTRA,
];
