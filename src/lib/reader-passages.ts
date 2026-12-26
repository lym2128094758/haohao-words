export type ReaderCategoryId =
  | "economist"
  | "science"
  | "ielts"
  | "kaoyan"
  | "business"
  | "ai_tech";

export interface ReaderPassage {
  id: string;
  category: ReaderCategoryId;
  categoryLabel: string;
  source: string;
  level: string;
  title: string;
  titleCn: string;
  readMinutes: number;
  text: string;
  translation: string;
  takeaway: string;
}

export const READER_CATEGORIES: { id: "all" | ReaderCategoryId; label: string }[] = [
  { id: "all", label: "全部 18 篇精读库" },
  { id: "economist", label: "经济学人评论 (3)" },
  { id: "science", label: "Nature 科学 (3)" },
  { id: "ielts", label: "雅思学术阅读 (3)" },
  { id: "kaoyan", label: "考研真题阅读 (3)" },
  { id: "business", label: "商业与管理 (3)" },
  { id: "ai_tech", label: "AI 前沿论文 (3)" },
];

export const READER_PASSAGES: ReaderPassage[] = [
  // ==================== 1. ECONOMIST / COMMENTARY ====================
  {
    id: "econ-resilience",
    category: "economist",
    categoryLabel: "经济学人评论",
    source: "The Economist 风格",
    level: "雅思 7.5+ / GRE",
    title: "Algorithmic Acceleration and Institutional Resilience",
    titleCn: "算法加速时代的组织韧性与敏捷治理",
    readMinutes: 3,
    text: `In an era of relentless algorithmic acceleration, institutional resilience depends less on rigid blueprints and more on adaptive curiosity. Analysts frequently diagnose corporate stagnation as a purely technical bottleneck, yet historical precedents suggest that cognitive inertia and bureaucratic complacency are far more insidious culprits. When legacy procedures become sacrosanct, warning signals from the periphery are routinely dismissed as anomalies rather than harbingers of structural change.

Organizations that cultivate candid dissent tend to navigate ambiguity with remarkable agility, turning volatile disruptions into catalysts for enduring innovation. Rather than outsourcing judgment blindly to opaque predictive dashboards, effective leaders pair quantitative telemetry with qualitative scrutiny from frontline practitioners. Such hybrid discipline preserves institutional memory without calcifying into dogma.

Ultimately, the paradox of automation is that faster computation amplifies the cost of strategic myopia. Institutions that treat experimentation as a continuous civic habit—rather than an emergency response to crisis—will not merely survive technological upheaval; they will shape its trajectory.`,
    translation: `在算法持续加速的时代，组织的韧性越来越少依赖僵化的蓝图，而更多取决于适应性的好奇心。分析师常常把机构停滞归咎于纯粹的技术瓶颈，但历史先例表明，认知惯性与官僚自满才是更为隐蔽的元凶。当旧有流程被奉为不可侵犯的教条时，来自边缘的预警信号往往被当作异常噪音而忽略，而非结构性变革的前兆。

鼓励坦诚异议的组织往往能在不确定性中展现惊人的敏捷度，将剧烈动荡转化为持久创新的催化剂。高效的领导者不会盲目把判断力外包给黑箱式的预测仪表盘，而是将量化监测数据与一线实践者的定性审视结合起来。这种混合纪律既保留了组织记忆，又不至于僵化成教条。

归根结底，自动化的悖论在于：更快的计算反而放大了战略短视的代价。唯有把实验精神当作日常习惯而非危机下的应急手段，机构才能在技术巨变中不仅幸存，而且引领方向。`,
    takeaway: "高频学术搭配：cognitive inertia（认知惯性）、bureaucratic complacency（官僚自满）、candid dissent（坦诚异议）、strategic myopia（战略短视）。",
  },
  {
    id: "econ-attention",
    category: "economist",
    categoryLabel: "经济学人评论",
    source: "The Economist 风格",
    level: "六级 / 雅思 7.0",
    title: "The Quiet Economics of Attention Scarcity",
    titleCn: "注意力稀缺背后的隐性经济学",
    readMinutes: 3,
    text: `For centuries, economic theory revolved around the allocation of tangible scarcity: arable land, industrial capital, and skilled labor. In the digital age, however, information has become virtually abundant while human attention remains stubbornly finite. Every notification, autoplay carousel, and algorithmic feed competes fiercely for the same twenty-four hours of cognitive bandwidth.

Platforms financed by advertising face an inherent structural incentive to maximize dwell time rather than intellectual satisfaction. Content that provokes outrage or tribal anxiety consistently outperforms nuanced analysis in engagement metrics, creating a subtle externality that economists call attentional fragmentation. Over time, habitual context-switching erodes the sustained concentration required for deep reading and original synthesis.

Encouragingly, a counter-movement is gradually gaining commercial traction. Subscription-based publications, minimalist reading tools, and deliberate digital sabbaticals reflect a growing recognition that undivided focus is no longer a mere personal virtue—it has become a scarce economic asset worthy of deliberate protection.`,
    translation: `数个世纪以来，经济学理论始终围绕有形稀缺资源的配置展开：耕地、工业资本与熟练劳动力。然而在数字时代，信息几乎无限丰裕，人类的注意力却依然顽固地有限。每一条推送、自动播放的轮播图和算法信息流都在激烈争夺同样 24 小时的认知带宽。

依赖广告变现的平台面临着固有的结构性激励——最大化停留时长，而非提升读者的智识满足感。煽动愤怒或群体焦虑的内容在互动指标上屡屡胜过细致入微的分析，由此产生了一种被经济学家称为「注意力碎片化」的隐性外部性。久而久之，频繁的语境切换侵蚀了深度阅读与原创综合所需的持续专注力。

令人欣慰的是，一股反向潮流正逐渐获得商业动能。订阅制出版物、极简阅读工具与有意识的数字断舍离表明，人们越来越清醒地认识到：不被打扰的专注已不只是个人美德，而是值得刻意守护的稀缺经济资产。`,
    takeaway: "写作通用论据：适合科技、媒体与教育类大作文，核心词有 cognitive bandwidth、structural incentive、attentional fragmentation。",
  },
  {
    id: "econ-megacities",
    category: "economist",
    categoryLabel: "经济学人评论",
    source: "The Economist 风格",
    level: "雅思 7.5 / 考研",
    title: "Why Mega-Cities Are Rethinking Vertical Density",
    titleCn: "超大城市为何重新审视垂直高密度",
    readMinutes: 3,
    text: `Throughout the twentieth century, skyscrapers served as unmistakable emblems of metropolitan ambition. Concentrating offices and residences vertically promised shorter commutes, shared transit infrastructure, and smaller per-capita carbon footprints. Yet soaring construction costs, aging elevator cores, and post-pandemic hybrid work have prompted urban planners to scrutinize the limits of extreme height.

Mid-rise neighborhoods—typically five to eight stories with mixed-use ground floors—often achieve comparable population density while fostering far richer street life. Because residents can step directly from doorways onto shaded sidewalks, small independent merchants thrive and informal social trust accumulates organically. By contrast, isolated super-tall towers frequently sever pedestrians from public plazas and require disproportionately energy-intensive cooling systems.

The most livable cities of the coming decade will likely embrace polycentric zoning: pairing selective high-rise transit hubs with human-scale districts linked by rapid rail, bike corridors, and resilient green infrastructure.`,
    translation: `纵观二十世纪，摩天大楼一直是都市雄心的鲜明象征。把办公与居住空间向垂直方向集中，曾承诺带来更短的通勤距离、共享的公共交通基础设施以及更低的人均碳足迹。然而飙升的建造成本、老化的电梯核心筒以及后疫情时代的混合办公模式，正促使城市规划者重新审视极致高度的边界。

通常五至八层、底层混合商住的中密度街区，往往能在实现相近人口密度的同时孕育出丰富得多的街道活力。居民走出家门即可步入绿荫人行道，小型独立商户得以蓬勃发展，社区间的非正式社会信任也自然累积。相比之下，孤立的超高层塔楼常常割裂行人与公共广场，并需要极高能耗的制冷系统。

未来十年最宜居的城市大概率会拥抱多中心规划：将精选的轨交枢纽高楼与尺度宜人的街区相结合，并以快轨、骑行走廊和韧性绿色基建相连。`,
    takeaway: "城市规划高频话题：mixed-use（混合功能）、human-scale（人性化尺度）、polycentric zoning（多中心分区）。",
  },

  // ==================== 2. NATURE / SCIENCE ====================
  {
    id: "sci-neuroplasticity",
    category: "science",
    categoryLabel: "Nature 科学",
    source: "Nature 科普风格",
    level: "雅思 7.5 / 托福",
    title: "Adult Neuroplasticity and Lifelong Synaptic Remodeling",
    titleCn: "成人神经可塑性与终身突触重塑",
    readMinutes: 3,
    text: `For decades, neuroscientists assumed that cortical architecture became largely immutable after adolescence. Early anatomical models portrayed the mature brain as a fixed circuit board whose wiring could only deteriorate gradually with age. Longitudinal neuroimaging has decisively overturned that orthodoxy, demonstrating that deliberate acquisition of complex motor or linguistic skills continues to remodel synaptic pathways well into late adulthood.

When adults learn an unfamiliar language or master a musical instrument, myelin sheaths thicken along active white-matter tracts, accelerating signal transmission between distant cortical regions. Crucially, passive exposure alone rarely triggers robust structural reorganization. Plasticity requires attentive effort, immediate error feedback, and consolidated sleep—during which the hippocampus replays newly encoded patterns for long-term cortical storage.

Consistent cognitive challenge therefore acts as a pragmatic buffer against age-related decline. Rather than viewing intellectual difficulty as a symptom of waning capacity, researchers increasingly interpret mental friction as the precise biological signal that initiates adaptive neural growth.`,
    translation: `数十年来，神经科学家一直假定大脑皮层结构在青春期后便基本定型。早期的解剖学模型将成熟大脑描绘成一块固定的电路板，其线路只会随年龄增长逐渐退化。然而纵向神经影像研究彻底推翻了这一旧观念，证明成年人刻意习得复杂运动或语言技能时，即便步入晚年仍能持续重塑突触通路。

当成年人学习陌生语言或钻研乐器时，活跃的白质传导束上的髓鞘会增厚，从而加快远距离皮层区域间的信号传递。关键在于，单纯的被动接触很少触发显著的结构重组；神经可塑性需要专注的努力、即时的纠错反馈以及充足的睡眠巩固——在睡眠期间，海马体会反复回放新编码的模式，将其转存至皮层形成长期记忆。

因此，持续的认知挑战构成了对抗衰老衰退的务实缓冲。研究者不再将思维受阻视为能力衰退的征兆，而越来越将其解读为触发适应性神经生长的精确生物信号。`,
    takeaway: "科学背词的脑科学依据：deliberate acquisition、error feedback、consolidated sleep、mental friction。",
  },
  {
    id: "sci-microbiome",
    category: "science",
    categoryLabel: "Nature 科学",
    source: "Nature 生命科学",
    level: "托福 / GRE",
    title: "The Microbiome–Gut–Brain Axis in Stress Regulation",
    titleCn: "肠道菌群—肠—脑轴与压力调节机制",
    readMinutes: 3,
    text: `Trillions of symbiotic microorganisms inhabit the human gastrointestinal tract, performing metabolic tasks far beyond simple nutrient digestion. Over the past fifteen years, interdisciplinary teams have uncovered an intricate bidirectional communication network linking gut microbes to the central nervous system via the vagus nerve, immune cytokines, and microbial metabolites such as short-chain fatty acids.

Controlled animal studies initially revealed that germ-free mice exhibit exaggerated hormonal stress responses that can be partially normalized by restoring specific bacterial strains. Translating these findings into human clinical practice remains challenging because dietary diversity, sleep architecture, and antibiotic history confound observational cohorts. Even so, randomized nutritional trials increasingly show that fiber-rich fermented diets measurably dampen systemic inflammation and modestly improve subjective mood stability.

Scientists caution against exaggerated commercial claims surrounding single-strain probiotic pills. Nevertheless, treating the microbiome as a dynamic ecological organ has permanently broadened how modern medicine conceptualizes both metabolic and psychological resilience.`,
    translation: `数万亿共生微生物栖息在人体胃肠道中，承担着远超简单营养消化的代谢重任。过去十五年间，跨学科团队揭示了一张精密的双向通讯网络，通过迷走神经、免疫细胞因子以及短链脂肪酸等微生物代谢物，将肠道菌群与中枢神经系统紧密相连。

早期的对照动物实验发现，无菌小鼠表现出过度的激素应激反应，而补充特定菌株可使其部分恢复正常。将这些发现转化为人类临床实践依然充满挑战，因为饮食多样性、睡眠结构与抗生素使用史都会干扰观察性队列的结果。尽管如此，随机营养试验正越来越多地证实，富含膳食纤维的发酵饮食能够显著缓解全身炎症，并温和改善主观情绪稳定性。

科学家提醒公众警惕围绕单一菌株益生菌药丸的夸大商业宣传。但无论如何，将微生物组视为动态生态器官的视角，已经永久拓宽了现代医学对代谢与心理韧性的理解。`,
    takeaway: "托福生物高频词：symbiotic（共生的）、bidirectional（双向的）、confound（混淆干扰变量）、systemic inflammation（全身炎症）。",
  },
  {
    id: "sci-batteries",
    category: "science",
    categoryLabel: "Nature 科学",
    source: "Nature Energy 风格",
    level: "六级 / 雅思 7.0",
    title: "Solid-State Batteries and the Next Decarbonization Leap",
    titleCn: "固态电池与能源脱碳的下一次跃升",
    readMinutes: 3,
    text: `Conventional lithium-ion batteries powered the smartphone revolution and launched mainstream electric vehicles, yet their flammable liquid electrolytes impose strict ceilings on energy density and fast-charging safety. Solid-state architectures replace volatile solvents with ceramic, sulfide, or polymer electrolytes, enabling lithium-metal anodes that could theoretically boost driving range by fifty percent within the same physical volume.

Moving from laboratory coin cells to gigafactory production, however, exposes formidable materials-engineering hurdles. Microscopic lithium filaments known as dendrites can still penetrate rigid solid interfaces during rapid charging, provoking internal short circuits. Simultaneously, maintaining uniform mechanical contact between solid electrodes as they expand and contract across thousands of cycles demands novel stack pressures and ultra-clean manufacturing tolerances.

Industry roadmaps suggest that semi-solid hybrids will bridge the commercial gap over the next few years while manufacturing yields mature. Once scalable solid-state cells reach cost parity, aviation prototypes, heavy freight, and grid-scale storage could enter an entirely new phase of electrification.`,
    translation: `传统锂离子电池推动了智能手机革命并开启了主流电动车时代，但易燃的液态电解质在能量密度与快充安全性上设置了难以逾越的上限。固态电池架构以陶瓷、硫化物或聚合物电解质取代挥发性溶剂，使锂金属负极成为可能，理论上可在相同体积内将续航里程提升百分之五十。

然而，从实验室纽扣电池迈向超级工厂量产，却暴露出严峻的材料工程难关。在快速充电过程中，被称为枝晶的微观锂丝仍可能刺穿坚硬的固态界面，引发内部短路。与此同时，固体电极在数千次循环中反复膨胀与收缩，如何保持均匀的机械接触需要全新的堆叠压力控制与超洁净制造公差。

行业路线图显示，半固态混合电池将在未来几年填补商业空白，等待工艺良率成熟。一旦可规模化量产的固态电芯达到成本平价，电动航空原型机、重型货运和电网级储能都将迈入电气化新纪元。`,
    takeaway: "能源科技高频词：flammable（易燃的）、dendrites（枝晶）、cost parity（成本平价）、grid-scale storage（电网级储能）。",
  },

  // ==================== 3. IELTS ACADEMIC READING ====================
  {
    id: "ielts-seagrass",
    category: "ielts",
    categoryLabel: "雅思学术阅读",
    source: "雅思剑桥阅读风",
    level: "雅思 7.0",
    title: "Blue Carbon: Coastal Seagrass Meadows and Marine Restoration",
    titleCn: "海洋蓝碳：近岸海草床与海洋生态修复",
    readMinutes: 3,
    text: `Coastal seagrass meadows sequester carbon far more rapidly than terrestrial forests while shielding vulnerable shorelines from storm erosion. Unlike rainforests, where decaying wood eventually releases stored carbon back into the atmosphere, waterlogged marine sediments lack oxygen and lock organic matter beneath the seabed for millennia. In addition, dense seagrass canopies slow turbulent currents and serve as vital nurseries for juvenile fish and crustaceans.

However, agricultural sediment runoff, coastal reclamation, and unregulated dredging have decimated these underwater habitats across temperate and tropical latitudes. Once a meadow vanishes, the exposed seabed rapidly oxidizes, transforming a once-productive carbon sink into a persistent source of greenhouse emissions. Because seagrass thrives beneath murky coastal waters, its disappearance historically attracted far less public urgency than terrestrial deforestation.

Coordinated conservation policies that reconcile local fisheries with strict water-quality thresholds are now yielding encouraging ecological recovery. By scattering buoyant seed sacks across sheltered estuaries and installing eco-friendly moorings that avoid scraping the seabed, marine biologists have demonstrated that degraded coastal ecosystems can rebound within a single decade.`,
    translation: `近岸海草床固碳的速度远超陆地森林，同时保护脆弱的海岸线免受风暴侵蚀。与雨林中腐朽木材最终将碳释放回大气不同，饱含水分的海洋沉积物缺氧，能将有机质封存在海底数千年。此外，茂密的海草冠层能减缓湍急水流，为幼鱼和甲壳动物提供至关重要的育幼场。

然而，农业泥沙径流、填海造陆与无序疏浚已导致温带和热带海域的大量水下栖息地惨遭破坏。海草床一旦消失，裸露的海底便会迅速氧化，使原本高效的碳汇沦为持续排放温室气体的源头。由于海草生长在浑浊的近岸水下，其消亡在历史上远不如陆地森林砍伐那样引发公众紧迫感。

如今，统筹当地渔业生计与严格水质红线的协同保护政策正结出令人鼓舞的生态修复硕果。通过在避风河口播撒浮力种子袋并安装避免刮擦海底的环保系泊装置，海洋生物学家证实退化的近岸生态系统完全可以在十年内重焕生机。`,
    takeaway: "雅思高频环境词：sequester carbon（固碳）、sediment runoff（泥沙径流）、decimate（大量破坏）、carbon sink（碳汇）。",
  },
  {
    id: "ielts-cooling",
    category: "ielts",
    categoryLabel: "雅思学术阅读",
    source: "雅思剑桥阅读风",
    level: "雅思 6.5–7.5",
    title: "Urban Heat Islands and Vernacular Cooling Architecture",
    titleCn: "城市热岛效应与传统被动降温建筑智慧",
    readMinutes: 3,
    text: `As global urbanization accelerates, asphalt boulevards and glass curtain walls absorb relentless solar radiation throughout the afternoon and emit trapped heat long after sunset. This urban heat island phenomenon routinely elevates nocturnal downtown temperatures by three to five degrees Celsius above surrounding rural basins, driving up peak electricity demand for mechanical air conditioning—which in turn vents even more waste heat into city streets.

Long before mechanical compressors existed, architects across arid regions perfected passive cooling strategies calibrated to local microclimates. Traditional Persian windcatchers capture prevailing high-altitude breezes and funnel them across subterranean water channels, cooling interior courtyards through natural evaporation. Similarly, narrow shaded alleys, lime-washed facades, and perforated lattice screens in Mediterranean and South Asian towns minimize direct solar gain while preserving cross-ventilation.

Contemporary sustainable architects are now translating these vernacular principles into modern municipal codes. Combining reflective cool pavements, urban tree canopies, and thermally massive building envelopes can slash summer cooling loads by nearly forty percent without sacrificing indoor comfort.`,
    translation: `随着全球城市化加速，沥青大道与玻璃幕墙在午后持续吸收强烈太阳辐射，并在日落后很长时间内不断释放积聚的热量。这种城市热岛效应常使市中心夜间气温比周边乡村盆地高出三至五摄氏度，推高了机械空调的用电峰值——而空调外机又将更多废热排回城市街道。

早在机械压缩机问世之前，干旱地区的建筑师就已打磨出顺应当地微气候的被动降温智慧。传统波斯风塔捕捉高空盛行微风并将其引入地下水道上方，借助自然蒸发为室内庭院降温；同样，地中海与南亚城镇中狭窄的遮阴巷道、石灰粉刷外墙以及镂空花格窗在保留穿堂风的同时大幅减少了太阳直射吸热。

当代可持续建筑师正将这些乡土建筑智慧转化为现代市政规范。将高反射降温路面、城市树冠覆盖与高蓄热建筑围护结构结合起来，可在不牺牲室内舒适度的前提下将夏季制冷负荷削减近四成。`,
    takeaway: "雅思建筑与环保核心词：urban heat island、vernacular architecture（乡土建筑）、passive cooling、cross-ventilation（穿堂风）。",
  },
  {
    id: "ielts-cartography",
    category: "ielts",
    categoryLabel: "雅思学术阅读",
    source: "雅思剑桥阅读风",
    level: "雅思 7.0+",
    title: "The Cognitive History of Cartography and Spatial Memory",
    titleCn: "制图学史与人类空间记忆的演化",
    readMinutes: 3,
    text: `Long before satellite imagery flattened the globe into zoomable tiles, mapmakers encoded not only coastlines and mountain passes but also cultural assumptions about power and distance. Medieval portolan charts prioritized coastal harbors and compass bearings essential to Mediterranean sailors, deliberately leaving inland interiors blank. By contrast, indigenous Polynesian navigators relied on woven stick charts and mental catalogs of ocean swell refractions, memorizing spatial relationships rather than consulting static paper diagrams.

Cognitive psychologists have discovered that navigating with physical maps engages the hippocampus far more actively than following turn-by-turn digital prompts. When travelers orient themselves using landmarks and relative cardinal directions, they construct a flexible allocentric mental map that allows spontaneous detours if a road closes. Passive reliance on voice-guided GPS instructions, conversely, shifts brain activity toward habitual caudate routines, leaving many drivers unable to recall the broader layout of neighborhoods they traverse weekly.

Far from arguing that digital navigation should be abandoned, spatial researchers advocate periodic "unassisted orientation" exercises to keep our internal compasses sharp—reminding us that a map is both a geographical tool and a mirror of human cognition.`,
    translation: `早在卫星影像将地球铺平为可缩放瓦片之前，制图师在图纸中编码的就不只是海岸线和山口，还有关于权力与距离的文化预设。中世纪的波特兰海图优先标出地中海航海者赖以生存的港口与罗盘方位，刻意将内陆腹地留白；相比之下，波利尼西亚原住民航海家依靠编织木棒海图以及脑中记忆的海浪折射图谱，凭借空间关系记忆而非静态纸图远航。

认知心理学家发现，使用纸质地图寻路对海马体的激活程度远高于跟随逐向数字语音提示。旅行者借助地标与相对方位自我定位时，会在大脑中构建起灵活的「他我中心认知地图」，即便前方封路也能从容绕行。相反，被动依赖语音 GPS 导航会将大脑活动转向习惯性的尾状核回路，导致许多驾驶者根本记不住每周途经街区的整体布局。

空间研究者并非主张抛弃数字导航，而是提倡定期进行「无辅助定向」训练以保持内在方向感敏锐——地图既是地理工具，也是人类认知的一面镜子。`,
    takeaway: "雅思高频人文科技词：portolan chart、allocentric（他我中心的）、turn-by-turn prompts、spontaneous detours。",
  },

  // ==================== 4. KAOYAN ACADEMIC READING ====================
  {
    id: "ky-metrics",
    category: "kaoyan",
    categoryLabel: "考研真题阅读",
    source: "考研英语一真题风",
    level: "考研 / 六级",
    title: "Standardized Metrics and the Erosion of Scholarly Autonomy",
    titleCn: "量化指标扩张与当代高校学术自主性的流失",
    readMinutes: 3,
    text: `Critics contend that the proliferation of standardized metrics has inadvertently eroded intellectual autonomy across contemporary universities. When scholarly prestige and departmental funding are reduced to quantifiable citation counts and annual publication quotas, researchers face subtle yet powerful incentives to abandon speculative inquiry in favor of incremental consensus. Projects that promise safe, rapid publishability routinely crowd out ambitious investigations whose payoffs may take a decade to materialize.

Economists recognize this distortion as an instance of Goodhart's Law: once a proxy measure becomes an explicit target, it ceases to serve as a reliable indicator of genuine quality. In academic publishing, metric-driven competition has fueled journal inflation, fragmented single discoveries into minimal publishable units, and penalized scholars who devote years to crafting foundational monographs or mentoring undergraduates.

Nevertheless, empirical studies demonstrate that serendipity and interdisciplinary collaboration remain indispensable drivers of paradigm shifts. Reforming research assessment therefore does not require abolishing accountability; rather, it calls for balancing bibliometric snapshots with peer evaluation that rewards intellectual depth, reproducibility, and long-horizon curiosity.`,
    translation: `批评人士认为，标准化量化指标的泛滥在无意间侵蚀了当代大学的学术自主性。当学术声望与院系经费被简化为可量化的引用次数和年度发文配额时，研究者便面临微妙却强大的激励——放弃高风险的探索性研究，转而追逐稳妥的渐进式共识。那些有望快速、安全发表的课题常常挤占了可能需要十年才能结出硕果的雄心勃勃的探索。

经济学家将这种扭曲识别为古德哈特定律的典型例证：一旦某项代理指标成为明确的考核目标，它就不再是衡量真实质量的可靠尺标。在学术出版领域，指标驱动的竞争助长了期刊膨胀，将完整发现拆解为「最小可发表单元」，并变相惩罚那些潜心撰写奠基性专著或悉心指导本科生的学者。

然而实证研究表明，意外发现与跨学科合作依然是范式转移不可或缺的引擎。因此，改革科研评价并不意味着取消问责，而是要在文献计量快照与同行评议之间寻求平衡，奖励思想深度、可复现性与长周期的好奇心。`,
    takeaway: "考研核心句型与高频词：proliferation（激增）、inadvertently（无意间）、Goodhart's Law、paradigm shifts（范式转移）。",
  },
  {
    id: "ky-curation",
    category: "kaoyan",
    categoryLabel: "考研真题阅读",
    source: "考研英语一/二真题风",
    level: "考研 / 雅思 7.0",
    title: "Algorithmic Curation and the Paradox of Cultural Discovery",
    titleCn: "算法推荐与文化发现的悖论",
    readMinutes: 3,
    text: `Streaming services once promised to democratize cultural consumption by granting listeners and viewers effortless access to the entire long tail of global music, cinema, and literature. In theory, lowering distribution friction should have fostered unprecedented aesthetic diversity. Yet empirical audits of recommendation engines reveal a surprising counter-trend: personalized playlists often funnel audiences back toward familiar genres, recognizable vocal timbres, and statistically safe mood templates.

Because collaborative filtering infers taste from historical clicks, it excels at predicting what users will tolerate immediately after a tiring workday, not what might genuinely expand their sensibilities over time. A listener who skips a challenging symphony after thirty seconds teaches the algorithm to avoid complex arrangements altogether, subtly narrowing future horizons under the guise of seamless convenience.

Curatorial vitality ultimately depends on intentional friction—the willingness to encounter unfamiliar voices curated by opinionated human editors, independent bookstores, and serendipitous peer recommendations that algorithms rarely replicate.`,
    translation: `流媒体平台曾承诺通过让听众和观众轻松触及全球音乐、电影与文学的完整长尾，实现文化消费的民主化。理论上，降低分发摩擦理应孕育出前所未有的审美多样性。然而针对推荐引擎的实证审计却揭示出令人意外的反趋势：个性化歌单常常将受众重新引流回熟悉的流派、易于辨识的音色以及统计学上最稳妥的情绪模板。

由于协同过滤算法根据历史点击推断品味，它擅长预测用户在疲惫工作日后当下能够接受什么，却不擅长判断什么才能在长期内真正拓宽审美视野。一位听众若在三十秒后切掉一首富有挑战性的交响曲，就会「教会」算法彻底避开复杂编曲，在无缝便利的伪装下悄然收窄未来的精神地平线。

文化策展的生命力终究依赖于有意识的「摩擦」——愿意去邂逅独立书店、极具主见的人类编辑以及朋友间偶然推荐的陌生声音，而这些正是算法难以复制的。`,
    takeaway: "考研熟词僻义与高频词：democratize（普及）、friction（摩擦阻力）、collaborative filtering（协同过滤）、under the guise of（打着…幌子）。",
  },
  {
    id: "ky-credentials",
    category: "kaoyan",
    categoryLabel: "考研真题阅读",
    source: "考研英语二/社科",
    level: "考研 / 六级",
    title: "Intergenerational Mobility in an Era of Credential Inflation",
    titleCn: "学历通胀时代的教育信号与代际流动",
    readMinutes: 3,
    text: `For much of the late twentieth century, expanding access to higher education served as one of the most reliable engines of upward social mobility. Yet as university enrollment surged worldwide, employers increasingly began requiring bachelor's or even master's degrees for entry-level roles that previously demanded only secondary schooling and on-the-job apprenticeship. Sociologists term this escalation "credential inflation."

When formal diplomas function primarily as coarse screening filters rather than verifiable evidence of workplace competence, young graduates incur mounting tuition debt and prolonged opportunity costs simply to remain competitive in the same occupational queue. Meanwhile, candidates from affluent households can afford unpaid internships, specialized test coaching, and prestigious postgraduate degrees that preserve their positional advantage.

Forward-thinking labor markets are beginning to experiment with skills-based hiring, modular apprenticeships, and portfolio assessments. Restoring educational fairness does not mean devaluing university scholarship; it means ensuring that practical mastery and continuous learning carry weight alongside parchment credentials.`,
    translation: `在二十世纪后半叶的大部分时间里，高等教育的普及曾是推动社会向上流动最可靠的引擎之一。然而随着全球大学入学率激增，雇主越来越多地开始要求原本只需高中教育与在职学徒训练的初级岗位具备本科甚至硕士学历。社会学家将这种门槛攀升称为「学历通胀」。

当一纸文凭主要充当粗放的初筛过滤器、而非职场胜任力的可验证证据时，年轻毕业生不得不背负不断攀升的学费成本与漫长的机会成本，仅仅为了在同一条职业队列中不被甩出局。与此同时，富裕家庭的求职者负担得起无薪实习、专项备考辅导与名校研究生学位，从而稳固其相对位次优势。

富有远见的劳动力市场正开始尝试基于技能的招聘、模块化现代学徒制与作品集评估。重塑教育公平并非贬低大学学术价值，而是确保实操精通与终身学习能够与一纸文凭并重。`,
    takeaway: "社科作文黄金素材：credential inflation（学历通胀）、upward mobility（向上流动）、opportunity costs（机会成本）、skills-based hiring。",
  },

  // ==================== 5. HARVARD BUSINESS REVIEW / MANAGEMENT ====================
  {
    id: "hbr-supply-chain",
    category: "business",
    categoryLabel: "商业与管理",
    source: "HBR 商业评论风",
    level: "BEC / 雅思 7.0",
    title: "From Just-in-Time to Just-in-Case: Global Supply Chain Resilience",
    titleCn: "从准时制到冗余韧性：全球供应链重构",
    readMinutes: 3,
    text: `Hyper-optimized global supply chains delivered unprecedented cost savings during tranquil decades, yet single-source dependencies left entire industries exposed to abrupt geopolitical, maritime, or climatic shocks. Under orthodox "just-in-time" inventory management, lean warehouses were celebrated as triumphs of capital efficiency—until a single blocked canal or semiconductor fab outage halted assembly lines half a world away.

Forward-looking executives are now recalibrating procurement footprints around a more nuanced equation that balances efficiency against continuity. Rather than abandoning global trade, resilient firms diversify regional suppliers, maintain strategic safety buffers for irreplaceable bottleneck components, and embed real-time telemetry across multi-tier logistics hubs. Crucially, mapping sub-tier vendors often uncovers hidden choke points that never appeared on traditional balance sheets.

Resilience is rarely free in the short run, as holding dual tooling and auxiliary inventory trims quarterly margins. Yet when volatility strikes, companies that can fulfill customer orders uninterrupted capture durable market share that easily offsets the insurance premium of preparedness.`,
    translation: `在风平浪静的数十年里，极致优化的全球供应链带来了前所未有的成本节约，但单一来源依赖也让整个行业暴露在突如其来的地缘政治、海运或气候冲击之下。在传统的「准时制」库存管理中，零库存仓库曾被奉为资本效率的胜利——直到一条运河堵塞或一座芯片工厂停摆，让半个地球之外的装配线瞬间停产。

具有前瞻性的高管正围绕更精细的公式重新校准采购布局，在效率与业务连续性之间取得平衡。韧性企业并非放弃全球贸易，而是推动区域供应商多元化、为不可替代的瓶颈元器件保留战略安全缓冲，并在多层物流枢纽中嵌入实时遥测系统。尤为关键的是，梳理二级乃至三级供应商网络往往能揭示传统资产负债表上从未显现的隐形卡点。

短期来看，韧性很少是免费的，保留双套模具与备用库存会压缩季度利润率。但当动荡袭来，能够不间断履约的企业所赢得的持久市场份额，足以轻松覆盖未雨绸缪的「保险溢价」。`,
    takeaway: "商务/BEC高频词：procurement footprint（采购布局）、choke points（卡点/咽喉）、quarterly margins（季度利润率）、continuity。",
  },
  {
    id: "hbr-psych-safety",
    category: "business",
    categoryLabel: "商业与管理",
    source: "HBR 组织行为风",
    level: "六级 / BEC / 雅思",
    title: "Psychological Safety and Productive Dissent in High-Stakes Teams",
    titleCn: "高风险团队中的心理安全感与建设性异议",
    readMinutes: 3,
    text: `High-performing teams in aviation, surgical suites, and software engineering share an unexpected trait: they report more near-misses, not fewer. At first glance, elevated error reporting might seem indicative of sloppiness. Organizational researchers, however, found that higher incident disclosure usually reflects strong psychological safety—the shared conviction that raising concerns or admitting early mistakes will invite collaborative problem-solving rather than humiliation or retaliation.

Psychological safety is frequently misunderstood as cozy permissiveness or lowered accountability. In reality, its highest expression pairs interpersonal candor with rigorous performance standards. When junior engineers feel empowered to halt a flawed deployment before launch, or when hospital nurses comfortably question an ambiguous dosage order, small anomalies are intercepted before they cascade into catastrophic failures.

Leaders cannot establish such trust through corporate slogans alone. It is forged in everyday micro-interactions: thanking dissenters publicly, acknowledging one's own blind spots, and conducting blameless post-mortems focused squarely on systemic safeguards.`,
    translation: `航空驾驶舱、手术室与软件工程领域的高绩效团队有一个出人意料的共同点：他们上报的「险些出事」记录更多，而非更少。乍看之下，更高的错误上报率似乎意味着管理松懈；但组织行为研究者发现，更高的隐患披露往往折射出强大的「心理安全感」——团队成员共同确信，提出担忧或及早承认失误会换来协作排雷，而非羞辱或报复。

心理安全感常被误解为和稀泥式的纵容或降低问责标准。事实上，它的最高境界是将人际坦诚与严苛绩效标准合二为一。当初级工程师敢于在上线前叫停有缺陷的发布，或当医院护士能坦然质疑含糊的用药剂量时，微小异常就能在演变为灾难性事故前被及时拦截。

领导者无法仅凭企业口号建立这种信任。它锻造于日常的微互动之中：公开感谢提出异议者、坦承自身盲区，以及围绕系统性防线开展「对事不对人」的复盘。`,
    takeaway: "管理类高频词：near-misses（险兆事件）、psychological safety、retaliation（报复）、blameless post-mortems（无指责复盘）。",
  },
  {
    id: "hbr-ecosystems",
    category: "business",
    categoryLabel: "商业与管理",
    source: "HBR 商业战略风",
    level: "BEC / GMAT",
    title: "Pricing Power, Switching Costs, and Digital Ecosystems",
    titleCn: "定价权、转换成本与数字生态护城河",
    readMinutes: 3,
    text: `In crowded software and consumer markets, standalone product features are copied with startling speed. An interface breakthrough that commands headlines in spring often becomes table stakes by autumn. Consequently, enduring corporate profitability increasingly hinges less on isolated inventions and more on ecosystem coherence—how seamlessly hardware, cloud storage, third-party extensions, and user workflows reinforce one another.

Strategists analyze this durability through the lens of switching costs. When migrating away from a platform entails reformatting years of archived files, retraining entire departments, or forfeiting cross-device synchronization, customers tolerate modest price adjustments rather than endure operational disruption. Yet ecosystems that rely purely on coercive lock-in breed quiet resentment, leaving incumbents vulnerable the moment an open-standard rival lowers migration barriers.

The strongest moats therefore combine high utility with graceful interoperability. Companies that earn loyalty through compounding convenience—while allowing users to export their own data freely—retain formidable pricing power without alienating the communities they serve.`,
    translation: `在拥挤的软件与消费市场中，单一产品功能被抄袭的速度快得惊人。春季还登上头条的界面突破，到了秋季往往已沦为行业标配。因此，持久的企业盈利能力越来越少依赖孤立的发明，而更多取决于生态协同——硬件、云存储、第三方插件与用户工作流之间如何彼此增强。

战略学者常从「转换成本」的视角剖析这种护城河的稳固性。当迁离某个平台意味着重新整理多年归档文件、重新培训整个部门或失去跨设备同步时，客户宁可接受温和的价格调整，也不愿承受业务中断的阵痛。然而，纯粹依赖强制锁定的生态会滋生隐性怨怼，一旦有开放标准竞争者拉低迁移门槛，巨头便会瞬间变得脆弱。

因此，最坚固的护城河将极高实用性与优雅的互操作性结合在一起。那些通过复利式便利赢得忠诚、同时允许用户自由导出个人数据的企业，既能保持强大的定价权，又不会疏远所服务的社区。`,
    takeaway: "商科/GMAT核心词：table stakes（入局标配）、switching costs（转换成本）、coercive lock-in（强制锁定）、interoperability（互操作性）。",
  },

  // ==================== 6. AI & COMPUTER SCIENCE PAPERS ====================
  {
    id: "ai-hallucination",
    category: "ai_tech",
    categoryLabel: "AI 前沿论文",
    source: "NeurIPS / ACL 论文风",
    level: "IT 研发 / 托福 / GRE",
    title: "Mitigating Hallucination via Grounded Retrieval and Calibration",
    titleCn: "通过检索锚定与置信度校准缓解大模型幻觉",
    readMinutes: 3,
    text: `Large language models exhibit emergent capabilities in multi-step reasoning and cross-lingual synthesis, yet their tendency to fabricate plausible falsehoods undermines reliability in high-stakes clinical, legal, and financial domains. Unlike traditional software bugs that produce explicit runtime exceptions, hallucinated assertions are articulated with disarming fluency, making subtle factual drift exceptionally difficult for busy reviewers to detect.

To mitigate hallucination without sacrificing expressive fluency, recent architectures decouple parametric memory from verifiable evidence retrieval. By grounding intermediate reasoning steps against curated knowledge indices and enforcing inline provenance citations, systems enable downstream auditors to trace every quantitative claim back to its source document. In parallel, selective abstention protocols train models to calibrate epistemic uncertainty—explicitly signaling "insufficient evidence" rather than improvising speculative answers.

Comprehensive evaluations confirm substantial gains in factual fidelity and calibration across diverse benchmarks. As generative agents transition from brainstorming companions into autonomous operational tools, verifiable grounding will matter far more than raw conversational eloquence.`,
    translation: `大语言模型在多步推理与跨语言综合方面展现出涌现能力，但其编造看似合理谬误的倾向，严重削弱了模型在医疗、法律与金融等高风险领域的可靠性。与抛出明确运行时异常的传统软件漏洞不同，幻觉式断言往往以极具说服力的流畅语言表述出来，使忙碌的审阅者极难察觉细微的事实漂移。

为了在不牺牲表达流畅度的前提下缓解幻觉，近期架构将参数化记忆与可验证的证据检索解耦。通过将中间推理步骤锚定至精选知识索引并强制输出行内溯源引用，系统使下游审核者能将每一条量化论断回溯至原始文档。与此同时，选择性拒答协议训练模型校准认知不确定性——在证据不足时明确提示「依据不足」，而非即兴臆造答案。

全面评测证实，该方法在多样化基准上显著提升了事实忠实度与置信度校准水平。随着生成式智能体从头脑风暴助手迈向自主执行工具，可验证的事实锚定将远比单纯的雄辩口才更为重要。`,
    takeaway: "AI 研发高频词：emergent capabilities（涌现能力）、parametric memory、provenance citations（溯源引用）、epistemic uncertainty（认知不确定性）。",
  },
  {
    id: "ai-test-time-scaling",
    category: "ai_tech",
    categoryLabel: "AI 前沿论文",
    source: "AI Research 论文风",
    level: "IT 研发 / 托福",
    title: "Inference-Time Compute and Test-Time Scaling in Reasoning",
    titleCn: "推理时算力扩展规律与复杂问题求解",
    readMinutes: 3,
    text: `For several years, progress in frontier artificial intelligence followed a remarkably predictable recipe: enlarge pre-training datasets, expand parameter counts, and allocate ever larger supercomputing clusters during training. Recently, however, researchers have uncovered a complementary scaling axis—allocating additional compute dynamically at inference time so a model can deliberate, verify intermediate hypotheses, and backtrack from dead ends before emitting a final response.

Empirical benchmarks in olympiad mathematics and competitive programming demonstrate that a compact model granted structured search and self-verification budgets can frequently rival—or even surpass—a far larger model restricted to single-pass generation. Rather than treating every query with identical computational effort, adaptive routing systems distinguish routine lookups from intricate multi-constraint puzzles, reserving deep chain-of-thought verification for tasks where accuracy justifies higher latency.

This shift carries profound economic implications for deployment engineering. Optimizing reasoning efficiency now spans both training-time architecture and runtime orchestration, turning inference from a static forward pass into an interactive problem-solving loop.`,
    translation: `过去数年间，前沿人工智能的突破遵循着一套高度可预测的配方：扩充预训练数据集、增大参数规模，并在训练阶段投入愈发庞大的超算集群。然而近期研究者揭示了一条互补的扩展维度——在推理阶段动态分配额外算力，使模型在给出最终答复前能够审慎推演、核验中间假设并从死胡同中回溯修正。

奥数与算法竞赛基准上的实证结果表明，赋予紧凑型模型结构化搜索与自验证算力预算后，其表现常常能够媲美甚至超越仅做单次前向生成的庞大模型。自适应路由系统不再对所有请求一视同仁地耗费同等算力，而是区分常规检索与复杂多约束难题，将深度思维链验证留给高准确率足以抵消延迟成本的任务。

这一转变对部署工程带来了深远的经济影响。优化推理效率如今同时横跨训练期架构与运行时编排，将推理从一次静态前向计算重塑为交互式求解闭环。`,
    takeaway: "前沿科技词：complementary scaling axis（互补扩展维度）、backtrack（回溯）、adaptive routing（自适应路由）、runtime orchestration。",
  },
  {
    id: "ai-federated",
    category: "ai_tech",
    categoryLabel: "AI 前沿论文",
    source: "SysML / IEEE 论文风",
    level: "IT 研发 / 雅思 7.0",
    title: "Privacy-Preserving Federated Learning at Edge Scale",
    titleCn: "边缘端大规模隐私保护联邦学习",
    readMinutes: 3,
    text: `Centralizing sensitive medical scans, financial ledgers, or personal typing logs into a single cloud warehouse creates formidable regulatory liabilities and attractive targets for data breaches. Federated learning reverses this paradigm by dispatching lightweight model copies directly to distributed edge devices—such as hospital servers or mobile handsets—where local updates are computed on private data that never leaves its owner's premises.

Coordinating millions of intermittent devices, nevertheless, introduces thorny systems challenges. Edge clients differ wildly in battery reserves, wireless bandwidth, and non-uniform data distributions, causing naive gradient averaging to converge sluggishly or skew toward heavily represented populations. To prevent malicious observers from reconstructing training records out of shared parameter updates, engineers layer secure aggregation protocols with differential privacy noise calibrated to preserve both mathematical privacy bounds and predictive accuracy.

As edge accelerators grow more energy-efficient, collaborative decentralized training is poised to unlock high-impact healthcare and industrial applications that strict privacy legislation previously kept out of reach.`,
    translation: `将敏感的医学影像、金融账本或个人输入日志集中归档到单一云端仓库，不仅带来沉重的合规责任，也使其成为数据泄露的诱人靶点。联邦学习彻底颠覆了这一范式：将轻量化模型副本直接下发至分布式边缘设备（如医院服务器或手机终端），在原始隐私数据绝不离开本地的前提下计算参数更新。

尽管如此，协调数百万台间歇在线的设备却带来了棘手的系统难题。边缘客户端在电量储备、无线带宽与非均匀数据分布上差异巨大，导致朴素的梯度平均收敛缓慢，甚至偏向数据占优群体。为了防止恶意观察者从共享参数更新中反推出训练样本，工程师将安全聚合协议与差分隐私噪声叠加起来，在严格的数学隐私边界与预测精度之间精细校准。

随着边缘端计算芯片愈发节能，去中心化的协同训练有望解锁此前因严格隐私法规而遥不可及的医疗与工业级重磅应用。`,
    takeaway: "工程与隐私词汇：regulatory liabilities（合规责任）、intermittent（间歇性的）、differential privacy（差分隐私）、decentralized。",
  },
];
