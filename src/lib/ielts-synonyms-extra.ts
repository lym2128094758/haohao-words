export interface ExtraSynonymPair {
  id: number;
  category: string;
  questionExpr: string;
  audioExpr: string;
  meaning: string;
  scene: string;
}

// 78 additional Cambridge IELTS 4-19 high-frequency synonym pairs (IDs 73-150 -> total 150 pairs)
export const EXTRA_SYNONYM_PAIRS: ExtraSynonymPair[] = [
  // 1. 数量与趋势 (10)
  { id: 73, category: "数量与趋势", questionExpr: "a small number of", audioExpr: "a handful of / a few", meaning: "少数几个", scene: "Part 3 样本与问卷统计" },
  { id: 74, category: "数量与趋势", questionExpr: "huge / enormous", audioExpr: "massive / vast / colossal", meaning: "巨大的；庞大的", scene: "工程规模与地理数据" },
  { id: 75, category: "数量与趋势", questionExpr: "tiny / slight", audioExpr: "minimal / marginal / negligible", meaning: "微小的；可忽略的", scene: "实验误差与温度变化" },
  { id: 76, category: "数量与趋势", questionExpr: "a quarter", audioExpr: "25% / one in four", meaning: "四分之一；25%", scene: "听读图表比例高频替换" },
  { id: 77, category: "数量与趋势", questionExpr: "a third", audioExpr: "around 33% / one in three", meaning: "三分之一", scene: "人口与消费占比" },
  { id: 78, category: "数量与趋势", questionExpr: "reach the highest point", audioExpr: "peak at / hit a record high", meaning: "达到峰值", scene: "Part 4 曲线与气温极值" },
  { id: 79, category: "数量与趋势", questionExpr: "exceed / go beyond", audioExpr: "surpass / outstrip / top", meaning: "超过；超越", scene: "营收与指标对比" },
  { id: 80, category: "数量与趋势", questionExpr: "enough / sufficient", audioExpr: "adequate / ample", meaning: "充足的；足够的", scene: "经费、光线与空间条件" },
  { id: 81, category: "数量与趋势", questionExpr: "limit / cap", audioExpr: "restrict / curb / put a ceiling on", meaning: "限制；封顶", scene: "排放标准与游客限流" },
  { id: 82, category: "数量与趋势", questionExpr: "equal / same amount", audioExpr: "equivalent / identical / match", meaning: "相等的；等同于", scene: "对照实验与费用持平" },

  // 2. 原因与问题 (10)
  { id: 83, category: "原因与问题", questionExpr: "error / mistake", audioExpr: "fault / defect / inaccuracy", meaning: "故障；误差；缺陷", scene: "设备检修与数据校验" },
  { id: 84, category: "原因与问题", questionExpr: "difficulty / problem", audioExpr: "challenge / dilemma / complication", meaning: "难题；困境", scene: "Part 3 课题瓶颈讨论" },
  { id: 85, category: "原因与问题", questionExpr: "effect / result", audioExpr: "impact / consequence / outcome", meaning: "后果；影响；结果", scene: "政策与实验结果" },
  { id: 86, category: "原因与问题", questionExpr: "be responsible for", audioExpr: "account for / be to blame for", meaning: "是…的原因；占…比例", scene: "归因与事故分析" },
  { id: 87, category: "原因与问题", questionExpr: "risk / threat", audioExpr: "hazard / jeopardy / vulnerability", meaning: "隐患；威胁；脆弱性", scene: "生态风险与建筑安全" },
  { id: 88, category: "原因与问题", questionExpr: "fail to", audioExpr: "fall short of / be unable to", meaning: "未能做到；达不到", scene: "目标未达标评价" },
  { id: 89, category: "原因与问题", questionExpr: "complain about", audioExpr: "express dissatisfaction / raise concerns", meaning: "抱怨；表达不满", scene: "Part 1/2 客户与居民反馈" },
  { id: 90, category: "原因与问题", questionExpr: "waste", audioExpr: "squander / misuse / discard", meaning: "浪费；丢弃", scene: "能源、时间与食物浪费" },
  { id: 91, category: "原因与问题", questionExpr: "conflict / clash", audioExpr: "dispute / friction / tension", meaning: "冲突；分歧；摩擦", scene: "土地开发与团队矛盾" },
  { id: 92, category: "原因与问题", questionExpr: "overcrowded", audioExpr: "congested / packed / overcrowded", meaning: "拥堵的；人满为患的", scene: "交通与热门景区" },

  // 3. 观点与态度 (10)
  { id: 93, category: "观点与态度", questionExpr: "famous / well-known", audioExpr: "renowned / prominent / celebrated", meaning: "著名的；杰出的", scene: "建筑师、画家与地标介绍" },
  { id: 94, category: "观点与态度", questionExpr: "unusual / special", audioExpr: "distinctive / extraordinary / unique", meaning: "独特的；非凡的", scene: "物种特征与设计亮点" },
  { id: 95, category: "观点与态度", questionExpr: "common / ordinary", audioExpr: "conventional / mainstream / routine", meaning: "常规的；普通的", scene: "传统方法对比新方案" },
  { id: 96, category: "观点与态度", questionExpr: "clear / obvious", audioExpr: "evident / apparent / unmistakable", meaning: "显而易见的；清晰的", scene: "结论与标志特征" },
  { id: 97, category: "观点与态度", questionExpr: "complex / hard", audioExpr: "intricate / sophisticated / demanding", meaning: "复杂的；精密的；高要求的", scene: "机械结构与生态网络" },
  { id: 98, category: "观点与态度", questionExpr: "popular", audioExpr: "widespread / well-received / in high demand", meaning: "广受欢迎的；普及的", scene: "课程与消费趋势" },
  { id: 99, category: "观点与态度", questionExpr: "accurate / exact", audioExpr: "precise / reliable / faithful", meaning: "精确的；可靠的", scene: "测量仪器与历史记载" },
  { id: 100, category: "观点与态度", questionExpr: "wrong / false", audioExpr: "flawed / inaccurate / misconception", meaning: "有缺陷的；误解", scene: "驳斥旧理论必考词" },
  { id: 101, category: "观点与态度", questionExpr: "worth doing", audioExpr: "rewarding / worthwhile / pays off", meaning: "值得的；有回报的", scene: "志愿服务与科研投入" },
  { id: 102, category: "观点与态度", questionExpr: "boring / dull", audioExpr: "tedious / monotonous / uninspiring", meaning: "乏味的；单调的", scene: "Part 3 学生评价文献/讲座" },

  // 4. 校园与生活 (10)
  { id: 103, category: "校园与生活", questionExpr: "entrance", audioExpr: "main gate / foyer / access point", meaning: "入口；门厅", scene: "Part 2 地图题起点定位" },
  { id: 104, category: "校园与生活", questionExpr: "opposite / across from", audioExpr: "facing / directly across the road", meaning: "在…对面", scene: "Part 2 地图方位高频" },
  { id: 105, category: "校园与生活", questionExpr: "clothes / equipment", audioExpr: "gear / attire / kit", meaning: "装备；服装", scene: "户外徒步与水上运动" },
  { id: 106, category: "校园与生活", questionExpr: "cheap / low cost", audioExpr: "affordable / budget-friendly / economical", meaning: "实惠的；负担得起的", scene: "租房、机票与学生餐饮" },
  { id: 107, category: "校园与生活", questionExpr: "expensive", audioExpr: "costly / pricey / steep", meaning: "昂贵的", scene: "预算与维修费用" },
  { id: 108, category: "校园与生活", questionExpr: "children", audioExpr: "youngsters / juveniles / kids", meaning: "儿童；青少年", scene: "亲子活动与教育研究" },
  { id: 109, category: "校园与生活", questionExpr: "old people", audioExpr: "seniors / elderly residents / retirees", meaning: "老年人；退休群体", scene: "社区服务与银发经济" },
  { id: 110, category: "校园与生活", questionExpr: "food and drinks", audioExpr: "refreshments / catering / light snacks", meaning: "茶点；餐饮供应", scene: "会议、博物馆与节庆活动" },
  { id: 111, category: "校园与生活", questionExpr: "buy / pay for", audioExpr: "purchase / acquire / cover the cost of", meaning: "购买；承担费用", scene: "票务与器材采购" },
  { id: 112, category: "校园与生活", questionExpr: "leave / move out", audioExpr: "vacate / depart / relocate", meaning: "搬离；出发；迁址", scene: "租房退租与城市迁徙" },

  // 5. 学术与环境 (10)
  { id: 113, category: "学术与环境", questionExpr: "find / discover", audioExpr: "uncover / detect / identify", meaning: "发掘；探测；识别", scene: "考古发掘与实验观察" },
  { id: 114, category: "学术与环境", questionExpr: "build / construct", audioExpr: "erect / establish / set up", meaning: "建造；设立", scene: "历史遗迹与基础设施" },
  { id: 115, category: "学术与环境", questionExpr: "farm / grow crops", audioExpr: "cultivate / harvest / agriculture", meaning: "耕种；培育；农业", scene: "古代农耕与现代生态" },
  { id: 116, category: "学术与环境", questionExpr: "animal home", audioExpr: "habitat / breeding ground / territory", meaning: "栖息地；繁殖地", scene: "Part 4 动物行为讲座" },
  { id: 117, category: "学术与环境", questionExpr: "weather / climate", audioExpr: "atmospheric conditions / precipitation", meaning: "气候条件；降水", scene: "地理与极地科考" },
  { id: 118, category: "学术与环境", questionExpr: "pollute / make dirty", audioExpr: "contaminate / degrade / foul", meaning: "污染；使恶化", scene: "水质与土壤污染" },
  { id: 119, category: "学术与环境", questionExpr: "recycle / reuse", audioExpr: "reprocess / repurpose / reclaim", meaning: "再加工；回收再利用", scene: "循环经济与废料处理" },
  { id: 120, category: "学术与环境", questionExpr: "underground", audioExpr: "subterranean / beneath the surface", meaning: "地下的；地表以下的", scene: "地质水系与古代暗渠" },
  { id: 121, category: "学术与环境", questionExpr: "sunlight / solar", audioExpr: "sun's rays / photovoltaic / radiation", meaning: "阳光；光伏；辐射", scene: "新能源与植物光合作用" },
  { id: 122, category: "学术与环境", questionExpr: "travel / move seasonally", audioExpr: "migrate / navigate long distances", meaning: "迁徙；长途导航", scene: "候鸟、鲸鱼与蝴蝶迁徙" },

  // 6. 职场与动作 (10)
  { id: 123, category: "职场与动作", questionExpr: "start / launch", audioExpr: "initiate / embark on / roll out", meaning: "启动；推行", scene: "新项目与政策落地" },
  { id: 124, category: "职场与动作", questionExpr: "finish / complete", audioExpr: "conclude / wrap up / accomplish", meaning: "完成；结束", scene: "论文提交与工程竣工" },
  { id: 125, category: "职场与动作", questionExpr: "help / assist", audioExpr: "facilitate / aid / lend support to", meaning: "促进；协助", scene: "学习工具与社区互助" },
  { id: 126, category: "职场与动作", questionExpr: "change / modify", audioExpr: "alter / revise / transform", meaning: "修改；改变；转型", scene: "设计迭代与课程调整" },
  { id: 127, category: "职场与动作", questionExpr: "collect / gather", audioExpr: "compile / accumulate / assemble", meaning: "汇集；收集；组装", scene: "数据采集与档案整理" },
  { id: 128, category: "职场与动作", questionExpr: "choose / select", audioExpr: "opt for / pick out / designate", meaning: "选择；指定", scene: "选课与方案定标" },
  { id: 129, category: "职场与动作", questionExpr: "teach / train", audioExpr: "instruct / mentor / coach", meaning: "指导；培训", scene: "职场带教与技能学习" },
  { id: 130, category: "职场与动作", questionExpr: "ask for / need", audioExpr: "require / demand / call for", meaning: "需要；要求", scene: "申请条件与资源需求" },
  { id: 131, category: "职场与动作", questionExpr: "record / write down", audioExpr: "document / log / register", meaning: "记录归档；登记", scene: "实验日志与历史文献" },
  { id: 132, category: "职场与动作", questionExpr: "share / spread", audioExpr: "disseminate / circulate / broadcast", meaning: "传播；分发", scene: "学术发表与媒体传播" },

  // 7. 时间与频率 (9)
  { id: 133, category: "时间与频率", questionExpr: "at first / originally", audioExpr: "initially / in the early stages", meaning: "起初；最初", scene: "历史演变时间轴" },
  { id: 134, category: "时间与频率", questionExpr: "at the same time", audioExpr: "simultaneously / concurrently", meaning: "同时地", scene: "多线程工艺与双轨发展" },
  { id: 135, category: "时间与频率", questionExpr: "immediately / quickly", audioExpr: "promptly / instantaneously / swiftly", meaning: "立刻；迅速地", scene: "应急响应与物理反应" },
  { id: 136, category: "时间与频率", questionExpr: "temporary", audioExpr: "short-lived / provisional / interim", meaning: "临时的；短暂的", scene: "展览与过渡方案" },
  { id: 137, category: "时间与频率", questionExpr: "permanent / lasting", audioExpr: "enduring / long-standing / durable", meaning: "持久的；永久的", scene: "建筑材料与长期影响" },
  { id: 138, category: "时间与频率", questionExpr: "sometimes", audioExpr: "occasionally / periodically / now and then", meaning: "偶尔；周期性地", scene: "维护保养与自然现象" },
  { id: 139, category: "时间与频率", questionExpr: "always / non-stop", audioExpr: "constantly / perpetually / around the clock", meaning: "持续不断地；全天候", scene: "监控系统与城市运转" },
  { id: 140, category: "时间与频率", questionExpr: "ancient / very old", audioExpr: "prehistoric / centuries-old / archaic", meaning: "远古的；数百年前的", scene: "Part 4 考古与文明史" },
  { id: 141, category: "时间与频率", questionExpr: "modern / current", audioExpr: "contemporary / present-day / up-to-date", meaning: "当代的；现代的", scene: "古今对比高频题眼" },

  // 8. 逻辑与程度 (9)
  { id: 142, category: "逻辑与程度", questionExpr: "mainly / mostly", audioExpr: "primarily / predominantly / chiefly", meaning: "主要地；占主导地", scene: "主因与主导成分题" },
  { id: 143, category: "逻辑与程度", questionExpr: "completely / totally", audioExpr: "entirely / utterly / wholly", meaning: "完全地；彻底地", scene: "绝对词判断（T/F/NG 考点）" },
  { id: 144, category: "逻辑与程度", questionExpr: "partly / somewhat", audioExpr: "to some extent / moderately / partially", meaning: "部分地；在某种程度上", scene: "谨慎学术限定词" },
  { id: 145, category: "逻辑与程度", questionExpr: "only / solely", audioExpr: "exclusively / purely / merely", meaning: "仅仅；专门地", scene: "排他限定信号词" },
  { id: 146, category: "逻辑与程度", questionExpr: "despite / although", audioExpr: "notwithstanding / regardless of / even though", meaning: "尽管；不顾", scene: "转折让步高频定位" },
  { id: 147, category: "逻辑与程度", questionExpr: "especially", audioExpr: "particularly / notably / above all", meaning: "尤其；特别值得一提的是", scene: "答案高概率出现信号" },
  { id: 148, category: "逻辑与程度", questionExpr: "for example", audioExpr: "such as / for instance / take ... as a case", meaning: "例如", scene: "举例填空与配对定位" },
  { id: 149, category: "逻辑与程度", questionExpr: "in addition / also", audioExpr: "furthermore / moreover / as well as", meaning: "此外；并且", scene: "并列多选题信号" },
  { id: 150, category: "逻辑与程度", questionExpr: "in contrast / but", audioExpr: "conversely / whereas / on the other hand", meaning: "相反；然而", scene: "对比转折核心出题点" },
];
