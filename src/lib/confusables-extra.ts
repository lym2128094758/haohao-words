import type { ConfusableGroup } from "@/app/api/practice/confusables/route";

// 42 additional high-frequency CET-4/6, Kaoyan, IELTS, TOEFL & GRE confusable traps (total 60 groups)
export const EXTRA_CONFUSABLE_GROUPS: ConfusableGroup[] = [
  {
    id: "desert-dessert",
    title: "desert / dessert",
    category: "双写字母陷阱",
    words: [
      { word: "desert", phonetic: "/ˈdezət/", meaning: "n. 沙漠；v. 遗弃", tip: "一个 s：沙漠里东西少（sand）" },
      { word: "dessert", phonetic: "/dɪˈzɜːt/", meaning: "n. 甜点，餐后甜食", tip: "双写 ss：甜点太好吃，想吃两份（Strawberry Shortcake）" },
    ],
    quiz: {
      sentence: "We ordered mango pudding and tiramisu for ______ after dinner.",
      answer: "dessert",
      translation: "晚饭后我们点了芒果布丁和提拉米苏作甜点。",
      explanation: "表示「餐后甜点」用双写 s 的 dessert。",
    },
  },
  {
    id: "elicit-illicit",
    title: "elicit / illicit",
    category: "同音异形词",
    words: [
      { word: "elicit", phonetic: "/ɪˈlɪsɪt/", meaning: "v. 引出，诱出（回应/信息）", tip: "e- = exit（把回应引出来）" },
      { word: "illicit", phonetic: "/ɪˈlɪsɪt/", meaning: "adj. 非法的，违禁的", tip: "il- 否定 + licit（合法）= 非法的（联想 illegal）" },
    ],
    quiz: {
      sentence: "The survey was carefully worded to ______ honest feedback from employees.",
      answer: "elicit",
      translation: "这份调查问卷措辞谨慎，旨在引出员工的坦诚反馈。",
      explanation: "to 后接动词原形表示「引出反馈」，用 elicit。",
    },
  },
  {
    id: "allusion-illusion-delusion",
    title: "allusion / illusion / delusion",
    category: "高频考研/雅思易混",
    words: [
      { word: "allusion", phonetic: "/əˈluːʒn/", meaning: "n. 典故，间接提及，暗指", tip: "al- 联想 allude to（提及/引典）" },
      { word: "illusion", phonetic: "/ɪˈluːʒn/", meaning: "n. 幻觉，错觉（视觉/感官）", tip: "optical illusion（视错觉）" },
      { word: "delusion", phonetic: "/dɪˈluːʒn/", meaning: "n. 妄想，执迷不悟的错念", tip: "比 illusion 程度更重，指顽固的错误信念" },
    ],
    quiz: {
      sentence: "The mirrored ceiling creates an optical ______ of boundless space.",
      answer: "illusion",
      translation: "镜面天花板营造出无限空间的视觉错觉。",
      explanation: "固定搭配 optical illusion 表示「视错觉」。",
    },
  },
  {
    id: "censor-censure-sensor",
    title: "censor / censure / sensor",
    category: "同音异形词",
    words: [
      { word: "censor", phonetic: "/ˈsensə(r)/", meaning: "v. 审查删减；n. 审查员", tip: "删减敏感内容（电影/书刊审查）" },
      { word: "censure", phonetic: "/ˈsenʃə(r)/", meaning: "v./n. 严厉批评，公开谴责", tip: "词尾 sure → 确定要公开谴责" },
      { word: "sensor", phonetic: "/ˈsensə(r)/", meaning: "n. 传感器，感应器", tip: "sense（感知）+ -or = 传感器" },
    ],
    quiz: {
      sentence: "Modern electric cars rely on dozens of optical and radar ______s to detect obstacles.",
      answer: "sensor",
      translation: "现代电动汽车依靠数十个光学和雷达传感器来探测障碍物。",
      explanation: "表示硬件「传感器」用 sensor。",
    },
  },
  {
    id: "council-counsel",
    title: "council / counsel",
    category: "同音异形词",
    words: [
      { word: "council", phonetic: "/ˈkaʊnsl/", meaning: "n. 委员会，议会，理事会", tip: "city council（市政议会）" },
      { word: "counsel", phonetic: "/ˈkaʊnsl/", meaning: "n. 忠告，法律顾问；v. 劝告，提供咨询", tip: "s 联想 sell advice（提供咨询建议）" },
    ],
    quiz: {
      sentence: "The local ______ approved funding to expand community bicycle lanes.",
      answer: "council",
      translation: "地方议会批准了扩建社区自行车道的资金。",
      explanation: "表示「地方议会/委员会」用 council。",
    },
  },
  {
    id: "site-sight-cite",
    title: "site / sight / cite",
    category: "同音异形词",
    words: [
      { word: "site", phonetic: "/saɪt/", meaning: "n. 地点，遗址，网站", tip: "website / construction site（地点/遗址）" },
      { word: "sight", phonetic: "/saɪt/", meaning: "n. 视力，景象，视野", tip: "gh 像眼睛 → 视力/景象" },
      { word: "cite", phonetic: "/saɪt/", meaning: "v. 引用，举证", tip: "citation（学术引用）" },
    ],
    quiz: {
      sentence: "Academic essays must accurately ______ every primary source used in the argument.",
      answer: "cite",
      translation: "学术论文必须准确引用论证中使用的每一条原始文献。",
      explanation: "情态动词 must 后缺动词表示「引用文献」，用 cite。",
    },
  },
  {
    id: "moral-morale",
    title: "moral / morale",
    category: "词尾一字之差",
    words: [
      { word: "moral", phonetic: "/ˈmɒrəl/", meaning: "adj. 道德的；n. 寓意", tip: "重音在第一音节：道德准则" },
      { word: "morale", phonetic: "/məˈrɑːl/", meaning: "n. 士气，斗志，精神面貌", tip: "多一个 e，重音在后：team morale（团队士气）" },
    ],
    quiz: {
      sentence: "Transparent leadership helped boost staff ______ during the company restructuring.",
      answer: "morale",
      translation: "透明的领导方式在公司重组期间帮助提振了员工士气。",
      explanation: "固定搭配 boost morale 表示「提振士气」。",
    },
  },
  {
    id: "ingenuous-ingenious",
    title: "ingenuous / ingenious",
    category: "高频考研/GRE易混",
    words: [
      { word: "ingenuous", phonetic: "/ɪnˈdʒenjuəs/", meaning: "adj. 天真坦率的，纯朴无邪的", tip: "中间 gen-u 联想 genuine（真诚纯朴）" },
      { word: "ingenious", phonetic: "/ɪnˈdʒiːniəs/", meaning: "adj. 心灵手巧的，构思精巧的", tip: "中间 geni 联想 genius（天才般精巧的）" },
    ],
    quiz: {
      sentence: "The architect proposed an ______ passive cooling system using underground air ducts.",
      answer: "ingenious",
      translation: "建筑师提出了一套利用地下风道的精巧被动降温方案。",
      explanation: "形容设计方案「精巧绝妙」用联想 genius 的 ingenious。",
    },
  },
  {
    id: "prescribe-proscribe",
    title: "prescribe / proscribe",
    category: "前缀一字之差",
    words: [
      { word: "prescribe", phonetic: "/prɪˈskraɪb/", meaning: "v. 开处方；规定（推荐做）", tip: "pre- 提前写好 → 开药方/规定" },
      { word: "proscribe", phonetic: "/prəʊˈskraɪb/", meaning: "v. 明令禁止，取缔", tip: "pro- 公开贴告示禁止 → 取缔禁止" },
    ],
    quiz: {
      sentence: "Doctors are reluctant to ______ antibiotics for mild viral colds.",
      answer: "prescribe",
      translation: "医生不愿为轻微病毒性感冒开具抗生素处方。",
      explanation: "表示「开处方」用 prescribe。",
    },
  },
  {
    id: "persecute-prosecute",
    title: "persecute / prosecute",
    category: "前缀一字之差",
    words: [
      { word: "persecute", phonetic: "/ˈpɜːsɪkjuːt/", meaning: "v. 迫害，残害，纠缠", tip: "per- 彻底追杀 → 迫害" },
      { word: "prosecute", phonetic: "/ˈprɒsɪkjuːt/", meaning: "v. 起诉，依法检控", tip: "pro- 走司法程序 → 起诉（prosecutor 检察官）" },
    ],
    quiz: {
      sentence: "Regulators vowed to ______ firms caught dumping toxic waste into rivers.",
      answer: "prosecute",
      translation: "监管机构誓言依法起诉向河流倾倒有毒废物的企业。",
      explanation: "表示「依法起诉」用 prosecute。",
    },
  },
  {
    id: "credible-creditable-credulous",
    title: "credible / creditable / credulous",
    category: "同根形容词辨析",
    words: [
      { word: "credible", phonetic: "/ˈkredəbl/", meaning: "adj. 可信的，可靠的", tip: "credible witness / evidence（可信的证据）" },
      { word: "creditable", phonetic: "/ˈkredɪtəbl/", meaning: "adj. 值得称赞的，体面的", tip: "credit（功劳/赞誉）→ 值得赞扬的" },
      { word: "credulous", phonetic: "/ˈkredjələs/", meaning: "adj. 轻信的，易受骗的", tip: "太容易相信别人（贬义：轻信）" },
    ],
    quiz: {
      sentence: "Without peer-reviewed data, the claim lacks ______ scientific support.",
      answer: "credible",
      translation: "缺乏同行评审数据，这一主张缺少可信的科学支撑。",
      explanation: "形容证据/来源「可信」用 credible。",
    },
  },
  {
    id: "access-assess-excess",
    title: "access / assess / excess",
    category: "高频考研/雅思易混",
    words: [
      { word: "access", phonetic: "/ˈækses/", meaning: "n. 通道，获取权；v. 访问", tip: "ac- 靠近 → 获取/进入" },
      { word: "assess", phonetic: "/əˈses/", meaning: "v. 评估，评价，估定", tip: "两组 ss 像打分表 → 评估（assessment）" },
      { word: "excess", phonetic: "/ɪkˈses/", meaning: "n. 过量，超额；adj. 过剩的", tip: "ex- 超出 → 过量（excessive）" },
    ],
    quiz: {
      sentence: "Independent auditors were hired to ______ the environmental impact of the dam.",
      answer: "assess",
      translation: "独立审计人员受聘评估该大坝的环境影响。",
      explanation: "搭配 impact 表示「评估影响」用 assess。",
    },
  },
  {
    id: "breath-breathe",
    title: "breath / breathe",
    category: "词性与词义易混",
    words: [
      { word: "breath", phonetic: "/breθ/", meaning: "n. 呼吸，一口气", tip: "无 e 结尾是名词：take a deep breath" },
      { word: "breathe", phonetic: "/briːð/", meaning: "v. 呼吸，吸入", tip: "加 e 拉长元音成动词：breathe fresh air" },
    ],
    quiz: {
      sentence: "Take a slow, deep ______ before you begin your IELTS Speaking Part 2 talk.",
      answer: "breath",
      translation: "在开始雅思口语 Part 2 讲述前先慢慢深吸一口气。",
      explanation: "不定冠词 a + 形容词后需要名词 breath。",
    },
  },
  {
    id: "coarse-course",
    title: "coarse / course",
    category: "同音异形词",
    words: [
      { word: "coarse", phonetic: "/kɔːs/", meaning: "adj. 粗糙的，粗俗的，颗粒粗的", tip: "含 a → coarse sand（粗砂）/ coarse language" },
      { word: "course", phonetic: "/kɔːs/", meaning: "n. 课程，路线，过程，一道菜", tip: "含 u → of course / university course" },
    ],
    quiz: {
      sentence: "Sea salt has a noticeably ______ texture than refined table salt.",
      answer: "coarse",
      translation: "海盐的质地明显比精制食盐粗糙。",
      explanation: "修饰名词 texture 表示「粗糙的质地」用 coarse。",
    },
  },
  {
    id: "confirm-conform",
    title: "confirm / conform",
    category: "元音一字之差",
    words: [
      { word: "confirm", phonetic: "/kənˈfɜːm/", meaning: "v. 确认，证实", tip: "firm（坚定）→ 证实确认" },
      { word: "conform", phonetic: "/kənˈfɔːm/", meaning: "v. 遵守，符合，顺应", tip: "form（形式/规范）→ 符合规范（conform to）" },
    ],
    quiz: {
      sentence: "All imported electronics must ______ to local electrical safety standards.",
      answer: "conform",
      translation: "所有进口电子产品必须符合当地电气安全标准。",
      explanation: "固定搭配 conform to standards 表示「符合标准」。",
    },
  },
  {
    id: "contemptible-contemptuous",
    title: "contemptible / contemptuous",
    category: "同根形容词辨析",
    words: [
      { word: "contemptible", phonetic: "/kənˈtemptəbl/", meaning: "adj. 卑鄙的，令人鄙视的", tip: "-ible 被动：值得被鄙视的（行为）" },
      { word: "contemptuous", phonetic: "/kənˈtemptʃuəs/", meaning: "adj. 轻蔑的，鄙视他人的", tip: "-ous 主动：满怀轻蔑态度的（人/目光）" },
    ],
    quiz: {
      sentence: "Stealing charity donations meant for disaster victims is truly ______.",
      answer: "contemptible",
      translation: "侵吞用于灾民的慈善捐款实在令人不齿。",
      explanation: "形容行为本身「令人鄙视、可耻」用 contemptible。",
    },
  },
  {
    id: "deduce-induce",
    title: "deduce / induce",
    category: "前缀一字之差",
    words: [
      { word: "deduce", phonetic: "/dɪˈdjuːs/", meaning: "v. 演绎推断，推论出", tip: "de- 向下推演 → 从大前提推出结论" },
      { word: "induce", phonetic: "/ɪnˈdjuːs/", meaning: "v. 诱发，引起，劝说；归纳", tip: "in- 引入导致 → 诱发（睡眠/反应）" },
    ],
    quiz: {
      sentence: "From the fossilized pollen, scientists could ______ the ancient climate of the valley.",
      answer: "deduce",
      translation: "科学家能从花粉化石推断出该山谷的远古气候。",
      explanation: "表示根据证据「推断出」用 deduce。",
    },
  },
  {
    id: "defuse-diffuse",
    title: "defuse / diffuse",
    category: "前缀一字之差",
    words: [
      { word: "defuse", phonetic: "/ˌdiːˈfjuːz/", meaning: "v. 拆除引信；缓和（紧张局势）", tip: "de- 去掉 + fuse（引信）→ 化解危机" },
      { word: "diffuse", phonetic: "/dɪˈfjuːz/", meaning: "v. 扩散，传播；adj. 漫射的，冗长的", tip: "dif- 向四周散开 → 扩散/漫射光" },
    ],
    quiz: {
      sentence: "A timely humorous remark helped ______ the tension in the meeting room.",
      answer: "defuse",
      translation: "一句恰到好处的幽默话缓和了会议室里的紧张气氛。",
      explanation: "固定搭配 defuse tension 表示「化解紧张局势」。",
    },
  },
  {
    id: "eligible-illegible",
    title: "eligible / illegible",
    category: "高频考研/雅思易混",
    words: [
      { word: "eligible", phonetic: "/ˈelɪdʒəbl/", meaning: "adj. 有资格的，合格的", tip: "e- + lig（选择）→ 有资格入选（be eligible for）" },
      { word: "illegible", phonetic: "/ɪˈledʒəbl/", meaning: "adj. 字迹模糊难以辨认的", tip: "il- 不 + legible（可读）→ 看不清的字迹" },
    ],
    quiz: {
      sentence: "Full-time graduate students are ______ for a 30% public transit discount.",
      answer: "eligible",
      translation: "全日制研究生有资格享受七折公共交通优惠。",
      explanation: "固定搭配 be eligible for 表示「有资格获得」。",
    },
  },
  {
    id: "envelop-envelope",
    title: "envelop / envelope",
    category: "词尾一字之差",
    words: [
      { word: "envelop", phonetic: "/ɪnˈveləp/", meaning: "v. 笼罩，包围，裹住", tip: "无 e 结尾是动词：fog enveloped the valley" },
      { word: "envelope", phonetic: "/ˈenvələʊp/", meaning: "n. 信封，外皮", tip: "有 e 结尾是名词：a sealed envelope" },
    ],
    quiz: {
      sentence: "Thick coastal fog began to ______ the harbor just before dawn.",
      answer: "envelop",
      translation: "黎明前夕，浓重的海岸大雾开始笼罩港口。",
      explanation: "began to 后需动词原形表示「笼罩」，用不带 e 的 envelop。",
    },
  },
  {
    id: "flaunt-flout",
    title: "flaunt / flout",
    category: "高频GRE/外刊易混",
    words: [
      { word: "flaunt", phonetic: "/flɔːnt/", meaning: "v. 炫耀，卖弄", tip: "flaunt wealth（炫富）" },
      { word: "flout", phonetic: "/flaʊt/", meaning: "v. 公然无视，违抗（规则/法律）", tip: "flout the rules / law（公然违规）" },
    ],
    quiz: {
      sentence: "Companies that repeatedly ______ environmental regulations face hefty fines.",
      answer: "flout",
      translation: "屡次公然无视环保法规的企业将面临巨额罚款。",
      explanation: "搭配 regulations 表示「公然违抗规则」用 flout。",
    },
  },
  {
    id: "militate-mitigate",
    title: "militate / mitigate",
    category: "高频雅思/外刊易混",
    words: [
      { word: "militate", phonetic: "/ˈmɪlɪteɪt/", meaning: "v. 产生不利影响，妨碍（常接 against）", tip: "milit- 像 military（对抗）→ militate against" },
      { word: "mitigate", phonetic: "/ˈmɪtɪɡeɪt/", meaning: "v. 缓解，减轻（风险/灾害）", tip: "雅思写作高频神词：mitigate climate risks" },
    ],
    quiz: {
      sentence: "Coastal mangrove belts help ______ storm surges during severe typhoons.",
      answer: "mitigate",
      translation: "沿海红树林带有助于减轻强台风期间的风暴潮冲击。",
      explanation: "表示「缓解灾害/风险」用 mitigate。",
    },
  },
  {
    id: "climactic-climatic",
    title: "climactic / climatic",
    category: "字母一字之差",
    words: [
      { word: "climactic", phonetic: "/klaɪˈmæktɪk/", meaning: "adj. 高潮的，最激动人心的", tip: "climax（高潮）→ 多一个 c" },
      { word: "climatic", phonetic: "/klaɪˈmætɪk/", meaning: "adj. 气候的", tip: "climate（气候）→ 少一个 c" },
    ],
    quiz: {
      sentence: "Ice cores preserve thousands of years of ______ history in trapped air bubbles.",
      answer: "climatic",
      translation: "冰芯在封存的气泡中记录了数千年的气候史。",
      explanation: "修饰「气候史」用来自 climate 的 climatic。",
    },
  },
  {
    id: "appraise-apprise",
    title: "appraise / apprise",
    category: "元音一字之差",
    words: [
      { word: "appraise", phonetic: "/əˈpreɪz/", meaning: "v. 评估价值，鉴定", tip: "含 praise（赞赏/估价）→ 评估价值" },
      { word: "apprise", phonetic: "/əˈpraɪz/", meaning: "v. 通知，告知（正式用法）", tip: "apprise sb of sth（告知某人某事）" },
    ],
    quiz: {
      sentence: "Please keep the steering committee fully ______d of any schedule delays.",
      answer: "apprise",
      translation: "请随时向指导委员会通报任何进度延误。",
      explanation: "固定搭配 keep sb apprised of 表示「让某人知晓」。",
    },
  },
  {
    id: "dual-duel",
    title: "dual / duel",
    category: "同音异形词",
    words: [
      { word: "dual", phonetic: "/ˈdjuːəl/", meaning: "adj. 双重的，二元的", tip: "dual citizenship / dual purpose（双重的）" },
      { word: "duel", phonetic: "/ˈdjuːəl/", meaning: "n./v. 决斗，激烈对决", tip: "带 e → 两个人面对面决斗" },
    ],
    quiz: {
      sentence: "The redesigned auditorium serves a ______ function as both a lecture hall and a theatre.",
      answer: "dual",
      translation: "重新设计的礼堂兼具演讲厅和剧院的双重功能。",
      explanation: "表示「双重功能」用形容词 dual。",
    },
  },
  {
    id: "flair-flare",
    title: "flair / flare",
    category: "同音异形词",
    words: [
      { word: "flair", phonetic: "/fleə(r)/", meaning: "n. 天赋，才华，独特品味", tip: "have a flair for languages（有语言天赋）" },
      { word: "flare", phonetic: "/fleə(r)/", meaning: "v. 突然闪耀/爆发；n. 信号弹", tip: "solar flare（太阳耀斑）/ flare up（突然爆发）" },
    ],
    quiz: {
      sentence: "Even as a teenager, she showed an unmistakable ______ for storytelling.",
      answer: "flair",
      translation: "早在青少年时期，她就展现出毋庸置疑的讲故事天赋。",
      explanation: "固定搭配 a flair for 表示「对……有天赋」。",
    },
  },
  {
    id: "hoard-horde",
    title: "hoard / horde",
    category: "同音异形词",
    words: [
      { word: "hoard", phonetic: "/hɔːd/", meaning: "v. 囤积，储藏；n. 贮藏物", tip: "hoard food / cash（囤货）" },
      { word: "horde", phonetic: "/hɔːd/", meaning: "n. 一大群（人/游客/昆虫）", tip: "hordes of tourists（成群结队的游客）" },
    ],
    quiz: {
      sentence: "During holiday weekends, ______s of commuters crowd into the central rail terminal.",
      answer: "horde",
      translation: "节假日周末，成群结队的旅客涌入中央火车站。",
      explanation: "hordes of 表示「一大群人」。",
    },
  },
  {
    id: "marital-martial",
    title: "marital / martial",
    category: "字母顺序易混",
    words: [
      { word: "marital", phonetic: "/ˈmærɪtl/", meaning: "adj. 婚姻的，夫妻的", tip: "marit- 联想 marry（婚姻状态 marital status）" },
      { word: "martial", phonetic: "/ˈmɑːʃl/", meaning: "adj. 军事的，尚武的", tip: "Mars（战神马尔斯）→ martial arts（武术）" },
    ],
    quiz: {
      sentence: "Practicing traditional ______ arts improves both balance and mental discipline.",
      answer: "martial",
      translation: "练习传统武术既能提升平衡感又能锻炼心智纪律。",
      explanation: "martial arts 为固定搭配「武术」。",
    },
  },
  {
    id: "reign-rein",
    title: "reign / rein",
    category: "同音异形词",
    words: [
      { word: "reign", phonetic: "/reɪn/", meaning: "n./v. 统治，君主在位期，支配", tip: "含 g 联想 king → 君主统治" },
      { word: "rein", phonetic: "/reɪn/", meaning: "n. 缰绳；v. 勒住，严格控制", tip: "rein in spending（勒紧/控制开支）" },
    ],
    quiz: {
      sentence: "Central banks raised interest rates to ______ in persistent inflation.",
      answer: "rein",
      translation: "各国央行提高利率以遏制持续的通货膨胀。",
      explanation: "固定短语 rein in 表示「勒住、严格控制」。",
    },
  },
  {
    id: "tortuous-torturous",
    title: "tortuous / torturous",
    category: "同根形容词辨析",
    words: [
      { word: "tortuous", phonetic: "/ˈtɔːtʃuəs/", meaning: "adj. 曲折蜿蜒的，拐弯抹角的", tip: "山路十八弯或论证冗长曲折" },
      { word: "torturous", phonetic: "/ˈtɔːtʃərəs/", meaning: "adj. 折磨人的，极其痛苦的", tip: "torture（折磨）→ 痛苦煎熬的" },
    ],
    quiz: {
      sentence: "The bus crept carefully along the ______ mountain road above the gorge.",
      answer: "tortuous",
      translation: "大巴沿着峡谷上方蜿蜒曲折的山路小心翼翼地行驶。",
      explanation: "形容山路「蜿蜒曲折」用 tortuous。",
    },
  },
  {
    id: "loath-loathe",
    title: "loath / loathe",
    category: "词尾一字之差",
    words: [
      { word: "loath", phonetic: "/ləʊθ/", meaning: "adj. 不情愿的，勉强的", tip: "无 e 是形容词：be loath to do sth" },
      { word: "loathe", phonetic: "/ləʊð/", meaning: "v. 极度厌恶，憎恨", tip: "加 e 是动词：I loathe waiting in long queues" },
    ],
    quiz: {
      sentence: "Many longtime residents were ______ to leave the neighborhood despite rising rents.",
      answer: "loath",
      translation: "尽管房租上涨，许多老住户仍不愿离开这个街区。",
      explanation: "be loath to do 表示「不情愿做某事」，用形容词 loath。",
    },
  },
  {
    id: "luxuriant-luxurious",
    title: "luxuriant / luxurious",
    category: "同根形容词辨析",
    words: [
      { word: "luxuriant", phonetic: "/lʌɡˈʒʊəriənt/", meaning: "adj. 茂盛的，繁茂的（植物/毛发）", tip: "热带雨林植被茂盛：luxuriant foliage" },
      { word: "luxurious", phonetic: "/lʌɡˈʒʊəriəs/", meaning: "adj. 奢华的，豪华舒适的", tip: "luxury（奢侈）→ luxurious hotel" },
    ],
    quiz: {
      sentence: "Warm rainfall nurtures ______ tropical vegetation across the coastal basin.",
      answer: "luxuriant",
      translation: "充沛的暖雨滋养了沿海盆地繁茂的热带植被。",
      explanation: "形容植物生长「茂盛」用 luxuriant。",
    },
  },
  {
    id: "palette-palate-pallet",
    title: "palette / palate / pallet",
    category: "同音异形词",
    words: [
      { word: "palette", phonetic: "/ˈpælɪt/", meaning: "n. 调色板，色彩搭配", tip: "ette 优雅法语后缀 → 画家调色板" },
      { word: "palate", phonetic: "/ˈpælɪt/", meaning: "n. 上颚，味觉鉴赏力", tip: "ate（吃）→ 与味觉品尝相关" },
      { word: "pallet", phonetic: "/ˈpælɪt/", meaning: "n. 货运托盘，草垫", tip: "物流仓库里的木质托盘" },
    ],
    quiz: {
      sentence: "The interior designer chose a calm color ______ of warm stone and sage green.",
      answer: "palette",
      translation: "室内设计师选用了暖石色与鼠尾草绿的沉静配色方案。",
      explanation: "color palette 为固定搭配「配色方案/调色盘」。",
    },
  },
  {
    id: "pedal-peddle",
    title: "pedal / peddle",
    category: "同音异形词",
    words: [
      { word: "pedal", phonetic: "/ˈpedl/", meaning: "n. 踏板；v. 踩踏板骑行", tip: "ped = 脚（自行车踏板/钢琴踏板）" },
      { word: "peddle", phonetic: "/ˈpedl/", meaning: "v. 兜售，散播（谣言/伪科学）", tip: "peddle misinformation（兜售/散布虚假信息）" },
    ],
    quiz: {
      sentence: "Unverified accounts often ______ miracle weight-loss cures to vulnerable audiences.",
      answer: "peddle",
      translation: "未经核实的账号常常向易受影响的受众兜售所谓的减肥神药。",
      explanation: "表示「兜售/散播」用 peddle。",
    },
  },
  {
    id: "peak-peek-pique",
    title: "peak / peek / pique",
    category: "同音异形词",
    words: [
      { word: "peak", phonetic: "/piːk/", meaning: "n. 山峰，巅峰；v. 达到峰值", tip: "peak hours（高峰时段）" },
      { word: "peek", phonetic: "/piːk/", meaning: "v./n. 偷看，瞥一眼", tip: "ee 像两只偷看的眼睛" },
      { word: "pique", phonetic: "/piːk/", meaning: "v. 激起（兴趣/好奇心）；惹怒", tip: "pique one's curiosity（激起好奇心）" },
    ],
    quiz: {
      sentence: "The intriguing opening paragraph immediately ______d the readers' curiosity.",
      answer: "pique",
      translation: "引人入胜的开篇段落立刻激起了读者的好奇心。",
      explanation: "固定搭配 pique one's curiosity 表示「激起好奇心」。",
    },
  },
  {
    id: "pore-pour",
    title: "pore / pour",
    category: "同音异形词",
    words: [
      { word: "pore", phonetic: "/pɔː(r)/", meaning: "n. 毛孔，细孔；v. 钻研，细读（pore over）", tip: "pore over manuscripts（潜心研读手稿）" },
      { word: "pour", phonetic: "/pɔː(r)/", meaning: "v. 倾倒，倒水，倾盆而下", tip: "pour tea / pour rain（倒茶/大雨倾盆）" },
    ],
    quiz: {
      sentence: "Historians spent months ______ing over faded archival maps to trace the trade route.",
      answer: "pore",
      translation: "历史学家花了数月潜心研读褪色的档案地图，以追溯那条商路。",
      explanation: "固定短语 pore over 表示「仔细研读」。",
    },
  },
  {
    id: "stanch-staunch",
    title: "stanch / staunch",
    category: "字母一字之差",
    words: [
      { word: "stanch", phonetic: "/stɔːntʃ/", meaning: "v. 止住（流血/资金流失）", tip: "短一点作动词：stanch the financial bleeding" },
      { word: "staunch", phonetic: "/stɔːntʃ/", meaning: "adj. 坚定的，忠实的", tip: "staunch supporter / advocate（坚定拥护者）" },
    ],
    quiz: {
      sentence: "She has remained a ______ advocate for open-access scientific publishing.",
      answer: "staunch",
      translation: "她一直是开放获取科学出版的坚定倡导者。",
      explanation: "修饰名词 advocate 表示「坚定的」用形容词 staunch。",
    },
  },
  {
    id: "waver-waiver",
    title: "waver / waiver",
    category: "同音异形词",
    words: [
      { word: "waver", phonetic: "/ˈweɪvə(r)/", meaning: "v. 动摇，犹豫不决，摇曳", tip: "wave（波浪摇摆）→ 动摇不定" },
      { word: "waiver", phonetic: "/ˈweɪvə(r)/", meaning: "n. 弃权声明，豁免（如学费/免责豁免）", tip: "waive（放弃/免除）→ fee waiver（费用减免）" },
    ],
    quiz: {
      sentence: "Applicants from low-income families may request an application fee ______.",
      answer: "waiver",
      translation: "低收入家庭申请人可以申请减免报名费。",
      explanation: "fee waiver 为固定搭配「费用豁免/减免」。",
    },
  },
  {
    id: "bare-bear",
    title: "bare / bear",
    category: "同音异形词",
    words: [
      { word: "bare", phonetic: "/beə(r)/", meaning: "adj. 赤裸的，光秃的，最基本的", tip: "bare minimum / bare hands（最低限度/徒手）" },
      { word: "bear", phonetic: "/beə(r)/", meaning: "v. 承受，担负，结（果）；n. 熊", tip: "bear responsibility / bear in mind（承担责任/铭记）" },
    ],
    quiz: {
      sentence: "Manufacturers should ______ greater responsibility for recycling discarded packaging.",
      answer: "bear",
      translation: "制造商应当在回收废弃包装方面承担更大责任。",
      explanation: "固定搭配 bear responsibility 表示「承担责任」。",
    },
  },
  {
    id: "defective-deficient",
    title: "defective / deficient",
    category: "同根形容词辨析",
    words: [
      { word: "defective", phonetic: "/dɪˈfektɪv/", meaning: "adj. 有故障的，有缺陷的（质量问题）", tip: "defect（瑕疵）→ defective hardware" },
      { word: "deficient", phonetic: "/dɪˈfɪʃnt/", meaning: "adj. 缺乏的，不足的（数量/营养不够）", tip: "deficiency（缺乏）→ deficient in vitamin D" },
    ],
    quiz: {
      sentence: "A diet chronically ______ in iron can lead to fatigue and reduced concentration.",
      answer: "deficient",
      translation: "长期缺铁的饮食会导致疲劳和注意力下降。",
      explanation: "固定搭配 deficient in 表示「缺乏某元素/成分」。",
    },
  },
  {
    id: "expand-expound",
    title: "expand / expound",
    category: "元音一字之差",
    words: [
      { word: "expand", phonetic: "/ɪkˈspænd/", meaning: "v. 扩张，扩大，膨胀", tip: "expand vocabulary / business（扩大规模）" },
      { word: "expound", phonetic: "/ɪkˈspaʊnd/", meaning: "v. 详尽阐述，解释（理论/观点）", tip: "含 pound（深入剖析）→ 详细阐述观点" },
    ],
    quiz: {
      sentence: "In the second chapter, the author pauses to ______ her theory of urban resilience.",
      answer: "expound",
      translation: "在第二章中，作者专门停下来详尽阐述了她的城市韧性理论。",
      explanation: "搭配 theory 表示「详细阐述理论」用 expound。",
    },
  },
  {
    id: "faze-phase",
    title: "faze / phase",
    category: "同音异形词",
    words: [
      { word: "faze", phonetic: "/feɪz/", meaning: "v. 使慌乱，使不安（多用于否定）", tip: "nothing fazes her（什么都吓不倒她）" },
      { word: "phase", phonetic: "/feɪz/", meaning: "n. 阶段，时期；v. 分阶段实施/淘汰", tip: "phase out fossil fuels（逐步淘汰化石燃料）" },
    ],
    quiz: {
      sentence: "Several European nations have pledged to ______ out coal-fired power plants by 2035.",
      answer: "phase",
      translation: "多个欧洲国家已承诺在 2035 年前逐步淘汰燃煤电厂。",
      explanation: "固定短语 phase out 表示「逐步淘汰」。",
    },
  },
];
