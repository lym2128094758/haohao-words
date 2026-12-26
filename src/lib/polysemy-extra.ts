// Polysemy Exam Trap Master Dataset (Part 2: Categories 4-5, 60 Entries)
// Category 4: Academic, Logic & Legal Traps (30)
// Category 5: Economist, Business & Finance Idioms (30)

import type { PolysemyItem, RawPolysemyTuple } from "./polysemy-data";

function buildItems(rows: RawPolysemyTuple[]): PolysemyItem[] {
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

const PART_2_TUPLES: RawPolysemyTuple[] = [
  // ==================== 4. ACADEMIC / LOGIC / LEGAL TRAPS (30) ====================
  ["at-01", "academic_trap", "appreciate", "/əˈpriːʃieɪt/", "v. 感激；欣赏", "v.", "充分意识到；资产升值", ["赞扬", "接受"], "We truly appreciate your timely feedback.", "Few urban dwellers appreciate how rapidly coastal wetlands sequester carbon.", "很少有城市居民充分意识到近岸湿地固碳的速度有多快。", "词根 ap- + preci-（价值）→ 准确估量其分量（深刻理解）或价值上涨（升值）。", "考研"],
  ["at-02", "academic_trap", "arrest", "/əˈrest/", "v. 逮捕", "v.", "阻止/抑制（恶化）；吸引（注意）", ["起诉", "审讯"], "Police arrested the suspect near the station.", "Early coastal restoration can arrest rapid shoreline erosion within years.", "早期近岸修复能在数年内遏制剧烈的海岸线侵蚀。", "法语 arrêter（停下）→ 让犯人停下（逮捕）或让疾病/退化停下（遏制）。", "外刊/GRE"],
  ["at-03", "academic_trap", "assume", "/əˈsjuːm/", "v. 假定；假设", "v.", "承担（责任）；呈现（形态）", ["推测", "证明"], "Neuroscientists once assumed adult brains were fixed.", "Digital focus has assumed the status of a scarce economic asset.", "不被打扰的专注已呈现出稀缺经济资产的地位。", "拉丁词根 as- + sumere（拿过来）→ 揽下职责（assume responsibility）或披上某种形态。", "考研"],
  ["at-04", "academic_trap", "bear", "/beə(r)/", "n. 熊；v. 忍受", "v.", "带有（印记）；支撑；与…有关", ["逃避", "击败"], "Polar bears depend on seasonal Arctic sea ice.", "Her findings bear a striking resemblance to earlier longitudinal cohorts.", "她的研究发现与早期纵向队列的结果有着惊人的相似之处。", "bear resemblance / witness / fruit：承载着相似特征、作证、结出硕果。", "考研"],
  ["at-05", "academic_trap", "cast", "/kɑːst/", "v. 投掷；n. 演员表", "v.", "投下（阴影/怀疑）；投票", ["扮演", "拍摄"], "The whole cast bowed on opening night.", "Replication failures cast serious doubt on earlier single-lab headlines.", "复现失败给早先单一实验室的轰动结论投下了严重质疑。", "cast doubt on（对…提出质疑）、cast a vote（投票）、cast light on（阐明）。", "考研"],
  ["at-06", "academic_trap", "clear", "/klɪə(r)/", "adj. 清楚的", "v.", "批准通过；洗清罪名；清关", ["擦亮", "解释"], "Her explanation was remarkably clear and concise.", "The novel therapy cleared final safety review ahead of clinical launch.", "这项新疗法在临床上市前通过了最终安全审查。", "「扫清一切障碍放行」→ 获批通关、洗脱嫌疑、清偿债务。", "外刊/GRE"],
  ["at-07", "academic_trap", "commit", "/kəˈmɪt/", "v. 犯（错/罪）", "v.", "投入（资金/精力）；郑重承诺", ["逃避", "承认"], "He refused to commit academic plagiarism.", "The city committed two billion dollars to electrified rapid transit.", "市政府投入二十亿美元建设电气化快速公交系统。", "commit A to B（把资源/自己托付给某项事业），常用于正面承诺！", "考研"],
  ["at-08", "academic_trap", "compromise", "/ˈkɒmprəmaɪz/", "v./n. 妥协让步", "v.", "损害；危及（安全/信誉）", ["商议", "和解"], "Both sides reached a pragmatic compromise.", "Centralizing medical scans can compromise patient privacy during breaches.", "集中存储医学影像可能在数据泄露时危及患者隐私。", "考研与科技文章极高频陷阱！compromise security / integrity = 危及/损害。", "考研"],
  ["at-09", "academic_trap", "conceive", "/kənˈsiːv/", "v. 怀孕", "v.", "构想出；设想理解（conceive of）", ["相信", "隐藏"], "The couple hoped to conceive naturally.", "Few pioneers in 1990 could conceive of pocket-sized neural translators.", "1990 年很少有先驱能构想出口袋大小的神经机器翻译器。", "「在脑海中孕育出新想法」→ 构思、想象。", "考研"],
  ["at-10", "academic_trap", "conduct", "/kənˈdʌkt/", "v. 实施；指挥", "n./v.", "行为举止；传导（热/电）", ["制造", "联系"], "The orchestra conductor raised his baton.", "Strict codes of conduct govern peer review in top scientific journals.", "严格的行为准则规范着顶级科学期刊的同行评审。", "名词读 /ˈkɒndʌkt/（行为操守），物理中表「导电/导热」。", "四六级"],
  ["at-11", "academic_trap", "contain", "/kənˈteɪn/", "v. 包含；容纳", "v.", "控制住；遏制（疫情/情绪/风险）", ["组成", "隐藏"], "Each sample bag must contain two hundred grams.", "Early sentinel alerts helped health agencies contain the regional outbreak.", "早期哨点预警帮助卫生部门成功遏制了区域疫情蔓延。", "「装在容器里不让它外溢」→ 遏制扩散（containment）。", "考研"],
  ["at-12", "academic_trap", "contract", "/ˈkɒntrækt/", "n. 合同", "v.", "收缩变小；感染（疾病）", ["签约", "扩张"], "Review every clause before signing the contract.", "Solid electrodes expand and contract across thousands of charging cycles.", "固体电极在数千次充放电循环中反复膨胀与收缩。", "动词读 /kənˈtrækt/，词根 con- + tract（往一起拉）→ 收缩或染病。", "考研"],
  ["at-13", "academic_trap", "court", "/kɔːt/", "n. 法庭；球场", "v.", "刻意招致（风险）；讨好拉拢", ["审理", "比赛"], "The tennis court opens at seven sharp.", "Ignoring early telemetry warnings is courting catastrophic system failure.", "忽视早期遥测预警无异于自招灾难性系统故障。", "源自古代「宫廷求爱献殷勤」→ 积极拉拢（选民/投资人）或招惹灾难（court disaster）。", "外刊/GRE"],
  ["at-14", "academic_trap", "cover", "/ˈkʌvə(r)/", "v. 覆盖；n. 封面", "v.", "报道；足以支付；走过（路程）", ["遮挡", "隐藏"], "Snow covered the quiet alpine valley.", "The grant covers both laboratory consumables and conference travel.", "这笔资助足以支付实验室耗材与会议差旅费。", "cover costs（覆盖开支）、cover a story（新闻报道）、cover 8 km（走过八公里）。", "四六级"],
  ["at-15", "academic_trap", "deliver", "/dɪˈlɪvə(r)/", "v. 递送快递", "v.", "兑现承诺；发表演讲；产出成果", ["寄出", "运输"], "Couriers deliver parcels before six.", "Hyper-optimized chains delivered huge savings during tranquil decades.", "极致优化的供应链在风平浪静的数十年里带来了巨大成本节约。", "deliver on a promise（兑现诺言）、deliver a speech（发表演讲）。", "四六级"],
  ["at-16", "academic_trap", "deposit", "/dɪˈpɒzɪt/", "n. 存款；押金", "v./n.", "沉积；使沉淀；矿藏", ["取款", "支付"], "Tenants receive their refundable deposit back.", "Seasonal floods deposit nutrient-rich silt across downstream farmlands.", "季节性洪水在下游农田沉积富含养分的淤泥。", "词根 de-（向下）+ pos-（放）→ 钱放进银行（存款），泥沙沉到河底（沉积）。", "雅思/托福"],
  ["at-17", "academic_trap", "digest", "/daɪˈdʒest/", "v. 消化食物", "v./n.", "领会吸收（信息）；文摘摘要", ["吞咽", "分解"], "Fermented foods are often easier to digest.", "Readers need quiet pauses to digest dense academic arguments.", "读者需要安静的停顿来消化领会高密度的学术论证。", "「把信息像食物一样消化吸收」；名词 Reader's Digest（读者文摘）。", "四六级"],
  ["at-18", "academic_trap", "discharge", "/dɪsˈtʃɑːdʒ/", "v. 放电；出院", "v.", "履行（职责）；排放（废水）；解雇", ["充电", "入院"], "The patient was discharged after three days.", "Municipal utilities must monitor industrial waste discharged into rivers.", "市政公用部门必须监测排入河流的工业废水。", "dis-（卸下）+ charge（负荷）→ 卸下电荷（放电）、卸下职责（履职）、排出废液。", "考研"],
  ["at-19", "academic_trap", "dismiss", "/dɪsˈmɪs/", "v. 解雇；解散", "v.", "对…不屑一顾；驳回（诉求）", ["辞职", "批准"], "The school dismissed students early for snow.", "Critics initially dismissed reusable rockets as an impractical dream.", "批评者起初将可回收火箭斥为不切实际的幻想。", "dismiss A as B（把 A 轻率地斥为 B），阅读态度题超高频动词！", "考研"],
  ["at-20", "academic_trap", "draft", "/drɑːft/", "n. 草稿", "v./n.", "起草法案；征召入伍；穿堂冷风", ["抄写", "打印"], "Save your first essay draft before editing.", "Legal scholars helped draft the new cross-border data privacy treaty.", "法学家协助起草了新的跨境数据隐私条约。", "draft a bill / policy（起草政策）；NBA draft（选秀征召）。", "四六级"],
  ["at-21", "academic_trap", "draw", "/drɔː/", "v. 画画", "v.", "吸引；汲取；得出（结论）；打平", ["涂色", "擦除"], "Children love to draw maps with crayons.", "Modern passive-cooling architects draw inspiration from Persian windcatchers.", "当代被动降温建筑师从传统波斯风塔中汲取灵感。", "原义「拉出/汲取」→ draw water（打水）、draw inspiration / conclusions。", "四六级"],
  ["at-22", "academic_trap", "drive", "/draɪv/", "v. 开车", "v./n.", "驱动推动；强烈冲动/干劲；行动", ["停靠", "导航"], "He prefers not to drive during rush hour.", "Marine phytoplankton drive global photosynthesis across sunlit oceans.", "海洋浮游植物驱动着阳光海域的全球光合作用。", "drive innovation / demand（驱动核心引擎）；charity drive（慈善募捐运动）。", "四六级"],
  ["at-23", "academic_trap", "engage", "/ɪnˈɡeɪdʒ/", "v. 订婚；雇佣", "v.", "吸引参与；充分调动（大脑/注意力）", ["结婚", "解雇"], "They got engaged during their autumn trip.", "Navigating with paper maps engages the hippocampus far more actively.", "使用纸质地图寻路能更充分地激活海马体。", "engage（齿轮咬合）→ 让大脑或听众深度投入其中。", "考研"],
  ["at-24", "academic_trap", "entertain", "/ˌentəˈteɪn/", "v. 娱乐款待", "v.", "心存/考虑（想法、怀疑、提议）", ["表演", "庆祝"], "Street musicians entertained passing tourists.", "Few geologists in 1920 were willing to entertain continental drift theory.", "1920 年很少有地质学家愿意认真考虑大陆漂移学说。", "「在脑海里接待一个想法」→ entertain an idea / doubt / proposal（考研必考熟词僻义！）。", "考研"],
  ["at-25", "academic_trap", "execute", "/ˈeksɪkjuːt/", "v. 处决死刑", "v.", "高效执行（计划/指令/交易）", ["取消", "起诉"], "Historical chronicles recorded royal executions.", "Distributed teams must execute quarterly product roadmaps with precision.", "分布式团队必须精准执行季度产品路线图。", "词根 ex- + secu-（跟随到底）→ 贯彻到底：执行命令或执行死刑。", "商务/外刊".replace("商务/外刊", "考研") as "考研"],
  ["at-26", "academic_trap", "exercise", "/ˈeksəsaɪz/", "n./v. 锻炼；练习", "v.", "行使（权力/权利）；运用（克制）", ["测试", "运动"], "Brisk morning exercise boosts daily energy.", "Regulators must exercise restraint so oversight never stifles open research.", "监管者必须运用审慎克制，避免监管窒息开放科研。", "exercise power / authority / caution / judgment：正式行使权利或保持谨慎。", "考研"],
  ["at-27", "academic_trap", "exploit", "/ɪkˈsplɔɪt/", "v. 剥削（贬义）", "v.", "充分开发利用（中性）；利用漏洞", ["探索", "爆炸"], "Labor laws forbid firms from exploiting interns.", "Engineers exploited spare thermal mass to slash afternoon cooling loads.", "工程师充分利用建筑蓄热体来削减午后制冷负荷。", "科技与商业语境中常为中性褒义：高效发掘并利用优势资源！", "考研"],
  ["at-28", "academic_trap", "digestible", "/daɪˈdʒestəbl/", "adj. 易消化的（食物）", "adj.", "通俗易懂的；便于吸收的", ["美味的", "稀薄的"], "Oatmeal makes a gentle, digestible breakfast.", "Visual diagrams turn dense research findings into digestible study guides.", "可视化图表将晦涩研究成果转化为通俗易懂的学习指南。", "与 digest 同源引申：信息清晰易懂、一读即通。", "雅思/托福"],
  ["at-29", "academic_trap", "harbouring", "/ˈhɑːbərɪŋ/", "n. 停泊港湾", "v.", "滋生/藏匿（病菌/偏见）", ["航行", "建造"], "The deep bay offered shelter for fishing boats.", "Stagnant cooling towers risk harbouring harmful airborne bacteria.", "积水停滞的冷却塔存在滋生有害空气传播细菌的风险。", "从「庇护船只」延伸到生物学「窝藏/滋生病原体」。", "雅思/托福"],
  ["at-30", "academic_trap", "suspend", "/səˈspend/", "v. 悬挂", "v.", "暂停（服务/学籍）；使悬浮", ["延长", "取消"], "Lanterns were suspended from wooden beams.", "The airline temporarily suspended flights while inspecting turbine sensors.", "航空公司在检修涡轮传感器期间临时暂停了航班。", "「挂在半空中不动」→ 暂停进程（suspend operations）或颗粒悬浮水中。", "考研"],

  // ==================== 5. ECONOMIST / BUSINESS / FINANCE IDIOMS (30) ====================
  ["ei-01", "economist_idiom", "float", "/fləʊt/", "v. 漂浮", "v.", "试探性提出（想法）；公司上市发行股票", ["沉没", "游泳"], "Buoyant seed sacks float gently over estuaries.", "Urban planners floated a bold proposal to pedestrianize the historic core.", "城市规划者试探性地提出将历史核心区步行化的宏大构想。", "「把气球放到空中试探风向」→ float an idea（试水提案）或 float shares（IPO 上市）。", "外刊/GRE"],
  ["ei-02", "economist_idiom", "freeze", "/friːz/", "v. 结冰冷冻", "v./n.", "冻结（资产/招聘/价格）", ["融化", "降温"], "Mountain streams freeze solid in January.", "Several software firms announced a temporary hiring freeze this spring.", "多家软件公司今年春季宣布临时冻结招聘。", "「像结冰一样锁死不动」→ hiring freeze（冻结招聘）、price freeze（冻价）。", "商务/外刊".replace("商务/外刊", "外刊/GRE") as "外刊/GRE"],
  ["ei-03", "economist_idiom", "grant", "/ɡrɑːnt/", "v. 授予；准许", "n.", "政府/基金会科研拨款资助", ["借款", "税收"], "The dean granted a two-week thesis extension.", "The biology lab secured a five-year federal grant for wetland genomics.", "该生物实验室获得了为期五年的联邦湿地基因组科研拨款。", "grant（无偿拨款，无需偿还）区别于 loan（需要归还的贷款）。", "雅思/托福"],
  ["ei-04", "economist_idiom", "hedge", "/hedʒ/", "n. 树篱；灌木丛", "v./n.", "对冲风险；回避表态（含糊其辞）", ["修剪", "围绕"], "A trimmed boxwood hedge bordered the garden.", "Balanced portfolios hedge against inflation using real infrastructure assets.", "均衡投资组合借助实体基建资产来对冲通胀风险。", "「筑起树篱挡风」→ 金融防风墙（对冲基金 hedge fund）或说话留后路。", "外刊/GRE"],
  ["ei-05", "economist_idiom", "horizon", "/həˈraɪzn/", "n. 地平线", "n.", "眼界视野；规划周期（long-horizon）", ["天空", "边界"], "Cargo ships appeared along the misty horizon.", "Assessment reforms should reward reproducibility and long-horizon curiosity.", "评价体系改革应当奖励可复现性与长周期的好奇心。", "time horizon（时间跨度/规划周期）、on the horizon（即将到来）。", "外刊/GRE"],
  ["ei-06", "economist_idiom", "index", "/ˈɪndeks/", "n. 书后索引", "n./v.", "经济指数；衡量指标；与通胀挂钩", ["目录", "页码"], "Check the alphabetical index at the back.", "Consumer price indexes track monthly shifts in household living costs.", "消费者物价指数追踪居民生活成本的月度变动。", "stock index（股指）、index-linked（与物价指数挂钩）。", "雅思/托福"],
  ["ei-07", "economist_idiom", "instrument", "/ˈɪnstrəmənt/", "n. 乐器；仪器", "n.", "政策工具；金融票据/手段", ["设备", "零件"], "Mastering a musical instrument reshapes brain pathways.", "Carbon taxes serve as a transparent policy instrument for decarbonization.", "碳税是推动脱碳的透明政策工具。", "「借以达成目标的器具」→ policy / financial instrument（政策/金融工具）。", "外刊/GRE"],
  ["ei-08", "economist_idiom", "launch", "/lɔːntʃ/", "v. 发射火箭", "v./n.", "推出（新产品）；发起（调查/运动）", ["降落", "取消"], "The agency launched a weather satellite at dawn.", "Regulators launched a formal inquiry into opaque streaming royalties.", "监管机构就流媒体不透明版权分成正式发起调查。", "launch a product / investigation / startup，商业科技日常最高频动词。", "四六级"],
  ["ei-09", "economist_idiom", "leverage", "/ˈliːvərɪdʒ/", "n. 杠杆作用", "v./n.", "充分利用（优势）；财务杠杆/筹码", ["举起", "平衡"], "A long steel bar provides mechanical leverage.", "Small libraries can leverage open-source search tools to digitize archives.", "小型图书馆可充分利用开源检索工具将馆藏档案数字化。", "「用杠杆撬动大收益」→ 作动词表「借力发力」，金融中指「借债杠杆」。", "外刊/GRE"],
  ["ei-10", "economist_idiom", "liquid", "/ˈlɪkwɪd/", "n./adj. 液体的", "adj.", "（资产）易变现的；流动性强的", ["透明的", "冰冷的"], "Solid batteries replace flammable liquid solvents.", "Prudent households keep enough liquid cash to cover six months of expenses.", "审慎的家庭会保留足以覆盖六个月开支的流动现金。", "「像水一样快速流动」→ 金融流动性（liquidity / liquid assets）。", "外刊/GRE"],
  ["ei-11", "economist_idiom", "margin", "/ˈmɑːdʒɪn/", "n. 页边空白", "n.", "利润率；差额幅度；边缘", ["边界", "注释"], "Jot brief syntax notes in the wide page margin.", "Holding auxiliary safety stock trims quarterly profit margins slightly.", "保留备用安全库存会略微压缩季度利润率。", "profit margin（利润率）、margin of error（误差范围）、narrow margin（微弱优势）。", "考研"],
  ["ei-12", "economist_idiom", "market", "/ˈmɑːkɪt/", "n. 市场；菜场", "v.", "推销；开展市场营销", ["购买", "定价"], "Local farmers sell fresh greens at the market.", "Wellness brands aggressively market unverified single-strain supplements.", "保健品牌大举推销未经充分验证的单一菌株补剂。", "market 作动词 = promote and sell to consumers（营销推广）。", "四六级"],
  ["ei-13", "economist_idiom", "maturity", "/məˈtʃʊərəti/", "n. 心理成熟", "n.", "（技术/市场）成熟度；（债券）到期日", ["衰老", "完整"], "Emotional maturity grows through candid reflection.", "Semi-solid cells bridge the gap until solid-state manufacturing reaches maturity.", "在固态电池制造工艺达到成熟前，半固态电芯将填补商业空白。", "金融中 bond maturity 专指「债券到期兑付日」。", "外刊/GRE"],
  ["ei-14", "economist_idiom", "net", "/net/", "n. 网；互联网", "adj./v.", "净的（扣税/成本后）；净赚", ["总的", "虚拟的"], "Fishermen repaired their nylon trawl nets.", "Net carbon emissions must reach zero to stabilize global warming.", "净碳排放必须归零才能稳住全球变暖趋势。", "net（净值：扣除抵消后，如 net zero / net profit）与 gross（毛/总）成对记忆！", "考研"],
  ["ei-15", "economist_idiom", "note", "/nəʊt/", "n. 笔记；音符", "v./n.", "特别指出；纸币；外交照会", ["记录", "旋律"], "Review your lecture notes within twenty-four hours.", "Spatial researchers note that paper maps engage the hippocampus deeply.", "空间研究者特别指出，纸质地图能深度激活海马体。", "学术论文引用观点最简练动词：note that...；of note（值得注意的）。", "四六级"],
  ["ei-16", "economist_idiom", "observe", "/əbˈzɜːv/", "v. 观察", "v.", "遵守（法规/习俗）；庆祝（节日）；评论说", ["忽视", "记录"], "Astronomers observed a subtle orbital anomaly.", "Contractors must observe strict clean-room tolerances during assembly.", "承包商在装配过程中必须遵守严格的无尘车间公差规范。", "observe rules / laws = obey；observe a holiday = celebrate（考研高频多义！）。", "考研"],
  ["ei-17", "economist_idiom", "orbit", "/ˈɔːbɪt/", "n. 卫星轨道", "n.", "势力范围；影响圈", ["速度", "轨迹"], "The telescope stays in a stable solar orbit.", "Small suppliers rarely step outside the strategic orbit of dominant platforms.", "小型供应商很少脱离主导平台的战略影响圈。", "「引力牵引的轨道」→ 政治、商业或文化的影响力范围。", "外刊/GRE"],
  ["ei-18", "economist_idiom", "order", "/ˈɔːdə(r)/", "n. 顺序；订单；命令", "n.", "数量级（order of magnitude）；秩序制度", ["规则", "请求"], "Place the cards in chronological order.", "Inference optimization cut compute costs by an order of magnitude.", "推理优化将算力成本降低了一个数量级（即十倍）。", "an order of magnitude（一个数量级≈10倍），科技与经济学人超高频表达！", "外刊/GRE"],
  ["ei-19", "economist_idiom", "outlet", "/ˈaʊtlet/", "n. 电源插座；折扣店", "n.", "媒体出版机构；宣泄途径", ["出口", "管道"], "Plug the monitor into a grounded wall outlet.", "Independent news outlets rely heavily on loyal reader subscriptions.", "独立新闻媒体机构高度依赖忠实读者的订阅收入。", "media / news outlet（新闻媒体）；emotional outlet（情绪出口）。", "考研"],
  ["ei-20", "economist_idiom", "package", "/ˈpækɪdʒ/", "n. 包裹", "n.", "一揽子方案（政策/薪酬/改革）", ["纸箱", "快递"], "Sign for the courier package at reception.", "Lawmakers approved a comprehensive fiscal package for grid modernization.", "立法者批准了一项用于电网现代化的一揽子财政方案。", "stimulus package（经济刺激一揽子计划）、compensation package（薪酬包）。", "考研"],
  ["ei-21", "economist_idiom", "passage", "/ˈpæsɪdʒ/", "n. 文章段落；走廊", "n.", "（法案的）审议通过；（时间的）流逝", ["章节", "门票"], "Read passage two carefully before answering.", "Conservationists celebrated the smooth passage of the coastal sanctuary act.", "环保人士庆祝海岸保护区法案顺利获得审议通过。", "the passage of a bill（法案通过）、the passage of time（光阴流逝）。", "考研"],
  ["ei-22", "economist_idiom", "plant", "/plɑːnt/", "n. 植物；v. 种植", "n./v.", "大型工厂/电厂；安插（线人/证据）", ["花盆", "农场"], "Water indoor potted plants once a week.", "A semiconductor plant outage halted car assembly lines half a world away.", "一座芯片工厂停摆让半个地球之外的汽车装配线停产。", "power plant（发电厂）、manufacturing plant（制造厂），新闻必知义项。", "四六级"],
  ["ei-23", "economist_idiom", "platform", "/ˈplætfɔːm/", "n. 站台；互联网平台", "n.", "政纲；竞选主张（political platform）", ["舞台", "台阶"], "The express train departs from platform four.", "The coalition campaigned on a platform of affordable housing and clean rail.", "该联盟以平价住房与清洁轨交作为核心竞选政纲。", "「站上去发表政治宣言的高台」→ 党派政纲与核心主张。", "考研"],
  ["ei-24", "economist_idiom", "pool", "/puːl/", "n. 游泳池；水塘", "v./n.", "汇集共享（资源/数据）；人才库", ["池塘", "聚集地"], "The community pool opens at six thirty.", "Hospitals can pool anonymized insights via federated learning safely.", "医院可以通过联邦学习安全地汇集匿名化洞察。", "pool resources / talent pool（整合共享资源 / 人才池）。", "雅思/托福"],
  ["ei-25", "economist_idiom", "post", "/pəʊst/", "n. 帖子；邮政；柱子", "v./n.", "公布财报业绩；重要职位", ["邮寄", "留言"], "She shared a detailed study guide post online.", "Resilient chipmakers posted record quarterly earnings despite supply shifts.", "尽管供应链变动，韧性芯片商仍公布了创纪录的季度盈利。", "财经新闻固定表达：post strong earnings / growth（交出亮眼财报业绩）。", "外刊/GRE"],
  ["ei-26", "economist_idiom", "premium", "/ˈpriːmiəm/", "adj. 高端优质的", "n.", "保险费；溢价；额外高价（at a premium）", ["奖品", "折扣"], "Subscribers unlock ad-free premium archives.", "Undivided human attention is now at a premium in digital economies.", "在数字经济中，不被打扰的人类注意力如今极为稀缺抢手。", "at a premium（极为珍贵抢手）、insurance premium（保费）、pay a premium（付溢价）。", "考研"],
  ["ei-27", "economist_idiom", "press", "/pres/", "v. 按压；n. 新闻界", "v.", "敦促施压；紧迫（pressing issue）", ["印刷", "挤压"], "Press Enter to submit your dictation answer.", "Civic groups pressed city officials to publish air-quality telemetry daily.", "民间团体敦促市政官员每日公布空气质量遥测数据。", "press sb. to do（催促施压）、pressing（紧迫的）、be pressed for time（时间紧迫）。", "考研"],
  ["ei-28", "economist_idiom", "project", "/ˈprɒdʒekt/", "n. 项目；工程", "v.", "预测推算；投射（影像/形象）", ["计划", "建造"], "Our capstone engineering project starts Monday.", "Demographers project that urban populations will surpass seventy percent.", "人口学家预测城市人口占比将超过百分之七十。", "动词读 /prəˈdʒekt/：词根 pro-（向前）+ ject（投掷）→ 向前推演预测。", "雅思/托福"],
  ["ei-29", "economist_idiom", "promise", "/ˈprɒmɪs/", "v./n. 承诺保证", "n./v.", "大有前途/潜力（show promise）；有望带来", ["发誓", "合同"], "Keep your promise to review daily.", "Solid-state electrolytes show immense promise for regional electric flight.", "固态电解质在支线电动航空领域展现出巨大前景与潜力。", "show / hold great promise（大有可为），形容词 promising（有前途的）即源于此。", "考研"],
  ["ei-30", "economist_idiom", "quarter", "/ˈkwɔːtə(r)/", "n. 四分之一；一刻钟", "n.", "季度（财报）；街区；居住区（quarters）", ["硬币", "方向"], "Nearly a quarter of applicants came from abroad.", "The central bank revised its third-quarter growth forecast upward.", "央行上调了第三季度经济增长预期。", "Q1–Q4 即 four quarters；living quarters（宿舍/住处）；French Quarter（街区）。", "雅思/托福"],
];

export const POLYSEMY_EXTRA: PolysemyItem[] = buildItems(PART_2_TUPLES);
