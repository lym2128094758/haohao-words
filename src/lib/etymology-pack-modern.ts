import type { EtymologyEntry } from "./etymology-curated";

export const MODERN_LINEAGE_PACK: Record<string, EtymologyEntry> = {
  // ===== 9. 学术、哲学与思想殿堂一脉 (10) =====
  school: {
    word: "school",
    phonetic: "/skuːl/",
    meaning: "学校；学派；鱼群",
    tags: ["古希腊语", "极致反差", "教育史"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "学生听到就头大的「学校 school」，在古希腊语里的本义竟然是「闲暇、偷闲的时光」！",
    morphemes: [
      { part: "skholē", gloss: "闲暇、余暇 → 闲暇时的哲学辩论与研学", origin: "古希腊语" },
    ],
    english_etymology:
      "From Old English scōl, from Latin schola, from Greek skholē 'spare time, leisure, rest from work', later 'philosophical discussion held during leisure', and eventually 'a place for instruction'.",
    chinese_story:
      "很难相信吧：school 最初跟早八和考试毫无关系！在古希腊语里，skholē 原意是「不用忙着劳作打仗的闲暇时间」。对雅典公民而言，难得清闲时最享受的事不是躺平，而是聚在树荫或柱廊下聊哲学、辨是非、研习几何与修辞。久而久之，skholē 从「闲暇」引申为「闲暇时的学术讲谈」，再经过拉丁语 schola 变成了专门传授知识的场所——school。顺手记住：它的同源词 scholar（学者），字面意思是「拥有闲暇去思考的人」。",
    timeline: [
      { era: "古希腊", form: "skholē", sense: "闲暇时光；无事劳作的空余" },
      { era: "古典雅典/罗马", form: "schola", sense: "闲暇时的哲学讲演与研习聚会" },
      { era: "中世纪至今", form: "school", sense: "学校；学术流派", is_modern: true },
    ],
    cognates: [
      { word: "scholar", meaning: "学者；奖学金获得者" },
      { word: "academy", meaning: "学院（同源雅典学园史）" },
    ],
    collocations: [
      { phrase: "school of thought", meaning: "思想流派；学派" },
      { phrase: "old-school", meaning: "复古的；老派经典的" },
    ],
    source_type: "curated",
  },

  academy: {
    word: "academy",
    phonetic: "/əˈkædəmi/",
    meaning: "学院；研究院；专科院校",
    tags: ["古希腊", "柏拉图", "地名变词"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「学院 academy」原本是雅典西北郊外一片纪念传奇英雄的橄榄树林，只因柏拉图爱在那儿讲课。",
    morphemes: [
      { part: "Akadēmos", gloss: "传说中搭救雅典的古希腊英雄阿卡德摩斯", origin: "古希腊人名" },
      { part: "-eia", gloss: "表示「属于某人的园区/场所」", origin: "古希腊语" },
    ],
    english_etymology:
      "From Latin Academia, from Greek Akadēmeia, the sacred olive grove northwest of Athens named after the legendary hero Akadēmos, where Plato founded his philosophical school around 387 BCE.",
    chinese_story:
      "公元前 387 年，大哲学家柏拉图回到雅典，在城外西北郊一片绿树成荫、设有体育场和神龛的公共橄榄园里收徒讲学，门楣上刻着名言「不懂几何者不得入内」。这片树林原本纪念一位传说中的英雄阿卡德摩斯，叫作 Akadēmeia（阿卡德摩斯园）。柏拉图学园一开就是九百年，成为西方最早的高等学府典范，于是这片树林的名字便化作了全世界的「学院（academy）」与「学术的（academic）」。",
    timeline: [
      { era: "古希腊传说", form: "Akadēmos", sense: "守护雅典的英雄及其纪念橄榄林" },
      { era: "公元前387年", form: "Akadēmeia", sense: "柏拉图在此创办「柏拉图学园」" },
      { era: "文艺复兴至今", form: "academy / academic", sense: "研究院；高等学院；学术的", is_modern: true },
    ],
    cognates: [
      { word: "academic", meaning: "学术的；学院派的" },
      { word: "school", meaning: "学校（同源古希腊教育）" },
    ],
    collocations: [
      { phrase: "Academy Awards", meaning: "奥斯卡金像奖（美国电影艺术与科学学院奖）" },
      { phrase: "academic freedom", meaning: "学术自由" },
    ],
    source_type: "curated",
  },

  symposium: {
    word: "symposium",
    phonetic: "/sɪmˈpəʊziəm/",
    meaning: "学术研讨会；专题讨论会",
    tags: ["古希腊语", "饮酒文化", "学术高频"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "严肃正经的「学术研讨会 symposium」，在古希腊语里字面意思居然是「聚在一起喝酒」！",
    morphemes: [
      { part: "syn- (sym-)", gloss: "一起、共同（同 symphony 交响乐）", origin: "古希腊语" },
      { part: "posis", gloss: "饮酒、喝（同 poison 魔药/毒药的远亲）", origin: "古希腊语" },
    ],
    english_etymology:
      "From Latin symposium, from Greek symposion 'drinking party, convivial gathering of educated men', from syn- 'together' + posis 'a drinking'. Immortalized by Plato's dialogue Symposium, where guests drink wine and debate the nature of love.",
    chinese_story:
      "古希腊雅典精英晚宴结束后，撤下饭菜、端上兑水葡萄酒、请来笛手，大家斜倚在软榻上边微醺畅饮边辩论哲学、诗歌与爱情——这种高雅酒会叫做 symposion（sym- 一起 + posis 饮酒）。柏拉图写下不朽名篇《会饮篇（Symposium）》，记录了苏格拉底在酒宴上关于爱与美的千古绝唱。18 世纪后，英语直接借用这个「一起喝酒」的词，来称呼学者齐聚一堂碰撞思想的「专题研讨会」。",
    timeline: [
      { era: "古希腊", form: "symposion", sense: "晚宴后的「共饮酒会与清谈」" },
      { era: "公元前385年", form: "Plato's Symposium", sense: "柏拉图名篇《会饮篇》奠定思想高地" },
      { era: "1780s至今", form: "symposium", sense: "学术研讨会；专题论文集", is_modern: true },
    ],
    cognates: [
      { word: "symphony", meaning: "交响乐（sym- 一起 + phone 声音）" },
      { word: "sympathy", meaning: "同情（sym- 一起 + pathos 感受）" },
    ],
    collocations: [
      { phrase: "international symposium", meaning: "国际学术研讨会" },
      { phrase: "hold a symposium on", meaning: "举办关于……的专题讨论会" },
    ],
    source_type: "curated",
  },

  cynic: {
    word: "cynic",
    phonetic: "/ˈsɪnɪk/",
    meaning: "愤世嫉俗者；冷嘲热讽的怀疑论者",
    tags: ["古希腊哲学", "动物隐喻", "GRE高频"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「愤世嫉俗者 cynic」直译是「像狗一样的人」——源自住在木桶里、当面怼亚历山大大帝的希腊哲人！",
    morphemes: [
      { part: "kyōn (kyn-)", gloss: "狗（同 canine 犬科的远亲）", origin: "古希腊语" },
      { part: "-ikos", gloss: "形容词后缀「……样的」", origin: "古希腊语" },
    ],
    english_etymology:
      "From Latin cynicus, from Greek kynikos 'dog-like, churlish' (from kyōn 'dog'), originally the nickname of the Cynic philosophers (like Diogenes of Sinope), who rejected social conventions and lived shamelessly in poverty—also linked to the Cynosarges ('White Dog') gymnasium in Athens.",
    chinese_story:
      "古希腊有一派极度叛逆的哲学家，代表人物第欧根尼放弃一切财产，睡在大陶桶里，大白天提着灯笼在街上说「我在找一个真正的人」，连亚历山大大帝亲自登门问他有什么心愿，他都摆手说：「别挡着我晒太阳！」雅典市民看他们不修边幅、像流浪狗一样看透虚荣且见人就咬（戳破虚伪），便戏称他们为 kynikos（犬儒派，「像狗一样的」）。到了现代英语，cynic 演变为不相信人心善意、总怀疑别人别有用心的「愤世嫉俗者」。",
    timeline: [
      { era: "公元前4世纪 雅典", form: "kyōn → kynikos", sense: "狗 → 蔑视权贵虚荣的「犬儒学派」" },
      { era: "16世纪 英语", form: "cynic", sense: "刻薄挑剔、嘲笑世俗之人" },
      { era: "现代", form: "cynic / cynical", sense: "愤世嫉俗的；玩世不恭的", is_modern: true },
    ],
    cognates: [
      { word: "cynical", meaning: "愤世嫉俗的；冷眼怀疑的" },
      { word: "stoic", meaning: "坚忍淡然的（另一大古希腊柱廊学派）" },
    ],
    collocations: [
      { phrase: "cynical view", meaning: "愤世嫉俗的观点" },
      { phrase: "turn into a cynic", meaning: "变得看破红尘、愤世嫉俗" },
    ],
    source_type: "curated",
  },

  stoic: {
    word: "stoic",
    phonetic: "/ˈstəʊɪk/",
    meaning: "泰然处之的；隐忍克制的；斯多葛学派",
    tags: ["古希腊哲学", "建筑地标", "心理韧性"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「斯多葛派 / 淡定隐忍 stoic」不是什么人名，它仅仅是雅典广场上一座「彩绘凉亭柱廊」的名字！",
    morphemes: [
      { part: "Stoa", gloss: "古希腊「有顶柱廊」（专指雅典彩绘柱廊 Stoa Poikilē）", origin: "古希腊语" },
      { part: "-ic", gloss: "表示「属于……的」形容词后缀", origin: "希腊/英语" },
    ],
    english_etymology:
      "From Latin stoicus, from Greek stōikos 'pertaining to a portico', specifically the Stoa Poikilē ('Painted Porch') in Athens where Zeno of Citium taught around 300 BCE that virtue lies in rational self-control and equanimity.",
    chinese_story:
      "公元前 300 年左右，海难落魄到雅典的哲学家芝诺没钱买私人学园，于是每天免费在雅典集市北侧的「彩绘柱廊（Stoa Poikilē）」里开讲。他教导人们：世间万事分两种——你能掌控的（自己的态度与德行）和不能掌控的（风雨、命运、他人评价），智者不为外物动摇、泰然承受苦难。罗马皇帝马可·奥勒留的《沉思录》正是这一派的巅峰。因发源于柱廊（Stoa），他们被称为 Stoic，后来形容一切「宠辱不惊、咬牙隐忍」的气度。",
    timeline: [
      { era: "公元前300年 雅典", form: "Stoa Poikilē", sense: "芝诺免费授课的「彩绘柱廊」" },
      { era: "古罗马", form: "Stoicus", sense: "推崇理性自制与内心平静的斯多葛学派" },
      { era: "现代", form: "stoic / stoicism", sense: "隐忍克制、喜怒不形于色", is_modern: true },
    ],
    cognates: [
      { word: "cynic", meaning: "犬儒派（斯多葛学派的思想渊源）" },
      { word: "resilience", meaning: "心理韧性" },
    ],
    collocations: [
      { phrase: "stoic endurance", meaning: "坚忍不拔的承受力" },
      { phrase: "remain stoic", meaning: "保持镇定淡然" },
    ],
    source_type: "curated",
  },

  nostalgia: {
    word: "nostalgia",
    phonetic: "/nɒˈstældʒə/",
    meaning: "怀旧；乡愁；对往昔的眷恋",
    tags: ["医学造词", "古希腊语", "情感美学"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「怀旧 nostalgia」原本不是浪漫情绪，而是 1688 年瑞士医生发明的一种致命医学病名——「归家痛」！",
    morphemes: [
      { part: "nostos", gloss: "返乡、归家（奥德赛的主题正是归家）", origin: "古希腊语" },
      { part: "algos", gloss: "剧痛、痛苦（同 analgesic 止痛药）", origin: "古希腊语" },
    ],
    english_etymology:
      "Coined in 1688 as Modern Latin nostalgia in a medical dissertation by Swiss physician Johannes Hofer, from Greek nostos 'homecoming' + algos 'pain, grief', to diagnose acute homesickness among Swiss mercenaries fighting abroad.",
    chinese_story:
      "1688 年，19 岁的瑞士医学生约翰内斯·霍费尔写了一篇医学博士论文，专门研究一个怪现象：许多远赴欧洲各国当雇佣兵的瑞士士兵，一听到阿尔卑斯山牧牛歌就会茶饭不思、发烧抑郁，甚至思乡而死！霍费尔用两个希腊词根拼出了一个严肃的医学诊断名：nostos（返乡）+ algos（疼痛）= nostalgia（思乡病）。整整两百年里，医生一直把它当成精神与神经疾病来治；直到 20 世纪，它才褪去病历色彩，变成了温柔 bittersweet 的「怀旧之情」。",
    timeline: [
      { era: "1688 瑞士医学论文", form: "nostalgia", sense: "雇佣兵致命的「思乡痛」临床病名" },
      { era: "19世纪 医学界", form: "nostalgia", sense: "思乡抑郁症" },
      { era: "20世纪至今", form: "nostalgia", sense: "对旧时光温暖而微酸的「怀旧」", is_modern: true },
    ],
    cognates: [
      { word: "nostalgic", meaning: "怀旧的；令人追忆往昔的" },
      { word: "neuralgia", meaning: "神经痛（同源词根 -algia 疼痛）" },
    ],
    collocations: [
      { phrase: "a wave of nostalgia", meaning: "一阵涌上心头的怀旧情绪" },
      { phrase: "nostalgic memory", meaning: "怀旧记忆" },
    ],
    source_type: "curated",
  },

  clinic: {
    word: "clinic",
    phonetic: "/ˈklɪnɪk/",
    meaning: "诊所；临床教学；专科门诊",
    tags: ["古希腊语", "医学词根", "同源惊喜"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「诊所 clinic」和「倾斜 incline / 拒绝 decline」竟是亲戚，源头都是希腊语的「床榻」！",
    morphemes: [
      { part: "klinē", gloss: "床、病榻（来自 klinein「倾斜、斜靠」）", origin: "古希腊语" },
      { part: "-ikos", gloss: "形容词后缀「关于……的」", origin: "古希腊语" },
    ],
    english_etymology:
      "From French clinique, from Latin clinicus, from Greek klinikos 'pertaining to a sickbed', from klinē 'bed, couch', from klinein 'to lean, slope, recline' (cognate with English lean, incline, decline, climate).",
    chinese_story:
      "古希腊语动词 klinein 意思是「倾斜、斜靠」，人斜躺上去的家具就是 klinē（床榻）。所以古希腊人把卧床不起的病人叫 klinikos，医生走到病床边手把手教学生问诊就叫「临床（clinical）——字面就是『在病床边』」！更神奇的是，印欧词根 *klei-「倾斜」还生出了整个英语家族：recline（后仰躺下）、incline（心里倾向）、decline（向下倾斜 → 衰退/婉拒），甚至「气候 climate」原意都是地球表面相对太阳光线的「倾斜角度」！",
    timeline: [
      { era: "古希腊", form: "klinein → klinē", sense: "斜靠 → 病床、卧榻" },
      { era: "17世纪 医学", form: "clinical", sense: "病床边的实操诊治（临床医学）" },
      { era: "19世纪至今", form: "clinic", sense: "医疗诊所；实操训练营", is_modern: true },
    ],
    cognates: [
      { word: "recline", meaning: "斜倚；放倒椅背" },
      { word: "climate", meaning: "气候（古希腊语原意「太阳照射的倾角」！）" },
      { word: "decline", meaning: "下降；婉拒（向下倾斜）" },
    ],
    collocations: [
      { phrase: "clinical trial", meaning: "临床试验" },
      { phrase: "outpatient clinic", meaning: "门诊诊所" },
    ],
    source_type: "curated",
  },

  hypothesis: {
    word: "hypothesis",
    phonetic: "/haɪˈpɒθəsɪs/",
    meaning: "假说；科学假设；前提",
    tags: ["古希腊语", "科学方法", "学术核心"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「假说 hypothesis」在希腊语里的字面结构极其直白：就是「先垫在底下的底座（under-placing）」。",
    morphemes: [
      { part: "hypo-", gloss: "在……之下（对应拉丁前缀 sub-）", origin: "古希腊语" },
      { part: "thesis", gloss: "放置、论点（同 thesis 学位论文）", origin: "古希腊语" },
    ],
    english_etymology:
      "From Late Latin hypothesis, from Greek hypothesis 'base, groundwork, foundation; supposition', literally 'a placing under', from hypo- 'under' + thesis 'a placing, proposition' (from tithenai 'to put, place'). Exact Greek mirror of Latin supposition.",
    chinese_story:
      "看懂这个词根拆解，学术英语直接通透一半：希腊语 hypo-（在下面）+ thesis（放置），合起来就是「先放在底下当基座的东西」。有趣的是，英语里另一个常用词 supposition（假设）其实是它的拉丁语逐字镜像翻译：sub-（在下面）+ ponere（放置）！科学家提出一个 hypothesis，并不是凭空瞎猜，而是先在实验底下垫一块可验证的理论基石，再用数据去敲打它是否牢靠。",
    timeline: [
      { era: "古希腊", form: "hypo- + thesis", sense: "垫在下面的基础、论据前提" },
      { era: "16世纪 科学革命", form: "hypothesis", sense: "待观测与实验检验的科学假说" },
      { era: "现代科研", form: "hypothesis", sense: "假设检验；理论假说", is_modern: true },
    ],
    cognates: [
      { word: "thesis", meaning: "论点；毕业论文（摆出来的核心主张）" },
      { word: "synthesis", meaning: "综合；合成（syn- 一起 + thesis 放置）" },
      { word: "suppose", meaning: "假设（拉丁语同结构镜像：sub- + pose）" },
    ],
    collocations: [
      { phrase: "test a hypothesis", meaning: "检验假说" },
      { phrase: "working hypothesis", meaning: "暂行工作假说" },
    ],
    source_type: "curated",
  },

  paradigm: {
    word: "paradigm",
    phonetic: "/ˈpærədaɪm/",
    meaning: "范式；典范；思维模式",
    tags: ["古希腊语", "科学哲学", "高频热词"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "科技圈天天喊的「范式转移 paradigm shift」，词源本意是建筑师「摆在旁边让人照着做的样板」。",
    morphemes: [
      { part: "para-", gloss: "在旁边、并排（同 parallel 平行）", origin: "古希腊语" },
      { part: "deigma", gloss: "展示、样本（来自 deiknynai 指出、展示）", origin: "古希腊语" },
    ],
    english_etymology:
      "From Late Latin paradigma, from Greek paradeigma 'pattern, model, precedent, architectural plan', literally 'something shown side-by-side', from para- 'beside' + deiknynai 'to show'. Popularized in science by Thomas Kuhn (1962).",
    chinese_story:
      "古希腊建筑师盖神庙前，会先雕出一个精巧的柱头模型摆在工地旁让石匠照着凿，这个「并排展示的样板」就叫 paradeigma（para- 并排 + deiknynai 展示）。几百年里 paradigm 一直是语法书里的冷门术语（指动词变位表）。直到 1962 年，科学史家托马斯·库恩出版了震撼学界的《科学革命的结构》，用 paradigm 指代整个时代科学家共同信奉的底层世界观——比如从牛顿力学到相对论的「范式转移（paradigm shift）」，这颗古老的希腊词一下子火遍了全世界的科技发布会！",
    timeline: [
      { era: "古希腊", form: "paradeigma", sense: "建筑模型；并排展示的标准样板" },
      { era: "15世纪 语法学", form: "paradigm", sense: "语法词形变化示范表" },
      { era: "1962 库恩以来", form: "paradigm shift", sense: "科学范式；颠覆性的认知框架转移", is_modern: true },
    ],
    cognates: [
      { word: "parallel", meaning: "平行的（同源前缀 para-「在旁」）" },
      { word: "indicate", meaning: "指出（同源印欧词根 *deik-「展示」）" },
    ],
    collocations: [
      { phrase: "paradigm shift", meaning: "范式转移；颠覆性变革" },
      { phrase: "dominant paradigm", meaning: "主流范式" },
    ],
    source_type: "curated",
  },

  dilemma: {
    word: "dilemma",
    phonetic: "/dɪˈlemə/",
    meaning: "进退两难的困境；两难抉择",
    tags: ["古希腊逻辑", "修辞学", "精准用法"],
    lineage_id: "academy_thought",
    lineage_label: "学术、哲学与思想殿堂一脉",
    hook: "「两难 dilemma」严格来说不是普通的麻烦，在古希腊修辞学里是「不管选哪只牛角都会被顶死」的双前提陷阱！",
    morphemes: [
      { part: "di-", gloss: "二、双（同 dialogue 双人对话）", origin: "古希腊语" },
      { part: "lēmma", gloss: "前提、假定（数学里叫「引理」）", origin: "古希腊语" },
    ],
    english_etymology:
      "From Late Latin dilemma, from Greek dilēmma 'double proposition, ambiguous argument offering two equally unfavorable choices', from di- 'two' + lēmma 'premise, anything received or taken'.",
    chinese_story:
      "古希腊辩论术里有种狠辣的「二难推理（dilēmma）」：di-（二）+ lēmma（前提，高等数学里的「引理」至今就叫 lemma）。辩手抛给对手两个看似完备的选项，结果选 A 会掉进坑里，选 B 同样死路一条！古人形象地把这两个选项比作公牛的两只尖角，因此英语里至今有个地道短语叫 on the horns of a dilemma（卡在两难的牛角尖上）。记住 di- 代表「二」，遇到真正二选一都头疼的局才叫 dilemma。",
    timeline: [
      { era: "古希腊修辞学", form: "di- + lēmma", sense: "双前提推理（两难逻辑陷阱）" },
      { era: "1520s 英语", form: "dilemma", sense: "辩论中的两难境地" },
      { era: "现代", form: "dilemma", sense: "左右为难的道德或现实抉择", is_modern: true },
    ],
    cognates: [
      { word: "lemma", meaning: "数学引理；词典词条原形" },
      { word: "dialogue", meaning: "对话（同源希腊前缀 di-/dia-）" },
    ],
    collocations: [
      { phrase: "moral dilemma", meaning: "道德两难困境" },
      { phrase: "on the horns of a dilemma", meaning: "进退维谷；左右为难" },
    ],
    source_type: "curated",
  },

  // ===== 10. 商业暗史、金融与现代科技一脉 (10) =====
  bankrupt: {
    word: "bankrupt",
    phonetic: "/ˈbæŋkrʌpt/",
    meaning: "破产的；倒闭；彻底丧失",
    tags: ["意大利语", "金融史", "画面感"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "中世纪意大利钱庄老板一旦还不起钱，债主就冲进去把他的营业长板凳砸断——这就是「破产 bankrupt」！",
    morphemes: [
      { part: "banca", gloss: "长凳、兑换商柜台（即 bank 银行的源头）", origin: "意大利语" },
      { part: "rotta (rupt-)", gloss: "碎裂、折断（同 erupt 喷发 / interrupt 打断）", origin: "意大利/拉丁语" },
    ],
    english_etymology:
      "From Italian banca rotta, literally 'broken bench', from banca 'moneylender's table or bench' (source of English bank) + rotta 'broken' (from Latin ruptus, past participle of rumpere 'to break').",
    chinese_story:
      "文艺复兴时期的佛罗伦萨和威尼斯街头，最早的银行家并没有气派大楼，只是在广场上支一张木头长凳（意大利语 banca，英语 bank 银行和 bench 长凳都来自它）兑换金币、放贷记账。如果某位钱庄老板经营不善资不抵债，按照当地行规，他面前的那张营业板凳就会被当众砸断，宣告信用终结——意大利语叫 banca rotta（断掉的板凳）！16 世纪英语借来后，把后半截按拉丁词根 rupt- 拼成 bankrupt，字面就是「凳碎人空」。",
    timeline: [
      { era: "文艺复兴 意大利", form: "banca rotta", sense: "「砸碎的兑换长凳」（钱庄倒闭仪式）" },
      { era: "1530s 英语", form: "bankerout → bankrupt", sense: "商行破产；无力偿债者" },
      { era: "现代", form: "bankrupt", sense: "经济破产；道德或信用破产", is_modern: true },
    ],
    cognates: [
      { word: "bank", meaning: "银行（原意「钱商的长凳」）" },
      { word: "corrupt", meaning: "腐败的（cor- 彻底 + rupt 破裂）" },
      { word: "disrupt", meaning: "颠覆；扰乱（dis- 撕开 + rupt 破）" },
    ],
    collocations: [
      { phrase: "go bankrupt", meaning: "宣告破产" },
      { phrase: "morally bankrupt", meaning: "道德沦丧、信用破产" },
    ],
    source_type: "curated",
  },

  mortgage: {
    word: "mortgage",
    phonetic: "/ˈmɔːɡɪdʒ/",
    meaning: "房屋抵押贷款；房贷",
    tags: ["古法语", "金融暗黑幽默", "买房高频"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「房贷 mortgage」在古法语里的字面意思惊悚到极点——「死亡契约（death pledge）」！",
    morphemes: [
      { part: "mort", gloss: "死亡（同 mortal 凡人/终有一死的）", origin: "古法语/拉丁语" },
      { part: "gage", gloss: "抵押物、担保契约（同 engage 订约）", origin: "古法语" },
    ],
    english_etymology:
      "From Old French mort gaige, literally 'dead pledge', from mort 'dead' (Latin mortuus) + gage 'pledge, security'. So called in medieval law because the pledge 'dies' either when the debt is fully repaid or when payment fails and the property is forfeited.",
    chinese_story:
      "背过三十年房贷的人，看到 mortgage 的真实词源一定会会心苦笑：古法语 mort（死亡，读音里 t 后来不发音了）+ gage（抵押契约），直译就是「死契」！中世纪英国法学家爱德华·柯克曾解释为什么叫「死契」：这份契约有两种「死法」——要么你如期还清本息，抵押合同宣告作废（死了）；要么你断供违约，房子被债主彻底收走，它对你而言也永久「死了」。一语双关，难怪成了金融史最暗黑的术语。",
    timeline: [
      { era: "14世纪 诺曼法语", form: "mort gaige", sense: "中世纪法律术语「死契抵押」" },
      { era: "15世纪 英语", form: "mortgage", sense: "土地与不动产抵押借款" },
      { era: "现代生活", form: "mortgage", sense: "住房按揭贷款；房贷", is_modern: true },
    ],
    cognates: [
      { word: "mortal", meaning: "终有一死的；致命的（同源 mort）" },
      { word: "engage", meaning: "参与；订婚（en- 进入 + gage 契约）" },
    ],
    collocations: [
      { phrase: "pay off a mortgage", meaning: "还清房贷" },
      { phrase: "mortgage rate", meaning: "房贷利率" },
    ],
    source_type: "curated",
  },

  budget: {
    word: "budget",
    phonetic: "/ˈbʌdʒɪt/",
    meaning: "预算；经费；经济实惠的",
    tags: ["古法语", "英国议会", "日常具象"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "国家「财政预算 budget」原本只是英国财政大臣手里拎着的一个「小皮袋子」！",
    morphemes: [
      { part: "bouge", gloss: "皮囊、鼓包（源自凯尔特/拉丁语 bulga 皮袋，同 bulge 鼓起）", origin: "古法语/凯尔特语" },
      { part: "-ette", gloss: "法语指小后缀「小小的」（构成 bougette 小皮袋）", origin: "古法语" },
    ],
    english_etymology:
      "From Middle French bougette 'little leather pouch or wallet', diminutive of Old French bouge 'leather bag' (from Latin bulga, of Gaulish/Celtic origin). In 18th-century Britain, 'opening the budget' meant the Chancellor of the Exchequer opening his leather briefcase of annual tax and spending proposals before Parliament.",
    chinese_story:
      "18 世纪的英国下议院每年都有一场重头戏：财政大臣提着一只装满全国税收与开支账本的红色公文皮箱（早年是小皮袋，法语叫 bougette）走进议会。每当他当众解开皮袋宣读来年的收支计划，媒体就称之为「打开小皮袋（open the budget）」。久而久之，人们忘了袋子本身，直接把袋子里装的那份「年度财政收支计划」叫成了 budget。至今英国财政大臣发表预算案当天，仍要举着标志性的红皮箱在唐宁街 11 号门前合影！",
    timeline: [
      { era: "古法语", form: "bougette", sense: "装钱物和文书的小皮袋" },
      { era: "1733 英国议会", form: "open the budget", sense: "财政大臣打开皮袋宣读国库收支" },
      { era: "现代", form: "budget", sense: "预算；经费；高性价比的", is_modern: true },
    ],
    cognates: [
      { word: "bulge", meaning: "鼓起、膨胀（同源拉丁/凯尔特语 bulga「鼓囊囊的皮袋」）" },
      { word: "capital", meaning: "资本（商业史词汇）" },
    ],
    collocations: [
      { phrase: "on a tight budget", meaning: "预算吃紧" },
      { phrase: "budget airline", meaning: "廉价航空公司" },
    ],
    source_type: "curated",
  },

  capital: {
    word: "capital",
    phonetic: "/ˈkæpɪtl/",
    meaning: "资本；首都；大写字母；极好的",
    tags: ["拉丁语", "一词多义解密", "经济史"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「首都」「资本」「大写字母」「死刑」全叫 capital——因为它们在拉丁语里全是同一个字：「头（caput）」！",
    morphemes: [
      { part: "caput (capit-)", gloss: "头、首脑（同 captain 船长 / chapter 章节）", origin: "拉丁语" },
      { part: "-alis", gloss: "形容词后缀「与……有关的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin capitalis 'of the head, chief, foremost', from caput 'head'. Branched into: chief city ('capital'), head letter of a word ('capital letter'), crime costing one's head ('capital punishment'), and principal sum of wealth—originally counted by 'heads' of cattle ('capital', doublet of cattle).",
    chinese_story:
      "背单词时总觉得 capital 意思乱七八糟？记住拉丁词根 caput（头），所有义项瞬间拧成一根绳：① 国家之「头」→ 首都；② 单词开头的大「头」→ 大写字母；③ 要砍掉脑「袋」的惩罚 → 死刑（capital punishment）；④ 古代没有银行存款，游牧民族衡量财富靠数牛羊的「头数」（所以牛群 cattle 其实是 capital 的诺曼法语兄弟词！）→ 本金、资本！一个「头」字，打通政治、文字、法律与金融四大领域。",
    timeline: [
      { era: "古罗马", form: "caput → capitalis", sense: "头颅 → 首要的、关乎人头的" },
      { era: "中世纪 商贸", form: "capitale", sense: "按牲畜头数计的本金与核心资产" },
      { era: "现代", form: "capital / capitalism", sense: "资本；首都；大写；资本主义", is_modern: true },
    ],
    cognates: [
      { word: "cattle", meaning: "牛群（诺曼法语同源双胞胎：按头数计的活财产！）" },
      { word: "captain", meaning: "船长/队长（领「头」之人）" },
      { word: "peculiar", meaning: "独特的（同样源自拉丁语「牲畜财产」pecus！）" },
    ],
    collocations: [
      { phrase: "venture capital", meaning: "风险投资（VC）" },
      { phrase: "capital punishment", meaning: "死刑（字面「人头刑」）" },
    ],
    source_type: "curated",
  },

  credit: {
    word: "credit",
    phonetic: "/ˈkredɪt/",
    meaning: "信用；信用卡；学分；功劳；演职员表",
    tags: ["拉丁语", "金融基石", "同源家族"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「信用卡 credit card」和「不可思议 incredible」同根同源——现代金融的本质，竟然藏在拉丁语「把心交托（信任）」里。",
    morphemes: [
      { part: "credere", gloss: "相信、托付（印欧语原意 *kred-dhē-「把心放进去」）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Middle French crédit, from Italian credito, from Latin creditum 'a loan, thing entrusted to another', past participle of credere 'to trust, believe'—from PIE *kred-dhē- 'to put one's heart/trust into'.",
    chinese_story:
      "语言学家追到原始印欧语，发现拉丁语 credere（信任）背后藏着一个温柔而震撼的组合：*kred-（心脏，和 heart 同源）+ *dhē-（放置）——「信任」就是把一颗心放心交到对方手里！中世纪意大利商人凭着信任把钱赊给伙伴，记在账本上叫 credito（赊账/信用）。于是英语里诞生了整片「信任星系」：credit（信用/学分/功劳）、credible（可信的）、incredible（难以置信的）、creed（信条），甚至信用卡 credit card！",
    timeline: [
      { era: "原始印欧语", form: "*kred-dhē-", sense: "「交出真心」→ 信赖、托付" },
      { era: "16世纪 意大利/法语", form: "credito → crédit", sense: "商贸赊账与商业信誉" },
      { era: "现代", form: "credit", sense: "信用；信用卡；大学学分；归功于", is_modern: true },
    ],
    cognates: [
      { word: "incredible", meaning: "难以置信的（in- 不 + cred 相信）" },
      { word: "credential", meaning: "资质证明；凭证" },
    ],
    collocations: [
      { phrase: "take credit for", meaning: "把……的功劳揽在自己身上" },
      { phrase: "credit score", meaning: "信用评分" },
    ],
    source_type: "curated",
  },

  robot: {
    word: "robot",
    phonetic: "/ˈrəʊbɒt/",
    meaning: "机器人；机械呆板的人",
    tags: ["捷克语", "科幻剧造词", "科技史"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「机器人 robot」不是科学家起的，而是 1920 年捷克剧作家哥哥借用斯拉夫语「农奴苦役」灵机一动造的词！",
    morphemes: [
      { part: "robota", gloss: "强制劳役、农奴无偿苦工（源自斯拉夫语「工作/奴仆」）", origin: "捷克语" },
    ],
    english_etymology:
      "Coined in 1920 by Czech artist Josef Čapek and popularized by his brother Karel Čapek's hit sci-fi play R.U.R. (Rossum's Universal Robots), from Czech robota 'forced labor, drudgery' (the feudal corvée serfs owed to landlords).",
    chinese_story:
      "1920 年，捷克作家卡雷尔·恰佩克写了一部科幻话剧，讲一家工厂批量制造人造劳工替人类干活，最后引发全球起义。他起初想把这些人造人叫做 labori（源自拉丁语「劳动」），可总觉得太学究气。画家哥哥约瑟夫在画架旁随口建议：「不如叫 roboti 吧！」在捷克语里，robota 指中世纪农奴被迫给领主白干的「强制苦役」。话剧《罗素姆万能机器人（R.U.R.）》瞬间爆火全球，robot 就这样成为了全人类通用的「机器人」。",
    timeline: [
      { era: "中世纪 斯拉夫语", form: "robota", sense: "农奴被迫承担的无偿劳役" },
      { era: "1920 捷克科幻剧 R.U.R.", form: "robot", sense: "恰佩克兄弟首创，指工厂人造劳工" },
      { era: "现代科技", form: "robot / robotics", sense: "机器人；机器人学", is_modern: true },
    ],
    cognates: [
      { word: "robotics", meaning: "机器人技术" },
      { word: "utopia", meaning: "乌托邦（同为文学作品直接造词）" },
    ],
    collocations: [
      { phrase: "humanoid robot", meaning: "人形机器人" },
      { phrase: "robotic automation", meaning: "机器人自动化" },
    ],
    source_type: "curated",
  },

  bug: {
    word: "bug",
    phonetic: "/bʌɡ/",
    meaning: "程序漏洞/故障；小虫子；窃听器",
    tags: ["科技史", "工程俚语", "词源辟谣"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "都说程序员的 bug 来自 1947 年飞进计算机的飞蛾——其实早在 1878 年爱迪生写信吐槽仪器故障时就已经在用 bug 了！",
    morphemes: [
      { part: "bug", gloss: "原意可能与中古英语 bugge「小妖怪/淘气鬼」同源，后指臭虫与机械毛病", origin: "中古英语" },
    ],
    english_etymology:
      "First recorded in English for insects in the 1620s (perhaps linked to Middle English bugge 'goblin, bogeyman'). Used in engineering for technical glitches at least since Thomas Edison in 1878—long before Grace Hopper's famous 1947 Harvard Mark II moth incident, which playfully punned on the existing term as 'the first actual case of bug being found'.",
    chinese_story:
      "程序员界流传着一个著名故事：1947 年格蕾丝·霍珀团队在哈佛 Mark II 计算机继电器里揪出一只死飞蛾，贴进日志本写下「First actual case of bug being found」。但注意她写的「actual（真正的实体）」——这恰恰说明 bug 指代「工程故障」早就流行了！翻看史料，发明大王爱迪生早在 1878 年给朋友的信里就吐槽实验室仪器里总冒出恼人的 bugs（小毛病），更早的词源甚至可追溯到爱捣乱的「小妖怪（bugge，同 bogeyman 怪兽）」。那只 1947 年的飞蛾，是史上最经典的一次谐音梗实锤！",
    timeline: [
      { era: "14世纪 中古英语", form: "bugge", sense: "捣蛋小妖怪（衍生出昆虫 bug）" },
      { era: "1878 爱迪生书信", form: "bugs", sense: "电报与电气工程中的「诡异故障」" },
      { era: "1947 哈佛计算机日志", form: "debug / bug", sense: "实体飞蛾实锤谐音梗 → 现代软件漏洞", is_modern: true },
    ],
    cognates: [
      { word: "debug", meaning: "调试代码、排错（去虫）" },
      { word: "bogeyman", meaning: "吓唬小孩的妖怪（同源 bugge）" },
    ],
    collocations: [
      { phrase: "fix a bug", meaning: "修复程序漏洞" },
      { phrase: "bugging someone", meaning: "烦扰、招惹某人" },
    ],
    source_type: "curated",
  },

  camera: {
    word: "camera",
    phonetic: "/ˈkæmrə/",
    meaning: "照相机；摄影机；议院/法庭密室",
    tags: ["拉丁语", "光学史", "同源惊喜"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「相机 camera」在拉丁语里原意是「拱顶房间」——早年的相机真是一间人能走进去的黑屋子！",
    morphemes: [
      { part: "camera", gloss: "拱顶房间、厅室（源自希腊语 kamara 穹顶）", origin: "拉丁/希腊语" },
      { part: "obscura", gloss: "黑暗的（原词组 camera obscura「暗室」，后被省略）", origin: "拉丁语" },
    ],
    english_etymology:
      "Short for Latin camera obscura 'dark chamber' (from Greek kamara 'vaulted room, arch'), the optical darkroom with a pinhole that projected an inverted outdoor image onto the opposite wall—later miniaturized into portable cameras. Doublet of chamber.",
    chinese_story:
      "文艺复兴时期的画家是怎么画出极其精准的透视画的？他们走进一间密不透光的黑屋子，在墙上钻一个小孔，窗外街景就会通过小孔成像倒映在对面墙上。拉丁语把这间黑屋叫 camera obscura（暗室，camera 即「房间」，和英语的「房间/议院 chamber」是同源双胞胎！）。后来科学家把暗室缩成手掌大小的木盒，再装上镜头和感光胶片，干脆省掉 obscura，只留前半截 camera——你口袋里的手机镜头，名字里依然住着一间古老的罗马拱顶黑屋。",
    timeline: [
      { era: "古希腊/罗马", form: "kamara → camera", sense: "拱顶厅室（同源 chamber 房间）" },
      { era: "17世纪 光学", form: "camera obscura", sense: "利用小孔成像的「暗箱/暗室」" },
      { era: "1840s至今", form: "camera", sense: "便携照相机；摄像头", is_modern: true },
    ],
    cognates: [
      { word: "chamber", meaning: "房间；议院；室内乐（法语途径同源双胞胎）" },
      { word: "comrade", meaning: "同志；战友（源自西班牙语「同住一间 camera 的室友」！）" },
    ],
    collocations: [
      { phrase: "in camera", meaning: "秘密审理；闭门进行（法律保留「房间」古义！）" },
      { phrase: "on camera", meaning: "在镜头前；录影中" },
    ],
    source_type: "curated",
  },

  broadcast: {
    word: "broadcast",
    phonetic: "/ˈbrɔːdkɑːst/",
    meaning: "广播；播送；广泛传播",
    tags: ["农耕暗喻", "媒体史", "画面感"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "在无线电发明前，broadcast 是农夫的干活词——站在田埂上「张开大臂、宽手撒播种子」！",
    morphemes: [
      { part: "broad", gloss: "宽阔的、四面八方的", origin: "古英语" },
      { part: "cast", gloss: "抛撒、投掷（源自古诺尔斯语 kasta）", origin: "古诺尔斯语" },
    ],
    english_etymology:
      "Originally an 18th-century agricultural term (broad + cast) meaning 'to scatter seed widely by hand over a whole field' rather than planting in neat rows. Adopted in the 1920s by early radio engineers for sending signals out indiscriminately to every receiver in range.",
    chinese_story:
      "18 世纪英国农学书里，播种分两种：一种是拿工具挖沟点种（drilling），另一种是农夫挎着装满麦种的篮子，走过田野大手一挥把种子向四面八方均匀撒出去——叫作 broadcast（宽撒）！1920 年代无线电台刚兴起时，工程师发现电报是「点对点」发送，而无线电波却是向整座城市无差别四散发射、谁有收音机谁就能收到，活像农夫在空中撒种子！于是他们借用了这个农耕词，broadcast 从麦田飞上了电波与直播间。",
    timeline: [
      { era: "1767 英国农业", form: "sow broadcast", sense: "农夫在田间「宽手撒播种子」" },
      { era: "1921 无线电兴起", form: "radio broadcast", sense: "向所有接收端无差别发射广播电波" },
      { era: "现代", form: "live broadcast", sense: "电视广播；网络直播", is_modern: true },
    ],
    cognates: [
      { word: "podcast", meaning: "播客（21世纪衍生自 broadcast）" },
      { word: "forecast", meaning: "天气预报；预测（fore- 预先 + cast 推算）" },
    ],
    collocations: [
      { phrase: "live broadcast", meaning: "现场直播" },
      { phrase: "broadcast signal", meaning: "广播信号" },
    ],
    source_type: "curated",
  },

  podcast: {
    word: "podcast",
    phonetic: "/ˈpɒdkɑːst/",
    meaning: "播客（可订阅收听的音频节目）",
    tags: ["21世纪造词", "混成词", "科技文化"],
    lineage_id: "commerce_tech",
    lineage_label: "商业暗史、金融与现代科技一脉",
    hook: "「播客 podcast」是 2004 年英国记者在一篇专栏里随口拼出的混成词：苹果 iPod + broadcast 广播！",
    morphemes: [
      { part: "pod", gloss: "取自苹果音乐播放器 iPod（pod 原意「豆荚/太空舱」）", origin: "现代品牌" },
      { part: "-cast", gloss: "取自 broadcast「广播、播送」", origin: "英语" },
    ],
    english_etymology:
      "A portmanteau coined in February 2004 by British journalist Ben Hammersley in The Guardian, blending Apple's iPod + broadcast to name the emerging wave of downloadable internet audio shows; named Oxford Word of the Year in 2005.",
    chinese_story:
      "2004 年 2 月，英国《卫报》记者本·哈默斯利写完一篇介绍「网上可自动下载到随身听的个人音频节目」的报道，交稿前编辑喊他还差一句话凑版面。他在最后一段随手抛出一句玩笑：「这玩意儿该叫什么好呢？Audioblogging？Podcasting？GuerillaMedia？」没想到其中把苹果 iPod 和 broadcast（广播）腰斩拼接的 podcasting 一下子击中了所有人！不到一年，《牛津词典》便把 podcast 评为 2005 年度词汇——今天 iPod 早已停产，它留下的 pod 却永远活在了播客的名字里。",
    timeline: [
      { era: "2001 苹果发布", form: "iPod", sense: "启发自太空舱 pod 的便携音乐播放器" },
      { era: "2004.02 《卫报》专栏", form: "podcasting", sense: "记者凑字数随手拼出 iPod + broadcast" },
      { era: "2005至今", form: "podcast", sense: "牛津年度词汇；全球音频播客生态", is_modern: true },
    ],
    cognates: [
      { word: "broadcast", meaning: "广播（后半截 -cast 的来源）" },
      { word: "serendipity", meaning: "机缘巧合（同样是个人灵机一动造词）" },
    ],
    collocations: [
      { phrase: "host a podcast", meaning: "主持一档播客节目" },
      { phrase: "subscribe to a podcast", meaning: "订阅播客" },
    ],
    source_type: "curated",
  },
};
