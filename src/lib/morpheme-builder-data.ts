// Morpheme Builder Dataset: 120 High-Yield Academic Words (30 x 4 Morphological Groups)
// Supports both Assembly Forge (snap prefix + root + suffix) and Unseen Word Decoder (read morphemes -> deduce meaning).

export type MorphemeGroupId =
  | "direction_motion"
  | "perception_speech"
  | "structure_control"
  | "rupture_time_life";

export type MorphemeRole = "prefix" | "root" | "suffix";

export interface MorphemeTile {
  part: string;
  role: MorphemeRole;
  gloss: string;
}

export interface MorphemeChallenge {
  id: string;
  group: MorphemeGroupId;
  word: string;
  phonetic: string;
  meaningCn: string;
  formulaHint: string;
  pieces: MorphemeTile[];
  distractors: MorphemeTile[];
  spellingNote: string;
  example: string;
  exampleCn: string;
  level: "四六级" | "考研" | "雅思/托福" | "GRE";
}

export interface MorphemeGroupMeta {
  id: MorphemeGroupId;
  name: string;
  short: string;
  rootsSummary: string;
  badgeCls: string;
}

export const MORPHEME_GROUPS: MorphemeGroupMeta[] = [
  {
    id: "direction_motion",
    name: "方向与位移构词",
    short: "方向位移",
    rootsSummary: "port · ject · duct · mit · tract · pel · vert · ven",
    badgeCls: "bg-[#0066d6]/12 text-[#0055b8]",
  },
  {
    id: "perception_speech",
    name: "观察、言语与感知",
    short: "观察言语",
    rootsSummary: "spect · vis · dict · scrib · graph · cred · aud · voc",
    badgeCls: "bg-violet-500/12 text-violet-800",
  },
  {
    id: "structure_control",
    name: "建构、抓取与变更",
    short: "建构抓取",
    rootsSummary: "struct · press · cept · pos · tain · fact · form · clud",
    badgeCls: "bg-emerald-500/12 text-emerald-800",
  },
  {
    id: "rupture_time_life",
    name: "断裂、溶解与生命时间",
    short: "断裂生命",
    rootsSummary: "rupt · solv · pend · sist · serv · flu · viv · volv · chron",
    badgeCls: "bg-amber-500/14 text-amber-900",
  },
];

// Reusable tile shorthand helper
const P = (part: string, gloss: string): MorphemeTile => ({ part, role: "prefix", gloss });
const R = (part: string, gloss: string): MorphemeTile => ({ part, role: "root", gloss });
const S = (part: string, gloss: string): MorphemeTile => ({ part, role: "suffix", gloss });

type RawChallengeTuple = [
  id: string,
  group: MorphemeGroupId,
  word: string,
  phonetic: string,
  meaningCn: string,
  formulaHint: string,
  pieces: MorphemeTile[],
  distractors: MorphemeTile[],
  spellingNote: string,
  example: string,
  exampleCn: string,
  level: MorphemeChallenge["level"]
];

const RAW_CHALLENGES: RawChallengeTuple[] = [
  // ==================== 1. DIRECTION & MOTION (30) ====================
  ["dm-01", "direction_motion", "export", "/ˈekspɔːt/", "v./n. 出口；导出", "向外 + 搬运 = 运出境外/导出", [P("ex-", "向外"), R("port", "搬运")], [P("im-", "向内"), P("de-", "向下/离开"), R("pos", "放置")], "ex- 表「向外」，与 import（向内运→进口）互为镜像。", "Open tools let users export personal vocabularies freely.", "开放工具允许用户自由导出个人词库。", "四六级"],
  ["dm-02", "direction_motion", "transport", "/ˈtrænspɔːt/", "v./n. 运输；公共交通", "跨越 + 搬运 = 从一端运到另一端", [P("trans-", "跨越/转移"), R("port", "搬运")], [P("sub-", "在下方"), P("re-", "回/再"), R("tract", "拉")], "trans- 表示「穿过、跨越」，搭配 port 构成运输。", "Reliable public transport slashes urban rush-hour congestion.", "可靠的公共交通能大幅削减城市高峰拥堵。", "四六级"],
  ["dm-03", "direction_motion", "portable", "/ˈpɔːtəbl/", "adj. 便携的；轻便的", "搬运 + 可…的 = 能随身携带的", [R("port", "搬运"), S("-able", "能够…的")], [P("im-", "否定"), S("-ible", "能够…的"), R("pos", "放置")], "辅音结尾直接加 -able 构成形容词，表示「便于携带的」。", "The portable container holds up to five litres of water.", "这个便携水箱最多可装五升饮用水。", "四六级"],
  ["dm-04", "direction_motion", "deport", "/dɪˈpɔːt/", "v. 驱逐出境", "离开 + 搬运 = 强制运离国境", [P("de-", "离开/向下"), R("port", "搬运")], [P("re-", "向回"), P("ex-", "向外"), R("pel", "推")], "de- 在此表「脱离、远离」，将某人带离港口/国境即驱逐出境。", "Immigration courts reviewed the order to deport the unregistered contractor.", "移民法庭复核了将无证承包商驱逐出境的指令。", "雅思/托福"],
  ["dm-05", "direction_motion", "eject", "/ɪˈdʒekt/", "v. 弹出；喷射；驱逐", "向外 + 投掷 = 猛然抛出", [P("e-", "向外(ex-变体)"), R("ject", "投掷")], [P("in-", "向内"), P("re-", "向回"), R("spect", "看")], "ex- 在浊辅音 j 前常简化为 e-，同族词 emit（散发）、evade（逃避）。", "Active volcanoes eject fine ash kilometers into the stratosphere.", "活火山将细腻火山灰喷射至数公里高的平流层。", "考研"],
  ["dm-06", "direction_motion", "inject", "/ɪnˈdʒekt/", "v. 注射；注入（资金/活力）", "向内 + 投掷 = 打入内部", [P("in-", "向内"), R("ject", "投掷")], [P("e-", "向外"), P("pro-", "向前"), R("duct", "引导")], "in- + ject 直接拼合，兼具医学「注射」与财经「注入资金」双义。", "Fresh regional grants helped inject momentum into rural clinics.", "新的区域拨款为乡村诊所注入了发展动能。", "四六级"],
  ["dm-07", "direction_motion", "project", "/prəˈdʒekt/", "v. 预测；投射；n. 项目", "向前 + 投掷 = 向前投出蓝图/预测", [P("pro-", "向前"), R("ject", "投掷")], [P("re-", "向回"), P("sub-", "向下"), R("tract", "拉")], "名词重音在前 PRO-ject，动词重音在后 pro-JECT（预测/投射）。", "Demographers project that urban shares will exceed seventy percent.", "人口学家预测城市人口比例将超过百分之七十。", "四六级"],
  ["dm-08", "direction_motion", "reject", "/rɪˈdʒekt/", "v. 拒绝；驳回", "向回 + 投掷 = 扔回去不要", [P("re-", "向回"), R("ject", "投掷")], [P("pro-", "向前"), P("de-", "向下"), R("mit", "发送")], "把递过来的东西「扔回去（re- + ject）」即拒绝/排异。", "Peer reviewers rejected the paper due to unverified sampling data.", "同行审稿人因抽样数据未经核实而拒稿。", "四六级"],
  ["dm-09", "direction_motion", "trajectory", "/trəˈdʒektəri/", "n. 轨道；发展轨迹", "跨越 + 投掷 + 名词后缀 = 抛物线轨迹", [P("tra-", "跨越(trans-变体)"), R("ject", "投掷"), S("-ory", "场所/轨迹名词")], [P("re-", "向回"), S("-ion", "行为名词"), R("tract", "拉")], "trans- 在 j 前脱落 ns 变为 tra-，原指炮弹抛射轨线，外刊高频表「发展趋势」。", "Adaptive institutions do not merely survive upheaval; they shape its trajectory.", "具备适应力的机构不仅在巨变中幸存，更会塑造其发展轨迹。", "GRE"],
  ["dm-10", "direction_motion", "deduction", "/dɪˈdʌkʃn/", "n. 演绎推理；扣除额", "向下 + 引导 + 名词 = 从大前提向下推演", [P("de-", "向下"), R("duct", "引导"), S("-ion", "行为/结果名词")], [P("in-", "向内"), P("pro-", "向前"), S("-ive", "形容词")], "deduction（自上而下演绎推理）与 induction（自下而上归纳推理）成对记忆！", "Logical deduction allowed the detective to rule out three suspects.", "严密的逻辑演绎推理让侦探排除了三名嫌疑人。", "考研"],
  ["dm-11", "direction_motion", "induce", "/ɪnˈdjuːs/", "v. 诱发；引起；归纳", "向内 + 引导 = 引诱入内、触发", [P("in-", "向内"), R("duc", "引导"), S("-e", "动词尾")], [P("de-", "向下"), P("re-", "向回"), R("dict", "说")], "duc 是 duct 的拉丁原型词根（引诱→诱发，如 stress-induced）。", "Prolonged screen glare late at night can induce severe insomnia.", "深夜长时间直视屏幕强光可能诱发严重失眠。", "考研"],
  ["dm-12", "direction_motion", "conduct", "/kənˈdʌkt/", "v. 开展；传导；n. 行为", "共同 + 引导 = 统筹引领执行", [P("con-", "共同/加强"), R("duct", "引导")], [P("de-", "向下"), P("ab-", "离开"), R("struct", "建造")], "con-（一起）+ duct（引导）→ 统筹开展实验/指挥乐队。", "The team conducted a double-blind trial across three independent labs.", "该团队在三所独立实验室开展了双盲对照试验。", "四六级"],
  ["dm-13", "direction_motion", "transmission", "/trænzˈmɪʃn/", "n. 信号传输；传播", "跨越 + 发送 + 名词 = 跨空间送达", [P("trans-", "跨越"), R("miss", "发送(mit变体)"), S("-ion", "名词后缀")], [P("sub-", "向下"), R("mit", "发送"), S("-ment", "名词后缀")], "动词 transmit 变名词时，词根 mit 发生拉丁分词交替变为 miss + -ion。", "Thicker myelin sheaths speed up signal transmission between brain hubs.", "更厚的髓鞘加快了大脑皮层枢纽之间的信号传输。", "雅思/托福"],
  ["dm-14", "direction_motion", "emission", "/ɪˈmɪʃn/", "n. 排放；散发物", "向外 + 发送 + 名词 = 向外释放物", [P("e-", "向外"), R("miss", "发送"), S("-ion", "名词后缀")], [P("in-", "向内"), P("o-", "离开"), S("-ive", "形容词")], "emit（发射/排放）→ emission，同样遵循 mit → miss + -ion 规律。", "Carbon pricing helps curb industrial greenhouse gas emissions.", "碳定价机制有助于遏制工业温室气体排放。", "四六级"],
  ["dm-15", "direction_motion", "submission", "/səbˈmɪʃn/", "n. 提交；顺从", "向下 + 发送 + 名词 = 呈递至下方/屈服", [P("sub-", "在下方"), R("miss", "发送"), S("-ion", "名词后缀")], [P("trans-", "跨越"), P("per-", "穿过"), S("-al", "名词后缀")], "submit（呈交/服从）→ submission，雅思论文与申请场景超高频词。", "Verify all citations carefully before final thesis submission.", "在最终提交论文前请仔细核对所有引用。", "雅思/托福"],
  ["dm-16", "direction_motion", "omit", "/əˈmɪt/", "v. 省略；遗漏", "离开 + 发送 = 放到一边不送出", [P("o-", "离开(ob-简化)"), R("mit", "发送")], [P("e-", "向外"), P("ad-", "朝向"), R("vis", "看")], "ob- 在 m 前简化为 o-，omit（遗漏）→ 名词 omission（双 s）。", "Gross domestic product omits unpaid domestic caregiving labor.", "国内生产总值遗漏了无偿的家庭照护劳动。", "考研"],
  ["dm-17", "direction_motion", "extract", "/ɪkˈstrækt/", "v. 提取；提炼；n. 摘录", "向外 + 拉 = 从整体中拉出来", [P("ex-", "向外"), R("tract", "拉")], [P("at-", "朝向"), P("dis-", "分散"), R("struct", "建造")], "ex-（出）+ tract（拉）→ 提取核心词汇或化学萃取。", "Neural encoders extract layered acoustic features from raw speech.", "神经编码器从原始语音中提取分层声学特征。", "四六级"],
  ["dm-18", "direction_motion", "distract", "/dɪˈstrækt/", "v. 分散注意力；使分心", "分开 + 拉 = 把思绪向四周拉走", [P("dis-", "分开/四散"), R("tract", "拉")], [P("ex-", "向外"), P("con-", "共同"), R("press", "压")], "把注意力「向不同方向拉扯（dis- + tract）」即分心。", "Constant autoplay banners distract readers from sustained deep study.", "不断的自动播放横幅分散了读者持续深度阅读的注意力。", "四六级"],
  ["dm-19", "direction_motion", "contract", "/kənˈtrækt/", "v. 收缩；感染；n. 合同", "共同 + 拉 = 拉到一起缩紧/签契约", [P("con-", "共同/向一起"), R("tract", "拉")], [P("ex-", "向外"), P("pro-", "向前"), R("duct", "引导")], "双方「拉到一起达成约束（合同）」，或物质「向内拉紧（收缩）」。", "Solid electrodes expand and contract across thousands of charge cycles.", "固体电极在数千次充放电循环中反复膨胀与收缩。", "四六级"],
  ["dm-20", "direction_motion", "propel", "/prəˈpel/", "v. 推进；驱使前进", "向前 + 推 = 强力向前推动", [P("pro-", "向前"), R("pel", "推动")], [P("re-", "向回"), P("com-", "共同"), R("port", "搬运")], "词根 pel（推）+ pro-（向前）→ 推进器 propeller 即源于此。", "Breakthrough battery yields propelled electric transit across the continent.", "突破性的电池良率推动了电动交通在全大陆普及。", "考研"],
  ["dm-21", "direction_motion", "compel", "/kəmˈpel/", "v. 强迫；迫使（令人信服）", "共同/加强 + 推 = 强力推着不得不做", [P("com-", "加强(con-变体)"), R("pel", "推动")], [P("pro-", "向前"), P("ex-", "向外"), R("pend", "悬挂")], "con- 在 p/b/m 前同化为 com-；compelling（令人无法抗拒地信服的）。", "Rising energy bills compelled architects to rethink passive cooling.", "不断上涨的电费迫使建筑师重新审视被动降温设计。", "考研"],
  ["dm-22", "direction_motion", "repel", "/rɪˈpel/", "v. 击退；排斥；使厌恶", "向回 + 推 = 往回推开", [P("re-", "向回"), R("pel", "推动")], [P("pro-", "向前"), P("de-", "向下"), R("vert", "转")], "与 attract（拉近吸引）正好相反：re- + pel 向回推开即排斥。", "Hydrophobic roof coatings repel rainwater and dust particles effortlessly.", "疏水屋顶涂层能轻松排斥雨水与尘埃颗粒。", "雅思/托福"],
  ["dm-23", "direction_motion", "convert", "/kənˈvɜːt/", "v. 转换；改造；改变信仰", "完全 + 转 = 彻底转向新形态", [P("con-", "完全/加强"), R("vert", "转")], [P("re-", "向回"), P("di-", "分开"), R("vent", "来")], "convert A into B（将 A 转化为 B），名词 conversion（vert → vers）。", "Solar roofs convert midday sunlight directly into clean grid power.", "光伏屋顶将正午阳光直接转化为清洁电网电力。", "四六级"],
  ["dm-24", "direction_motion", "revert", "/rɪˈvɜːt/", "v. 恢复原状；重返旧习", "向回 + 转 = 转回原来的状态", [P("re-", "向回"), R("vert", "转")], [P("con-", "共同"), P("in-", "向内"), R("serv", "保留")], "revert to + 旧状态：恢复到原先的做法或版本。", "Without regular review, neural pathways gradually revert to earlier habits.", "如果缺乏定期复习，神经通路会逐渐退回原有习惯。", "GRE"],
  ["dm-25", "direction_motion", "divert", "/daɪˈvɜːt/", "v. 转移；分流；使绕道", "分开/偏离 + 转 = 转向岔路", [P("di-", "分开/偏离"), R("vert", "转")], [P("re-", "向回"), P("sub-", "向下"), R("tract", "拉")], "dis- 在浊辅音 v 前常简为 di-，divert attention / traffic（分流/转移）。", "Flood channels divert storm surges safely away from downtown subway lines.", "泄洪通道将风暴潮安全分流，使其远离市中心地铁线路。", "考研"],
  ["dm-26", "direction_motion", "intervene", "/ˌɪntəˈviːn/", "v. 干预；介入；调停", "在…之间 + 来 = 走到双方中间介入", [P("inter-", "在…之间"), R("ven", "来"), S("-e", "动词尾")], [P("con-", "共同"), P("pre-", "预先"), R("vert", "转")], "「来到两者之间」即介入干预，名词 intervention。", "Central banks rarely intervene unless currency swings threaten stability.", "除非汇率剧烈波动威胁稳定，否则央行很少介入干预。", "考研"],
  ["dm-27", "direction_motion", "convene", "/kənˈviːn/", "v. 召集；召开（会议）", "共同 + 来 = 让大家走到一起来", [P("con-", "共同"), R("ven", "来"), S("-e", "动词尾")], [P("inter-", "之间"), P("pre-", "预先"), R("ced", "走")], "con- + ven（共同到来）→ 召集会议；同族词 convention（大会/惯例）。", "Climate delegates will convene in Geneva to review coastal carbon targets.", "气候代表将在日内瓦齐聚，共同审议近岸蓝碳目标。", "GRE"],
  ["dm-28", "direction_motion", "prevent", "/prɪˈvent/", "v. 阻止；预防", "提前 + 来 = 提前赶到挡在前面", [P("pre-", "预先/在前"), R("vent", "来")], [P("con-", "共同"), P("re-", "向回"), R("vert", "转")], "「在事故发生前先一步到达并拦住」→ 预防、阻止。", "Secure aggregation prevents observers from reconstructing private logs.", "安全聚合协议防止观察者反推出隐私训练日志。", "四六级"],
  ["dm-29", "direction_motion", "recurrent", "/rɪˈkʌrənt/", "adj. 反复出现的；周期性的", "再/回 + 奔跑流转 + 形容词 = 反复跑回来", [P("re-", "再次"), R("curr", "奔跑/流动"), S("-ent", "形容词后缀")], [P("con-", "共同"), S("-ion", "名词"), R("curs", "跑")], "词根 curr（流转，同 current）加 re- 与 -ent 构成「反复发生的」。", "Diagnostic heatmaps pinpoint each learner's recurrent spelling traps.", "诊断热力图能精准定位每位学习者反复踩坑的拼写盲区。", "考研"],
  ["dm-30", "direction_motion", "progress", "/ˈprəʊɡres/", "n./v. 进步；前进", "向前 + 迈步 = 稳步向前走", [P("pro-", "向前"), R("gress", "迈步/走")], [P("re-", "向回"), P("di-", "偏离"), R("press", "压")], "同族对比：progress（前进）、regress（退步）、digress（离题）。", "Consistent daily recall yields steady, measurable progress.", "坚持每日主动回忆能带来稳步且可衡量的进步。", "四六级"],

  // ==================== 2. PERCEPTION & SPEECH (30) ====================
  ["ps-01", "perception_speech", "inspect", "/ɪnˈspekt/", "v. 检查；审视；视察", "向内 + 看 = 往里面仔细看", [P("in-", "向内"), R("spect", "看")], [P("re-", "回/再"), P("pro-", "向前"), R("vis", "看")], "向内部细致查看即「检查」，名词 inspection。", "Engineers inspect every solid electrolyte cell for microscopic cracks.", "工程师对每一片固态电解质电芯进行微观裂纹检查。", "四六级"],
  ["ps-02", "perception_speech", "retrospect", "/ˈretrəspekt/", "n. 回顾；追溯", "向后 + 看 = 回头看过去", [P("retro-", "向后/回溯"), R("spect", "看")], [P("pro-", "向前"), P("circum-", "周围"), R("scrib", "写")], "in retrospect（回想起来）是雅思与考研写作极其地道的反思短语。", "In retrospect, ignoring early telemetry anomalies proved remarkably costly.", "事后回顾，忽视早期遥测异常的代价极其高昂。", "GRE"],
  ["ps-03", "perception_speech", "perspective", "/pəˈspektɪv/", "n. 视角；观点；透视法", "贯穿/透过 + 看 + 名词 = 透过表象看清全局", [P("per-", "贯穿/彻底"), R("spect", "看"), S("-ive", "名词/形容词后缀")], [P("pro-", "向前"), S("-ion", "行为名词"), R("vis", "看")], "per-（穿透）+ spect（看）→ 观察问题的切入视角与远见。", "Treating the microbiome as an organ gives medicine a fresh perspective.", "将微生物组视为生态器官为现代医学提供了全新视角。", "四六级"],
  ["ps-04", "perception_speech", "circumspect", "/ˈsɜːkəmspekt/", "adj. 慎重的；小心翼翼的", "周围 + 看 = 环顾四周再行动", [P("circum-", "周围/环绕"), R("spect", "看")], [P("retro-", "向后"), P("in-", "向内"), R("duct", "引导")], "circum-（圆周，同 circle）+ spect（看）→ 四下察看、极为审慎。", "Clinicians remain circumspect about deploying uncalibrated AI advisors.", "临床医生对部署未经置信度校准的 AI 辅助工具保持审慎。", "GRE"],
  ["ps-05", "perception_speech", "prospect", "/ˈprɒspekt/", "n. 前景；展望；可能性", "向前 + 看 = 向前眺望未来", [P("pro-", "向前"), R("spect", "看")], [P("retro-", "向后"), P("re-", "再"), R("ject", "投掷")], "pro-（向前）+ spect（看）→ 未来前景；派生词 prospective（预期的）。", "Lower desalination costs brighten the prospect of arid-region farming.", "更低的海水淡化成本点亮了干旱地区农业的前景。", "考研"],
  ["ps-06", "perception_speech", "visible", "/ˈvɪzəbl/", "adj. 可见的；明显的", "看见 + 能…的 = 肉眼能够看见的", [R("vis", "看见"), S("-ible", "能…的")], [P("in-", "否定"), S("-able", "能…的"), R("aud", "听")], "拉丁词根 vis / aud / cred 后常接 -ible（非 -able）：visible / audible / credible！", "Bioluminescent fish emit visible blue pulses across abyssal waters.", "生物发光鱼类在深渊海域发出肉眼可见的蓝色光脉冲。", "四六级"],
  ["ps-07", "perception_speech", "revise", "/rɪˈvaɪz/", "v. 修订；复习", "再次 + 看 = 再看一遍加以修正", [P("re-", "再次"), R("vis", "看"), S("-e", "动词尾")], [P("super-", "在上方"), P("pre-", "预先"), R("spect", "看")], "「再回头审视一遍」→ 修订文稿或考前复习，名词 revision。", "Coastal municipalities revised flood codes in light of satellite data.", "沿海市政当局鉴于卫星观测数据修订了防洪建筑规范。", "四六级"],
  ["ps-08", "perception_speech", "supervise", "/ˈsuːpəvaɪz/", "v. 监督；指导；管理", "在上方 + 看 = 居高临下统筹督导", [P("super-", "在上方"), R("vis", "看"), S("-e", "动词尾")], [P("sub-", "在下方"), P("re-", "再次"), R("dict", "说")], "直译就是中文「监督」（从上往下看管），名词 supervisor（导师/主管）。", "Senior biologists supervise undergraduate fieldwork along the estuary.", "资深生物学家指导本科生在河口开展实地考察。", "考研"],
  ["ps-09", "perception_speech", "evidence", "/ˈevɪdəns/", "n. 证据；依据", "向外/清晰 + 看 + 名词 = 清晰可见之物", [P("e-", "向外/清晰"), R("vid", "看见"), S("-ence", "抽象名词")], [P("in-", "向内"), S("-ance", "名词"), R("cred", "相信")], "「清清楚楚摆在眼前看得见的」→ 确凿证据，形容词 evident（明显的）。", "Ground measurements corroborated satellite evidence of glacial melt.", "地面观测数据佐证了冰川消融的卫星证据。", "四六级"],
  ["ps-10", "perception_speech", "predict", "/prɪˈdɪkt/", "v. 预测；预言", "提前 + 说 = 事情发生前先说出来", [P("pre-", "预先/提前"), R("dict", "说")], [P("contra-", "相反"), P("ver-", "真实"), R("duct", "引导")], "pre-（提前）+ dict（说）→ 预言预测，名词 prediction。", "Collaborative filtering predicts immediate clicks better than long-term growth.", "协同过滤擅长预测即时点击，却不擅长预测长期成长。", "四六级"],
  ["ps-11", "perception_speech", "contradict", "/ˌkɒntrəˈdɪkt/", "v. 反驳；与…相矛盾", "相反 + 说 = 唱反调、说法相抵触", [P("contra-", "相反/对抗"), R("dict", "说")], [P("pre-", "提前"), P("con-", "共同"), R("tract", "拉")], "contra-（相反）+ dict（说）→ 逻辑矛盾或开口反驳，名词 contradiction。", "DNA sequencing contradicted earlier taxonomy based solely on anatomy.", "DNA 测序推翻了此前仅基于外部解剖结构的分类学结论。", "考研"],
  ["ps-12", "perception_speech", "verdict", "/ˈvɜːdɪkt/", "n. 裁决；定论；评判", "真实 + 说 = 说出真相做出裁定", [R("ver", "真实"), R("dict", "说")], [P("pre-", "提前"), P("re-", "回"), R("vid", "看")], "词根 ver（真实，同 verify）+ dict（说）→ 法庭裁决或权威定论。", "Longitudinal clinical cohorts delivered a clear verdict on sleep quality.", "纵向临床队列研究对睡眠质量给出了明确科学定论。", "考研"],
  ["ps-13", "perception_speech", "inscribe", "/ɪnˈskraɪb/", "v. 铭刻；题写", "在里面 + 写 = 刻入石碑或扉页", [P("in-", "在…里面"), R("scrib", "写"), S("-e", "动词尾")], [P("de-", "向下"), P("pre-", "预先"), R("graph", "写")], "动词用 scrib（inscribe / describe / prescribe），变名词时一律变为 script + -ion！", "Ancient artisans inscribed maritime trade laws onto bronze tablets.", "古代工匠将海上贸易法典铭刻在青铜碑板上。", "GRE"],
  ["ps-14", "perception_speech", "prescribe", "/prɪˈskraɪb/", "v. 开处方；明文规定", "预先 + 写 = 事先写好药方或规范", [P("pre-", "预先"), R("scrib", "写"), S("-e", "动词尾")], [P("in-", "向内"), P("sub-", "向下"), R("dict", "说")], "医生「预先写下用药单」即开处方，名词 prescription。", "Building codes prescribe strict thermal insulation standards for new towers.", "建筑规范为新建高楼明确规定了严格的隔热保温标准。", "考研"],
  ["ps-15", "perception_speech", "manuscript", "/ˈmænjuskrɪpt/", "n. 手稿；原稿", "手 + 写 = 用手写成的底稿", [R("manu", "手"), R("script", "写(scrib变体)")], [P("auto-", "自己"), R("bio", "生命"), R("graph", "画/写")], "词根 manu（手，同 manual / manufacture）+ script（写）→ 手稿。", "Archivists digitized the fragile medieval manuscript at ultra-high resolution.", "档案学者以超高分辨率将这份脆弱的中世纪手稿数字化。", "雅思/托福"],
  ["ps-16", "perception_speech", "biography", "/baɪˈɒɡrəfi/", "n. 传记；生平", "生命 + 写 + 名词 = 书写某人的一生", [R("bio", "生命"), R("graph", "写/记录"), S("-y", "抽象名词")], [P("auto-", "自己"), P("tele-", "远距离"), R("script", "写")], "希腊词根 bio（生命）+ graph（书写）+ -y；加 auto- 即自传 autobiography。", "Her biography traces how curiosity reshaped twentieth-century cartography.", "她的传记追溯了好奇心如何重塑二十世纪制图学。", "四六级"],
  ["ps-17", "perception_speech", "autograph", "/ˈɔːtəɡrɑːf/", "n. 亲笔签名；手迹", "自己 + 写 = 亲手签下的名字", [P("auto-", "自己/自动"), R("graph", "写")], [R("bio", "生命"), P("tele-", "远距离"), R("gram", "文字")], "auto-（亲自）+ graph（写）→ 亲笔签名，同族词 autonomous（自主的）。", "Fans lined up outside the indie bookstore for the author's autograph.", "读者在独立书店外排起长队等待作者亲笔签名。", "四六级"],
  ["ps-18", "perception_speech", "credible", "/ˈkredəbl/", "adj. 可信的；可靠的", "相信 + 能…的 = 值得信赖的", [R("cred", "相信"), S("-ible", "能…的")], [P("in-", "否定"), S("-able", "能…的"), R("vis", "看")], "注意与 credulous（轻信的）区分：credible 是「令人信服的」。", "Inline provenance citations make quantitative summaries far more credible.", "行内溯源引用让量化摘要变得可信得多。", "考研"],
  ["ps-19", "perception_speech", "incredible", "/ɪnˈkredəbl/", "adj. 难以置信的；惊人的", "否定 + 相信 + 能…的 = 令人不敢相信的", [P("in-", "否定"), R("cred", "相信"), S("-ible", "能…的")], [P("dis-", "否定"), P("un-", "否定"), S("-able", "能…的")], "拉丁源词根 cred 前用拉丁否定前缀 in-，切勿误写成 uncredible。", "Arctic terns complete incredible seasonal migrations across hemispheres.", "北极燕鸥跨越南北半球完成令人惊叹的季节性迁徙。", "四六级"],
  ["ps-20", "perception_speech", "discredit", "/dɪsˈkredɪt/", "v. 使丧失信誉；质疑推翻", "否定/剥夺 + 信用 = 破坏公信力", [P("dis-", "否定/剥夺"), R("cred", "相信/信用"), S("-it", "词尾")], [P("in-", "向内"), P("re-", "再"), R("dict", "说")], "dis- 剥夺掉某人或某学说的 credit（信用），外刊极高频动词。", "Fabricated charts can permanently discredit an otherwise promising study.", "伪造图表会永久毁掉一项原本颇具前景的研究的公信力。", "GRE"],
  ["ps-21", "perception_speech", "audible", "/ˈɔːdəbl/", "adj. 听得见的；清晰的", "听 + 能…的 = 耳朵能够听见的", [R("aud", "听"), S("-ible", "能…的")], [P("in-", "否定"), S("-able", "能…的"), R("voc", "声音")], "拉丁词根 aud（听）+ -ible，反义词 inaudible（听不见的）。", "Gentle keystroke clicks provide subtle audible feedback during touch typing.", "轻柔的按键音在盲打时提供了细腻可闻的节奏反馈。", "雅思/托福"],
  ["ps-22", "perception_speech", "audience", "/ˈɔːdiəns/", "n. 听众；观众；受众", "听 + 群体名词 = 聚集倾听的人", [R("aud", "听"), S("-ience", "集合/状态名词")], [R("vis", "看"), S("-ible", "能…的"), P("in-", "向内")], "词根 aud（听）指明最早的 audience 是「听众」，后泛指各类受众。", "Clear charts help scientists engage a broad interdisciplinary audience.", "清晰的图表帮助科学家吸引广泛的跨学科受众。", "四六级"],
  ["ps-23", "perception_speech", "advocate", "/ˈædvəkeɪt/", "v. 提倡拥护；n. 倡导者", "朝向 + 呼唤 + 动词尾 = 站出来公开疾呼支持", [P("ad-", "朝向"), R("voc", "声音/呼唤"), S("-ate", "动词/名词后缀")], [P("pro-", "向前"), P("e-", "向外"), R("dict", "说")], "ad-（向着某立场）+ voc（大声发声）→ 积极倡导或充当辩护人。", "Urban ecologists advocate weaving shaded tree canopies into street codes.", "城市生态学家提倡将遮阴树冠覆盖纳入街道规划规范。", "考研"],
  ["ps-24", "perception_speech", "provoke", "/prəˈvəʊk/", "v. 激起；挑衅；引发", "向前/出来 + 呼唤 = 唤起强烈反应", [P("pro-", "向前/引出"), R("vok", "呼唤(voc变体)"), S("-e", "动词尾")], [P("e-", "向外"), P("re-", "向回"), R("pel", "推")], "voc 在动词中常拼作 vok + e（provoke / evoke / revoke），名词回归 voc（provocation）。", "Outrage-driven posts provoke rapid clicks while fragmenting deep attention.", "煽动愤怒的帖子会激起快速点击，同时撕裂深度专注力。", "考研"],
  ["ps-25", "perception_speech", "evoke", "/ɪˈvəʊk/", "v. 唤起（记忆/情感/共鸣）", "向外 + 呼唤 = 从内心深处唤出", [P("e-", "向外"), R("vok", "呼唤"), S("-e", "动词尾")], [P("pro-", "向前"), P("re-", "向回"), R("dict", "说")], "比 provoke 更柔和诗意，常搭配 memories / empathy / nostalgia。", "Hand-drawn harbor charts evoke the ingenuity of medieval navigators.", "手绘海港图唤起了人们对中世纪航海家巧思的敬意。", "雅思/托福"],
  ["ps-26", "perception_speech", "revoke", "/rɪˈvəʊk/", "v. 吊销；撤销（执照/法令）", "向回 + 呼唤 = 把发出去的许可喊回来", [P("re-", "向回"), R("vok", "呼唤"), S("-e", "动词尾")], [P("e-", "向外"), P("pro-", "向前"), R("vert", "转")], "「喊回来收回成命」→ 撤销协议、吊销执照。", "Regulators may revoke operating licenses after repeated privacy violations.", "在屡次违反隐私法规后，监管机构可吊销其运营执照。", "GRE"],
  ["ps-27", "perception_speech", "consensus", "/kənˈsensəs/", "n. 共识；一致意见", "共同 + 感觉/想法 = 大家想到一块去", [P("con-", "共同"), R("sens", "感觉/看法"), S("-us", "拉丁名词尾")], [P("dis-", "分歧"), P("re-", "再"), R("sent", "感觉")], "记住含词根 sens（s 而非 c），切忌错拼成 concensus！", "Safe incremental consensus often crowds out bold speculative research.", "稳妥的渐进式共识常常挤占大胆探索性研究的空间。", "考研"],
  ["ps-28", "perception_speech", "dissent", "/dɪˈsent/", "n./v. 异议；持不同意见", "分开 + 感觉/想法 = 看法与主流分开", [P("dis-", "分开/不同"), R("sent", "感觉/想法")], [P("con-", "共同"), P("re-", "再"), R("sist", "站立")], "与 consent（共同想法→同意）互为反义，外刊高频正能量词 candid dissent（坦诚异议）。", "Organizations that welcome candid dissent spot structural hazards early.", "欢迎坦诚异议的组织能及早发现结构性隐患。", "GRE"],
  ["ps-29", "perception_speech", "resent", "/rɪˈzent/", "v. 怨恨；愤慨", "反复 + 感觉 = 反复回味委屈而生怨", [P("re-", "再次/强烈"), R("sent", "感觉")], [P("con-", "共同"), P("dis-", "分开"), R("serv", "守卫")], "不是「重新发送」！词根 sent 表「感受」，名词 resentment（怨恨）。", "Users quietly resent ecosystems built purely on coercive data lock-in.", "用户会对纯粹建立在强制数据锁定之上的生态心生隐性怨怼。", "考研"],
  ["ps-30", "perception_speech", "sensitive", "/ˈsensətɪv/", "adj. 敏感的；灵敏的；涉密的", "感觉 + 形容词 = 极易感知细微变化的", [R("sens", "感觉"), S("-itive", "形容词后缀")], [P("in-", "否定"), S("-ible", "能…的"), R("sent", "感觉")], "辨析 sensible（明智理智的）与 sensitive（敏感的/机密的）。", "Federated learning keeps sensitive medical scans strictly on local servers.", "联邦学习将敏感医学影像严格保留在本地服务器内。", "四六级"],

  // ==================== 3. STRUCTURE & CONTROL (30) ====================
  ["sc-01", "structure_control", "construct", "/kənˈstrʌkt/", "v. 建造；构建（模型）", "共同 + 堆叠建造 = 组装搭建起来", [P("con-", "共同"), R("struct", "建造")], [P("de-", "向下/毁坏"), P("ob-", "挡住"), R("tract", "拉")], "除了造房子，学术文常表「构建认知地图 / 理论模型」。", "Paper-map travelers construct flexible mental maps of entire cities.", "使用纸质地图的旅行者会在脑中构建灵活的城市全局地图。", "四六级"],
  ["sc-02", "structure_control", "obstruct", "/əbˈstrʌkt/", "v. 阻碍；堵塞", "挡在前面 + 堆砌 = 堆起路障挡道", [P("ob-", "对着/挡住"), R("struct", "建造")], [P("in-", "向内"), P("con-", "共同"), R("press", "压")], "ob- 表示「迎面阻挡」，在道路前方堆石头即「堵塞阻碍」，名词 obstruction。", "Floating debris can obstruct tidal drainage channels during monsoons.", "漂浮杂物在季风期可能堵塞潮汐排水通道。", "考研"],
  ["sc-03", "structure_control", "infrastructure", "/ˈɪnfrəstrʌktʃə(r)/", "n. 基础设施；底层架构", "在下方 + 建造 + 名词 = 支撑整体的底层结构", [P("infra-", "在下方/底层"), R("struct", "建造"), S("-ure", "结果名词")], [P("super-", "在上方"), P("inter-", "之间"), S("-ion", "行为名词")], "infra-（在底部，如红外线 infrared）+ struct + -ure → 基础设施。", "Livability depends on rapid rail, bike lanes, and green infrastructure.", "城市宜居度取决于快轨、骑行道与绿色基础设施。", "雅思/托福"],
  ["sc-04", "structure_control", "instruct", "/ɪnˈstrʌkt/", "v. 指导；教授；指示", "向内 + 建造 = 在头脑中搭建知识结构", [P("in-", "向内"), R("struct", "建造")], [P("con-", "共同"), P("de-", "向下"), R("duct", "引导")], "「在学习者脑海里构建体系」→ 指导教学，名词 instruction。", "Interactive labs instruct students in verifying experimental reproducibility.", "交互实验室指导学生验证实验可复现性。", "四六级"],
  ["sc-05", "structure_control", "compress", "/kəmˈpres/", "v. 压缩；压紧", "共同 + 按压 = 向一起压紧", [P("com-", "向一起(con-同化)"), R("press", "按压")], [P("de-", "向下"), P("sup-", "向下"), R("pos", "放置")], "con- 在 p 前同化为 com-；名词 compression（数据压缩）。", "Lossless encoders compress archival audio without sacrificing clarity.", "无损编码器在毫不牺牲清晰度的前提下压缩归档音频。", "考研"],
  ["sc-06", "structure_control", "suppress", "/səˈpres/", "v. 抑制；镇压；隐瞒", "向下 + 按压 = 强力按下去不让冒头", [P("sup-", "向下(sub-同化)"), R("press", "按压")], [P("com-", "共同"), P("ex-", "向外"), R("struct", "建造")], "sub- 在 p 前发生辅音同化变为 sup-（双 p），同族词 support（从下撑住）。", "Healthy teams never suppress early near-miss warnings to look spotless.", "健康的团队绝不为了表面光鲜而压制早期险兆预警。", "考研"],
  ["sc-07", "structure_control", "depress", "/dɪˈpres/", "v. 使沮丧；使萧条；压低", "向下 + 按压 = 情绪或经济被压下去", [P("de-", "向下"), R("press", "按压")], [P("ex-", "向外"), P("im-", "向内"), R("pend", "悬挂")], "既指情绪低落（depression），也指经济萧条或利率压低。", "Prolonged uncertainty can depress capital investment across small factories.", "持续的不确定性会压低小型工厂的资本投资意愿。", "四六级"],
  ["sc-08", "structure_control", "express", "/ɪkˈspres/", "v. 表达；adj. 特快的", "向外 + 压 = 把内心的想法挤出说出来", [P("ex-", "向外"), R("press", "按压")], [P("im-", "向内"), P("com-", "共同"), R("pos", "放置")], "「把葡萄汁压出来」→ 引申为清晰表达思想（express）与直达快车。", "Candid peers express constructive doubts without fearing retaliation.", "坦诚的同事能够表达建设性疑虑而不必担心报复。", "四六级"],
  ["sc-09", "structure_control", "intercept", "/ˌɪntəˈsept/", "v. 拦截；截获", "在…之间 + 抓 = 在半路一把抓住", [P("inter-", "在…之间"), R("cept", "抓取")], [P("ex-", "向外"), P("ac-", "朝向"), R("cap", "抓")], "在隐患到达终点前「半路截住（inter- + cept）」，极地道的风控动词。", "Empowered nurses intercept ambiguous dosage orders before harm occurs.", "被充分赋能的护士能在伤害发生前拦截含糊的用药医嘱。", "GRE"],
  ["sc-10", "structure_control", "exception", "/ɪkˈsepʃn/", "n. 例外；运行时异常", "向外 + 抓 + 名词 = 单独拎出来的特例", [P("ex-", "向外"), R("cept", "抓取"), S("-ion", "名词后缀")], [P("ac-", "朝向"), P("in-", "向内"), S("-ive", "形容词")], "「从整体里挑出去排除在外」→ 例外、程序异常。", "Unlike software bugs that throw runtime exceptions, AI drift sounds fluent.", "与抛出运行时异常的程序漏洞不同，AI 事实漂移听起来极为流畅。", "四六级"],
  ["sc-11", "structure_control", "perceive", "/pəˈsiːv/", "v. 感知；察觉；视为", "彻底 + 抓住 = 用感官彻底捕捉理解", [P("per-", "彻底/贯穿"), R("ceiv", "抓取(cept变体)"), S("-e", "动词尾")], [P("re-", "回"), P("con-", "共同"), R("spect", "看")], "牢记拼写口诀「i before e, except after c」→ per-c-e-i-v-e！", "Readers often perceive fluent prose as accurate even when facts drift.", "即便事实已偏移，读者也常将流畅行文感知为准确无误。", "考研"],
  ["sc-12", "structure_control", "compose", "/kəmˈpəʊz/", "v. 组成；作曲；撰写", "共同 + 放置 = 把元素放到一起构成整体", [P("com-", "共同"), R("pos", "放置"), S("-e", "动词尾")], [P("ex-", "向外"), P("im-", "向内"), R("press", "压")], "be composed of（由…组成）；composer（作曲家）。", "Symbiotic coral reefs are composed of polyps and microscopic algae.", "共生珊瑚礁由珊瑚虫与微型藻类共同组成。", "四六级"],
  ["sc-13", "structure_control", "expose", "/ɪkˈspəʊz/", "v. 暴露；揭露", "向外 + 放置 = 放到外面无遮挡", [P("ex-", "向外"), R("pos", "放置"), S("-e", "动词尾")], [P("im-", "向内"), P("de-", "向下"), R("port", "搬运")], "expose A to B（使暴露于风险之中），名词 exposure（风险敞口/曝光）。", "Single-source supply chains expose factories to abrupt maritime shocks.", "单一来源供应链使工厂暴露在突如其来的海运冲击之下。", "四六级"],
  ["sc-14", "structure_control", "impose", "/ɪmˈpəʊz/", "v. 强加；征（税）；施加限制", "在…上面 + 放置 = 强行压放上去", [P("im-", "在…上(in-同化)"), R("pos", "放置"), S("-e", "动词尾")], [P("ex-", "向外"), P("pro-", "向前"), R("press", "压")], "in- 在 p 前同化为 im-，固定搭配 impose limits / taxes on sth.。", "Flammable liquid electrolytes impose strict limits on fast-charging safety.", "易燃液态电解质对快充安全性施加了严格限制。", "考研"],
  ["sc-15", "structure_control", "deposit", "/dɪˈpɒzɪt/", "n. 押金；存款；v. 沉积", "向下 + 放置 = 放下保存或沉淀", [P("de-", "向下"), R("pos", "放置"), S("-it", "词尾")], [P("ex-", "向外"), P("pro-", "向前"), R("port", "搬运")], "钱放进银行柜台是存款/押金，泥沙沉到河底是沉积物。", "Layered lake sediments deposit annual pollen clues for paleoclimatologists.", "分层湖底沉积物为古气候学家沉淀出每年的花粉线索。", "雅思/托福"],
  ["sc-16", "structure_control", "proposal", "/prəˈpəʊzl/", "n. 提案；建议；求婚", "向前 + 放置 + 名词 = 端到台前供大家讨论", [P("pro-", "向前"), R("pos", "放置"), S("-al", "行为名词")], [P("im-", "向上"), P("com-", "共同"), S("-ion", "名词")], "动词 propose 去 e 加 -al 变为名词 proposal。", "Planners floated a practical proposal to shade narrow pedestrian lanes.", "规划者提出了一项为狭窄步行街遮阴的务实提案。", "四六级"],
  ["sc-17", "structure_control", "retain", "/rɪˈteɪn/", "v. 保留；留住；记住", "向回 + 握住 = 牢牢握住不放手", [P("re-", "向回/保持"), R("tain", "握住")], [P("ob-", "朝向"), P("sus-", "在下方"), R("tract", "拉")], "名词形式 tain → tent + -ion（retention，记忆保持率/用户留存率）。", "Interoperable ecosystems retain strong pricing power without alienating users.", "互操作性良好的生态能在不疏远用户的前提下保持强大定价权。", "考研"],
  ["sc-18", "structure_control", "sustain", "/səˈsteɪn/", "v. 维持；支撑；遭受", "在下方 + 握住 = 从底下牢牢托住", [P("sus-", "在下方(sub-变体)"), R("tain", "握住")], [P("re-", "向回"), P("con-", "共同"), R("sist", "站立")], "sub- 在 t 前变为 sus-；sustainable（可持续的）即由 sustain + -able 构成！", "Balanced coastal zoning sustains both marine biodiversity and local trade.", "均衡的海岸分区同时维系了海洋生物多样性与当地贸易。", "考研"],
  ["sc-19", "structure_control", "contain", "/kənˈteɪn/", "v. 包含；容纳；遏制", "共同 + 握住 = 拢在手里装下/控制住", [P("con-", "共同"), R("tain", "握住")], [P("re-", "向回"), P("de-", "向下"), R("clud", "关闭")], "既有「包含」义，也有外刊高频「遏制扩散（containment）」义。", "Each soil sample bag must contain at least two hundred grams.", "每个土壤样本袋必须至少装有二百克样品。", "四六级"],
  ["sc-20", "structure_control", "detain", "/dɪˈteɪn/", "v. 拘留；耽搁", "离开/向下 + 握住 = 扣留不让走", [P("de-", "向下/脱离"), R("tain", "握住")], [P("re-", "回"), P("ob-", "向"), R("press", "压")], "名词 detention（拘留/留堂），同样遵循 tain → tent + -ion 变体规律。", "Customs officers may detain unlabeled biological parcels for inspection.", "海关人员可能会扣留未贴标签的生物包裹以供查验。", "雅思/托福"],
  ["sc-21", "structure_control", "manufacture", "/ˌmænjuˈfæktʃə(r)/", "v./n. 制造；生产；编造", "手 + 做 + 名词 = 手工打造→工业制造", [R("manu", "手"), R("fact", "做/制造"), S("-ure", "过程/结果名词")], [R("bene", "好"), P("re-", "再"), R("struct", "建造")], "原指工业革命前的「手工坊制造」，现泛指大规模工业制造。", "Gigafactories require ultra-clean rooms to manufacture solid-state cells.", "超级工厂需要超洁净车间来制造固态电池电芯。", "四六级"],
  ["sc-22", "structure_control", "beneficial", "/ˌbenɪˈfɪʃl/", "adj. 有益的；有利的", "好 + 做 + 形容词 = 带来好处的", [R("bene", "好/善"), R("fic", "做(fact变体)"), S("-ial", "形容词后缀")], [P("mal-", "坏"), R("fact", "做"), S("-ible", "能…的")], "拉丁词根 bene（好，同 benefit）+ fic（做）→ 产生益处的。", "Fiber-rich fermented meals prove beneficial for gut microbial diversity.", "富含膳食纤维的发酵饮食对肠道菌群多样性大有裨益。", "四六级"],
  ["sc-23", "structure_control", "transform", "/trænsˈfɔːm/", "v. 彻底改变；转型", "跨越 + 形状 = 跨越成全新形态", [P("trans-", "跨越/转变"), R("form", "形状")], [P("re-", "再"), P("con-", "共同"), R("pos", "放置")], "比 change 程度深得多，强调结构性彻底蜕变。", "Restoring coastal wetlands can transform barren mudflats into thriving nurseries.", "修复近岸湿地能将荒芜滩涂转变为生机勃勃的育幼场。", "四六级"],
  ["sc-24", "structure_control", "conform", "/kənˈfɔːm/", "v. 遵守；符合；顺从", "共同 + 形状 = 与标准保持同一形状", [P("con-", "共同"), R("form", "形状")], [P("trans-", "跨越"), P("de-", "向下"), R("struct", "建造")], "固定搭配 conform to（符合规范/从众），名词 conformity。", "Mid-rise infill housing should conform to historic neighborhood proportions.", "中层填补式住宅应符合历史街区的建筑尺度比例。", "考研"],
  ["sc-25", "structure_control", "exclude", "/ɪkˈskluːd/", "v. 排除；排斥在外", "向外 + 关闭 = 关在门外不让进", [P("ex-", "向外"), R("clud", "关闭"), S("-e", "动词尾")], [P("in-", "向内"), P("con-", "共同"), R("tract", "拉")], "clud 变名词/形容词时变为 clus（exclusion / exclusive）。", "Strict verification rules exclude uncorroborated anecdotes from datasets.", "严格的核验规则将未经佐证的轶事排除在数据集之外。", "四六级"],
  ["sc-26", "structure_control", "inclusion", "/ɪnˈkluːʒn/", "n. 包含；包容性；纳入", "向内 + 关闭 + 名词 = 圈进门内纳入", [P("in-", "向内"), R("clus", "关闭(clud变体)"), S("-ion", "名词后缀")], [P("ex-", "向外"), R("clud", "关闭"), S("-ment", "名词")], "include（包含）→ inclusion（clud 变 clus + -ion）。", "Skill-based hiring promotes broader inclusion across diverse candidates.", "基于技能的招聘促进了对多元化候选人的更广泛包容。", "雅思/托福"],
  ["sc-27", "structure_control", "conclude", "/kənˈkluːd/", "v. 得出结论；结束；缔结", "完全 + 关闭 = 把讨论彻底合上收尾", [P("con-", "完全"), R("clud", "关闭"), S("-e", "动词尾")], [P("ex-", "向外"), P("se-", "分开"), R("duct", "引导")], "「把论证合拢收官」即得出结论（conclusion）。", "Auditors concluded that inline citations halved subtle factual errors.", "审计员得出结论：行内溯源引用将细微事实错误减半。", "四六级"],
  ["sc-28", "structure_control", "seclude", "/sɪˈkluːd/", "v. 使隔离；使隐居", "分开 + 关闭 = 关在隔绝处独处", [P("se-", "分开/远离"), R("clud", "关闭"), S("-e", "动词尾")], [P("in-", "向内"), P("con-", "共同"), R("solv", "解开")], "拉丁前缀 se- 表「分离」（同 separate / select），形容词 secluded（僻静隐蔽的）。", "The marine sanctuary sits inside a secluded bay sheltered from trawlers.", "这片海洋保护区坐落在远离拖网渔船的幽静海湾内。", "GRE"],
  ["sc-29", "structure_control", "reconstruct", "/ˌriːkənˈstrʌkt/", "v. 重建；复原；反推", "重新 + 共同 + 建造 = 重新拼搭复原", [P("re-", "重新"), P("con-", "共同"), R("struct", "建造")], [P("de-", "毁坏"), P("ob-", "阻挡"), R("form", "形状")], "双前缀 re- + con- + 词根 struct，历史与隐私安全论文高频动词。", "Ancient pollen grains help climatologists reconstruct prehistoric rainfall.", "远古花粉颗粒帮助气候学家重建史前降雨模式。", "考研"],
  ["sc-30", "structure_control", "impressive", "/ɪmˈpresɪv/", "adj. 令人印象深刻的", "向内 + 压 + 形容词 = 在心里深深压下印记", [P("im-", "向内(in-同化)"), R("press", "压"), S("-ive", "形容词后缀")], [P("ex-", "向外"), P("de-", "向下"), S("-ible", "能…的")], "impress（压入内心→留下深刻印象）+ -ive。", "The compact model achieved impressive scores through structured verification.", "紧凑型模型通过结构化自验证取得了令人瞩目的成绩。", "四六级"],

  // ==================== 4. RUPTURE, SOLVE, TIME & LIFE (30) ====================
  ["rl-01", "rupture_time_life", "disrupt", "/dɪsˈrʌpt/", "v. 扰乱；颠覆（行业）", "分开 + 断裂 = 彻底打破原有秩序", [P("dis-", "分开/彻底"), R("rupt", "断裂")], [P("e-", "向外"), P("ab-", "离开"), R("struct", "建造")], "科技与商科热词 disruptive innovation（颠覆式创新）正源于此。", "Sudden canal blockages can disrupt multi-tier global logistics overnight.", "突如其来的运河堵塞能在一夜之间扰乱多层全球物流。", "考研"],
  ["rl-02", "rupture_time_life", "erupt", "/ɪˈrʌpt/", "v. 爆发；喷发", "向外 + 断裂 = 冲破地表向外爆裂", [P("e-", "向外(ex-简化)"), R("rupt", "断裂")], [P("dis-", "分开"), P("inter-", "之间"), R("ject", "投掷")], "e-（向外）+ rupt（爆裂）→ 火山喷发或冲突爆发，名词 eruption。", "Heated debates often erupt when cities propose congestion pricing.", "每当城市提议征收拥堵费时，激烈争论常常随之爆发。", "四六级"],
  ["rl-03", "rupture_time_life", "interrupt", "/ˌɪntəˈrʌpt/", "v. 打断；中断", "在…之间 + 断裂 = 从中间截断", [P("inter-", "在…之间"), R("rupt", "断裂")], [P("dis-", "分开"), P("cor-", "完全"), R("cept", "抓")], "反义高频词 uninterrupted（不间断的、不被打扰的专注）。", "Frequent mobile alerts interrupt the quiet concentration needed for deep reading.", "频繁的手机提醒会打断深度阅读所需的静谧专注力。", "四六级"],
  ["rl-04", "rupture_time_life", "abrupt", "/əˈbrʌpt/", "adj. 突然的；唐突的", "脱离 + 断裂 = 骤然折断无过渡", [P("ab-", "离开/脱离"), R("rupt", "断裂")], [P("e-", "向外"), P("cor-", "完全"), R("duct", "引导")], "「像陡崖一样骤然断开」→ 突如其来的变化或生硬语气。", "Single-source supply chains are vulnerable to abrupt geopolitical shocks.", "单一来源供应链极易受到突如其来的地缘冲击。", "考研"],
  ["rl-05", "rupture_time_life", "bankrupt", "/ˈbæŋkrʌpt/", "adj./v. 破产的；彻底枯竭", "银行长凳 + 断裂 = 敲断钱商长凳→破产", [R("bank", "钱庄长凳"), R("rupt", "断裂")], [P("cor-", "完全"), P("dis-", "分开"), R("pos", "放置")], "源于意大利语 banca rotta（折断的钱桌）：文艺复兴钱商无力偿债时当众砸断其柜台。", "Over-leveraged retailers risk going bankrupt when interest rates surge.", "高杠杆零售商在利率飙升时面临破产风险。", "四六级"],
  ["rl-06", "rupture_time_life", "corrupt", "/kəˈrʌpt/", "adj./v. 腐败的；损坏数据", "完全 + 断裂 = 道德或文件彻底败坏", [P("cor-", "完全(con-同化)"), R("rupt", "断裂")], [P("ab-", "离开"), P("e-", "向外"), R("solv", "解开")], "con- 在 r 前同化为 cor-（双 r）；IT 语境常表「文件损坏」。", "Atomic WAL transactions prevent power losses from leaving databases corrupt.", "原子级 WAL 事务可防止意外断电导致数据库文件损坏。", "四六级"],
  ["rl-07", "rupture_time_life", "resolve", "/rɪˈzɒlv/", "v. 解决；决心；解析", "再次/彻底 + 解开 = 把死结彻底解开", [P("re-", "彻底/再"), R("solv", "解开"), S("-e", "动词尾")], [P("dis-", "分开"), P("ab-", "离开"), R("volv", "滚")], "名词 resolution（分辨率 / 决议 / 决心）遵循 solv → solut + -ion！", "Candid dialogue helps engineering teams resolve architecture conflicts early.", "坦诚对话能帮助工程团队及早解决架构冲突。", "四六级"],
  ["rl-08", "rupture_time_life", "dissolve", "/dɪˈzɒlv/", "v. 溶解；解散；消散", "分开 + 松开 = 分子松散融进液体", [P("dis-", "分开"), R("solv", "松开/溶解"), S("-e", "动词尾")], [P("re-", "彻底"), P("ab-", "离开"), R("volv", "滚动")], "dis- + solv 直接拼合，名词 dissolution（解散/瓦解）。", "Warm seawater dissolves far less oxygen than cold polar currents.", "温暖海水能溶解的氧气远少于寒冷的极地洋流。", "四六级"],
  ["rl-09", "rupture_time_life", "absolve", "/əbˈzɒlv/", "v. 赦免；免除（责任/罪责）", "脱离 + 松开 = 从束缚罪责中解脱", [P("ab-", "离开/脱离"), R("solv", "松开"), S("-e", "动词尾")], [P("re-", "再"), P("dis-", "分开"), R("serv", "保留")], "固定搭配 absolve sb. from / of blame or responsibility。", "Automated dashboards never absolve leaders from exercising human judgment.", "自动化仪表盘绝不能免除领导者行使人类判断的责任。", "GRE"],
  ["rl-10", "rupture_time_life", "solvent", "/ˈsɒlvənt/", "n. 溶剂；adj. 有偿债能力的", "溶解 + 名词/形容词 = 能溶解他物/能还清债务", [R("solv", "溶解/解开"), S("-ent", "名词/形容词后缀")], [P("in-", "否定"), S("-ion", "名词"), R("flu", "流")], "化学指「溶剂」，金融中「能解开债务」即「有偿付能力」（反义 insolvent 破产）。", "Solid-state batteries replace flammable liquid solvents with ceramic layers.", "固态电池以陶瓷层取代易燃液态溶剂。", "雅思/托福"],
  ["rl-11", "rupture_time_life", "suspend", "/səˈspend/", "v. 悬挂；暂停；悬浮", "在下方 + 悬挂 = 悬在半空停住不动", [P("sus-", "在下方(sub-变体)"), R("pend", "悬挂")], [P("de-", "向下"), P("ap-", "朝向"), R("tend", "伸展")], "名词 suspension（停职/悬架系统），遵循 pend → pens + -ion！", "Inspectors temporarily suspended ferry routes during gale warnings.", "检查员在大风预警期间临时暂停了渡轮航线。", "考研"],
  ["rl-12", "rupture_time_life", "depend", "/dɪˈpend/", "v. 依赖；取决于", "向下 + 悬挂 = 挂在别人下面依靠支撑", [P("de-", "向下"), R("pend", "悬挂")], [P("sus-", "下方"), P("ex-", "向外"), R("sist", "站立")], "字面就是「吊挂于某物之下」→ depend on，加 in- 得 independent（不挂靠他人→独立）。", "Curatorial vitality depends on intentional friction and human taste.", "文化策展的生命力依赖于有意识的摩擦与人类品味。", "四六级"],
  ["rl-13", "rupture_time_life", "compensate", "/ˈkɒmpenseɪt/", "v. 补偿；弥补；支付报酬", "共同 + 称重 + 动词 = 放上等重砝码找平", [P("com-", "共同"), R("pens", "称重/支付(pend变体)"), S("-ate", "动词后缀")], [P("de-", "向下"), P("dis-", "分开"), R("pos", "放置")], "拉丁语中「称重（银两）」即「支付」，加等重砝码即补偿（compensate for）。", "Extra test-time search can compensate for a smaller model parameter count.", "额外的推理时搜索算力可以弥补较小的模型参数规模。", "考研"],
  ["rl-14", "rupture_time_life", "persist", "/pəˈsɪst/", "v. 坚持不懈；持续存在", "始终贯穿 + 站立 = 从头站到尾不动摇", [P("per-", "贯穿/始终"), R("sist", "站立")], [P("re-", "对抗"), P("in-", "在上面"), R("serv", "守卫")], "词根 sist（站立）：persist（坚持到底）、resist（对抗）、insist（坚称）。", "Without active recall, subtle spelling blind spots often persist for years.", "如果没有主动回忆，细微的拼写盲区往往会持续多年。", "四六级"],
  ["rl-15", "rupture_time_life", "resist", "/rɪˈzɪst/", "v. 抵制；抵抗；忍住", "对抗/向回 + 站立 = 顶回去站稳", [P("re-", "向回/对抗"), R("sist", "站立")], [P("per-", "贯穿"), P("con-", "共同"), R("solv", "解开")], "名词 resistance（阻力/抵抗力），形容词 resistant（耐…的）。", "Deeply rooted mangrove belts help shorelines resist seasonal storm surges.", "根系深扎的红树林带帮助海岸线抵御季节性风暴潮。", "四六级"],
  ["rl-16", "rupture_time_life", "consistent", "/kənˈsɪstənt/", "adj. 一致的；持续稳定的", "共同 + 站立 + 形容词 = 站在一起不自相矛盾", [P("con-", "共同"), R("sist", "站立"), S("-ent", "形容词后缀")], [P("per-", "贯穿"), S("-ant", "形容词"), R("serv", "保留")], "be consistent with（与…一致），考研和雅思写作高频褒义词。", "Consistent daily practice outperforms cramming right before exams.", "持之以恒的每日练习远胜于考前临时抱佛脚。", "四六级"],
  ["rl-17", "rupture_time_life", "preserve", "/prɪˈzɜːv/", "v. 保护；保存；维护", "预先 + 守卫 = 提前看护免遭损坏", [P("pre-", "预先"), R("serv", "守卫/保留"), S("-e", "动词尾")], [P("con-", "共同"), P("re-", "留回"), R("sist", "站立")], "preserve 侧重「保持原貌不腐坏（古迹/生态/隐私边界）」。", "Differential privacy noise is calibrated to preserve mathematical bounds.", "差分隐私噪声经精细校准以维护严格的数学隐私边界。", "四六级"],
  ["rl-18", "rupture_time_life", "conserve", "/kənˈsɜːv/", "v. 节约；保护（自然资源）", "完全 + 保留 = 完好留存不浪费", [P("con-", "完全/共同"), R("serv", "守卫/保留"), S("-e", "动词尾")], [P("pre-", "预先"), P("ob-", "对着"), R("solv", "解开")], "名词 conservation（自然生态保护 / 能量守恒）。", "Passive vernacular cooling helps desert towns conserve scarce electricity.", "传统被动降温建筑帮助干旱城镇节约稀缺电力。", "四六级"],
  ["rl-19", "rupture_time_life", "reserve", "/rɪˈzɜːv/", "v. 预订；保留；n. 保护区", "向回 + 保留 = 留下来专门备用", [P("re-", "向回/留存"), R("serv", "保留"), S("-e", "动词尾")], [P("pre-", "预先"), P("con-", "共同"), R("vert", "转")], "既指「预订座位 / 留出算力」，也指「自然保护区 / 地下水储量」。", "Adaptive routers reserve deep verification compute for intricate puzzles.", "自适应路由系统将深度验证算力留给复杂多约束难题。", "四六级"],
  ["rl-20", "rupture_time_life", "fluent", "/ˈfluːənt/", "adj. 流利的；流畅的", "流动 + 形容词 = 如水流般顺畅不断", [R("flu", "流动"), S("-ent", "形容词后缀")], [P("in-", "向内"), S("-ant", "形容词"), R("volv", "滚")], "名词 fluency（流畅度），词根 flu（流）也是 fluid（流体）的核心。", "Disarming fluency can mask subtle factual drift in generated reports.", "令人放松警惕的流畅度可能掩盖生成报告中细微的事实漂移。", "四六级"],
  ["rl-21", "rupture_time_life", "influence", "/ˈɪnfluəns/", "n./v. 影响；影响力", "向内 + 流动 + 名词 = 悄然流入改变他人", [P("in-", "向内"), R("flu", "流动"), S("-ence", "抽象名词")], [P("ef-", "向外"), P("con-", "共同"), S("-ance", "名词")], "古占星学认为星辰无形能量「流入（in- + flu）」人间左右命运 → 演变为「影响」。", "Peer communities exert lasting influence on students' reading habits.", "同伴群体对学生的阅读习惯施加着持久影响。", "四六级"],
  ["rl-22", "rupture_time_life", "fluctuate", "/ˈflʌktʃueɪt/", "v. 波动；起伏不定", "波浪流动 + 动词 = 像水波般上下起伏", [R("fluct", "波浪(flu变体)"), S("-uate", "动词后缀")], [P("in-", "向内"), S("-ify", "动词"), R("volv", "滚动")], "雅思小作文折线图描述「上下波动」的王牌动词！", "Coastal wind output can fluctuate sharply across calm autumn afternoons.", "近海风电输出在平静的秋日午后可能出现剧烈波动。", "雅思/托福"],
  ["rl-23", "rupture_time_life", "revive", "/rɪˈvaɪv/", "v. 复苏；重振；苏醒", "再次 + 生命 = 重新焕发生机", [P("re-", "再次"), R("viv", "生命/活"), S("-e", "动词尾")], [P("sur-", "超过"), P("con-", "共同"), R("vis", "看")], "词根 viv（活，同 vivid 生动的）+ re- → 经济复苏、传统复兴，名词 revival。", "Independent bookstores helped revive curated literary discovery downtown.", "独立书店帮助复兴了市中心的深度人文阅读策展。", "考研"],
  ["rl-24", "rupture_time_life", "survive", "/səˈvaɪv/", "v. 幸存；比…活得长", "超越 + 生命 = 跨过劫难活下来", [P("sur-", "超过(super-变体)"), R("viv", "生命"), S("-e", "动词尾")], [P("re-", "再次"), P("sub-", "向下"), R("serv", "守卫")], "法语前缀 sur- = super-（超越，同 surpass / surface），超越灾难继续活着即幸存。", "Resilient coastal meadows can survive severe tropical storms intact.", "具韧性的近岸海草床能在强烈热带风暴中完好幸存。", "四六级"],
  ["rl-25", "rupture_time_life", "vitality", "/vaɪˈtæləti/", "n. 生命力；活力", "生命 + 形容词 + 抽象名词 = 蓬勃生机", [R("vit", "生命(viv变体)"), S("-al", "形容词"), S("-ity", "抽象名词")], [R("viv", "活"), S("-ion", "名词"), P("re-", "再")], "vit 是 viv 的拉丁同源词根（vital 至关重要的 / vitamin 维生素）。", "Curatorial vitality depends on encountering unfamiliar human voices.", "文化策展的生命力取决于不断邂逅陌生的人类声音。", "考研"],
  ["rl-26", "rupture_time_life", "evolve", "/ɪˈvɒlv/", "v. 演化；逐步发展", "向外 + 滚动展开 = 像卷轴般逐步展开演化", [P("e-", "向外"), R("volv", "滚动/卷"), S("-e", "动词尾")], [P("re-", "回/转"), P("in-", "向内"), R("solv", "解开")], "名词 evolution（volv 变 volut + -ion），原指展开古卷轴。", "Spatial cognition evolved long before satellite turn-by-turn navigation.", "人类的空间认知早在卫星逐向导航出现之前就已演化成形。", "四六级"],
  ["rl-27", "rupture_time_life", "revolve", "/rɪˈvɒlv/", "v. 旋转；围绕…展开", "反复/回 + 滚动 = 绕中心一圈圈转", [P("re-", "回/反复"), R("volv", "滚动"), S("-e", "动词尾")], [P("e-", "向外"), P("in-", "向内"), R("vert", "转")], "revolve around（以…为中心运转）；revolution（彻底翻转一圈→革命）。", "Classical economics revolved around allocating tangible land and labor.", "古典经济学始终围绕有形土地与劳动力的配置展开。", "四六级"],
  ["rl-28", "rupture_time_life", "involve", "/ɪnˈvɒlv/", "v. 涉及；卷入；需要", "向内 + 卷 = 卷进漩涡/包含在内", [P("in-", "向内"), R("volv", "滚动/卷"), S("-e", "动词尾")], [P("e-", "向外"), P("re-", "回"), R("solv", "解开")], "把某人或某要素「卷入其中」，常见搭配 be involved in。", "Federated training involves coordinating millions of intermittent edge devices.", "联邦学习训练涉及协调数百万台间歇在线的边缘设备。", "四六级"],
  ["rl-29", "rupture_time_life", "chronicle", "/ˈkrɒnɪkl/", "n. 编年史；v. 按时间记载", "时间 + 名词尾 = 按时间顺序记录的史书", [R("chron", "时间"), S("-icle", "小件/记录名词")], [P("syn-", "同时"), S("-ology", "学科"), R("graph", "写")], "古希腊语 khronos（时间）：chronic（慢性的/长期的）、chronological（按时间顺序的）。", "Digitized maritime logs chronicle five centuries of Mediterranean trade.", "数字化的航海日志按时间顺序记载了五个世纪的地中海贸易。", "GRE"],
  ["rl-30", "rupture_time_life", "synchronize", "/ˈsɪŋkrənaɪz/", "v. 同步；同时发生", "共同/同时 + 时间 + 动词 = 校准到同一时间点", [P("syn-", "共同/同时"), R("chron", "时间"), S("-ize", "动词化后缀")], [P("a-", "无"), P("mono-", "单一"), S("-al", "形容词")], "希腊前缀 syn-（同时，同 sympathy / synthesis）+ chron（时间）+ -ize → 同步。", "Offline-first apps synchronize review progress seamlessly once reconnected.", "离线优先应用在重新联网后能无缝同步复习进度。", "雅思/托福"],
];

export const MORPHEME_CHALLENGES: MorphemeChallenge[] = RAW_CHALLENGES.map(
  ([
    id,
    group,
    word,
    phonetic,
    meaningCn,
    formulaHint,
    pieces,
    distractors,
    spellingNote,
    example,
    exampleCn,
    level,
  ]) => ({
    id,
    group,
    word,
    phonetic,
    meaningCn,
    formulaHint,
    pieces,
    distractors,
    spellingNote,
    example,
    exampleCn,
    level,
  })
);
