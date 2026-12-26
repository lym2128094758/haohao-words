import type { GuideChapter } from "./study-guides-data";

// Chapters 7 & 8:
// - 20 Complex Sentence Breakdown Templates (Kaoyan / IELTS / Economist)
// - 32 High-Scoring Writing Functional Sentence Frames (all pronounceable & 1-click drillable!)

export const EXTRA_STUDY_GUIDES: GuideChapter[] = [
  {
    id: "complex-sentences-20",
    title: "考研 / 雅思 / 外刊「20 大长难句黄金拆解模板」",
    shortTitle: "长难句20模板",
    badge: "语法攻坚",
    accent: "rose",
    intro:
      "读不懂外刊和考研真题，90% 不是因为单词不认识，而是被嵌套从句、倒装、分隔修饰和非谓语打乱了主干。掌握这 20 个高频真题结构模板，点击任意句即可真人发声或整组送入精听默写。",
    readMinutes: 8,
    sections: [
      {
        id: "cs-relative-appositive",
        heading: "1. 定语从句、同位语与插入语分隔（模板 1–5）",
        summary:
          "抓主干铁律：先括起两个逗号间的插入语/同位语，再找真正没有引导词管辖的谓语动词。",
        bullets: [
          "模板 1（介词+关系代词）：... the framework within which policy makers operate（框定定语范围）。",
          "模板 2（主谓被同位语隔开）：The assumption that ..., however pervasive, collapses when ...（主语 assumption，谓语 collapses）。",
          "模板 3（双逗号插入语干扰）：Technological progress, far from eliminating human judgment, actually raises its premium.",
          "模板 4（非限制性定语修饰全句）：..., which in turn exacerbates ...（which 指代前面整件事）。",
          "模板 5（后置形容词短语作定语）：policies conducive to long-term innovation（等价于 that are conducive to）。",
        ],
        speakExamples: [
          {
            word: "The assumption that economic growth automatically yields social harmony, however pervasive, collapses under empirical scrutiny.",
            note: "【模板1·同位语+让步插入】主干：The assumption collapses under empirical scrutiny.（经济增长必然带来社会和谐的假设，无论多普遍，在实证检验下都会崩塌。）",
          },
          {
            word: "The institutional framework within which modern universities operate has undergone profound structural shifts.",
            note: "【模板2·介词+which定语】主干：The framework has undergone shifts.（现代大学运作所依托的制度框架经历了深刻的结构转变。）",
          },
          {
            word: "Technological automation, far from eliminating human judgment, actually raises the premium on ethical reasoning.",
            note: "【模板3·far from插入语】主干：Automation raises the premium.（技术自动化非但没有消除人类判断，反而抬高了伦理推理的溢价。）",
          },
          {
            word: "Urban sprawl lengthens daily commutes, which in turn exacerbates both carbon emissions and civic fatigue.",
            note: "【模板4·which指代全句】主干：Urban sprawl lengthens commutes.（城市无序扩张拉长通勤，进而加剧碳排放与市民疲惫。）",
          },
          {
            word: "Governments must cultivate regulatory environments conducive to reproducible scientific inquiry.",
            note: "【模板5·形容词短语后置】conducive to 修饰 environments。（政府必须培育有利于可复现科学探索的监管环境。）",
          },
        ],
        tip: "看到两个逗号或破折号夹着的内容，先用手遮住读主干，意思立刻通透。",
      },
      {
        id: "cs-inversion-emphasis",
        heading: "2. 倒装、强调与否定前移（模板 6–10）",
        summary:
          "外刊和考研阅读极爱用「否定副词放句首倒装」和「It is ... that ...」来藏作者的真正立场——这往往就是阅读理解正确选项所在！",
        bullets: [
          "模板 6（Not only 句首部分倒装）：Not only does A do X, but it also triggers Y.",
          "模板 7（Only + 状语句首倒装）：Only when ... can society achieve ...（注意主句才倒装）。",
          "模板 8（Little / Rarely / Seldom 否定倒装）：Rarely have demographic shifts reshaped labor markets so swiftly.",
          "模板 9（It is ... that 强调句）：It is precisely the absence of accountability that breeds complacency.",
          "模板 10（Not until 强调/倒装）：Not until coastal habitats vanished did planners recognize their protective value.",
        ],
        speakExamples: [
          {
            word: "Not only does sustained sleep deprivation impair memory consolidation, but it also dulls emotional regulation.",
            note: "【模板6·Not only倒装】持续睡眠不足不仅损害记忆巩固，还钝化情绪调节。",
          },
          {
            word: "Only when public transit becomes genuinely reliable will commuters willingly abandon private vehicles.",
            note: "【模板7·Only when倒装】唯有公共交通真正可靠，通勤者才会心甘情愿放弃私家车。",
          },
          {
            word: "Rarely have algorithmic platforms reshaped cultural consumption as swiftly as they have in the past decade.",
            note: "【模板8·Rarely否定倒装】算法平台在过去十年如此迅猛地重塑文化消费，实属罕见。",
          },
          {
            word: "It is precisely the absence of transparent accountability that breeds bureaucratic complacency.",
            note: "【模板9·It is...that强调句】滋生官僚自满的恰恰是透明问责机制的缺位。",
          },
          {
            word: "Not until coastal wetlands vanished did municipal planners recognize their irreplaceable flood-control value.",
            note: "【模板10·Not until倒装】直到沿海湿地消失，市政规划者才意识到其不可替代的防洪价值。",
          },
        ],
        tip: "把这 5 个倒装与强调模板背熟，不仅阅读秒抓重点，用到雅思/考研大作文里 GRA 句式分直接冲 7.5+。",
      },
      {
        id: "cs-concession-subjunctive",
        heading: "3. 让步转折、对比与虚拟语气（模板 11–15）",
        summary:
          "考研阅读有句名言：「转折之后才是作者真态度」。以下 5 类隐蔽让步结构常用来迷惑只看表面的考生。",
        bullets: [
          "模板 11（形容词/名词 + as/though 倒装让步）：Compelling though the proposal appears, it overlooks ...",
          "模板 12（While / Whereas 句首对比让步）：While A excels at X, it falters when confronted with Y.",
          "模板 13（Were / Had / Should 省略 if 的虚拟倒装）：Were subsidies withdrawn abruptly, rural clinics would struggle.",
          "模板 14（Rather than / Instead of 否定比较）：Resilience stems less from rigid control than from adaptive feedback.",
          "模板 15（Much as / Albeit 精炼让步）：The policy achieved rapid, albeit uneven, economic recovery.",
        ],
        speakExamples: [
          {
            word: "Compelling though the short-term savings appear, outsourcing core research undermines long-term competitiveness.",
            note: "【模板11·though倒装让步】尽管短期节省看似诱人，外包核心研发会削弱长期竞争力。",
          },
          {
            word: "While standardized metrics offer administrative convenience, they frequently distort scholarly priorities.",
            note: "【模板12·While对比让步】尽管标准化指标提供了管理便利，它们却常扭曲学术重心。",
          },
          {
            word: "Were public funding withdrawn abruptly, many rural libraries would struggle to sustain basic services.",
            note: "【模板13·Were省略if虚拟】倘若公共经费骤然撤出，许多乡村图书馆将难以维持基本服务。",
          },
          {
            word: "Institutional agility stems less from flawless prediction than from rapid error correction.",
            note: "【模板14·less from...than from】机构敏捷性与其说源于完美预测，不如说源于快速纠错。",
          },
          {
            word: "The stimulus package delivered a swift, albeit geographically uneven, industrial rebound.",
            note: "【模板15·albeit精炼让步】刺激方案带来了迅速但地区不均衡的工业反弹。",
          },
        ],
      },
      {
        id: "cs-participle-it-subject",
        heading: "4. 非谓语、独立主格与形式主语/宾语（模板 16–20）",
        summary:
          "外刊追求信息密度，常用分词短语、with 复合结构与 it 形式主语把两三句话压缩成一句高能句。",
        bullets: [
          "模板 16（过去分词作状语表被动/原因）：Confronted with soaring housing costs, young professionals ...",
          "模板 17（现在分词作结果状语）：..., thereby lowering entry barriers for independent creators.",
          "模板 18（with + 宾语 + 宾补 独立结构）：With global temperatures climbing steadily, coastal cities must ...",
          "模板 19（It is + adj. + for sb + to do 形式主语）：It is imperative for educators to cultivate ...",
          "模板 20（make / render + it + adj. + to do 形式宾语）：Digital archives make it feasible to cross-check centuries of data.",
        ],
        speakExamples: [
          {
            word: "Confronted with soaring housing costs, many young graduates are relocating to mid-sized regional hubs.",
            note: "【模板16·过去分词状语】面对高企的房价，许多年轻毕业生正迁往中型区域枢纽城市。",
          },
          {
            word: "Open-source toolkits dramatically cut prototyping expenses, thereby lowering entry barriers for small teams.",
            note: "【模板17·thereby+doing结果】开源工具极大削减原型成本，从而降低了小团队的准入门槛。",
          },
          {
            word: "With urban temperatures climbing steadily each summer, shaded pedestrian corridors have become a public health necessity.",
            note: "【模板18·With独立复合结构】随着每年夏季城市气温稳步攀升，遮阴步行廊道已成为公共健康刚需。",
          },
          {
            word: "It is imperative for universities to cultivate critical literacy alongside technical specialization.",
            note: "【模板19·It is imperative形式主语】高校在培养专业技术的同时培育批判性素养势在必行。",
          },
          {
            word: "High-resolution satellite telemetry makes it feasible to monitor deforestation in near real time.",
            note: "【模板20·make it feasible形式宾语】高分辨率卫星遥测使近实时监测森林砍伐成为可能。",
          },
        ],
        actions: [
          { label: "去外刊精读看真实长难句着色", href: "/reader", badge: "18 篇全文" },
          { label: "去句子工作台练语义挖空", href: "/practice?mode=sentence", badge: "1.3万句库" },
        ],
      },
    ],
  },
  {
    id: "writing-frames-bank",
    title: "四六级 / 考研 / 雅思「高分写作万能功能句型库（32 句）」",
    shortTitle: "写作功能句型库",
    badge: "直接套用",
    accent: "amber",
    intro:
      "背范文容易撞模板，背「按论证功能分类的学术骨架句」才能灵活套进任何考题。本库精选 32 句地道 Band 7.5+ / 考研一类文功能句，支持逐句听读与一键送去默写巩固。",
    readMinutes: 7,
    sections: [
      {
        id: "wf-intro-stance",
        heading: "1. 引言段：背景引入与立场表态（8 句）",
        summary: "告别 Nowadays more and more people... 用精准的学术引入句在首段稳住考官第一印象。",
        bullets: [
          "现象趋势引入：In recent decades, X has evolved from a niche practice into a defining feature of modern life.",
          "争议双边引出：Whether A should prioritize X over Y has sparked vigorous debate across policy circles.",
          "明确平衡立场：While acknowledging the undeniable merits of X, I contend that Y remains equally indispensable.",
          "利弊权衡立意：On balance, the long-term dividends of this transition far outweigh its transitional friction.",
        ],
        speakExamples: [
          {
            word: "In recent decades, remote collaboration has evolved from a niche perk into a defining feature of knowledge work.",
            note: "【背景引入】近几十年来，远程协作已从少数人的福利演变为知识工作的标志性特征。",
          },
          {
            word: "Whether governments should subsidize cultural venues amid tight budgets has sparked vigorous public debate.",
            note: "【引出争议】政府在预算吃紧时是否应补贴文化场馆引发了激烈的公共讨论。",
          },
          {
            word: "While acknowledging the undeniable convenience of automation, I contend that human oversight remains indispensable.",
            note: "【平衡立场】尽管承认自动化无可否认的便利，但我认为人类监督依然不可或缺。",
          },
          {
            word: "On balance, the long-term dividends of green transit investment far outweigh its initial fiscal cost.",
            note: "【利大于弊】权衡之下，绿色交通投资的长期红利远大于其初期财政成本。",
          },
          {
            word: "This essay will examine the structural drivers behind this phenomenon before proposing pragmatic remedies.",
            note: "【报告类预告】本文将剖析这一现象背后的结构性动因，继而提出务实的解决对策。",
          },
          {
            word: "A growing consensus suggests that isolated technological fixes rarely resolve deeply rooted social challenges.",
            note: "【引出深层观点】越来越多的共识表明，孤立的技术手段很少能解决根深蒂固的社会难题。",
          },
          {
            word: "Although this trend offers short-term relief, its unintended consequences warrant rigorous scrutiny.",
            note: "【转折警示】尽管这一趋势带来短期缓解，其非预期后果仍需审慎审视。",
          },
          {
            word: "Far from being mutually exclusive, economic vitality and environmental stewardship can mutually reinforce one another.",
            note: "【破除二元对立】经济活力与生态保护远非非此即彼，而是能够相互促进。",
          },
        ],
      },
      {
        id: "wf-cause-evidence",
        heading: "2. 主体段：因果剖析、举例论证与递进展开（8 句）",
        summary: "让主体段逻辑链条环环相扣（Point → Reason → Evidence → Impact），避免空喊口号。",
        bullets: [
          "主因剖析：A primary catalyst behind this shift lies in ... / This trend can largely be attributed to ...",
          "链式因果：..., which in turn triggers a ripple effect across ...",
          "学术举例：A compelling illustration of this dynamic can be observed in ...",
          "层层递进：Beyond its immediate financial gains, X also fosters ...",
        ],
        speakExamples: [
          {
            word: "A primary catalyst behind this shift lies in the rapid decline of renewable energy storage costs.",
            note: "【核心归因】这一转变的首要催化剂在于可再生能源储能成本的迅速下降。",
          },
          {
            word: "This imbalance can largely be attributed to chronic underinvestment in rural primary healthcare.",
            note: "【归因于…】这种失衡很大程度上可归因于对乡村基层医疗的长期投入不足。",
          },
          {
            word: "Prolonged traffic congestion erodes daily productivity, triggering a costly ripple effect across regional economies.",
            note: "【连锁后果】长期交通拥堵消耗日常生产力，在区域经济中引发代价高昂的连锁反应。",
          },
          {
            word: "A compelling illustration of this dynamic can be observed in Amsterdam's integrated cycling network.",
            note: "【地道举例】阿姆斯特丹一体化骑行网络便是这一机制的生动例证。",
          },
          {
            word: "Beyond its immediate environmental payoff, urban afforestation also lowers summer heat-related hospital admissions.",
            note: "【递进拓展】除了立竿见影的环境收益，城市绿化还降低了夏季高温相关住院率。",
          },
          {
            word: "Equally decisive is the role of transparent feedback in sustaining long-term learner motivation.",
            note: "【倒装递进】同样具有决定性作用的是透明反馈对维持长期学习动机的贡献。",
          },
          {
            word: "Empirical studies consistently indicate that preventive education yields higher social returns than punitive intervention.",
            note: "【研究佐证】实证研究一贯表明，预防性教育比惩罚性干预产生更高的社会回报。",
          },
          {
            word: "Consequently, failing to update vocational curricula risks widening the gap between graduates and labor demand.",
            note: "【后果推导】因此，若不及时更新职业课程，恐将拉大毕业生与劳动力需求间的鸿沟。",
          },
        ],
      },
      {
        id: "wf-concession-rebuttal",
        heading: "3. 让步反驳与图表数据精准描述（8 句）",
        summary: "大作文靠「先让步再反杀」体现批判性思维，小作文靠精准动词和倍数占比拿高分。",
        bullets: [
          "让步反驳：Admittedly, critics rightly point out that ...; nevertheless, this concern can be mitigated through ...",
          "反面假设论证：Without adequate regulatory safeguards, market competition alone could exacerbate inequality.",
          "图表趋势与反差：A plummeted steadily from X to Y, whereas B surged nearly fourfold over the same span.",
          "占比对比：Sector A accounted for the lion's share at 64%, dwarfing Sector B's modest 8%.",
        ],
        speakExamples: [
          {
            word: "Admittedly, skeptics rightly note that carbon taxes may initially raise household utility bills.",
            note: "【优雅让步】诚然，质疑者有理由指出碳税初期可能推高家庭水电账单。",
          },
          {
            word: "Nevertheless, targeted rebates for low-income families can effectively cushion this transitional burden.",
            note: "【精准反驳化解】然而，面向低收入家庭的定向补贴能有效缓冲这一过渡负担。",
          },
          {
            word: "Without adequate regulatory safeguards, unchecked algorithmic pricing could quietly erode consumer trust.",
            note: "【反面假设论证】若缺乏充分监管防线，不受约束的算法定价会悄然侵蚀消费者信任。",
          },
          {
            word: "Coal's share of national electricity generation plummeted steadily from 58% in 1990 to a projected 12% by 2030.",
            note: "【小作文暴跌趋势】煤炭在全国发电中的占比从 1990 年的 58% 稳步骤降至 2030 年预计的 12%。",
          },
          {
            word: "By stark contrast, renewable output is projected to overtake fossil fuels and reach 44% over the same period.",
            note: "【小作文鲜明反差】形成鲜明对比的是，同期可再生能源产出预计将超越化石燃料达到 44%。",
          },
          {
            word: "Agricultural irrigation accounted for the lion's share of freshwater consumption at 81%, dwarfing domestic demand.",
            note: "【小作文最大占比】农业灌溉占淡水消耗的绝大部分（81%），令居民生活用水相形见绌。",
          },
          {
            word: "The western wing underwent a comprehensive renovation, with printed stacks converted into collaborative study studios.",
            note: "【地图题改造句型】西翼经历了全面翻新，纸质书库被改造为协作自习室。",
          },
          {
            word: "Once sorted by resin type and washed thoroughly, the crushed plastic flakes are melted into uniform pellets.",
            note: "【流程图被动衔接】按树脂类型分拣并彻底清洗后，粉碎塑料薄片被熔化为均匀颗粒。",
          },
        ],
      },
      {
        id: "wf-conclusion-policy",
        heading: "4. 结论段与多方协同建议（8 句）",
        summary: "收尾不引入全新论点，而是升华核心立场并给出「政府 + 企业/学校 + 个人」务实展望。",
        bullets: [
          "重申立场：In conclusion, while X presents tangible hurdles, its strategic advantages remain compelling.",
          "多方协同：Addressing this multifaceted challenge calls for coordinated action among regulators, educators, and citizens.",
          "未来展望：Only by striking a pragmatic balance between A and B can societies secure durable prosperity.",
        ],
        speakExamples: [
          {
            word: "In conclusion, while rapid urbanization brings tangible infrastructure pressures, its economic and cultural benefits remain compelling.",
            note: "【总括升华】总之，尽管快速城市化带来切实基建压力，其经济与文化红利依然极具说服力。",
          },
          {
            word: "Addressing this multifaceted challenge calls for coordinated action among policymakers, industry leaders, and educators.",
            note: "【多方协同建议】应对这一多维挑战需要政策制定者、行业领袖与教育者的协同发力。",
          },
          {
            word: "Governments should pair strict environmental standards with green innovation incentives rather than relying on bans alone.",
            note: "【政策组合拳】政府应将严格环保标准与绿色创新激励结合，而非单靠一纸禁令。",
          },
          {
            word: "Schools and parents alike have a shared responsibility to foster healthy digital boundaries from an early age.",
            note: "【家校共育收尾】学校与家长负有共同责任，从小培养健康的数字使用边界。",
          },
          {
            word: "Ultimately, technology should serve as an amplifier of human curiosity rather than a substitute for independent thought.",
            note: "【金句收束】归根结底，技术应成为人类好奇心的放大器，而非独立思考的替代品。",
          },
          {
            word: "Only by striking a pragmatic balance between efficiency and equity can cities build truly resilient communities.",
            note: "【倒装金句结尾】唯有在效率与公平之间取得务实平衡，城市才能建成真正有韧性的社区。",
          },
          {
            word: "Invested wisely today, lifelong learning programs will pay handsome dividends in workforce adaptability tomorrow.",
            note: "【分词升华展望】今日明智投入终身学习项目，明日必将在劳动力适应性上收获丰厚回报。",
          },
          {
            word: "Taken together, these complementary measures offer a realistic roadmap toward sustainable and inclusive progress.",
            note: "【方案类收尾】综上所述，这些相辅相成的举措为可持续与包容性发展提供了切实路线图。",
          },
        ],
        actions: [
          { label: "去雅思写作工作台实战（24 题）", href: "/ielts?tab=writing", badge: "AI 四维精批" },
          { label: "去句子精听强化输出语感", href: "/practice?mode=sentence", badge: "精听默写" },
        ],
      },
    ],
  },
];
