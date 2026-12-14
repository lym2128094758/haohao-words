import type { EtymologyEntry } from "./etymology-curated";

export const CLASSIC_LINEAGE_EXPANSION: Record<string, EtymologyEntry> = {
  // ===== 希腊神话一脉 (+5) =====
  odyssey: {
    word: "odyssey",
    phonetic: "/ˈɒdəsi/",
    meaning: "漫长而充满奇遇的漂泊旅程；史诗般历险",
    tags: ["希腊神话", "荷马史诗", "航海"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "特洛伊城破后，奥德修斯回家明明只需几天水路，却硬生生漂泊了十年——这就是 odyssey。",
    morphemes: [
      { part: "Odysseus", gloss: "希腊英雄奥德修斯", origin: "古希腊语" },
      { part: "-y", gloss: "表示「史诗、漫长历程」的名词后缀", origin: "希腊/英语" },
    ],
    english_etymology:
      "From Greek Odysseia, the title of Homer's epic poem recounting the ten-year homeward voyage of Odysseus after the fall of Troy; figuratively 'a long, eventful journey' from 1889.",
    chinese_story:
      "荷马史诗《奥德赛》讲述希腊智将奥德修斯献出木马计攻破特洛伊后，因得罪海神波塞冬，被狂风吹遍地中海：他躲过独眼巨人、封住船员耳朵穿过塞壬海妖海峡、逃离女巫喀耳刻的魔岛，足足漂泊十年才回到故乡伊萨卡。19 世纪末，英语开始用小写的 odyssey 泛指一切漫长曲折、充满考验与蜕变的旅程——从太空漫游《2001: A Space Odyssey》到人生求索，都借了这位老水手的名号。",
    timeline: [
      { era: "约公元前8世纪", form: "Odysseia", sense: "荷马史诗《奥德赛》" },
      { era: "16世纪 英语", form: "Odyssey", sense: "专指荷马史诗文本" },
      { era: "1889 英语", form: "odyssey", sense: "任何漫长而曲折的历险或探索", is_modern: true },
    ],
    cognates: [
      { word: "siren", meaning: "海妖塞壬（奥德修斯险些遇难之地）" },
      { word: "mentor", meaning: "导师（奥德修斯托孤的老友）" },
    ],
    collocations: [
      { phrase: "a spiritual odyssey", meaning: "一次精神漫游/心灵求索" },
      { phrase: "space odyssey", meaning: "太空漫游" },
    ],
    source_type: "curated",
  },

  nemesis: {
    word: "nemesis",
    phonetic: "/ˈneməsɪs/",
    meaning: "宿敌；克星；天谴与因果报应",
    tags: ["希腊神话", "复仇", "文学高频"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "她原本不是邪恶反派，而是专门惩罚「狂妄自大者」的希腊正义女神。",
    morphemes: [
      { part: "nemein", gloss: "分配、给予应得之物", origin: "古希腊语" },
      { part: "-sis", gloss: "动作或状态名词后缀", origin: "古希腊语" },
    ],
    english_etymology:
      "From Greek Nemesis, goddess of retributive justice and righteous indignation against hubris, literally 'distribution of what is due', from nemein 'to allot, distribute'.",
    chinese_story:
      "在希腊神话里，涅墨西斯（Nemesis）手持衡量与鞭子，名字来自希腊语 nemein（按应得份额分配）。凡人一旦得意忘形、触犯「傲慢之罪（hubris）」，她便会降下恰如其分的反噬——正是她把迷恋倒影的纳西索斯引到水潭边。16 世纪进入英语后，nemesis 从「天道报应」逐渐具体化为你怎么也绕不过去的「宿敌、克星」：福尔摩斯之于莫里亚蒂，蝙蝠侠之于小丑。",
    timeline: [
      { era: "古希腊", form: "Nemesis", sense: "司掌均衡与报应的复仇女神" },
      { era: "1570s 英语", form: "nemesis", sense: "傲慢之后的必然惩罚与天谴" },
      { era: "现代", form: "nemesis", sense: "势均力敌的宿敌；命中克星", is_modern: true },
    ],
    cognates: [
      { word: "narcissism", meaning: "自恋（受涅墨西斯惩罚的美少年）" },
      { word: "economy", meaning: "经济（同源词根 -nomy「分配管理」）" },
    ],
    collocations: [
      { phrase: "arch-nemesis", meaning: "头号宿敌" },
      { phrase: "meet one's nemesis", meaning: "遇上克星；遭到报应" },
    ],
    source_type: "curated",
  },

  labyrinth: {
    word: "labyrinth",
    phonetic: "/ˈlæbərɪnθ/",
    meaning: "迷宫；错综复杂的局面或规则",
    tags: ["希腊神话", "建筑", "克里特文明"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "迷宫 labyrinth 的源头，很可能指克里特王宫里随处可见的「双面战斧」徽记。",
    morphemes: [
      { part: "labrys", gloss: "克里特神圣双面斧（学术界主流推测）", origin: "前希腊语/吕底亚语" },
      { part: "-inthos", gloss: "爱琴海前希腊地名后缀", origin: "前希腊语" },
    ],
    english_etymology:
      "From Latin labyrinthus, from Greek labyrinthos 'maze of interconnected passages', classically the Cretan structure built by Daedalus for the Minotaur; traditionally linked to Lydian labrys 'double-headed axe', symbol of the Minoan palace at Knossos.",
    chinese_story:
      "神话里，克里特国王米诺斯命令巧匠代达罗斯建造了一座只进不出的迷宫，用来关押牛头人身怪物弥诺陶洛斯；雅典王子忒修斯靠公主给的一团线球才逃出生天。考古学家在克里特岛发掘出庞大而房间套房间的克诺索斯王宫，墙上刻满神圣的「双面斧（labrys）」。因此许多学者认为 labyrinthos 原意正是「双面斧之宫」——希腊访客走进这座庞大宫殿眼花缭乱，才把它变成了「迷宫」的代名词。",
    timeline: [
      { era: "米诺斯文明", form: "labrys + -inthos", sense: "克诺索斯「双面斧之宫」" },
      { era: "古希腊", form: "labyrinthos", sense: "关押牛头怪的克里特迷宫" },
      { era: "现代", form: "labyrinth", sense: "迷宫；错综复杂的官僚体系或街巷", is_modern: true },
    ],
    cognates: [
      { word: "clue", meaning: "线索（原本指走出迷宫的线团）" },
      { word: "chaos", meaning: "混沌（希腊神话空间词）" },
    ],
    collocations: [
      { phrase: "a labyrinth of rules", meaning: "错综复杂的规章迷宫" },
      { phrase: "labyrinthine streets", meaning: "迷宫般曲折的小巷" },
    ],
    source_type: "curated",
  },

  chronicle: {
    word: "chronicle",
    phonetic: "/ˈkrɒnɪkl/",
    meaning: "编年史；历史记录；按时间记述",
    tags: ["古希腊语", "时间词根", "历史"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "「时间」chronos 一颗词根，长出了编年史 chronicle、慢性病 chronic 和同步 synchronize。",
    morphemes: [
      { part: "khronos", gloss: "时间（希腊时间之神柯罗诺斯）", origin: "古希腊语" },
      { part: "-icle", gloss: "源自希腊形容词后缀 -ikos（关于……的）", origin: "希腊/法语" },
    ],
    english_etymology:
      "From Anglo-French cronicle, from Latin chronica, from Greek khronika (biblia) 'annals, books in order of time', from khronos 'time'.",
    chinese_story:
      "古希腊语里 khronos 就是「时间」，也被拟人化为背负沙漏的时间之神柯罗诺斯。按时间先后逐年写下的书叫做 khronika biblia（时间之书），传到中世纪英法变成了 chronicle（编年史）。掌握这颗 chron- 词根，你立刻能串起一整排高频词：chronic 是「拖延很久的（慢性病）」，chronology 是「年代学」，anachronism 是「时代错置（把古今时间搞反了）」，synchronize 则是「把时间调到一起（同步）」。",
    timeline: [
      { era: "古希腊", form: "khronos → khronika", sense: "时间；按时间顺序记载的史书" },
      { era: "14世纪 盎格鲁-法语", form: "cronicle", sense: "王室与修道院编年史" },
      { era: "现代", form: "chronicle", sense: "编年史；详实记录某段历程", is_modern: true },
    ],
    cognates: [
      { word: "chronic", meaning: "慢性的；长期的" },
      { word: "synchronize", meaning: "使同步" },
      { word: "chronology", meaning: "年代学；时间顺序" },
    ],
    collocations: [
      { phrase: "chronicle the rise and fall", meaning: "记录兴衰历程" },
      { phrase: "family chronicle", meaning: "家族编年史" },
    ],
    source_type: "curated",
  },

  morphine: {
    word: "morphine",
    phonetic: "/ˈmɔːfiːn/",
    meaning: "吗啡（强效镇痛剂）",
    tags: ["希腊神话", "医学史", "梦境"],
    lineage_id: "greek_myth",
    lineage_label: "希腊神话一脉",
    hook: "德国药师提纯出镇痛剂后，直接用希腊「梦境塑造之神」摩耳甫斯（Morpheus）给它命名。",
    morphemes: [
      { part: "Morpheus", gloss: "希腊梦神（字面意为「塑形者」）", origin: "古希腊语" },
      { part: "-ine", gloss: "化学生物碱命名后缀", origin: "现代化学" },
    ],
    english_etymology:
      "Coined in 1817 as German Morphium by Friedrich Sertürner, from Latin Morpheus, Greek god of dreams (literally 'the shaper', from morphe 'form, shape'), referring to its sleep-inducing power.",
    chinese_story:
      "在希腊神话里，睡神修普诺斯（Hypnos，衍生出 hypnosis 催眠）有个儿子叫摩耳甫斯（Morpheus），他的名字来自希腊语 morphe（形状）——因为他能在梦里幻化成任何人的模样。1804 年，21 岁的德国药剂师学徒泽蒂纳从鸦片中首次分离出强效镇痛成分，见它能让人沉入无痛的梦乡，便以梦神之名命名为 Morphium，后来定型为英语 morphine。顺便一提，《黑客帝国》里唤醒主角的墨菲斯也叫 Morpheus。",
    timeline: [
      { era: "古希腊", form: "morphe → Morpheus", sense: "形状 → 幻化梦境的梦神" },
      { era: "1817 德语", form: "Morphium", sense: "泽蒂纳命名的镇痛生物碱" },
      { era: "现代", form: "morphine", sense: "医用镇痛剂吗啡", is_modern: true },
    ],
    cognates: [
      { word: "metamorphosis", meaning: "蜕变；变形（meta- 改变 + morphe 形状）" },
      { word: "hypnosis", meaning: "催眠（源自睡神 Hypnos）" },
    ],
    collocations: [
      { phrase: "a dose of morphine", meaning: "一剂吗啡" },
      { phrase: "morphine drip", meaning: "吗啡静脉滴注" },
    ],
    source_type: "curated",
  },

  // ===== 阿拉伯语一脉 (+5) =====
  alchemy: {
    word: "alchemy",
    phonetic: "/ˈælkəmi/",
    meaning: "炼金术；化腐朽为神奇的魔力",
    tags: ["阿拉伯语", "古埃及", "化学之母"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "现代「化学 chemistry」其实就是把「炼金术 alchemy」头上的阿拉伯定冠词 al- 摘掉。",
    morphemes: [
      { part: "al-", gloss: "定冠词「这、那」", origin: "阿拉伯语" },
      { part: "kīmiyā", gloss: "冶炼术（可能源自埃及古称「黑土地 Khem」或希腊语「浇铸」）", origin: "阿拉伯/希腊语" },
    ],
    english_etymology:
      "From Old French alquemie, from Medieval Latin alchimia, from Arabic al-kīmiyā, from Greek khemia 'art of transmuting metals' (linked either to Egyptian Khem 'black earth' or Greek khein 'to pour, smelt').",
    chinese_story:
      "古埃及尼罗河两岸肥沃的黑泥被称作 Khem，那里发达的冶金、染色和玻璃工艺传到希腊后叫 khemia。公元 7 世纪阿拉伯帝国兴起，学者们翻译古籍时给它加上了标志性的定冠词 al-，变成 al-kīmiyā。中世纪欧洲人学着把贱金属炼成黄金、寻找长生不老药，称它为 alchemy。直到 17 世纪科学革命，波义耳等人脱掉神秘主义外衣、也去掉了 al-，现代化学 chemistry 才正式独立。",
    timeline: [
      { era: "希腊化时期", form: "khemia", sense: "埃及冶金与金属转化技艺" },
      { era: "中世纪 阿拉伯语", form: "al-kīmiyā", sense: "阿拉伯炼金术与蒸馏实验" },
      { era: "14世纪 英语", form: "alchemy", sense: "炼金术；点石成金的奇妙转化", is_modern: true },
    ],
    cognates: [
      { word: "chemistry", meaning: "化学（去掉 al- 后的现代嫡系）" },
      { word: "alcohol", meaning: "酒精（同源阿拉伯定冠词 al-）" },
    ],
    collocations: [
      { phrase: "creative alchemy", meaning: "创意的化合魔力" },
      { phrase: "turn lead into gold", meaning: "点石成金" },
    ],
    source_type: "curated",
  },

  magazine: {
    word: "magazine",
    phonetic: "/ˌmæɡəˈziːn/",
    meaning: "杂志；期刊；弹匣；军火库",
    tags: ["阿拉伯语", "词义漂移", "出版史"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "「杂志」和「枪械弹匣」共用同一个词，因为它的阿拉伯原意是「仓库」。",
    morphemes: [
      { part: "ma-", gloss: "表示「场所」的阿拉伯前缀", origin: "阿拉伯语" },
      { part: "khāzin", gloss: "储藏、存放（复数 makhāzin）", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From French magasin 'warehouse, storehouse', from Italian magazzino, from Arabic makhāzin, plural of makhzan 'storehouse, depot'; applied to periodicals in 1731 by The Gentleman's Magazine as a 'storehouse of information'.",
    chinese_story:
      "阿拉伯语 makhāzin 本义是「储货仓库」，经地中海贸易进入意大利语和法语（今天法语里的「商店」依然叫 magasin）。英语最早借用 magazine 也是指「物资仓库」和「军火库」，后来引申为装满子弹的「弹匣」。1731 年，伦敦出版人爱德华·凯夫创办了一本杂烩时事、诗歌与八卦的月刊，取名《绅士杂志（The Gentleman's Magazine）》，得意地比喻它是一座「知识的百宝箱仓库」——从此 magazine 就成了期刊杂志的统称。",
    timeline: [
      { era: "中世纪 阿拉伯语", form: "makhāzin", sense: "仓库；货栈" },
      { era: "16世纪 英语", form: "magazine", sense: "军需库；火药库（后来引申为弹匣）" },
      { era: "1731 伦敦出版", form: "The Gentleman's Magazine", sense: "「知识仓库」→ 现代杂志期刊", is_modern: true },
    ],
    cognates: [
      { word: "tariff", meaning: "关税（同经地中海贸易传入的阿拉伯商贸词）" },
      { word: "admiral", meaning: "海军上将（同源阿拉伯语借词）" },
    ],
    collocations: [
      { phrase: "glossy magazine", meaning: "铜版纸时尚杂志" },
      { phrase: "rifle magazine", meaning: "步枪弹匣" },
    ],
    source_type: "curated",
  },

  admiral: {
    word: "admiral",
    phonetic: "/ˈædmərəl/",
    meaning: "海军上将；舰队司令",
    tags: ["阿拉伯语", "航海", "民间误读"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "「海军上将」原本是阿拉伯语「海上埃米尔（总督）」，末尾的 al- 其实是半截定冠词！",
    morphemes: [
      { part: "amīr", gloss: "统帅、酋长（即「埃米尔」）", origin: "阿拉伯语" },
      { part: "al-", gloss: "定冠词「……的」（原短语 amīr al-baḥr 海上统帅）", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Old French amiral, from Medieval Latin admirallus, from Arabic amīr al-baḥr 'commander of the sea' (literally 'emir of the sea'). European speakers dropped baḥr 'sea' and later inserted a 'd' by confusion with Latin admirabilis.",
    chinese_story:
      "中世纪西西里岛曾由阿拉伯人统治，舰队总司令在阿拉伯语里叫 amīr al-baḥr（海上的埃米尔）。欧洲十字军和诺曼人听译这个头衔时，竟把后面的「海（baḥr）」给听丢了，只保留了前面半截 amīr-al（统帅之……）！更逗的是，后来英国文人觉得它长得像拉丁词 admire（钦佩），顺手在中间硬塞了个字母 d，就成了今天威风凛凛的 admiral。",
    timeline: [
      { era: "中世纪 阿拉伯语", form: "amīr al-baḥr", sense: "海上统帅（海军总督）" },
      { era: "12世纪 古法语", form: "amiral", sense: "截断后半截，演变为舰队司令头衔" },
      { era: "16世纪 英语", form: "admiral", sense: "受 admire 联想加 d，定型为海军上将", is_modern: true },
    ],
    cognates: [
      { word: "emir", meaning: "埃米尔；阿拉伯酋长（同源 amīr）" },
      { word: "alcohol", meaning: "酒精（同源定冠词 al-）" },
    ],
    collocations: [
      { phrase: "rear admiral", meaning: "海军少将" },
      { phrase: "admiral of the fleet", meaning: "海军元帅" },
    ],
    source_type: "curated",
  },

  tariff: {
    word: "tariff",
    phonetic: "/ˈtærɪf/",
    meaning: "关税；收费价目表",
    tags: ["阿拉伯语", "商业贸易", "新闻高频"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "新闻里天天提的「关税 tariff」，在阿拉伯语里原本只是港口墙上贴的一张「通告价目表」。",
    morphemes: [
      { part: "ta'rīf", gloss: "告知、通告、清单说明", origin: "阿拉伯语" },
      { part: "'arafa", gloss: "知道、知晓（词根）", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Italian tariffa 'list of prices, book of rates', from Ottoman Turkish ta'rife, from Arabic ta'rīf 'notification, inventory of fees to be paid', from 'arafa 'to know, make known'.",
    chinese_story:
      "阿拉伯语动词 'arafa 意思是「知晓」，派生名词 ta'rīf 指「公之于众的通告或清单」。中世纪奥斯曼帝国和地中海港口做生意时，港口会把各类货物的税率写在一份公开告示里，意大利威尼斯商人把它音译成 tariffa（价目与税率表）。16 世纪末进入英语后，tariff 既可以指酒店收费表，更在现代国际贸易中专指国家征收的进出口「关税」。",
    timeline: [
      { era: "中世纪 阿拉伯语", form: "ta'rīf", sense: "通知；公开清单" },
      { era: "16世纪 意大利语", form: "tariffa", sense: "港口税率与商品价目表" },
      { era: "现代", form: "tariff", sense: "进出口关税；费率表", is_modern: true },
    ],
    cognates: [
      { word: "magazine", meaning: "仓库 → 杂志（同经意大利商路传入）" },
      { word: "zero", meaning: "零（同经阿拉伯-意大利商贸传入）" },
    ],
    collocations: [
      { phrase: "impose tariffs on", meaning: "对……加征关税" },
      { phrase: "tariff barrier", meaning: "关税壁垒" },
    ],
    source_type: "curated",
  },

  coffee: {
    word: "coffee",
    phonetic: "/ˈkɒfi/",
    meaning: "咖啡；咖啡豆",
    tags: ["阿拉伯语", "全球贸易", "饮食史"],
    lineage_id: "arabic",
    lineage_label: "阿拉伯语一脉",
    hook: "咖啡从也门传到欧洲，一路上名字里的「酒」味被土耳其语和荷兰语洗成了 coffee。",
    morphemes: [
      { part: "qahwah", gloss: "原指深色饮品/葡萄酒，后专指咖啡", origin: "阿拉伯语" },
      { part: "kahve → koffie", gloss: "经土耳其语、荷兰语音变", origin: "土耳其/荷兰语" },
    ],
    english_etymology:
      "From Dutch koffie, from Ottoman Turkish kahve, from Arabic qahwah, originally denoting a dark fermented wine or stimulant infusion, later the roasted bean brew popularized by Yemeni Sufi mystics.",
    chinese_story:
      "咖啡树原产埃塞俄比亚，但把咖啡豆烘焙冲泡成风靡世界的提神饮品，归功于 15 世纪也门的苏菲派修士——他们靠它熬夜祈祷。阿拉伯语里它叫 qahwah（原意泛指某种深色提神酒饮，一说也受埃塞俄比亚 Kaffa 产区地名影响）。这杯黑水先到伊斯坦布尔变成土耳其语 kahve，再被荷兰东印度公司的商船运往欧洲叫 koffie，1600 年前后登陆伦敦，最终拼成英语 coffee。",
    timeline: [
      { era: "15世纪 阿拉伯语", form: "qahwah", sense: "也门烘焙提神饮品" },
      { era: "16世纪 土耳其语", form: "kahve", sense: "奥斯曼咖啡馆文化" },
      { era: "17世纪 荷兰/英语", form: "koffie → coffee", sense: "风靡全球的咖啡", is_modern: true },
    ],
    cognates: [
      { word: "cafe", meaning: "咖啡馆（法语 café 同源）" },
      { word: "caffeine", meaning: "咖啡因" },
    ],
    collocations: [
      { phrase: "freshly brewed coffee", meaning: "现煮咖啡" },
      { phrase: "coffee break", meaning: "工间咖啡小憩" },
    ],
    source_type: "curated",
  },

  // ===== 罗马神话与古罗马一脉 (+5) =====
  january: {
    word: "January",
    phonetic: "/ˈdʒænjuəri/",
    meaning: "一月",
    tags: ["罗马神话", "历法", "门神"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "一月献给了古罗马的「双面门神雅努斯」——一张脸回望旧岁，一张脸眺望新年。",
    morphemes: [
      { part: "Janus", gloss: "罗马双面门神、开端与过渡之神", origin: "拉丁语" },
      { part: "-arius", gloss: "表示「属于……的」形容词后缀", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin Januarius (mensis) 'month of Janus', the two-faced Roman god of doors, gates, beginnings, and transitions, from janua 'door, gate'.",
    chinese_story:
      "古罗马最古老的历法原本从三月（春季）开始，后来罗马人把开年第一个月改到冬至之后，命名为 Januarius——门神雅努斯（Janus）之月。雅努斯长着背对背的两张脸，一张回看过去的一年，一张注视未来的开端，象征辞旧迎新。拉丁语里的「大门」就叫 janua，因此今天英语里大楼的「看门人 / 管理员（janitor）」也和一月是亲戚！",
    timeline: [
      { era: "古罗马", form: "janua → Janus", sense: "大门 → 司掌开端与门户的双面神" },
      { era: "罗马历法", form: "Januarius", sense: "雅努斯之月（岁首一月）" },
      { era: "现代", form: "January", sense: "公历一月", is_modern: true },
    ],
    cognates: [
      { word: "janitor", meaning: "大楼管理员；原意「看门人」" },
      { word: "cereal", meaning: "谷物（同源罗马神祇命名）" },
    ],
    collocations: [
      { phrase: "January blues", meaning: "一月节后忧郁症" },
      { phrase: "Janus-faced", meaning: "两面派的；双面的" },
    ],
    source_type: "curated",
  },

  volcano: {
    word: "volcano",
    phonetic: "/vɒlˈkeɪnəʊ/",
    meaning: "火山",
    tags: ["罗马神话", "地质", "意大利语"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "古罗马人以为西西里岛外那座冒烟的小岛，是火神伏尔甘在海底打铁的铁匠铺烟囱。",
    morphemes: [
      { part: "Vulcanus", gloss: "罗马火神与锻造之神伏尔甘", origin: "拉丁语" },
      { part: "-o", gloss: "意大利语名词尾音", origin: "意大利语" },
    ],
    english_etymology:
      "From Italian vulcano 'burning mountain', from Latin Vulcanus, the Roman god of fire and metalworking, specifically applied to the volcanic island of Vulcano off Sicily, thought to be his forge.",
    chinese_story:
      "在意大利西西里岛以北的海面上，有一座常年喷烟吐火的小岛。古罗马人坚信海底就是火神兼铁匠之神伏尔甘（Vulcanus，对应希腊火神赫菲斯托斯）的巨大熔炉，每当岛上冒烟震动，就是他在为众神锻造雷电与兵器。于是罗马人把这座岛叫作 Vulcano。17 世纪，意大利语把这座岛的名字泛指全球所有的喷火之山，英语照单全收，成了 volcano。",
    timeline: [
      { era: "古罗马", form: "Vulcanus", sense: "火神与锻造之神伏尔甘" },
      { era: "中世纪 意大利语", form: "Vulcano", sense: "西西里外海的「火神岛」" },
      { era: "1610s 英语", form: "volcano", sense: "泛指一切火山", is_modern: true },
    ],
    cognates: [
      { word: "vulcanize", meaning: "硫化橡胶（用高温硫磺像火神般锻造橡胶）" },
      { word: "martial", meaning: "军事的（源自战神玛尔斯）" },
    ],
    collocations: [
      { phrase: "dormant volcano", meaning: "休眠火山" },
      { phrase: "volcanic eruption", meaning: "火山喷发" },
    ],
    source_type: "curated",
  },

  martial: {
    word: "martial",
    phonetic: "/ˈmɑːʃl/",
    meaning: "军事的；尚武的；战争的",
    tags: ["罗马神话", "战争", "历法"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「武术 martial arts」、火星 Mars 和三月 March，全都出自罗马战神玛尔斯之手。",
    morphemes: [
      { part: "Mart-", gloss: "战神玛尔斯（Mars 的词干 Martis）", origin: "拉丁语" },
      { part: "-ial", gloss: "表示「属于……的」形容词后缀", origin: "拉丁/英语" },
    ],
    english_etymology:
      "From Old French martial, from Latin martialis 'of Mars, warlike', from Mars (genitive Martis), the Roman god of war and agriculture.",
    chinese_story:
      "玛尔斯（Mars）是古罗马最受尊崇的战神，也是罗马建城者罗慕路斯的父亲。古罗马军团每逢寒冬休战，到了春暖花开的第三个月便重新开拔出征，因此三月叫作 March（玛尔斯之月）；天空中泛着血红光芒的行星也叫 Mars（火星）。由战神词干 Mart- 派生的形容词 martial，意思就是「属于战神的、尚武的」——于是武术叫 martial arts，军事戒严叫 martial law。",
    timeline: [
      { era: "古罗马", form: "Mars (Martis)", sense: "罗马战神玛尔斯" },
      { era: "古典拉丁语", form: "martialis", sense: "尚武的；属于战神与战争的" },
      { era: "现代", form: "martial", sense: "军事的；武术的", is_modern: true },
    ],
    cognates: [
      { word: "March", meaning: "三月（古罗马春季出征之月）" },
      { word: "Mars", meaning: "火星；战神" },
    ],
    collocations: [
      { phrase: "martial arts", meaning: "武术；格斗技" },
      { phrase: "martial law", meaning: "戒严令；军事管制" },
    ],
    source_type: "curated",
  },

  decimate: {
    word: "decimate",
    phonetic: "/ˈdesɪmeɪt/",
    meaning: "重创；大批毁灭；原指「十抽一处决」",
    tags: ["古罗马", "军事史", "词义漂移"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "「十」decem 造就了古罗马最残酷的军法：全军哗变时，每十个人抽签打死一个。",
    morphemes: [
      { part: "decem", gloss: "数字「十」（同 decimal 小数/十进制）", origin: "拉丁语" },
      { part: "-ate", gloss: "动词后缀", origin: "拉丁/英语" },
    ],
    english_etymology:
      "From Latin decimatus, past participle of decimare 'to select by lot and execute every tenth man' as punishment for mutiny or cowardice in a Roman legion, from decem 'ten'.",
    chinese_story:
      "如果一支古罗马军团临阵脱逃或发动哗变，全杀掉会损失战力，不杀又难立军威，于是罗马统帅发明了令人毛骨悚然的「十一抽杀律（decimatio）」：把逃兵十人编成一组抽签，抽中者由其余九名昔日战友亲手用木棍乱棒打死，幸存者则被罚吃大麦、露宿营外。随着历史演进，现代英语里的 decimate 早就不再严格指「消灭十分之一」，而是泛指「造成毁灭性重创、令某物十不存一」。",
    timeline: [
      { era: "古罗马军法", form: "decem → decimare", sense: "十人抽签处决一人（十一抽杀）" },
      { era: "17世纪 英语", form: "decimate", sense: "抽取十分之一征税或处刑" },
      { era: "现代", form: "decimate", sense: "大批毁灭；严重摧毁", is_modern: true },
    ],
    cognates: [
      { word: "decade", meaning: "十年（同源词根「十」）" },
      { word: "decimal", meaning: "十进制的；小数" },
      { word: "December", meaning: "十二月（古罗马历原排第十月）" },
    ],
    collocations: [
      { phrase: "decimate the population", meaning: "使人口锐减" },
      { phrase: "decimated by drought", meaning: "被旱灾重创" },
    ],
    source_type: "curated",
  },

  forum: {
    word: "forum",
    phonetic: "/ˈfɔːrəm/",
    meaning: "论坛；公开讨论会；古罗马广场",
    tags: ["古罗马", "公共生活", "互联网"],
    lineage_id: "roman_myth",
    lineage_label: "罗马神话与古罗马一脉",
    hook: "互联网里的「论坛 forum」，原意只是古罗马城里「门外露天的大集市广场」。",
    morphemes: [
      { part: "foris", gloss: "在门外、在户外（同 foreign 门外的/外国的）", origin: "拉丁语" },
      { part: "-um", gloss: "拉丁语中性地点名词后缀", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin forum 'marketplace, open public square for judicial and civic business', related to foris 'outdoors, outside the door'.",
    chinese_story:
      "在古罗马，城市中心最热闹的露天大广场叫 Forum（原意是「屋门之外的空地」，和「门外的」foreign 是同源词）。市民每天去广场买菜、听元老辩论、围观法庭审判。两千年后，当人们把公共辩论从大理石广场搬到礼堂、报纸乃至互联网社区，依然沿用了这个词——你刷的每一个技术论坛、国际经济论坛，灵魂里都回荡着古罗马广场的喧嚣。",
    timeline: [
      { era: "古罗马", form: "foris → forum", sense: "门外空地 → 古罗马市政与集市广场" },
      { era: "17世纪 英语", form: "forum", sense: "法庭；公共辩论场所" },
      { era: "互联网时代", form: "online forum", sense: "网络论坛；开放讨论平台", is_modern: true },
    ],
    cognates: [
      { word: "foreign", meaning: "外国的（原意「家门之外的」）" },
      { word: "forensic", meaning: "法庭的；法医的（源自拉丁语 forensis「广场法庭的」）" },
    ],
    collocations: [
      { phrase: "public forum", meaning: "公共论坛" },
      { phrase: "economic forum", meaning: "经济论坛" },
    ],
    source_type: "curated",
  },

  // ===== 同源暗网与词根奇变 (+5) =====
  muscle: {
    word: "muscle",
    phonetic: "/ˈmʌsl/",
    meaning: "肌肉；实力；力量",
    tags: ["拉丁语", "脑洞比喻", "人体"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「肌肉 muscle」在拉丁语里的字面意思是「一只小老鼠」——因为屈臂时二头肌像老鼠在皮下窜动！",
    morphemes: [
      { part: "mus", gloss: "老鼠（同英语 mouse）", origin: "拉丁语" },
      { part: "-culus", gloss: "指小后缀「小小的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Middle French muscle, from Latin musculus 'a muscle', literally 'a little mouse' (diminutive of mus 'mouse'), so named because the flexing of certain muscles, especially the biceps, resembles a mouse scurrying beneath the skin.",
    chinese_story:
      "你有没有弯起手臂看过自己的肱二头肌鼓起来的样子？古罗马解剖学者盯着皮下倏地隆起又缩回的肌肉线条，觉得活像一只小老鼠在皮肤底下钻来钻去，于是幽默地把它叫做 musculus——mus（老鼠）加上指小后缀 -culus（小），字面意思就是「小老鼠」！顺便一提，海里的「贻贝 / 青口贝（mussel）」在拉丁语里也是同一个词，因为它的黑壳长得也像一只小老鼠。",
    timeline: [
      { era: "古典拉丁语", form: "mus → musculus", sense: "老鼠 → 「小老鼠」（皮下窜动的肌肉）" },
      { era: "14世纪 法语/英语", form: "muscle", sense: "人体与动物的肌肉组织" },
      { era: "现代", form: "muscle", sense: "肌肉；引申为实力与影响力", is_modern: true },
    ],
    cognates: [
      { word: "mouse", meaning: "老鼠（同源印欧词根 *mus）" },
      { word: "mussel", meaning: "贻贝；青口贝（原意也是「小老鼠」）" },
    ],
    collocations: [
      { phrase: "muscle memory", meaning: "肌肉记忆" },
      { phrase: "flex one's muscles", meaning: "展示实力" },
    ],
    source_type: "curated",
  },

  sarcasm: {
    word: "sarcasm",
    phonetic: "/ˈsɑːkæzəm/",
    meaning: "讽刺；挖苦；冷嘲热讽",
    tags: ["古希腊语", "画面感", "表达"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「讽刺 sarcasm」的字面意思极其血腥：在古希腊语里是「像野狗一样咬下一块肉」。",
    morphemes: [
      { part: "sarx (sark-)", gloss: "血肉（同「石棺 sarcophagus」吃肉之石）", origin: "古希腊语" },
      { part: "-asm", gloss: "行为状态名词后缀", origin: "古希腊语" },
    ],
    english_etymology:
      "From Late Latin sarcasmus, from Greek sarkasmos 'a sneer, jest, taunt', from sarkazein 'to speak bitterly, sneer', literally 'to strip off the flesh' (like dogs), from sarx 'flesh'.",
    chinese_story:
      "英语里「讽刺」有很多近义词，为什么 sarcasm 听起来最扎心、最带刺？看它的希腊词根就懂了：sarx 是「血肉」，动词 sarkazein 原意是「撕扯皮肉、气得咬破嘴唇、像狗一样呲牙撕肉」，后来比喻那种毫不留情、字字见血的冷嘲热讽。顺手记住一个酷词：古埃及法老的「石棺」叫 sarcophagus——sarx（肉）+ phagein（吃），希腊人以为那种石灰岩会「吃掉尸体血肉」。",
    timeline: [
      { era: "古希腊", form: "sarx → sarkazein", sense: "血肉 → 撕肉、咬唇冷笑" },
      { era: "晚期拉丁语", form: "sarcasmus", sense: "辛辣刺耳的嘲讽修辞" },
      { era: "现代", form: "sarcasm", sense: "反话讽刺；挖苦", is_modern: true },
    ],
    cognates: [
      { word: "sarcophagus", meaning: "石棺（字面「食肉之石」）" },
      { word: "sarcastic", meaning: "挖苦的；讽刺的" },
    ],
    collocations: [
      { phrase: "dripping with sarcasm", meaning: "满口冷嘲热讽" },
      { phrase: "heavy sarcasm", meaning: "尖刻的讽刺" },
    ],
    source_type: "curated",
  },

  nice: {
    word: "nice",
    phonetic: "/naɪs/",
    meaning: "美好的；友好的；令人愉快的",
    tags: ["拉丁语", "极致漂移", "反转"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "英语里词义漂移最疯狂的词：nice 最初竟然是骂人「无知、愚蠢」！",
    morphemes: [
      { part: "ne-", gloss: "否定前缀「不」", origin: "拉丁语" },
      { part: "scire", gloss: "知道（同 science 科学）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Old French nice 'careless, clumsy, silly, simple', from Latin nescius 'ignorant, unaware', literally 'not-knowing', from ne- 'not' + scire 'to know'. Evolved over 700 years through 'timid' → 'fussy/delicate' → 'precise' → 'agreeable, pleasant'.",
    chinese_story:
      "如果你穿越回 1300 年的英国夸国王「You are so nice!」，大概率会被拖出去砍头——因为 nice 来自拉丁语 nescius（ne- 不 + scire 知道，和 science「科学」正相反），原意是「蠢笨无知的」！随后七百年里，它完成了一场魔幻大漂移：从「傻笨」→「怯懦害羞」→「衣着娇气讲究」→「精致细微（至今保留在 a nice distinction 细微差别里）」→「体贴讨喜」→ 今天的「真好」。",
    timeline: [
      { era: "古典拉丁语", form: "nescius", sense: "无知的；不懂事的" },
      { era: "1300 古法语/中古英语", form: "nice", sense: "愚蠢的；笨拙的" },
      { era: "16世纪 英语", form: "nice", sense: "挑剔的；精致细微的" },
      { era: "18世纪至今", form: "nice", sense: "亲切的；美好的", is_modern: true },
    ],
    cognates: [
      { word: "science", meaning: "科学（同源 scire「知道」）" },
      { word: "conscious", meaning: "有意识的（con- 共同 + scire 知道）" },
    ],
    collocations: [
      { phrase: "a nice distinction", meaning: "细微而精准的差别（保留古义！）" },
      { phrase: "nice and warm", meaning: "暖和极了" },
    ],
    source_type: "curated",
  },

  calculate: {
    word: "calculate",
    phonetic: "/ˈkælkjuleɪt/",
    meaning: "计算；核算；推测",
    tags: ["拉丁语", "数学史", "生活具象"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "「计算 calculate」和「微积分 calculus」在拉丁语里原意都是「小石子」——古人拨石子记账！",
    morphemes: [
      { part: "calx (calc-)", gloss: "石灰石、小石头（同 calcium 钙）", origin: "拉丁语" },
      { part: "-ulus", gloss: "指小后缀「小小的」", origin: "拉丁语" },
    ],
    english_etymology:
      "From Latin calculatus, past participle of calculare 'to reckon, compute', from calculus 'small pebble used on a counting board or abacus', diminutive of calx 'limestone'.",
    chinese_story:
      "在纸笔算术普及之前，古罗马商人和会计怎么算大账？他们在木板凹槽里摆满一颗颗圆润的小石灰石子，挪动石子加减乘除。拉丁语里「石灰石」叫 calx（化学元素「钙 calcium」和「粉笔 chalk」都源自它），指小形式 calculus 就是「小石子」。后来拨石子算账的动作变成 calculate（计算），高等数学里把曲线切碎求和的「微积分」叫 calculus，连医生口中的「肾结石」在医学英文里至今还叫 renal calculus！",
    timeline: [
      { era: "古罗马", form: "calx → calculus", sense: "石灰石 → 算盘上记账的小石子" },
      { era: "晚期拉丁语", form: "calculare", sense: "用小石子计数、核算" },
      { era: "现代", form: "calculate / calculus", sense: "计算；微积分；医学结石", is_modern: true },
    ],
    cognates: [
      { word: "calculus", meaning: "微积分；结石" },
      { word: "calcium", meaning: "钙元素" },
      { word: "chalk", meaning: "粉笔（同源石灰石 calx）" },
    ],
    collocations: [
      { phrase: "calculated risk", meaning: "经过周密权衡的风险" },
      { phrase: "calculate the odds", meaning: "估算胜算" },
    ],
    source_type: "curated",
  },

  prestige: {
    word: "prestige",
    phonetic: "/preˈstiːʒ/",
    meaning: "威望；声誉；声望",
    tags: ["拉丁语", "法语", "词义反转"],
    lineage_id: "latin_root",
    lineage_label: "同源暗网与词根奇变",
    hook: "高大上的「威望 prestige」，最早在拉丁语和法语里竟然是「江湖魔术师的障眼法」！",
    morphemes: [
      { part: "prae-", gloss: "在前面", origin: "拉丁语" },
      { part: "stringere", gloss: "拉紧、捆绑（引申为「蒙住眼睛」）", origin: "拉丁语" },
    ],
    english_etymology:
      "From French prestige (16c.) 'deceit, imposture, illusion', from Latin praestigium 'delusion, juggler's trick', from praestringere 'to bind fast, blindfold, dazzle'. Shifted in 19c. French/English to 'dazzling influence, reputation'.",
    chinese_story:
      "克里斯托弗·诺兰拍过一部讲魔术师的电影叫《致命魔术（The Prestige）》，片名一语双关地还原了这个词的真正身世！拉丁语 praestigiae 指魔术师令人眼花缭乱的戏法与幻术（源自「蒙住双眼」）。17 世纪刚进入英语时，prestige 还是个彻头彻尾的贬义词，意思是「骗局、障眼法」。直到 19 世纪拿破仑时代的法语里，它才从「让人目眩神迷的魔力」漂移成了「令人敬畏的光环与威望」。",
    timeline: [
      { era: "古典拉丁语", form: "praestigium", sense: "障眼法；杂耍魔术" },
      { era: "1650s 英语", form: "prestige", sense: "幻觉；江湖骗术（贬义）" },
      { era: "19世纪 至今", form: "prestige", sense: "显赫的威望与声誉（褒义）", is_modern: true },
    ],
    cognates: [
      { word: "prestigious", meaning: "享有盛誉的；名望高的" },
      { word: "strict", meaning: "严格的（同源词根 stringere「拉紧」）" },
    ],
    collocations: [
      { phrase: "prestigious university", meaning: "享有盛誉的名校" },
      { phrase: "loss of prestige", meaning: "威信扫地" },
    ],
    source_type: "curated",
  },

  // ===== 人名与历史奇遇一脉 (+5) =====
  sandwich: {
    word: "sandwich",
    phonetic: "/ˈsænwɪtʃ/",
    meaning: "三明治；夹心结构",
    tags: ["人名变词", "英国贵族", "饮食史"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "三明治得名于一位赌瘾极大的英国伯爵：他不想离开牌桌，便叫仆人把烤牛肉夹进两片面包里。",
    morphemes: [
      { part: "Sand-", gloss: "古英语「沙地」（肯特郡海港地名）", origin: "古英语" },
      { part: "-wich", gloss: "古英语「港口、集镇」", origin: "古英语" },
    ],
    english_etymology:
      "Named after John Montagu, 4th Earl of Sandwich (1718–1792), a British statesman and avid gambler who popularized eating sliced beef between two pieces of toast so he could eat one-handed without leaving the gaming table.",
    chinese_story:
      "1762 年的伦敦贵族俱乐部里，第四代桑威奇伯爵约翰·孟塔古出了名地痴迷纸牌（一说也常在海军部通宵办公）。为了不断档又能腾出一只手摸牌、还不弄脏牌面，他吩咐仆人把咸牛肉片夹在两片烤面包之间端上来。周围牌友一看觉得太方便了，纷纷喊「给我来一份桑威奇同款（the same as Sandwich）」。从此这位伯爵的封地名就成了全世界最普及的快餐，还衍生出动词「把……夹在中间」。",
    timeline: [
      { era: "古英语", form: "Sandwic", sense: "英国肯特郡「沙地海港」" },
      { era: "1762 伦敦", form: "Earl of Sandwich", sense: "桑威奇伯爵单手吃牌桌夹肉面包" },
      { era: "现代", form: "sandwich", sense: "三明治；夹心夹在中间", is_modern: true },
    ],
    cognates: [
      { word: "boycott", meaning: "抵制（同为英国人名演变的日常词）" },
      { word: "maverick", meaning: "特立独行者（人名变词）" },
    ],
    collocations: [
      { phrase: "sandwiched between", meaning: "被夹在……中间" },
      { phrase: "club sandwich", meaning: "总汇三明治" },
    ],
    source_type: "curated",
  },

  silhouette: {
    word: "silhouette",
    phonetic: "/ˌsɪluˈet/",
    meaning: "剪影；暗影轮廓",
    tags: ["人名变词", "法国历史", "艺术"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "「剪影」的名字来自法国一位极度抠门的财政大臣——民众嘲讽廉价黑纸剪像跟他一样寒酸。",
    morphemes: [
      { part: "Silhouette", gloss: "法国财政大臣艾蒂安·德·西卢埃特", origin: "法语人名" },
    ],
    english_etymology:
      "Named after Étienne de Silhouette (1709–1767), French finance minister under Louis XV, notorious for his harsh austerity taxes in 1759; anything cheap or pared down—especially black paper profile portraits—was mocked as 'à la Silhouette'.",
    chinese_story:
      "1759 年法国国库空虚，路易十五任命艾蒂安·德·西卢埃特（Silhouette）出任财政大臣。他一上台就猛征奢侈税、大砍贵族津贴，仅八个月就被骂下台。巴黎市民记恨他的吝啬，把一切「寒酸省钱、偷工减料」的东西都讽刺为「西卢埃特式（à la Silhouette）」。当时买不起昂贵油画肖像的穷人，流行花几枚铜板请人用黑纸剪出侧脸轮廓像，这种廉价艺术便被戏称为 silhouette，没想到如今反而成了高雅的「剪影」。",
    timeline: [
      { era: "1759 巴黎", form: "Étienne de Silhouette", sense: "推行严苛紧缩的法国财政大臣" },
      { era: "18世纪 法语", form: "à la Silhouette", sense: "嘲讽「抠门廉价的」黑纸侧影剪像" },
      { era: "现代", form: "silhouette", sense: "逆光剪影；轮廓线条", is_modern: true },
    ],
    cognates: [
      { word: "sabotage", meaning: "蓄意破坏（同为法国社会史词源）" },
      { word: "chauvinism", meaning: "沙文主义（法国人名变词）" },
    ],
    collocations: [
      { phrase: "dark silhouette against the sky", meaning: "映在天幕上的黑色剪影" },
      { phrase: "slim silhouette", meaning: "修长剪裁轮廓" },
    ],
    source_type: "curated",
  },

  maverick: {
    word: "maverick",
    phonetic: "/ˈmævərɪk/",
    meaning: "特立独行者；不随大流的标新立异之人",
    tags: ["人名变词", "美国西部", "GRE高频"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "德州牧场主马弗里克懒得给自家牛打烙印，结果没烙印的「野牛」和他名字一起成了「特立独行者」。",
    morphemes: [
      { part: "Maverick", gloss: "19世纪德克萨斯牧场主塞缪尔·马弗里克", origin: "美国人名" },
    ],
    english_etymology:
      "From Samuel Augustus Maverick (1803–1870), a Texas lawyer and landowner who famously neglected to brand his cattle; unbranded stray calves became known as 'mavericks', later extended to independent-minded people.",
    chinese_story:
      "1845 年，德克萨斯律师塞缪尔·马弗里克拿了别人抵债的四百头牛，但他根本无心放牧，懒得像其他牧场主那样用烧红的铁印给小牛烫上家族标记。结果每当牛仔在草原上看见一头光溜溜、没打烙印乱跑的小牛，就会调侃说：「准又是马弗里克家的（a maverick）！」久而久之，maverick 从「没打烙印的自由小牛」引申为拒绝被贴标签、不随波逐流的「独行侠 / 特立独行者」。",
    timeline: [
      { era: "1845 德克萨斯", form: "Samuel Maverick", sense: "不给牛群打烙印的牧场主" },
      { era: "1867 美国西部", form: "maverick", sense: "未打烙印、自由游荡的小牛" },
      { era: "1886至今", form: "maverick", sense: "拒绝盲从的独立思考者；独行侠", is_modern: true },
    ],
    cognates: [
      { word: "boycott", meaning: "抵制（同为 19 世纪土地与人物词源）" },
      { word: "sandwich", meaning: "三明治（人名变词）" },
    ],
    collocations: [
      { phrase: "a political maverick", meaning: "政坛特立独行者" },
      { phrase: "maverick filmmaker", meaning: "风格独树一帜的导演" },
    ],
    source_type: "curated",
  },

  draconian: {
    word: "draconian",
    phonetic: "/drəˈkəʊniən/",
    meaning: "极其严苛的；酷烈无情的（法律或措施）",
    tags: ["人名变词", "古希腊法制", "外刊高频"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "公元前 621 年雅典立法官德拉古定下「偷一颗菜也要处死」的酷法，后人说他的法典是用血写的。",
    morphemes: [
      { part: "Draco", gloss: "古雅典首位成文法制定者德拉古", origin: "古希腊人名" },
      { part: "-ian", gloss: "形容词后缀「……式的」", origin: "英语后缀" },
    ],
    english_etymology:
      "From Draco (Greek Drakon), the 7th-century BCE Athenian lawgiver whose written code prescribed the death penalty for almost every offense, even trivial theft.",
    chinese_story:
      "公元前 621 年，雅典人请德拉古（Draco）把口头习惯法写成历史上第一部成文法典，本意是防止贵族随意判案。没想到德拉古的刑罚严酷到令人发指：无论是杀人还是顺手牵羊偷棵卷心菜，几乎统统判处死刑！有人问他为什么轻罪也杀头，他冷冷回答：「小罪该死，大罪我实在找不到比死更重的刑罚了。」后人感叹德拉古法典「不是用墨水，而是用鲜血写成的」，draconian 便成了「极度严苛」的代名词（注意：虽然 Draco 在希腊语里也指「巨蛇/龙」，但该词直接源自这位立法者本人）。",
    timeline: [
      { era: "公元前621年 雅典", form: "Drakon (Draco)", sense: "以严刑峻法著称的雅典立法官" },
      { era: "18世纪 英语", form: "Draconian", sense: "德拉古式的苛刻刑律" },
      { era: "现代外刊", form: "draconian", sense: "极其严苛的政策、法规或处罚", is_modern: true },
    ],
    cognates: [
      { word: "ostracize", meaning: "排挤放逐（同源古雅典政治制度）" },
      { word: "decimate", meaning: "重创（古典酷刑词源）" },
    ],
    collocations: [
      { phrase: "draconian measures", meaning: "极其严厉的措施" },
      { phrase: "draconian laws", meaning: "严刑峻法" },
    ],
    source_type: "curated",
  },

  utopia: {
    word: "utopia",
    phonetic: "/juːˈtəʊpiə/",
    meaning: "乌托邦；完美却不存在的理想国",
    tags: ["文学造词", "古希腊语", "双关文字游戏"],
    lineage_id: "eponym_history",
    lineage_label: "人名与历史奇遇一脉",
    hook: "托马斯·莫尔藏了一个绝妙的希腊语谐音梗：Utopia 既是「好地方」，也是「不存在的地方」。",
    morphemes: [
      { part: "ou- / eu-", gloss: "ou-「无、不存在」谐音 eu-「美好」", origin: "古希腊语" },
      { part: "topos", gloss: "地方、场所（同 topic 话题/地标）", origin: "古希腊语" },
    ],
    english_etymology:
      "Coined in 1516 by Sir Thomas More as the name of an imaginary ideal island society, from Greek ou 'not' + topos 'place' (literally 'nowhere'), intentionally punning on Greek eutopia 'good place'.",
    chinese_story:
      "1516 年，英国人文主义者托马斯·莫尔用拉丁文写了一本描绘完美岛国的小说，书名是他亲自拼造的希腊语新词 Utopia：ou（没有）+ topos（地方），直译就是「无何有之乡（nowhere）」。可莫尔在书前附了一首俏皮小诗，点破这个词在英语里与 eutopia（eu-「美好」+ topos「地方」，好地方）读音一模一样！这一语双关道尽了人类对理想世界的微妙心境——最美好的地方，或许正是不存在于地图上的地方。",
    timeline: [
      { era: "1516 伦敦", form: "Utopia", sense: "托马斯·莫尔笔下的虚构理想岛" },
      { era: "17世纪 英语", form: "utopian", sense: "理想主义的；空想的" },
      { era: "现代", form: "utopia / dystopia", sense: "乌托邦 / 反乌托邦", is_modern: true },
    ],
    cognates: [
      { word: "dystopia", meaning: "反乌托邦（dys- 糟糕 + topos 地方）" },
      { word: "topic", meaning: "话题（原指修辞学中「存放论点的地方」）" },
    ],
    collocations: [
      { phrase: "digital utopia", meaning: "数字乌托邦" },
      { phrase: "utopian vision", meaning: "理想国愿景" },
    ],
    source_type: "curated",
  },
};
