// Polysemy Exam Trap Master Dataset (Part 1: Categories 1-3, 90 Entries)
// Combined with polysemy-extra.ts (Categories 4-5, 60 Entries) = 150 High-Yield Polysemy Traps

import { POLYSEMY_EXTRA } from "./polysemy-extra";

export type PolysemyCategoryId =
  | "verb_shift"
  | "adj_shift"
  | "noun_shift"
  | "academic_trap"
  | "economist_idiom";

export interface PolysemyItem {
  id: string;
  category: PolysemyCategoryId;
  word: string;
  phonetic: string;
  commonMeaning: string;
  examPos: string;
  examMeaning: string;
  extraDistractors: [string, string];
  commonExample: string;
  examExample: string;
  examExampleCn: string;
  memoryHook: string;
  level: "四六级" | "考研" | "雅思/托福" | "外刊/GRE";
}

export interface PolysemyCategoryMeta {
  id: PolysemyCategoryId;
  name: string;
  short: string;
  tagline: string;
  badgeCls: string;
}

export const POLYSEMY_CATEGORIES: PolysemyCategoryMeta[] = [
  {
    id: "verb_shift",
    name: "名词动用与动词僻义",
    short: "动词僻义",
    tagline: "address / harbor / weather / table 等考场动词高频变身",
    badgeCls: "bg-[#0066d6]/12 text-[#0055b8]",
  },
  {
    id: "adj_shift",
    name: "形容词熟词僻义",
    short: "形容词僻义",
    tagline: "seasoned / novel / sound / telling / steep 等阅读精准语义",
    badgeCls: "bg-violet-500/12 text-violet-800",
  },
  {
    id: "noun_shift",
    name: "名词考场引申僻义",
    short: "名词僻义",
    tagline: "bill / faculty / discipline / ground / figure 等社科核心义",
    badgeCls: "bg-emerald-500/12 text-emerald-800",
  },
  {
    id: "academic_trap",
    name: "学术逻辑与法政僻义",
    short: "学术法政",
    tagline: "appreciate / arrest / compromise / entertain / check 等真题高频坑",
    badgeCls: "bg-amber-500/14 text-amber-900",
  },
  {
    id: "economist_idiom",
    name: "外刊商业与经济僻义",
    short: "外刊商业",
    tagline: "float / hedge / liquid / margin / premium / quarter 等财经高频义",
    badgeCls: "bg-rose-500/12 text-rose-800",
  },
];

export type RawPolysemyTuple = [
  id: string,
  category: PolysemyCategoryId,
  word: string,
  phonetic: string,
  commonMeaning: string,
  examPos: string,
  examMeaning: string,
  extraDistractors: [string, string],
  commonExample: string,
  examExample: string,
  examExampleCn: string,
  memoryHook: string,
  level: PolysemyItem["level"]
];

export function hydratePolysemy(rows: RawPolysemyTuple[]): PolysemyItem[] {
  return rows.map(
    ([
      id,
      category,
      word,
      phonetic,
      commonMeaning,
      examPos,
      examMeaning,
      extraDistractors,
      commonExample,
      examExample,
      examExampleCn,
      memoryHook,
      level,
    ]) => ({
      id,
      category,
      word,
      phonetic,
      commonMeaning,
      examPos,
      examMeaning,
      extraDistractors,
      commonExample,
      examExample,
      examExampleCn,
      memoryHook,
      level,
    })
  );
}

const PART_1_TUPLES: RawPolysemyTuple[] = [
  // ==================== 1. VERB SHIFT (30) ====================
  ["vs-01", "verb_shift", "address", "/əˈdres/", "n. 地址", "v.", "着手处理；向…发表演讲", ["邮寄信件", "穿衣打扮"], "Write your return address on the envelope.", "Municipal planners must address urban heat islands before summer peaks.", "市政规划者必须在夏季高峰前着手解决城市热岛问题。", "「把信件直接指向收件人」→「直面并着手处理某问题 / 直接向听众致辞」。", "考研"],
  ["vs-02", "verb_shift", "harbor", "/ˈhɑːbə(r)/", "n. 港口", "v.", "心怀（怀疑/怨恨）；庇护", ["停泊船只", "建造堤坝"], "Fishing boats returned to the harbor at dusk.", "Many skeptics still harbor doubts about single-strain probiotic claims.", "许多怀疑者仍对单一菌株益生菌的宣传心存疑虑。", "「港口藏船」→「内心藏匿某种情绪或念头（doubts / resentment）」。", "考研"],
  ["vs-03", "verb_shift", "coin", "/kɔɪn/", "n. 硬币", "v.", "创造（新词或新表达）", ["铸造金属", "赚取零钱"], "He dropped a silver coin into the ticket machine.", "Sociologists coined the term 'credential inflation' in the late twentieth century.", "社会学家在二十世纪末创造了「学历通胀」这一术语。", "「像铸造新硬币一样打造新词汇」→ coin a term / phrase。", "雅思/托福"],
  ["vs-04", "verb_shift", "weather", "/ˈweðə(r)/", "n. 天气", "v.", "安然度过（危机）；风化", ["预报气象", "更换季节"], "The mountain weather shifts from sun to hail quickly.", "Companies with diverse suppliers can weather abrupt maritime shocks.", "拥有多元化供应商的企业能够安然度过突如其来的海运冲击。", "「船只顶着恶劣天气航行过去」→ 经受住风暴或危机。", "考研"],
  ["vs-05", "verb_shift", "table", "/ˈteɪbl/", "n. 桌子", "v.", "搁置（美）；正式提交议案（英）", ["摆放餐具", "绘制表格"], "Put the map flat on the wooden table.", "Lawmakers decided to table the controversial zoning bill until autumn.", "立法者决定将这项有争议的分区法案搁置至秋季再议。", "把议题「放到桌面上（英：提交讨论）」或「暂放桌上不动（美：搁置）」。", "外刊/GRE"],
  ["vs-06", "verb_shift", "champion", "/ˈtʃæmpiən/", "n. 冠军", "v.", "大力拥护；捍卫（理念/事业）", ["赢得奖杯", "击败对手"], "She became the national chess champion at nineteen.", "Spatial researchers champion periodic unassisted map-reading exercises.", "空间研究者大力提倡定期进行无辅助地图定向训练。", "古代「替弱者出战的骑士/冠军」→ 挺身捍卫某项主张。", "考研"],
  ["vs-07", "verb_shift", "bridge", "/brɪdʒ/", "n. 桥梁", "v.", "弥合（分歧）；填补（空白）", ["跨越河谷", "修建拱门"], "Pedestrians crossed the stone bridge at sunrise.", "Semi-solid hybrids will bridge the commercial gap while factory yields mature.", "半固态混合电池将在工艺良率成熟前填补商业空白。", "「在两岸间架桥」→ 连接断层、弥合鸿沟。", "四六级"],
  ["vs-08", "verb_shift", "channel", "/ˈtʃænl/", "n. 频道；海峡", "v.", "将（资金/精力）引导至", ["切换电视", "挖掘沟渠"], "Which television channel broadcasts the documentary?", "Public funds should be channeled into rural literacy and clean transit.", "公共资金应当被引导投入乡村读写教育与清洁交通领域。", "「借水道引流」→ 定向输送资源或引导情绪。", "雅思/托福"],
  ["vs-09", "verb_shift", "doctor", "/ˈdɒktə(r)/", "n. 医生", "v.", "篡改；伪造（数据/图片）", ["诊治病人", "开具处方"], "Consult a doctor if the fever persists.", "Auditors discovered that a rogue lab had doctored key microscopy images.", "审核人员发现一家违规实验室篡改了关键显微图像。", "「给东西做手脚‘动手术’」→ 暗中篡改数据或账目（贬义）。", "外刊/GRE"],
  ["vs-10", "verb_shift", "engineer", "/ˌendʒɪˈnɪə(r)/", "n. 工程师", "v.", "精心策划；基因改造/设计构建", ["修理机器", "驾驶列车"], "Her sister works as a structural engineer.", "Activists helped engineer a bipartisan compromise on wetland conservation.", "环保人士精心促成了一项关于湿地保护的跨党派妥协方案。", "「像设计精密工程一样幕后筹划」→ 精心设计或促成。", "考研"],
  ["vs-11", "verb_shift", "field", "/fiːld/", "n. 田野；领域", "v.", "应对/回答（难题）；派出（队员）", ["耕种农田", "划定边界"], "Wildflowers covered the sunlit meadow field.", "The spokesperson calmly fielded sharp questions from investigative reporters.", "发言人从容应对了调查记者的犀利提问。", "原指棒球「接住飞来的球」→ 灵活接招并回答尖锐提问。", "外刊/GRE"],
  ["vs-12", "verb_shift", "floor", "/flɔː(r)/", "n. 地板；楼层", "v.", "使震惊/难倒；把油门踩到底", ["铺设木板", "清扫地面"], "The seminar room is on the fourth floor.", "Her unexpected mathematical counterexample completely floored the panel.", "她出人意料的数学反例让评审团彻底震惊语塞。", "「一拳击倒在地板上」→ 令对手措手不及、彻底震住。", "外刊/GRE"],
  ["vs-13", "verb_shift", "fuel", "/ˈfjuːəl/", "n. 燃料", "v.", "助长；火上浇油；刺激增长", ["加注汽油", "开采煤炭"], "Hydrogen fuel cells emit only water vapor.", "Metric-driven competition has fueled journal inflation across academia.", "指标驱动的竞争助长了整个学术界的期刊膨胀。", "「往火里添燃料」→ 刺激情绪、通胀或某种趋势愈演愈烈。", "考研"],
  ["vs-14", "verb_shift", "head", "/hed/", "n. 头部", "v.", "领导/主管（部门）；朝…行进", ["点头示意", "佩戴头盔"], "He nodded his head in quiet agreement.", "A veteran epidemiologist will head the new regional health commission.", "一位资深流行病学家将掌管新成立的区域卫生委员会。", "「居于首位当领头人」→ 担任负责人、领衔。", "四六级"],
  ["vs-15", "verb_shift", "house", "/haʊs/", "n. 房子", "v.", "收藏；安置；容纳（机构/设备）", ["建造住宅", "出租房间"], "They bought a brick house near the park.", "The restored warehouse now houses over ten thousand archival maps.", "翻修后的仓库如今收藏着超过一万张历史档案地图。", "「给物品或机构提供屋檐」→ 存放、容纳、安置。", "雅思/托福"],
  ["vs-16", "verb_shift", "mirror", "/ˈmɪrə(r)/", "n. 镜子", "v.", "如实反映；与…极其相似", ["擦拭玻璃", "梳妆照镜"], "She glanced briefly in the hallway mirror.", "Local housing trends closely mirror shifts in remote-work adoption.", "当地房价走势如实反映了远程办公普及率的变化。", "「像镜面一样映照」→ 精准反映或映射某种规律。", "雅思/托福"],
  ["vs-17", "verb_shift", "milk", "/mɪlk/", "n. 牛奶", "v.", "榨取；充分利用（榨干红利）", ["挤取鲜奶", "冲泡饮品"], "Pour warm milk over the oats.", "Legacy studios tried to milk the aging franchise with endless sequels.", "传统制片厂试图用没完没了的续集榨干这个老牌 IP 的剩余价值。", "「反复挤奶直到挤干」→ 过度榨取利润、同情或流量（贬义）。", "外刊/GRE"],
  ["vs-18", "verb_shift", "mount", "/maʊnt/", "n. 山峰", "v.", "逐步增加；发起（运动/攻势）", ["攀登山顶", "骑上马背"], "Snow lingered on Mount Fuji in May.", "Pressure is mounting on platforms to disclose algorithmic ranking rules.", "要求平台披露算法排序规则的压力正不断累积。", "「向上攀升堆积」→ 压力/债务不断上升，或组织发起行动。", "考研"],
  ["vs-19", "verb_shift", "nurse", "/nɜːs/", "n. 护士", "v.", "心怀（怨恨/希望）；悉心培育", ["注射药物", "值班查房"], "The nurse checked the patient's dosage carefully.", "For years he quietly nursed an ambition to compose orchestral scores.", "多年来他一直默默怀揣着创作管弦乐总谱的志向。", "「像看护婴儿一样长期呵护」→ 长期怀有某种梦想或积怨。", "外刊/GRE"],
  ["vs-20", "verb_shift", "pocket", "/ˈpɒkɪt/", "n. 口袋", "v.", "私吞；轻易赚得（利润/奖金）", ["缝制衣袋", "掏出钥匙"], "Keep your transit card in your front pocket.", "Intermediaries pocketed hefty brokerage fees without adding real value.", "中间商未创造实质价值却轻松装走了高额经纪费。", "「直接塞进自己口袋」→ 轻易捞钱或中饱私囊。", "外刊/GRE"],
  ["vs-21", "verb_shift", "police", "/pəˈliːs/", "n. 警察", "v.", "监管；监督巡查（秩序/合规）", ["逮捕嫌犯", "拨打报警"], "Police directed traffic around the parade.", "Independent ethics boards are tasked with policing clinical data integrity.", "独立伦理委员会负责监管临床数据的真实完整性。", "「像警察巡逻维持秩序一样」→ 强制监管合规。", "考研"],
  ["vs-22", "verb_shift", "scale", "/skeɪl/", "n. 规模；鳞片；天平", "v.", "攀登；按比例放大/缩减", ["称量重量", "刮除鱼鳞"], "The map is drawn to a precise scale.", "Open frameworks help small teams scale inference workloads smoothly.", "开放框架帮助小团队平稳扩展推理工作负载规模。", "「沿标尺阶梯向上爬」→ 攀登峭壁或扩大业务/系统规模。", "商务/外刊".replace("商务/外刊", "外刊/GRE") as "外刊/GRE"],
  ["vs-23", "verb_shift", "school", "/skuːl/", "n. 学校", "v.", "严格训练；教育养成（习惯）", ["报名入学", "修建校舍"], "Primary school starts at eight thirty.", "Decades of fieldwork schooled her in reading subtle coastal currents.", "数十年的实地考察把她训练成辨识细微近岸洋流的行家。", "「把人放进学校打磨」→ 严格历练、训练有素（well-schooled in）。", "外刊/GRE"],
  ["vs-24", "verb_shift", "shoulder", "/ˈʃəʊldə(r)/", "n. 肩膀", "v.", "承担（重任/成本/指责）", ["耸起双肩", "背包出行"], "She tapped him lightly on the shoulder.", "Younger workers increasingly shoulder the fiscal cost of aging populations.", "年轻劳动者正越来越多地承担人口老龄化的财政成本。", "「用肩膀扛起重担」→ 担起责任或沉重成本。", "考研"],
  ["vs-25", "verb_shift", "stomach", "/ˈstʌmək/", "n. 胃；肚子", "v.", "忍受；吞下（不快或风险）", ["消化食物", "缓解胃痛"], "Avoid swimming on a completely full stomach.", "Conservative investors could not stomach the sharp quarterly swings.", "保守型投资者无法忍受剧烈的季度净值波动。", "「胃里咽得下去」→ 心理上能够承受、忍受（多用于否定/疑问句）。", "外刊/GRE"],
  ["vs-26", "verb_shift", "tailor", "/ˈteɪlə(r)/", "n. 裁缝", "v.", "量身定制；专门调整适配", ["缝补西装", "测量布料"], "The tailor shortened the wool coat sleeves.", "Adaptive software tailors review intervals to each learner's memory curve.", "自适应软件能根据每位学习者的记忆曲线量身定制复习间隔。", "「像裁缝量体裁衣一样」→ tailor A to B 精准定制。", "雅思/托福"],
  ["vs-27", "verb_shift", "tap", "/tæp/", "n. 水龙头；轻拍", "v.", "开发利用（资源/潜力）；窃听", ["拧开水阀", "敲击桌面"], "Turn off the kitchen tap after rinsing.", "Coastal towns are eager to tap offshore wind energy for green hydrogen.", "沿海城镇正急于开发利用海上风能来制取绿氢。", "「给木桶/地下脉络开孔引流」→ 挖掘尚未开发的潜能或市场（tap into）。", "考研"],
  ["vs-28", "verb_shift", "voice", "/vɔɪs/", "n. 声音", "v.", "公开表达（担忧/异议）", ["大声朗读", "录制配音"], "Her calm voice reassured the nervous audience.", "Frontline nurses felt safe enough to voice concerns about dosage labels.", "一线护士感到足够安全，敢于公开表达对用药剂量标签的担忧。", "「给想法配上声音」→ voice concerns / objections / support。", "四六级"],
  ["vs-29", "verb_shift", "weigh", "/weɪ/", "v. 称重", "v.", "权衡利弊；对…构成沉重负担", ["测量体重", "装袋计价"], "Each carry-on parcel must weigh under five kilograms.", "Policy makers must weigh short-term fiscal pain against long-term resilience.", "政策制定者必须权衡短期财政阵痛与长期系统韧性。", "「放在天平两端称量」→ weigh A against B 审慎权衡。", "考研"],
  ["vs-30", "verb_shift", "yield", "/jiːld/", "v. 屈服；让路", "v.", "产出（数据/结果/收益）", ["停车让行", "放弃抵抗"], "Drivers must yield to pedestrians at crosswalks.", "Early clinical trials yielded equivocal outcomes requiring a larger cohort.", "早期临床试验产出了模棱两可的结果，需要更大规模队列验证。", "科研与经济高频义：产出农作物、投资回报或实验结论。", "考研"],

  // ==================== 2. ADJ SHIFT (30) ====================
  ["as-01", "adj_shift", "seasoned", "/ˈsiːznd/", "adj. 加了调料的", "adj.", "经验丰富的；老练的", ["季节性的", "容易变质的"], "Roast the potatoes with seasoned olive oil.", "Even seasoned alpine climbers respect the capricious mountain weather.", "就连经验丰富的高山攀登者也敬畏变幻莫测的山地气候。", "「经受过四季寒暑历练的」→ 久经沙场、老道娴熟的。", "外刊/GRE"],
  ["as-02", "adj_shift", "novel", "/ˈnɒvl/", "n. 长篇小说", "adj.", "新颖的；前所未有的", ["虚构的", "浪漫的"], "She finished reading the historical novel overnight.", "Solid-state battery stacks demand novel pressure controls during charging.", "固态电池堆叠在充电期间需要前所未有的新型压力控制。", "拉丁词根 nov-（新）：novel 形容词本义就是「新奇的」，小说原指「新体故事」。", "考研"],
  ["as-03", "adj_shift", "sound", "/saʊnd/", "n. 声音", "adj.", "健全合理的；可靠的；酣畅的", ["响亮的", "悦耳的"], "The acoustic waves travel faster in water.", "Their climate projection rests on sound statistical methodology.", "他们的气候预测建立在严谨可靠的统计学方法论之上。", "古英语 gesund（健康完好）→ 逻辑严密无懈可击（sound judgment / advice）。", "考研"],
  ["as-04", "adj_shift", "critical", "/ˈkrɪtɪkl/", "adj. 批评挑剔的", "adj.", "至关重要的；危急的；批判性的", ["严厉的", "消极的"], "Critics were vocal about the film's pacing.", "Error feedback and sleep are critical to adult synaptic reorganization.", "纠错反馈与睡眠对成人突触重组至关重要。", "源自 crisis（转折点）→ 决定成败的关键节点（critical role / condition）。", "四六级"],
  ["as-05", "adj_shift", "steep", "/stiːp/", "adj. 陡峭的", "adj.", "（价格/跌幅/门槛）过高的、急剧的", ["湿滑的", "狭窄的"], "The winding trail climbs a steep granite ridge.", "Early adopters faced a steep learning curve and high subscription fees.", "早期用户面临陡峭的学习曲线与高昂的订阅费用。", "「像悬崖一样直上直下」→ 价格高昂或变化幅度极大。", "雅思/托福"],
  ["as-06", "adj_shift", "acute", "/əˈkjuːt/", "adj. 锐角的；敏锐的", "adj.", "（问题/短缺）严峻紧迫的；急性的", ["微小的", "缓慢的"], "An acute angle measures under ninety degrees.", "Coastal cities face an acute shortage of affordable mid-rise housing.", "沿海城市正面临平价中层住房的严峻短缺。", "词根 acu-（针尖）→ 尖锐刺痛、刻不容缓的严峻危机。", "考研"],
  ["as-07", "adj_shift", "fine", "/faɪn/", "adj. 很好的；晴朗的", "adj.", "细微精确的；细颗粒的；n. 罚款", ["宽大的", "昂贵的"], "We enjoyed a fine spring afternoon outdoors.", "A fine distinction separates healthy skepticism from stubborn denial.", "健康的怀疑精神与固执的否认之间存在微妙而精准的界线。", "「打磨到极致精细」→ fine dust（微尘）、fine line（微妙界线）。", "考研"],
  ["as-08", "adj_shift", "flat", "/flæt/", "adj. 平坦的；n. 公寓", "adj.", "（增长）停滞持平的；直截了当的", ["光滑的", "低矮的"], "Lay the blueprint flat across the desk.", "Retail sales stayed flat throughout the first two quarters of the year.", "今年前两个季度零售销售额始终停滞持平。", "「曲线走成一条水平直线」→ 经济/销量零增长，或断然拒绝（flat refusal）。", "外刊/GRE"],
  ["as-09", "adj_shift", "game", "/ɡeɪm/", "n. 游戏；比赛", "adj.", "愿意尝试的；鼓足勇气迎战的", ["有趣的", "好胜的"], "The team won the final championship game.", "If you're game for a brisk five-kilometer hike, let's leave at dawn.", "如果你愿意来一场畅快的五公里徒步，咱们黎明就出发。", "口语与外刊地道用法：be game (for sth.) = willing and eager to try。", "外刊/GRE"],
  ["as-10", "adj_shift", "grave", "/ɡreɪv/", "n. 坟墓", "adj.", "极其严肃的；危重严峻的", ["阴森的", "古老的"], "Fresh flowers rested beside the stone grave.", "Data breaches in hospital networks carry grave regulatory consequences.", "医院网络数据泄露会带来极其严重的合规后果。", "拉丁词根 grav-（沉重，同 gravity）→ 沉重严峻的危机或神情。", "考研"],
  ["as-11", "adj_shift", "gross", "/ɡrəʊs/", "adj. 恶心的；粗俗的", "adj.", "总的（税前/毛）；极其明显的", ["净剩的", "微弱的"], "The damp locker room smelled rather gross.", "Gross domestic product omits unpaid caregiving and ecological depletion.", "国内生产总值遗漏了无偿照护劳动与生态损耗。", "法语 gros（庞大整体）→ 未扣除成本的总额（gross income / GDP），反义 net。", "考研"],
  ["as-12", "adj_shift", "keen", "/kiːn/", "adj. 热衷渴望的", "adj.", "敏锐的；（竞争/痛感）激烈的", ["温和的", "迟钝的"], "She is keen to join the robotics seminar.", "Good editors possess a keen eye for subtle logical contradictions.", "优秀的编辑对细微的逻辑矛盾有着敏锐眼光。", "原义「刀刃锋利」→ 感官敏锐（keen insight）或寒风刺骨（keen wind）。", "四六级"],
  ["as-13", "adj_shift", "lean", "/liːn/", "v. 倾斜；倚靠", "adj.", "精简高效的；（年份）拮据萧条的", ["倾斜的", "疲惫的"], "Don't lean against the freshly painted rail.", "Under just-in-time logistics, lean warehouses trimmed idle capital.", "在准时制物流下，精益低库存仓库削减了闲置资金。", "「去脂精瘦无赘肉」→ 精益管理（lean startup / lean years 歉年）。", "外刊/GRE"],
  ["as-14", "adj_shift", "mean", "/miːn/", "v. 意思是；adj. 吝啬刻薄", "adj.", "平均的（n. 平均值）；出色的", ["无意义的", "低廉的"], "What does this archaic Greek root mean?", "Global mean surface temperatures hit a new instrumental record.", "全球平均地表温度创下了有仪器观测以来的新高。", "统计学核心词：mean（算术平均数）vs. median（中位数）。", "雅思/托福"],
  ["as-15", "adj_shift", "neat", "/niːt/", "adj. 整洁干净的", "adj.", "巧妙干练的；（酒）纯饮不加冰", ["单调的", "昂贵的"], "Keep your study desk neat before exams.", "The author offers a neat solution to the century-old scheduling puzzle.", "作者为这道百年调度难题给出了一个精巧利落的解法。", "「结构利落毫无冗余」→ 巧妙简洁的方案或论点。", "雅思/托福"],
  ["as-16", "adj_shift", "pale", "/peɪl/", "adj. 苍白的", "v./adj.", "相形见绌（pale in comparison）", ["透明的", "鲜艳的"], "He looked pale after the long overnight flight.", "Last year's gains pale beside the leap in inference-time reasoning.", "去年的进步与推理时算力扩展带来的跃升相比显得相形见绌。", "「在强光旁显得失色苍白」→ pale in comparison / pale beside。", "外刊/GRE"],
  ["as-17", "adj_shift", "plain", "/pleɪn/", "adj. 朴素的；n. 平原", "adj.", "显而易见的；直白坦率的", ["复杂的", "偏僻的"], "She wore a plain cotton shirt to the lab.", "In plain terms, opaque dashboards cannot replace frontline judgment.", "直白地说，黑箱仪表盘无法取代一线判断力。", "「一览无余像大平原」→ 清晰直白（plain English / in plain sight）。", "四六级"],
  ["as-18", "adj_shift", "raw", "/rɔː/", "adj. 生的（未煮熟）", "adj.", "原始未经处理的（数据/素材）", ["腐烂的", "粗糙的"], "Never eat raw poultry or unwashed greens.", "Raw telemetry data must be denoised before training diagnostic models.", "原始遥测数据在训练诊断模型前必须经过降噪处理。", "「未加工烹制」→ 原始数据（raw data）、原材料（raw materials）。", "雅思/托福"],
  ["as-19", "adj_shift", "remote", "/rɪˈməʊt/", "adj. 遥远的；偏僻的", "adj.", "（可能性）微乎其微的", ["熟悉的", "直接的"], "The marine reserve sits on a remote island.", "Without verified citations, there is only a remote chance of publication.", "若无经核实的引用，文章获准发表的可能性微乎其微。", "「距离远到看不见」→ 概率极低（a remote possibility）。", "考研"],
  ["as-20", "adj_shift", "rich", "/rɪtʃ/", "adj. 富有的", "adj.", "富含…的；内容丰沛的；讽刺的", ["昂贵的", "稀缺的"], "The entrepreneur became rich in his thirties.", "Fiber-rich fermented diets measurably dampen systemic inflammation.", "富含膳食纤维的发酵饮食能显著缓解全身炎症。", "「物资充盈」→ 营养丰富（rich in）、细节饱满、色彩浓郁。", "四六级"],
  ["as-21", "adj_shift", "rough", "/rʌf/", "adj. 粗糙的；风浪大的", "adj.", "粗略估算的（rough estimate）", ["精准的", "柔软的"], "Sandpaper smoothed the rough cedar plank.", "A rough calculation suggests the new rail line will save forty minutes.", "粗略测算表明，新轨交线路将节省四十分钟通勤时间。", "「尚未精细打磨的毛坯」→ 粗略的估算或草图（rough draft）。", "四六级"],
  ["as-22", "adj_shift", "sharp", "/ʃɑːp/", "adj. 锋利的", "adj.", "急剧的；鲜明的；准时的", ["缓慢的", "模糊的"], "Be careful with that sharp carving knife.", "Researchers noted a sharp decline in nocturnal city cooling loads.", "研究者注意到城市夜间制冷负荷出现了急剧下降。", "图表作文高频词：sharp rise / drop（陡峭上升/骤降）；at 8 sharp（八点整）。", "雅思/托福"],
  ["as-23", "adj_shift", "short", "/ʃɔːt/", "adj. 短的；矮的", "adj.", "缺乏的；未达预期的（fall short）", ["迅速的", "便宜的"], "We took a short walk along the river.", "Several prototypes fell short of commercial durability thresholds.", "多个原型未达到商业化耐久性门槛。", "「长度不够达不到标准线」→ fall short of（未达标）、short of（短缺）。", "四六级"],
  ["as-24", "adj_shift", "singular", "/ˈsɪŋɡjələ(r)/", "adj. 单数的（语法）", "adj.", "非凡卓越的；独一无二的", ["孤单的", "普通的"], "Check whether the verb matches a singular subject.", "Her archive represents a singular contribution to medieval cartography.", "她的档案整理工作是对中世纪制图学独一无二的卓越贡献。", "「天下仅此一份」→ 非凡突出、举世无双的。", "外刊/GRE"],
  ["as-25", "adj_shift", "slim", "/slɪm/", "adj. 苗条的；修长的", "adj.", "微小的；渺茫的（机会/利润）", ["丰厚的", "宽阔的"], "The sleek laptop has an ultra-slim aluminum frame.", "Retailers operate on slim quarterly margins during inflationary cycles.", "通胀周期内，零售商在微薄的季度利润率下运营。", "「纤细微薄」→ slim chance（渺茫希望）、slim margin（微薄利润）。", "雅思/托福"],
  ["as-26", "adj_shift", "solid", "/ˈsɒlɪd/", "adj. 固体的", "adj.", "扎实可靠的；连续不断的", ["僵硬的", "沉重的"], "Ice is the solid state of liquid water.", "She dedicated two solid hours each evening to reading peer-reviewed papers.", "她每晚雷打不动投入整整两小时研读同行评审论文。", "「结构密实无空隙」→ 证据确凿（solid evidence）或连续整段时长。", "四六级"],
  ["as-27", "adj_shift", "spare", "/speə(r)/", "adj. 备用的；空闲的", "v.", "饶恕；抽出；不遗余力（spare no effort）", ["浪费", "保存"], "Always pack a spare charging cable.", "Marine conservationists spared no effort to restore degraded estuaries.", "海洋保护者不遗余力地修复退化的河口生态。", "「舍不得省下一点力气」→ spare no effort / expense（全力以赴）。", "考研"],
  ["as-28", "adj_shift", "still", "/stɪl/", "adv. 仍然", "adj.", "静止不动的；无气的（矿泉水）", ["喧闹的", "持续的"], "The library is still open past nine.", "Still water in sheltered lagoons allows delicate seagrass seeds to settle.", "避风潟湖中静止平缓的水流使脆弱的海草种子得以扎根。", "雅思点餐常问 Still or sparkling?（纯净水还是气泡水？）。", "四六级"],
  ["as-29", "adj_shift", "telling", "/ˈtelɪŋ/", "v. 讲述（tell 的分词）", "adj.", "极有说服力的；一针见血的", ["冗长的", "保密的"], "She was telling a witty travel story.", "The most telling indicator of team safety is candid error reporting.", "衡量团队心理安全感最有说服力的指标，是坦诚的错误上报率。", "「无声胜有声、自己会说话的证据」→ 极能说明问题的。", "外刊/GRE"],
  ["as-30", "adj_shift", "trying", "/ˈtraɪɪŋ/", "v. 尝试（try 的分词）", "adj.", "令人煎熬的；艰难棘手的", ["努力的", "有趣的"], "We are trying a new passive cooling design.", "Maintaining morale during trying economic downturns tests every leader.", "在艰难煎熬的经济下行期维持士气，考验着每一位领导者。", "源自 trial（考验/磨难）→ 考验耐心的艰难岁月（trying times）。", "考研"],

  // ==================== 3. NOUN SHIFT (30) ====================
  ["ns-01", "noun_shift", "article", "/ˈɑːtɪkl/", "n. 文章；冠词", "n.", "（法律/条约的）条款；物品", ["艺术品", "目录"], "I read a fascinating article on blue carbon.", "Article twelve of the charter mandates open public access to archives.", "宪章第十二条规定必须向公众开放档案查阅。", "拉丁词根 articulus（小关节/分节）→ 条约中的独立条款或单件商品。", "考研"],
  ["ns-02", "noun_shift", "bar", "/bɑː(r)/", "n. 酒吧；条状物", "n./v.", "门槛标准；律师界；禁止阻拦", ["餐饮区", "铁丝网"], "They met at a quiet jazz bar downtown.", "Peer journals have raised the bar for experimental reproducibility.", "同行评审期刊大幅提高了实验可复现性的门槛标准。", "raise / lower the bar（跳高横杆→提高/降低标准）；the bar（法庭栏杆→律师业）。", "考研"],
  ["ns-03", "noun_shift", "bill", "/bɪl/", "n. 账单；钞票", "n.", "议会法案；鸟喙；节目单", ["发票", "欠条"], "Could we split the dinner bill equally?", "The parliament passed a landmark clean-energy bill last Tuesday.", "议会上周二通过了一项里程碑式的清洁能源法案。", "在议会表决前叫 bill（法案草案），签署生效后才叫 act（正式法律）。", "考研"],
  ["ns-04", "noun_shift", "cabinet", "/ˈkæbɪnət/", "n. 储物柜", "n.", "政府内阁（核心部长团队）", ["抽屉", "会议室"], "Store the porcelain cups in the upper cabinet.", "The prime minister reshuffled the economic cabinet ahead of the budget.", "首相在预算案公布前改组了经济内阁。", "中世纪国王在「私密小房间（cabinet）」里召见重臣议事 → 演变为「内阁」。", "考研"],
  ["ns-05", "noun_shift", "capital", "/ˈkæpɪtl/", "n. 首都；大写字母", "n./adj.", "资本资金；死刑的（capital punishment）", ["建筑物", "省会"], "Vienna is the cultural capital of Austria.", "Small climate ventures struggle to attract patient long-term capital.", "小型气候初创企业难以吸引有耐心的长期资本。", "词根 cap-（头/主要）→ 最主要的本钱（资本）或涉及砍头的极刑。", "考研"],
  ["ns-06", "noun_shift", "case", "/keɪs/", "n. 案例；箱子", "n.", "论据理由（make a case）；病例", ["包装袋", "抽屉"], "Pack your headphones in a hard travel case.", "The economist builds a compelling case for polycentric urban zoning.", "这位经济学家为多中心城市分区规划构建了令人信服的论据。", "make a strong case for sth.：为某主张提出强有力论证，外刊极高频。", "考研"],
  ["ns-07", "noun_shift", "cell", "/sel/", "n. 细胞；手机", "n.", "电池电芯；牢房；基层小组", ["芯片", "导线"], "Plant cells contain rigid cellulose walls.", "Scalable solid-state battery cells could transform regional aviation.", "可规模化量产的固态电池电芯有望重塑支线航空。", "原义「蜂巢小隔室」→ 生物细胞、电池单格电芯、单人牢房。", "雅思/托福"],
  ["ns-08", "noun_shift", "charge", "/tʃɑːdʒ/", "v. 收费；充电", "n./v.", "指控罪名；主管负责（in charge）", ["电费", "电池"], "Remember to charge your tablet before flying.", "The regulator dropped the antitrust charge after structural concessions.", "监管机构在企业做出结构性让步后撤销了反垄断指控。", "本义「装载重物」→ 加电、要价、背负职责或施加刑事指控。", "考研"],
  ["ns-09", "noun_shift", "check", "/tʃek/", "v. 检查；n. 支票", "n./v.", "制约制衡；遏制控制（in check）", ["核对单", "收据"], "Double-check your spelling before hitting submit.", "Independent audits keep algorithmic bias firmly in check.", "独立审计将算法偏见牢牢控制在可控范围内。", "checks and balances（三权分立制衡）；keep sth. in check（遏制控制）。", "考研"],
  ["ns-10", "noun_shift", "claim", "/kleɪm/", "v. 声称", "n./v.", "索赔；夺去（生命）；所有权主张", ["抱怨", "声明"], "Critics claim the metric distorts incentives.", "Severe heatwaves claimed hundreds of vulnerable lives across the basin.", "极端热浪在流域内夺去了数百条脆弱的生命。", "claim lives（夺去生命）、insurance claim（保险理赔），新闻阅读高频！", "考研"],
  ["ns-11", "noun_shift", "company", "/ˈkʌmpəni/", "n. 公司", "n.", "陪伴；宾客；剧团/连队", ["工厂", "商业"], "She founded a green logistics company.", "We truly enjoyed your warm company during the coastal symposium.", "我们非常享受沿海研讨会期间你的热情陪伴。", "词根 com-（共同）+ pan-（面包）→ 一起分面包吃的人：同伴、陪伴。", "四六级"],
  ["ns-12", "noun_shift", "complex", "/ˈkɒmpleks/", "adj. 复杂的", "n.", "大型综合建筑群；情结（心理）", ["难题", "结构"], "Climate modeling involves complex differential equations.", "The city converted an old shipyard into a vibrant arts and housing complex.", "市政府将一座旧船厂改造成充满活力的艺术与住宅综合体。", "shopping / sports complex（综合体）；inferiority complex（自卑情结）。", "雅思/托福"],
  ["ns-13", "noun_shift", "constitution", "/ˌkɒnstɪˈtjuːʃn/", "n. 宪法", "n.", "体质体格；构成成分", ["机构", "建设"], "The written constitution guarantees free speech.", "Regular endurance swimming gave her a remarkably resilient constitution.", "长期坚持耐力游泳赋予了她极其强健的体格。", "词根 con- + stitu-（建立）→ 国家的根本架构（宪法）或人体的根本架构（体质）。", "考研"],
  ["ns-14", "noun_shift", "convention", "/kənˈvenʃn/", "n. 大会；公约", "n.", "社会惯例；传统习俗", ["发明", "便利"], "Thousands of delegates attended the climate convention.", "Bold architects often challenge stylistic convention to optimize airflow.", "大胆的建筑师常打破风格惯例以优化自然气流。", "conventional（传统的/常规的）即源自「惯例」这一义项。", "考研"],
  ["ns-15", "noun_shift", "course", "/kɔːs/", "n. 课程；路线", "n.", "进程过程；一道菜；高尔夫球场", ["教材", "教室"], "She enrolled in an intensive statistics course.", "Over the course of a single decade, degraded coastal reefs can rebound.", "在短短十年进程中，退化的近岸珊瑚礁就能重焕生机。", "in the course of（在…过程中）、main course（主菜）。", "四六级"],
  ["ns-16", "noun_shift", "credit", "/ˈkredɪt/", "n. 信用卡；学分", "n./v.", "功劳赞誉；信任（give credit to）", ["贷款", "余额"], "He needs three more humanities credits to graduate.", "The veteran physicist generously gave credit to junior lab researchers.", "这位资深物理学家慷慨地将功劳归于年轻实验室研究者。", "词根 cred-（相信）→ 值得信赖的声誉、学分或科研功劳。", "考研"],
  ["ns-17", "noun_shift", "custom", "/ˈkʌstəm/", "n. 风俗习惯", "n./adj.", "海关（customs）；定制的", ["顾客", "常规"], "Removing shoes indoors is a polite local custom.", "International parcels must clear customs before domestic courier delivery.", "国际包裹在由国内快递派送前必须通过海关清关。", "复数 customs 指「海关/关税」；custom-made 指「量身定制的」。", "四六级"],
  ["ns-18", "noun_shift", "discipline", "/ˈdɪsəplɪn/", "n. 纪律；自律", "n.", "学科专业领域；训练准则", ["惩罚", "规定"], "Daily writing requires steady personal discipline.", "Modern neuroscience bridges multiple disciplines from genetics to computing.", "现代神经科学横跨从遗传学到计算科学在内的多个学科。", "interdisciplinary（跨学科的）正由 discipline 的「学科」义派生！", "考研"],
  ["ns-19", "noun_shift", "economy", "/ɪˈkɒnəmi/", "n. 经济", "n.", "节约省俭；简洁精炼（表达）", ["金融", "贸易"], "Clean manufacturing revitalized the regional economy.", "Her essays are admired for their striking economy of language.", "她的评论文章因语言极度精炼凝练而备受赞誉。", "economy 原意「持家省俭」→ 延伸为语言/能源上的「节俭精炼」。", "外刊/GRE"],
  ["ns-20", "noun_shift", "faculty", "/ˈfæklti/", "n. 院系；全体教员", "n.", "天赋能力；感官机能（mental faculties）", ["设施", "工厂"], "She joined the engineering faculty last autumn.", "Lifelong mental friction helps preserve sharp cognitive faculties in old age.", "终身的思维挑战有助于在晚年保持敏锐的认知机能。", "词根 fac-（做）→ 与生俱来能做事的本能/感官能力，区别 facility（设施）。", "考研"],
  ["ns-21", "noun_shift", "figure", "/ˈfɪɡə(r)/", "n. 数字；身材", "n./v.", "重要人物；图表；认为/算出", ["手指", "雕塑"], "Check the latest unemployment figure in Table 2.", "She emerged as a pivotal figure in privacy-preserving machine learning.", "她成为隐私保护机器学习领域的一位关键领军人物。", "key figure（关键人物）、figure out（想明白算出），阅读完形必考。", "四六级"],
  ["ns-22", "noun_shift", "fortune", "/ˈfɔːtʃən/", "n. 运气；巨额财富", "n.", "命运兴衰（常作复数 fortunes）", ["彩票", "机会"], "He made a small fortune in renewable microgrids.", "The port town's economic fortunes rose and fell with maritime trade.", "这座港口城镇的经济兴衰随着海上贸易起起伏伏。", "fortunes（复数）在外刊中极常译为「命运、兴衰走势」。", "考研"],
  ["ns-23", "noun_shift", "ground", "/ɡraʊnd/", "n. 地面；土地", "n./v.", "充分理由（grounds）；锚定基于", ["操场", "地基"], "Autumn leaves carpeted the damp forest ground.", "The appeal was dismissed on the grounds of insufficient empirical evidence.", "该上诉因实证依据不足而被驳回。", "on the grounds of（基于…理由）；ground A in B（使 A 扎根/锚定于 B）。", "考研"],
  ["ns-24", "noun_shift", "interest", "/ˈɪntrəst/", "n. 兴趣", "n.", "利益；利息；股权份额", ["爱好", "关注"], "He showed an early interest in marine biology.", "Short-term ad incentives often conflict with the long-term public interest.", "短期广告激励常常与长远公共利益相冲突。", "conflict of interest（利益冲突）、interest rate（利率），外刊必识义项！", "考研"],
  ["ns-25", "noun_shift", "issue", "/ˈɪʃuː/", "n. 问题；议题", "n./v.", "（报刊）期号；正式签发/颁布", ["原因", "结果"], "Housing affordability remains a central urban issue.", "The meteorological bureau issued an urgent coastal storm advisory.", "气象局发布了紧急沿海风暴预警。", "动词 issue（颁布证书/警告/债券）；名词 the May issue（五月刊）。", "四六级"],
  ["ns-26", "noun_shift", "letter", "/ˈletə(r)/", "n. 信件；字母", "n.", "（法律条文的）字面规定；文学（letters）", ["邮票", "单词"], "She mailed a handwritten thank-you letter.", "Compliance requires honoring both the spirit and the letter of privacy law.", "合规不仅要遵守隐私法的字面条文，更要遵循其立法精神。", "the letter of the law（法律字面）vs. the spirit of the law（法律精神）。", "外刊/GRE"],
  ["ns-27", "noun_shift", "measure", "/ˈmeʒə(r)/", "v. 测量；n. 措施", "n.", "程度分量；衡量标尺", ["尺子", "数量"], "Use a steel tape to measure the doorframe.", "Peer trust is built in large measure through blameless post-mortems.", "团队信任在很大程度上是通过无指责复盘建立起来的。", "in large measure（在很大程度上）、beyond measure（无可估量）。", "考研"],
  ["ns-28", "noun_shift", "medium", "/ˈmiːdiəm/", "adj. 中等的", "n.", "媒介；介质（复数 media）", ["平均的", "尺寸"], "Order a medium-sized cotton canvas tote.", "Podcasts have evolved into a rich medium for long-form scientific dialogue.", "播客已演变为承载深度科学对话的丰沛媒介。", "media 正是 medium 的复数，也可指物理/生物「培养基、传播介质」。", "雅思/托福"],
  ["ns-29", "noun_shift", "nature", "/ˈneɪtʃə(r)/", "n. 大自然", "n.", "本质；天性（by nature）", ["风景", "气候"], "Spending weekends in nature lowers cortisol levels.", "The collaborative nature of open science accelerates error correction.", "开放科学的协作本质加快了纠错速度。", "in / by nature（本质上、天性上），阅读理解高频抽象名词。", "四六级"],
  ["ns-30", "noun_shift", "office", "/ˈɒfɪs/", "n. 办公室", "n.", "公职；任期（in / take office）", ["公司", "书桌"], "Her corner office overlooks the botanical park.", "The newly elected mayor took office pledging rapid rail expansion.", "新当选的市长在就任时承诺加快轨交扩建。", "hold / take / leave office（任职 / 就职 / 卸任），政治新闻必考！", "考研"],
];

export const POLYSEMY_PART_1: PolysemyItem[] = hydratePolysemy(PART_1_TUPLES);
export const ALL_POLYSEMY: PolysemyItem[] = [...POLYSEMY_PART_1, ...POLYSEMY_EXTRA];
