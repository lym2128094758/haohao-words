import type { EtymologyEntry } from "./etymology-curated";

export const WORLD_LINEAGE_PACK: Record<string, EtymologyEntry> = {
  // ===== 6. 中世纪江湖、酷刑与战争一脉 (10) =====
  travel: {
    word: "travel",
    phonetic: "/ˈtrævl/",
    meaning: "旅行；长途跋涉",
    tags: ["中世纪", "酷刑词源", "极致反差"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「旅行 travel」居然来自中世纪的「三叉刑具」——因为在古代出门远行真的像上刑一样折磨人！",
    morphemes: [
      { part: "tri-", gloss: "三（三根木桩）", origin: "晚期拉丁语" },
      { part: "palus", gloss: "木桩（构成 *trepalium 三桩刑架）", origin: "拉丁语" },
    ],
    english_etymology:
      "From Old French travail 'work, labor, suffering, painful effort', from Vulgar Latin *tripaliare 'to torture', from *tripalium (Late Latin trepalium), an instrument of torture made of three stakes (tri- 'three' + palus 'stake').",
    chinese_story:
      "在高铁和飞机诞生之前，旅行绝非惬意度假，而是泥泞山路、颠簸马车与劫匪横行的苦差事。词源追到晚期拉丁语 trepalium——由三根木桩（tri- + palus）绑成的审讯刑架。古法语从它派生出 travail（剧烈劳苦、分娩阵痛，今天法语里「工作」依然叫 travail）。14 世纪进入英语后，它裂变出两个双胞胎：travail 保留「艰辛劳苦」之意，而拼写微调后的 travel 则专指「长途远行」。下次坐红眼航班腿抽筋时，你就知道古人诚不我欺。",
    timeline: [
      { era: "6世纪 拉丁语", form: "trepalium", sense: "三根木桩绑成的刑具" },
      { era: "12世纪 古法语", form: "travail", sense: "折磨、剧烈劳作、辛劳" },
      { era: "14世纪 英语", form: "travel", sense: "艰苦跋涉 → 现代旅行", is_modern: true },
    ],
    cognates: [
      { word: "travail", meaning: "艰辛劳苦；阵痛（亲兄弟词）" },
      { word: "pole", meaning: "木桩；杆（同源拉丁语 palus）" },
    ],
    collocations: [
      { phrase: "travel light", meaning: "轻装出行" },
      { phrase: "time travel", meaning: "时空穿越" },
    ],
    source_type: "curated",
  },

  deadline: {
    word: "deadline",
    phonetic: "/ˈdedlaɪn/",
    meaning: "截止日期；最后期限",
    tags: ["美国内战", "历史暗面", "职场高频"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "打工人最怕的 deadline，最初真是一条「跨过去就被哨兵当场射杀」的战俘营死亡线！",
    morphemes: [
      { part: "dead", gloss: "死亡、丧命", origin: "古英语" },
      { part: "line", gloss: "界线、栏杆线", origin: "拉丁/古英语" },
    ],
    english_etymology:
      "Originating in 1864 during the American Civil War (notably at Andersonville prison camp) for a physical boundary line inside a prison perimeter; any prisoner who crossed it was shot dead on sight. Adopted by newspaper editors around 1920 for the absolute cutoff time for print copy.",
    chinese_story:
      "1864 年美国南北战争期间，南方邦联的安德森维尔战俘营里，围墙内侧约六米处钉着一圈低矮木栏，叫做 dead line——战俘只要探身越过这条线，哨兵无需警告即可开枪射杀。内战结束后，这个词沉寂了半个世纪，直到 1920 年代被美国报社编辑重新捡起来：印刷机开动前的截稿时刻就是记者们的 deadline，晚一分钟稿子就「死了」发不出去。从此「死亡红线」走进了每一间现代办公室。",
    timeline: [
      { era: "1864 美国内战", form: "dead line", sense: "战俘营内「越线即毙」的警戒栏" },
      { era: "1920 美国报业", form: "deadline", sense: "印刷机开印前的绝对截稿线" },
      { era: "现代职场", form: "deadline", sense: "一切任务的最后截止期限", is_modern: true },
    ],
    cognates: [
      { word: "quarantine", meaning: "隔离（同为残酷历史转日常词）" },
      { word: "freelance", meaning: "自由职业（战争转职场词）" },
    ],
    collocations: [
      { phrase: "meet a deadline", meaning: "按期完成任务" },
      { phrase: "tight deadline", meaning: "紧迫的截止期限" },
    ],
    source_type: "curated",
  },

  freelance: {
    word: "freelance",
    phonetic: "/ˈfriːlɑːns/",
    meaning: "自由职业者；自由撰稿人",
    tags: ["中世纪骑士", "文学普及", "职场高频"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「自由职业者 freelance」原意是中世纪「不效忠任何领主、谁给钱就替谁冲锋的自由长矛雇佣兵」。",
    morphemes: [
      { part: "free", gloss: "自由的、不受固定领主束缚的", origin: "古英语" },
      { part: "lance", gloss: "骑士长矛", origin: "古法语/拉丁语" },
    ],
    english_etymology:
      "Popularized by Sir Walter Scott in his 1819 medieval novel Ivanhoe ('free lances') to describe medieval mercenary knights whose lances were not sworn to any single lord and could be hired by whoever paid.",
    chinese_story:
      "中世纪欧洲的骑士大多宣誓终身效忠某位国王或公爵，但也有一批特立独行的武士：他们自备战马与长矛（lance），不属于任何领主，谁出价高就替谁上战场，人称「自由长矛（free lance）」。1819 年苏格兰大文豪司各特在畅销骑士小说《艾凡赫》里写火了这个词。到了 19 世纪末，人们开始用它比喻不归属某一家报社、凭笔杆子向各家投稿领稿费的作家，最终演变成今天所有独立接单的「自由职业者」。",
    timeline: [
      { era: "1819 历史小说《艾凡赫》", form: "free lance", sense: "不效忠固定领主的中世纪雇佣骑士" },
      { era: "1860s 英国政论", form: "free-lance", sense: "不隶属固定党派的独立议员与记者" },
      { era: "现代", form: "freelance", sense: "自由职业（者）；独立接单", is_modern: true },
    ],
    cognates: [
      { word: "chivalry", meaning: "骑士精神（中世纪同源江湖）" },
      { word: "deadline", meaning: "截止日期（战争词汇职场化）" },
    ],
    collocations: [
      { phrase: "freelance designer", meaning: "自由职业设计师" },
      { phrase: "go freelance", meaning: "辞职做自由职业" },
    ],
    source_type: "curated",
  },

  curfew: {
    word: "curfew",
    phonetic: "/ˈkɜːfjuː/",
    meaning: "宵禁；门禁时间",
    tags: ["中世纪", "诺曼法语", "防火规定"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「宵禁 curfew」最初和治安无关，在法语里是「盖住火堆」——中世纪怕木房子失火的熄灯铃！",
    morphemes: [
      { part: "couvre-", gloss: "覆盖、盖灭（同英语 cover）", origin: "古法语" },
      { part: "feu", gloss: "火、炉火（源自拉丁语 focus 灶台）", origin: "古法语" },
    ],
    english_etymology:
      "From Anglo-French coeverfu, Old French cuevrefeu, literally 'cover-fire' (couvrir 'to cover' + feu 'fire'), referring to the evening bell rung in medieval towns signaling residents to bank their hearths for the night to prevent fires.",
    chinese_story:
      "中世纪欧洲城镇到处是茅草顶和木结构房屋，夜里炉火一旦窜出火星，整条街都会化为灰烬。因此每天黄昏八九点，教堂会敲响钟声，提醒家家户户用金属罩把灶火盖灭，这个指令在诺曼法语里叫 couvre-feu（cover + fire，盖火）！征服者威廉入主英格兰后大力推行敲钟盖火令，顺便也防止盎格鲁-撒克逊人夜里秘密聚会造反。久而久之，听音变形成 curfew，从「熄火钟声」变成了今天的「宵禁 / 宿舍门禁」。",
    timeline: [
      { era: "11世纪 诺曼法语", form: "couvre-feu", sense: "「盖住炉火」的晚间防火铃" },
      { era: "14世纪 中古英语", form: "curfew", sense: "晚间熄火息灯的固定时刻" },
      { era: "现代", form: "curfew", sense: "城市宵禁；青少年或宿舍门禁", is_modern: true },
    ],
    cognates: [
      { word: "cover", meaning: "遮盖（同源法语 couvrir）" },
      { word: "focus", meaning: "焦点（拉丁语原意「火塘、灶台」，衍生法语 feu）" },
    ],
    collocations: [
      { phrase: "impose a curfew", meaning: "实施宵禁" },
      { phrase: "break curfew", meaning: "违反门禁规定" },
    ],
    source_type: "curated",
  },

  ostracize: {
    word: "ostracize",
    phonetic: "/ˈɒstrəsaɪz/",
    meaning: "排挤；孤立；逐出群体",
    tags: ["古希腊", "陶片放逐", "政治史"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「排挤 ostracize」来自古雅典的「陶片放逐法」——公民拿碎陶片当选票，把危险政客赶出城十年。",
    morphemes: [
      { part: "ostrakon", gloss: "碎陶片、贝壳（同 oyster 牡蛎！）", origin: "古希腊语" },
      { part: "-ize", gloss: "动词后缀「施以……行为」", origin: "希腊/英语" },
    ],
    english_etymology:
      "From Greek ostrakizein 'to banish by voting with potsherds', from ostrakon 'tile, potsherd, shell' (cognate with oyster). In classical Athens, citizens scratched a politician's name on broken pottery to exile him for ten years.",
    chinese_story:
      "公元前 5 世纪的雅典民主城邦生怕出现独裁僭主，于是发明了「陶片放逐法（ostrakismos）」：每年公民大会上，大家不用昂贵的莎草纸，而是随手捡起破瓦罐的碎陶片（ostrakon，原意是硬壳/贝壳，和「牡蛎 oyster」同源），用尖石刻上「我觉得最危险的人」的名字投进陶罐。只要某人得票超过法定门槛，就得立刻离开雅典流放十年（但保留财产和公民权）。今天在英语里，ostracize 用来形容被圈子集体冷暴力排挤、孤立。",
    timeline: [
      { era: "公元前5世纪 雅典", form: "ostrakon → ostrakizein", sense: "碎陶片 → 陶片投票流放十年" },
      { era: "17世纪 英语", form: "ostracize", sense: "以公共投票放逐政治人物" },
      { era: "现代", form: "ostracize", sense: "社会性排斥、孤立与封杀", is_modern: true },
    ],
    cognates: [
      { word: "oyster", meaning: "牡蛎；生蚝（同源希腊语「硬壳」ostreon）" },
      { word: "draconian", meaning: "严苛的（同源雅典政治史）" },
    ],
    collocations: [
      { phrase: "socially ostracized", meaning: "遭到社会排挤孤立" },
      { phrase: "ostracize from the group", meaning: "将……逐出群体" },
    ],
    source_type: "curated",
  },

  scapegoat: {
    word: "scapegoat",
    phonetic: "/ˈskeɪpɡəʊt/",
    meaning: "替罪羊；背黑锅的人",
    tags: ["圣经典故", "翻译造词", "生活高频"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「替罪羊」不是汉语原创，而是 1530 年英国神学家翻译《圣经》时把「逃走的山羊」拼成了 scapegoat。",
    morphemes: [
      { part: "scape", gloss: "escape 的缩略「逃离、被放逐」", origin: "古法语/英语" },
      { part: "goat", gloss: "山羊", origin: "古英语" },
    ],
    english_etymology:
      "Coined in 1530 by William Tyndale in his English Bible translation of Leviticus 16, combining scape (short for escape) + goat to render the Hebrew ritual goat symbolically burdened with the people's sins and sent away alive into the wilderness.",
    chinese_story:
      "《旧约·利未记》记载了古代以色列赎罪日的仪式：大祭司挑选两只公山羊，一只献祭，另一只则由祭司按手在羊头上，把全族一年的罪孽象征性地转嫁给它，再把它远远赶进荒野自生自灭。1530 年，威廉·廷代尔将《圣经》首次译成现代英语时，把这只「带罪逃入旷野的羊」灵机一动译作 scapegoat（escape 逃离 + goat 山羊）。中文里的「替罪羊」正是直接从这个词意译过来的！",
    timeline: [
      { era: "古代近东", form: "赎罪日放逐山羊仪式", sense: "承载全族罪孽被驱入旷野的山羊" },
      { era: "1530 廷代尔圣经", form: "scapegoat", sense: "escape + goat 创造英语新词" },
      { era: "19世纪至今", form: "scapegoat", sense: "替人顶罪背锅的「替罪羊」", is_modern: true },
    ],
    cognates: [
      { word: "escape", meaning: "逃脱（原意 ex- 脱掉 + cappa 斗篷「金蝉脱壳」！）" },
      { word: "boycott", meaning: "集体抵制" },
    ],
    collocations: [
      { phrase: "make someone a scapegoat", meaning: "把某人当替罪羊" },
      { phrase: "find a scapegoat", meaning: "找背锅侠" },
    ],
    source_type: "curated",
  },

  blackmail: {
    word: "blackmail",
    phonetic: "/ˈblækmeɪl/",
    meaning: "敲诈；勒索；胁迫",
    tags: ["苏格兰史", "假朋友", "词义惊喜"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「勒索 blackmail」跟电子邮件 mail 半毛钱关系都没有——古苏格兰语的 mail 原意是「租金」！",
    morphemes: [
      { part: "black", gloss: "黑色的（指非法的、或非白银支付的）", origin: "古英语" },
      { part: "mail", gloss: "苏格兰语「地租、贡赋」（源自古诺尔斯语 mál 契约）", origin: "苏格兰/古诺尔斯语" },
    ],
    english_etymology:
      "From Scottish blackmail (16c.), from black 'evil, illicit' (or paid in grain/cattle rather than 'white' silver coin) + Scottish mail 'rent, tribute', from Old Norse mál 'speech, agreement'. Unrelated to postal mail.",
    chinese_story:
      "许多人背 blackmail 时总以为是「寄匿名黑信勒索」，其实大错特错！16 世纪英格兰与苏格兰交界处匪患横行，当地农民被迫向山贼头目交「保护费」，才能保住牛羊不被抢走。在古苏格兰语里，正常用白银交的合法地租叫 white mail（白租，mail 来自维京人的古诺尔斯语「契约/租金」，与邮政 mail 毫无血缘），而交给强盗的非法保护费就叫 black mail（黑租）。后来它才引申为握着把柄要挟钱财的「敲诈勒索」。",
    timeline: [
      { era: "16世纪 苏格兰边境", form: "black mail", sense: "交予边境劫匪的「黑租/保护费」" },
      { era: "19世纪 英语", form: "blackmail", sense: "以揭发隐私要挟钱财的敲诈行为" },
      { era: "现代", form: "blackmail / emotional blackmail", sense: "勒索；情感绑架", is_modern: true },
    ],
    cognates: [
      { word: "sabotage", meaning: "蓄意破坏" },
      { word: "slogan", meaning: "口号（同源苏格兰历史词）" },
    ],
    collocations: [
      { phrase: "emotional blackmail", meaning: "情感勒索/情绪绑架" },
      { phrase: "blackmail attempt", meaning: "敲诈企图" },
    ],
    source_type: "curated",
  },

  hazard: {
    word: "hazard",
    phonetic: "/ˈhæzəd/",
    meaning: "危险；隐患；冒险一试",
    tags: ["阿拉伯语", "中世纪赌博", "十字军"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「危险 hazard」和「胡乱 haphazard」源自中世纪十字军士兵痴迷的一种阿拉伯骰子赌博！",
    morphemes: [
      { part: "az-zahr", gloss: "阿拉伯语「骰子」（一说源自叙利亚古堡 Hasart）", origin: "阿拉伯语" },
    ],
    english_etymology:
      "From Old French hasard 'game of chance played with dice', probably from Arabic az-zahr 'the die' (or linked by medieval chroniclers to the castle of Hasart in Syria where Crusaders played it). Extended from dice chance to 'risk, danger'.",
    chinese_story:
      "中世纪十字军东征时，驻守中东的欧洲骑士在军营里学会了当地一种刺激的双骰子赌博游戏，阿拉伯语里「骰子」叫 az-zahr。士兵们把游戏带回法英两国，拼成了 hasard / hazard。既然掷骰子全凭天命、输赢难料，hazard 就渐渐从赌博本身演变成「碰运气、冒大险」，最后定格为「安全隐患、危险」。顺手记住它的衍生词 haphazard：hap（运气，同 happen/happy）+ hazard（掷骰子）=「毫无章法、胡乱碰运气的」。",
    timeline: [
      { era: "中世纪 阿拉伯语", form: "az-zahr", sense: "骰子；掷骰子赌博" },
      { era: "1300 古法语/英语", form: "hasard → hazard", sense: "骰子赌局；孤注一掷的冒险" },
      { era: "现代", form: "hazard", sense: "危险源；安全隐患", is_modern: true },
    ],
    cognates: [
      { word: "haphazard", meaning: "杂乱无章的；碰运气的" },
      { word: "hazardous", meaning: "危险的；有害的" },
    ],
    collocations: [
      { phrase: "health hazard", meaning: "健康隐患" },
      { phrase: "hazard a guess", meaning: "大胆猜一下（保留掷骰古义）" },
    ],
    source_type: "curated",
  },

  chivalry: {
    word: "chivalry",
    phonetic: "/ˈʃɪvəlri/",
    meaning: "骑士精神；侠义风度；对弱者的礼节",
    tags: ["中世纪", "古法语", "马背文化"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「骑士精神 chivalry」和「骑兵 cavalry」其实是同一个词的两次借用，源头都是拉丁语里的「马」！",
    morphemes: [
      { part: "cheval", gloss: "马（源自俗拉丁语 caballus「役马」）", origin: "古法语" },
      { part: "-ry", gloss: "集合名词与精神特质后缀", origin: "古法语" },
    ],
    english_etymology:
      "From Old French chevalerie 'knighthood, horsemanship, body of mounted knights', from chevalier 'knight, horseman', from Late Latin caballarius, from caballus 'horse'. Doublet of cavalry.",
    chinese_story:
      "中世纪欧洲能买得起战马和盔甲的人凤毛麟角，所以「骑在马上的人（chevalier）」天然就是贵族骑士阶层。古法语 cheval（马）派生出 chevalerie，最初仅仅指「一队骑兵」；后来浪漫骑士文学把贵族理想化的勇敢、荣誉、忠义与扶助弱者注入其中，英语借来就成了 chivalry（骑士精神）。有趣的是，16 世纪英语又从意大利语 cavalleria 再次借了同一颗拉丁词根，于是就有了「骑兵 cavalry」——chivalry 和 cavalry 是货真价实的双胞胎词！",
    timeline: [
      { era: "俗拉丁语", form: "caballus → caballarius", sense: "马 → 骑马武士" },
      { era: "13世纪 古法语", form: "chevalerie", sense: "骑兵队；骑士阶层与荣誉准则" },
      { era: "现代", form: "chivalry", sense: "骑士风度；绅士般的侠义礼让", is_modern: true },
    ],
    cognates: [
      { word: "cavalry", meaning: "骑兵部队（意大利语途径的同源双胞胎）" },
      { word: "cavalier", meaning: "骑士；漫不经心的" },
    ],
    collocations: [
      { phrase: "age of chivalry", meaning: "骑士时代" },
      { phrase: "chivalry is not dead", meaning: "骑士精神并未消亡" },
    ],
    source_type: "curated",
  },

  clue: {
    word: "clue",
    phonetic: "/kluː/",
    meaning: "线索；提示；头绪",
    tags: ["希腊神话", "古英语", "画面感"],
    lineage_id: "medieval_war",
    lineage_label: "中世纪江湖、酷刑与战争一脉",
    hook: "「线索 clue」原本写作 clew，意思是一颗「毛线团」——专门用来帮英雄走出克里特迷宫！",
    morphemes: [
      { part: "clew (clīewen)", gloss: "一团缠绕的毛线/线球", origin: "古英语" },
    ],
    english_etymology:
      "Variant spelling of clew 'a ball of thread or yarn', from Old English clīewen. The figurative sense 'something that guides through a puzzle or mystery' comes directly from the myth of Theseus using Ariadne's ball of thread to escape the Cretan Labyrinth.",
    chinese_story:
      "中文里我们说「抽丝剥茧」「蛛丝马迹」，英语里的「线索 clue」背后居然藏着一模一样的意象！古英语里 clew 就是一颗普普通通的「线团」。在希腊神话中，雅典王子忒修斯孤身闯进克里特迷宫杀牛头怪，临行前公主阿里阿德涅悄悄塞给他一颗线团（a clew of thread），让他一路放线、杀完怪再顺着线摸出迷宫。16 世纪英国人开始用这颗「指引迷津的线团」比喻破案和解谜的关键，拼写简化成了今天的 clue！",
    timeline: [
      { era: "古英语", form: "clīewen → clew", sense: "一颗毛线球、纺线团" },
      { era: "1590s 英语", form: "clew", sense: "走出迷宫的「阿里阿德涅线团」→ 解谜引线" },
      { era: "现代", form: "clue", sense: "侦探线索；解题提示", is_modern: true },
    ],
    cognates: [
      { word: "labyrinth", meaning: "克里特迷宫（clue 的神话现场）" },
      { word: "clueless", meaning: "一窍不通的；毫无头绪的" },
    ],
    collocations: [
      { phrase: "not have a clue", meaning: "毫无头绪；一无所知" },
      { phrase: "crucial clue", meaning: "关键线索" },
    ],
    source_type: "curated",
  },

  // ===== 7. 北欧维京、凯尔特与大航海一脉 (10) =====
  window: {
    word: "window",
    phonetic: "/ˈwɪndəʊ/",
    meaning: "窗户；时间窗口",
    tags: ["古诺尔斯语", "维京诗意", "日常高频"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "维京人把窗户诗意地称为「风之眼（wind-eye）」——没有玻璃的年代，墙洞就是风看进屋里的眼睛。",
    morphemes: [
      { part: "vindr", gloss: "风（同英语 wind）", origin: "古诺尔斯语" },
      { part: "auga", gloss: "眼睛（同英语 eye）", origin: "古诺尔斯语" },
    ],
    english_etymology:
      "From Old Norse vindauga, literally 'wind-eye', from vindr 'wind' + auga 'eye'. Borrowed into Middle English around 1200, replacing Old English ēagþȳrel ('eye-hole').",
    chinese_story:
      "在普通人家买不起玻璃的中世纪北欧，木屋墙上凿开的通风小孔既挡不住寒风，又是透进微光的地方。维京人极富诗意地把它叫做 vindauga——vindr（风）+ auga（眼睛），字面意思就是「风的眼睛」！维京人定居英格兰北部后，这个浪漫的词融入了中古英语，竟彻底取代了古英语原本直白的「眼洞（ēagþȳrel）」，演变成今天每天打开电脑都会看到的 Window。",
    timeline: [
      { era: "维京时代 古诺尔斯语", form: "vindauga", sense: "「风之眼」（木屋通风透光孔）" },
      { era: "1200 中古英语", form: "windoge → windowe", sense: "屋墙上的窗洞" },
      { era: "现代", form: "window", sense: "玻璃窗；电脑视窗；机会窗口", is_modern: true },
    ],
    cognates: [
      { word: "wind", meaning: "风（日耳曼同源）" },
      { word: "eye", meaning: "眼睛（同源印欧词根 *okw-）" },
    ],
    collocations: [
      { phrase: "window of opportunity", meaning: "稍纵即逝的机会窗口" },
      { phrase: "window shopping", meaning: "只逛不买；逛橱窗" },
    ],
    source_type: "curated",
  },

  husband: {
    word: "husband",
    phonetic: "/ˈhʌzbənd/",
    meaning: "丈夫；节俭管理（动词）",
    tags: ["古诺尔斯语", "维京生活", "词义漂移"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "「丈夫 husband」最早跟结婚无关，在维京语里意思是「有房住的庄园管家（house-dweller）」。",
    morphemes: [
      { part: "hús", gloss: "房屋（同英语 house）", origin: "古诺尔斯语" },
      { part: "bóndi", gloss: "居住者、耕种自留地的自由民（来自 búa 居住）", origin: "古诺尔斯语" },
    ],
    english_etymology:
      "From Late Old English hūsbonda 'master of a house', from Old Norse húsbóndi, from hús 'house' + bóndi 'householder, dweller, freeholder' (present participle of búa 'to dwell'). Only later narrowed to 'married man'.",
    chinese_story:
      "别被拼写里的 band 骗了，husband 不是把人「绑在屋里」，而是来自古诺尔斯语 húsbóndi：hús（房子）+ bóndi（安居耕作的主人）。最初它指一家之主、精打细算打理农场与家业的男人，无论婚否；直到 13 世纪才渐渐专指「已婚丈夫」。有意思的是，它的动词含义和派生词 husbandry（农牧管理、节俭持家）至今还忠实保留着当年「精明管家」的老本行！",
    timeline: [
      { era: "维京时代 古诺尔斯语", form: "húsbóndi", sense: "拥有房屋土地的自由民、一家之主" },
      { era: "13世纪 中古英语", form: "husbond", sense: "已婚女性的配偶（取代古英语 wer）" },
      { era: "现代", form: "husband / husbandry", sense: "丈夫；动词「节俭使用」；农牧业", is_modern: true },
    ],
    cognates: [
      { word: "house", meaning: "房子（同源 hús）" },
      { word: "neighbor", meaning: "邻居（nēah 近 + gebūr 居住者，同源 *bū- 居住！）" },
    ],
    collocations: [
      { phrase: "animal husbandry", meaning: "畜牧业（保留「持家管理」古义）" },
      { phrase: "husband one's resources", meaning: "精打细算地节省资源" },
    ],
    source_type: "curated",
  },

  thursday: {
    word: "Thursday",
    phonetic: "/ˈθɜːzdeɪ/",
    meaning: "星期四",
    tags: ["北欧神话", "维京文化", "历法"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "英语的星期四就是「雷神托尔之日（Thor's day）」——整个星期表其实是一座北欧诸神殿！",
    morphemes: [
      { part: "Thor (Þórr)", gloss: "北欧雷神托尔（原意即「雷鸣 thunder」）", origin: "古诺尔斯语" },
      { part: "day", gloss: "日子", origin: "古英语" },
    ],
    english_etymology:
      "From Old English Þunresdæg 'day of Thunor (thunder god)', reinforced by Old Norse Þórsdagr 'Thor's day', a Germanic translation of Latin Jovis dies 'day of Jupiter' (the Roman sky and thunder god).",
    chinese_story:
      "古罗马人用七大天体与神祇命名一周七天，星期四是雷电主神朱庇特之日（拉丁语 Jovis dies，今天法语依然叫 jeudi）。当这套历法传到北欧与盎格鲁-撒克逊世界，日耳曼人毫不客气地把罗马神换成了自家本土神明：星期二献给战神提尔（Tiw → Tuesday），星期三献给众神之父奥丁（Woden → Wednesday），星期四献给挥舞雷神之锤的托尔（Thor → Thursday），星期五献给爱神弗丽嘉（Frigg → Friday）！",
    timeline: [
      { era: "古罗马", form: "Jovis dies", sense: "雷电主神朱庇特之日" },
      { era: "维京时代", form: "Þórsdagr", sense: "雷神托尔之日（意译罗马历法）" },
      { era: "现代英语", form: "Thursday", sense: "星期四", is_modern: true },
    ],
    cognates: [
      { word: "thunder", meaning: "雷声（与雷神 Thor / Thunor 完全同源！）" },
      { word: "Wednesday", meaning: "星期三（奥丁 Woden 之日）" },
    ],
    collocations: [
      { phrase: "Throwback Thursday", meaning: "怀旧星期四（社交网络标签）" },
      { phrase: "next Thursday", meaning: "下周四" },
    ],
    source_type: "curated",
  },

  sky: {
    word: "sky",
    phonetic: "/skaɪ/",
    meaning: "天空；苍穹",
    tags: ["古诺尔斯语", "维京借词", "词义漂移"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "「天空 sky」原本指的是「云朵」——维京人抬头总见阴云密布，把「云」说成了整片「天」。",
    morphemes: [
      { part: "ský", gloss: "云、云层（来自印欧词根 *(s)keu-「遮盖」）", origin: "古诺尔斯语" },
    ],
    english_etymology:
      "From Old Norse ský 'cloud', from Proto-Indo-European *(s)keu- 'to cover, conceal'. Borrowed into English around 1200 meaning 'cloud', then shifted by 1300 to 'the upper atmosphere, the heavens', displacing Old English heofon to religious 'heaven'.",
    chinese_story:
      "一千年前的英格兰，人们说「天空」用的是 heaven（古英语 heofon），而「云」原本叫 weolcan。维京人跨海而来后，带来了古诺尔斯语里的「云」——ský（至今丹麦语、挪威语里 sky 依然是「云」的意思！）。英国人一边借用了 sky，一边顺手把它的意思从「头顶的云层」扩大到整片「蔚蓝天空」，于是原本的 heaven 顺理成章退居神圣领域，专指「天堂」。",
    timeline: [
      { era: "维京时代 古诺尔斯语", form: "ský", sense: "云朵；遮蔽苍穹的云层" },
      { era: "1200 中古英语", form: "skie", sense: "云（复数 skies 常见于古诗）" },
      { era: "14世纪至今", form: "sky", sense: "天空（与「天堂 heaven」分工）", is_modern: true },
    ],
    cognates: [
      { word: "obscure", meaning: "晦暗模糊的（同源印欧词根 *skeu-「遮盖」）" },
      { word: "window", meaning: "窗户（同批维京人带入的核心日常词）" },
    ],
    collocations: [
      { phrase: "out of a clear blue sky", meaning: "晴天霹雳；突如其来" },
      { phrase: "the sky is the limit", meaning: "潜力无限；没有上限" },
    ],
    source_type: "curated",
  },

  berserk: {
    word: "berserk",
    phonetic: "/bəˈzɜːk/",
    meaning: "狂暴失控的；发狂的",
    tags: ["维京狂战士", "古诺尔斯语", "游戏高频"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "游戏里的「狂战士 berserker」，在维京语里直译是「身披熊皮衫（bear-shirt）冲锋的勇士」。",
    morphemes: [
      { part: "ber-", gloss: "熊（古诺尔斯语 björn 的词干，一说「赤裸 bare」）", origin: "古诺尔斯语" },
      { part: "serkr", gloss: "长衫、外衣", origin: "古诺尔斯语" },
    ],
    english_etymology:
      "From Old Norse berserkr, a Norse warrior who fought with frenzied fury in battle, from ber- 'bear' (or less likely 'bare') + serkr 'shirt, coat'—literally 'bear-shirt', referring to bearskin pelts worn in combat.",
    chinese_story:
      "北欧萨迦史诗里记载了一支令敌人闻风丧胆的维京精锐：他们披着厚重熊皮（ber- 熊 + serkr 衫），上阵前敲击盾牌、咬噬盾沿，进入近乎忘痛的狂热状态，连刀剑烈火都不惧。19 世纪司各特爵士把 berserk 引入英语后，它不仅成了无数奇幻游戏里「狂战士（Berserker）」的职业名，也成了日常口语里的 go berserk（彻底发飙、失控发狂）。",
    timeline: [
      { era: "维京萨迦", form: "berserkr", sense: "身披熊皮、战意狂暴的北欧勇士" },
      { era: "1822 英语", form: "berserker / berserk", sense: "狂战士；形容词「狂暴失控的」" },
      { era: "现代", form: "go berserk", sense: "彻底发狂、暴走", is_modern: true },
    ],
    cognates: [
      { word: "bear", meaning: "熊（同源日耳曼词根）" },
      { word: "shirt", meaning: "衬衫（与 serkr 同源服装词）" },
    ],
    collocations: [
      { phrase: "go berserk", meaning: "发狂暴走；彻底失控" },
      { phrase: "berserk fury", meaning: "狂暴怒火" },
    ],
    source_type: "curated",
  },

  slogan: {
    word: "slogan",
    phonetic: "/ˈsləʊɡən/",
    meaning: "口号；广告标语",
    tags: ["凯尔特语", "苏格兰高地", "广告营销"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "广告界挂在嘴边的「标语 slogan」，原本是苏格兰高地氏族冲锋陷阵时的「部落战吼」！",
    morphemes: [
      { part: "sluagh", gloss: "军队、氏族大军", origin: "苏格兰盖尔语" },
      { part: "ghairm", gloss: "呐喊、呼啸（合称 sluagh-ghairm）", origin: "苏格兰盖尔语" },
    ],
    english_etymology:
      "From Scottish Gaelic sluagh-ghairm 'army-cry, war cry of a Highland clan', from sluagh 'army, host, multitude' + gairm 'a cry, shout'. Entered English in 1513 as slogorne, later spelling slogan, and shifted to political/advertising catchphrases by 1704.",
    chinese_story:
      "中世纪苏格兰高地山谷间，每当外敌来犯或部落火拼，氏族勇士都会在吹响风笛的同时齐声高喊家族专属的集结战吼，在苏格兰盖尔语里叫做 sluagh-ghairm（大军之吼）。英格兰人听不懂凯尔特语，把这声震山谷的呐喊模糊音译成了 slogorne → slogan。几个世纪后，战场从高地搬进了议会竞选和商业广告——今天的品牌 slogan，本质上依然是帮产品在消费者脑海里打响冲锋的「现代战吼」！",
    timeline: [
      { era: "中世纪 苏格兰高地", form: "sluagh-ghairm", sense: "高地氏族冲锋集结的「战吼」" },
      { era: "1513 苏格兰英语", form: "slogorne → slogan", sense: "部队口令、家族呐喊" },
      { era: "18世纪至今", form: "slogan", sense: "政治口号；品牌广告语", is_modern: true },
    ],
    cognates: [
      { word: "whiskey", meaning: "威士忌（同源凯尔特/盖尔语馈赠）" },
      { word: "blackmail", meaning: "勒索（同源苏格兰历史）" },
    ],
    collocations: [
      { phrase: "catchy slogan", meaning: "朗朗上口的广告语" },
      { phrase: "campaign slogan", meaning: "竞选/活动口号" },
    ],
    source_type: "curated",
  },

  whiskey: {
    word: "whiskey",
    phonetic: "/ˈwɪski/",
    meaning: "威士忌酒",
    tags: ["凯尔特语", "饮食史", "音译缩略"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "「威士忌」在爱尔兰和苏格兰盖尔语里原名叫「生命之水」，结果英语人只听懂了前半截「水」！",
    morphemes: [
      { part: "uisge", gloss: "水（古凯尔特语，同水词根）", origin: "盖尔语" },
      { part: "beatha", gloss: "生命（合称 uisge beatha「生命之水」，后被省去）", origin: "盖尔语" },
    ],
    english_etymology:
      "Shortened from earlier usquebaugh (1580s), from Irish uisce beatha / Scottish Gaelic uisge beatha 'water of life' (translating Medieval Latin aqua vitae, applied to distilled spirits). English clipped it down to the 'water' element alone.",
    chinese_story:
      "中世纪欧洲修道院掌握蒸馏术时，把刚蒸馏出来的烈酒奉若神药，用拉丁语恭敬地称为 aqua vitae（生命之水，法语白兰地至今还叫 eau-de-vie）。传到爱尔兰和苏格兰，当地人用盖尔语直译为 uisge beatha（生命之水）。英格兰人觉得这个词太拗口，一路念歪成了 usquebaugh → whiskie → whiskey——把代表「生命」的后半截彻底吞掉，只剩下一个「水」字。你花几百块买的一杯单一麦芽威士忌，字面上其实就叫「水」。",
    timeline: [
      { era: "中世纪 拉丁语", form: "aqua vitae", sense: "蒸馏烈酒「生命之水」" },
      { era: "16世纪 盖尔语", form: "uisge beatha", sense: "爱尔兰/苏格兰盖尔语直译" },
      { era: "18世纪至今", form: "whisky / whiskey", sense: "截断定型为「威士忌」", is_modern: true },
    ],
    cognates: [
      { word: "slogan", meaning: "口号（同源盖尔语）" },
      { word: "alcohol", meaning: "酒精（另一条蒸馏酒词源线）" },
    ],
    collocations: [
      { phrase: "single malt whisky", meaning: "单一麦芽威士忌" },
      { phrase: "whiskey on the rocks", meaning: "加冰威士忌" },
    ],
    source_type: "curated",
  },

  hurricane: {
    word: "hurricane",
    phonetic: "/ˈhʌrɪkən/",
    meaning: "飓风；十二级狂风",
    tags: ["大航海", "美洲原住民", "气象"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "「飓风 hurricane」是大航海时代水手从加勒比原住民口中听来的风暴之神「胡拉坎（Hurakán）」。",
    morphemes: [
      { part: "hurakán", gloss: "加勒比泰诺语「风暴之神 / 狂暴风神」", origin: "加勒比泰诺语" },
    ],
    english_etymology:
      "From Spanish huracán, borrowed in the late 15th century from Taíno (Arawakan language of the Caribbean) hurakán 'god of the storm', echoing Maya Hurakan, the one-legged god of wind and tempest.",
    chinese_story:
      "哥伦布船队驶入加勒比海之前，欧洲人根本没见过热带海洋上能掀翻巨舰的超级旋转气旋。当西班牙水手惊恐地撞上遮天蔽日的海面巨风，当地泰诺原住民告诉他们，这是狂暴的风暴神「胡拉坎（Hurakán）」发怒了（玛雅创世神话里也有一位独腿风暴之神叫 Hurakan）。西班牙语把它记作 huracán，16 世纪中叶传入英语后演变成 hurricane。顺便对照一下太平洋的「台风 typhoon」——融合了希腊风暴巨人 Typhon 和汉语「大风」的双重身世！",
    timeline: [
      { era: "前哥伦布时期", form: "Hurakán", sense: "加勒比泰诺人敬畏的风暴之神" },
      { era: "1495 西班牙语", form: "huracán", sense: "大航海日志里记录的加勒比狂风" },
      { era: "16世纪 英语", form: "hurricane", sense: "大西洋与加勒比海飓风", is_modern: true },
    ],
    cognates: [
      { word: "buccaneer", meaning: "海盗（同源自大航海加勒比海）" },
      { word: "typhoon", meaning: "台风（东西方交汇风暴词）" },
    ],
    collocations: [
      { phrase: "eye of the hurricane", meaning: "飓风眼；风暴中心" },
      { phrase: "hurricane warning", meaning: "飓风预警" },
    ],
    source_type: "curated",
  },

  buccaneer: {
    word: "buccaneer",
    phonetic: "/ˌbʌkəˈnɪə(r)/",
    meaning: "海盗；大胆投机冒险家",
    tags: ["大航海", "加勒比海", "烤肉变海盗"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "加勒比海盗 buccaneer 最初根本不是抢船的，而是一群在荒岛上用木架做「烟熏烤肉」的猎人！",
    morphemes: [
      { part: "boucan", gloss: "原住民烟熏烤肉木架（源自南美图皮语 mukém）", origin: "法语/图皮语" },
      { part: "-eer", gloss: "表示「从事某行当之人」的后缀", origin: "法语/英语" },
    ],
    english_etymology:
      "From French boucanier 'one who cures meat on a boucan', from boucan 'wooden frame for smoking meat', from Tupi (indigenous Brazilian) mukém. When Spanish forces drove these Caribbean hunters off Hispaniola in the 17c., they turned to raiding Spanish treasure ships.",
    chinese_story:
      "17 世纪初，一群逃离欧洲的法英流浪汉定居在海地荒岛上，靠猎杀野牛和野猪维生。他们向南美原住民学了一招保存肉类的绝技：搭起一种叫 boucan 的木架慢火烟熏肉干，卖给路过的帆船，人称 boucanier（熏肉人）。后来西班牙殖民军为了断绝他们生意，把岛上的野牛全杀光并驱逐他们——失去生计的「烤肉师傅」一怒之下抄起火枪抢劫西班牙运金船，从此 buccaneer 成了加勒比海盗的酷炫代名词！",
    timeline: [
      { era: "16世纪 南美图皮语", form: "mukém → boucan", sense: "原住民烟熏烤肉的木格架" },
      { era: "1630s 加勒比海", form: "boucanier", sense: "海地荒岛上卖熏肉干的猎人" },
      { era: "1680s 英语", form: "buccaneer", sense: "加勒比海盗；商界冒险悍将", is_modern: true },
    ],
    cognates: [
      { word: "barbecue", meaning: "烧烤（同样源自加勒比原住民烤肉架 barbacoa！）" },
      { word: "hurricane", meaning: "飓风（同源加勒比大航海）" },
    ],
    collocations: [
      { phrase: "buccaneering spirit", meaning: "敢闯敢抢的冒险精神" },
      { phrase: "Caribbean buccaneer", meaning: "加勒比海盗" },
    ],
    source_type: "curated",
  },

  tycoon: {
    word: "tycoon",
    phonetic: "/taɪˈkuːn/",
    meaning: "商业大亨；巨头；大腕",
    tags: ["日语借词", "古汉语渊源", "商业高频"],
    lineage_id: "nordic_sea",
    lineage_label: "北欧维京、凯尔特与大航海一脉",
    hook: "英语里形容科技与地产大亨的 tycoon，绕了一圈竟然源自汉字「大君」！",
    morphemes: [
      { part: "tai (大)", gloss: "宏大、伟大", origin: "日语/汉语" },
      { part: "kun (君)", gloss: "君主、尊长（合称日语 taikun 大君）", origin: "日语/汉语" },
    ],
    english_etymology:
      "From Japanese taikun 'great lord, high prince' (from Middle Chinese 大君), used in the 1850s as a diplomatic title for the Tokugawa shogun when signing treaties with Western powers; adopted in America as a playful nickname for President Lincoln and later for business magnates.",
    chinese_story:
      "1854 年美国佩里黑船敲开日本国门，德川幕府将军要与西洋列强签约，可「将军」直译给外国人太像普通军官，又不能僭越天皇，于是幕府外交官翻出《易经》里的古汉语尊号「大君（日语读作 taikun）」作为将军的对外头衔。这个威风的词立刻在欧美报纸走红，连林肯总统都被幕僚私下昵称为「The Tycoon」！20 世纪《时代》周刊大力推广后，tycoon 专指叱咤风云的商界大亨。",
    timeline: [
      { era: "先秦《易经》", form: "大君", sense: "古汉语中对尊贵君王的雅称" },
      { era: "1857 幕末日本", form: "taikun (大君)", sense: "德川幕府将军对外签约头衔" },
      { era: "20世纪 英语", form: "tycoon", sense: "商业大亨；行业巨头", is_modern: true },
    ],
    cognates: [
      { word: "mogul", meaning: "巨头大亨（源自印度莫卧儿帝国 Mughal！）" },
      { word: "capital", meaning: "资本（商业史词汇）" },
    ],
    collocations: [
      { phrase: "tech tycoon", meaning: "科技巨头/大亨" },
      { phrase: "real estate tycoon", meaning: "地产大亨" },
    ],
    source_type: "curated",
  },

  // ===== 8. 丝绸、香料与东方传来的英语词 (10) =====
  silk: {
    word: "silk",
    phonetic: "/sɪlk/",
    meaning: "丝绸；蚕丝",
    tags: ["汉语借词", "丝绸之路", "文明交汇"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "「丝绸 silk」一路跨越草原与地中海，藏在最深处的回声其实就是两千年前古汉语的「丝」！",
    morphemes: [
      { part: "sī (丝) → serikos", gloss: "古汉语「丝」经希腊语 Seres（丝国/中国）演变", origin: "古汉语/希腊语" },
    ],
    english_etymology:
      "From Old English sioloc, via Old Norse silki and Slavic/Baltic trade routes from Latin sericum 'silk', from Greek serikos 'of the Seres (the silk-producing people of East Asia)', ultimately tracing to Old Chinese 絲 (sī) 'silk'.",
    chinese_story:
      "两千多年前，张骞凿空西域，流光溢彩的中国丝绸沿着丝绸之路震动了罗马贵族。古希腊与罗马人把遥远的东方丝绸之国称作 Seres（赛里斯），把丝绸叫做 sericum——学术界普遍认为这正是古汉语「丝（上古拟音 *sə / *si）」的域外传音。后来它经中亚和斯拉夫商路传到北欧与不列颠，辅音 r 在流转中变成了 l，落定为古英语 sioloc → 现代英语 silk。你每次读 silk，都在念响两千年前的一声「丝」。",
    timeline: [
      { era: "汉代 古汉语", form: "絲 (sī)", sense: "中国蚕丝织物" },
      { era: "古希腊/罗马", form: "serikos → sericum", sense: "「赛里斯（丝国）之物」" },
      { era: "古英语至今", form: "sioloc → silk", sense: "丝绸；如丝般顺滑", is_modern: true },
    ],
    cognates: [
      { word: "silky", meaning: "丝滑的；柔顺的" },
      { word: "tea", meaning: "茶（另一张中国走向世界的语言名片）" },
    ],
    collocations: [
      { phrase: "the Silk Road", meaning: "丝绸之路" },
      { phrase: "smooth as silk", meaning: "如丝般顺滑" },
    ],
    source_type: "curated",
  },

  tea: {
    word: "tea",
    phonetic: "/tiː/",
    meaning: "茶；茶叶；下午茶",
    tags: ["闽南语", "海陆分流", "全球史"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "全世界对「茶」只有两种读音：走陆路丝绸之路的都念 cha（俄、印、波斯），走海路从福建出海的都念 tea！",
    morphemes: [
      { part: "tê (茶)", gloss: "福建厦门/闽南语对「茶」的读音", origin: "汉语闽南语" },
    ],
    english_etymology:
      "From Dutch thee (17c.), borrowed from Hokkien (Min Nan Chinese) tê 'tea' at the maritime trading ports of Fujian and Taiwan. Land-route languages (Russian chai, Persian chāy, Hindi chāy) instead borrowed Mandarin/Cantonese chá.",
    chinese_story:
      "翻开世界语言地图，你会发现一条震撼的地理密码：俄罗斯的 chai、印度的 chai、阿拉伯的 shay、日语的 ocha，全是走陆上丝路或早年传自中原官话与粤语的「茶（chá）」。而英法德西荷几乎所有西欧国家都念 tea / thé / Tee——因为 17 世纪垄断茶叶海运的荷兰东印度公司，主要在福建厦门与台湾采购茶叶，直接把闽南语里的「茶（tê）」装船运回了阿姆斯特丹和伦敦！",
    timeline: [
      { era: "唐宋以来 汉语", form: "茶 (chá / tê)", sense: "陆路官话音 chá 与福建海港闽南音 tê" },
      { era: "1610 荷兰海运", form: "thee", sense: "荷兰东印度公司从福建港装船西运" },
      { era: "1650s 英国", form: "tea", sense: "英式下午茶与全球通用词", is_modern: true },
    ],
    cognates: [
      { word: "chai", meaning: "印度香料奶茶（走陆路的官话「茶」亲戚）" },
      { word: "ketchup", meaning: "番茄酱（同样来自闽南语海港！）" },
    ],
    collocations: [
      { phrase: "not my cup of tea", meaning: "不是我的菜；不合我胃口" },
      { phrase: "afternoon tea", meaning: "英式下午茶" },
    ],
    source_type: "curated",
  },

  ketchup: {
    word: "ketchup",
    phonetic: "/ˈketʃəp/",
    meaning: "番茄酱",
    tags: ["闽南语", "饮食演变", "惊人反转"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "番茄酱 ketchup 最初一滴番茄都没有——它来自闽南语的发酵鱼露「鲑汁（koe-chiap）」！",
    morphemes: [
      { part: "kôe (鲑/膎)", gloss: "腌渍鱼虾海鲜", origin: "汉语闽南语" },
      { part: "chiap (汁)", gloss: "酱汁、原汁", origin: "汉语闽南语" },
    ],
    english_etymology:
      "Borrowed in the late 17th century via Malay kicap from Hokkien Chinese kôe-chiap (鲑汁) 'brine of pickled fish or shellfish'. Early English 'ketchups' were savory sauces made of mushrooms, anchovies, or walnuts; tomato ketchup only emerged in the 19th century.",
    chinese_story:
      "今天谁吃薯条不蘸番茄酱？可 1690 年刚进入英语的 ketchup 里根本没有番茄！福建沿海渔民把发酵腌鱼榨出的鲜咸鱼露叫做「鲑汁（闽南语 kôe-chiap）」，随华人下南洋变成马来语 kicap，再被英国水手带回伦敦当成万能提鲜调料。英国厨师买不到亚洲鱼露，就拿蘑菇、核桃、凤尾鱼山寨各种口味的 ketchup。直到 19 世纪初美国人开始往里加番茄、醋和糖，亨氏（Heinz）将其量产，闽南鱼露才彻底变身为红彤彤的番茄酱！",
    timeline: [
      { era: "17世纪 闽南/南洋", form: "kôe-chiap → kicap", sense: "闽南发酵海鲜鱼露酱汁" },
      { era: "1700 英国食谱", form: "catchup / ketchup", sense: "蘑菇、凤尾鱼或核桃熬制的咸味蘸汁" },
      { era: "19世纪 美国", form: "tomato ketchup", sense: "酸甜番茄酱", is_modern: true },
    ],
    cognates: [
      { word: "tea", meaning: "茶（同经闽南语海港传向英语）" },
      { word: "silk", meaning: "丝绸（古汉语外传词）" },
    ],
    collocations: [
      { phrase: "tomato ketchup", meaning: "番茄酱" },
      { phrase: "pass the ketchup", meaning: "把番茄酱递过来" },
    ],
    source_type: "curated",
  },

  orange: {
    word: "orange",
    phonetic: "/ˈɒrɪndʒ/",
    meaning: "橙子；橙色",
    tags: ["梵语", "阿拉伯语", "错切音变"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "「橙子 orange」最早其实以字母 n 开头（naranga），硬是被英语里「a norange → an orange」念丢了！",
    morphemes: [
      { part: "nāraṅga", gloss: "橙树（源自南印度达罗毗荼语系）", origin: "古梵语" },
      { part: "nāranj → orange", gloss: "经波斯、阿拉伯、法语传到英语时丢失首音 n", origin: "跨文明音变" },
    ],
    english_etymology:
      "From Old French orenge, from Medieval Latin pomum de orenge, from Arabic nāranj, from Persian nārang, from Sanskrit nāraṅga 'orange tree'. The initial 'n-' was lost via rebracketing in French/Italian and reinforced in English ('a norange' heard as 'an orange').",
    chinese_story:
      "橙子老家在亚洲，古梵语叫 nāraṅga，顺着商路传到波斯变 nārang，传到阿拉伯变 nāranj，传到西班牙至今还保留着 n（naranja）。可进到意大利语、法语和英语时出了场可爱的「听错断句」：人们把 une narange / a norange 听成了 un orange / an orange，把字头的 n 错当成了前面冠词的一部分，于是 n 就人间蒸发了！（同理，apron 围裙原本叫 napron，nickname 绰号原本叫 ekename，都是这种「冠词偷走或塞进 n」的语言奇观！）而且英语里是先有了「橙子」水果，几百年后才拿它命名「橙色」。",
    timeline: [
      { era: "古印度 梵语", form: "nāraṅga", sense: "橙树与橙果" },
      { era: "中世纪 波斯/阿拉伯", form: "nārang → nāranj", sense: "随丝路贸易传入地中海" },
      { era: "14世纪 法/英语", form: "orenge → orange", sense: "丢失首字母 n → 橙子；16世纪始指橙色", is_modern: true },
    ],
    cognates: [
      { word: "apron", meaning: "围裙（同因 a napron → an apron 丢掉 n！）" },
      { word: "nickname", meaning: "绰号（反向案例：an ekename → a nickname 多了个 n！）" },
    ],
    collocations: [
      { phrase: "compare apples and oranges", meaning: "拿风马牛不相及的两件事硬比" },
      { phrase: "blood orange", meaning: "血橙" },
    ],
    source_type: "curated",
  },

  paradise: {
    word: "paradise",
    phonetic: "/ˈpærədaɪs/",
    meaning: "天堂；人间乐土；乐园",
    tags: ["古波斯语", "花园文明", "圣经传播"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "「天堂 paradise」并不是飘在云端，在古波斯语里它的本义是「沙漠里围起高墙的绿洲花园」！",
    morphemes: [
      { part: "pairi-", gloss: "周围、环绕（同希腊语 peri-）", origin: "古波斯语" },
      { part: "daēza", gloss: "泥墙、围墙（合称 pairidaēza「围墙花园」）", origin: "古波斯语" },
    ],
    english_etymology:
      "From Old French paradis, from Late Latin paradisus, from Greek paradeisos 'enclosed park, pleasure ground', from Old Persian *paridaida (Avestan pairidaēza) 'walled enclosure, royal garden', from pairi- 'around' + daēza 'wall'.",
    chinese_story:
      "在酷热干旱的古波斯高原，什么地方最像极乐世界？当然是砌起高墙挡住风沙、里面渠水潺潺、果树成荫的波斯皇家御花园！古波斯人称之为 pairidaēza（环绕的围墙）。公元前 4 世纪希腊历史学家色诺芬惊叹于波斯花园之美，把它音译成希腊语 paradeisos。后来犹太学者将《旧约》译成希腊文时，灵光一闪，直接借用 paradeisos 来翻译上帝栽种的「伊甸园」——于是波斯高墙花园一步登天，成了全人类向往的「天堂」。",
    timeline: [
      { era: "公元前6世纪 波斯帝国", form: "pairidaēza", sense: "高墙围合的波斯皇家果园与狩猎园" },
      { era: "公元前3世纪 希腊语", form: "paradeisos", sense: "七十士译本用来指代「伊甸园」" },
      { era: "现代", form: "paradise", sense: "天堂；人间仙境", is_modern: true },
    ],
    cognates: [
      { word: "pajamas", meaning: "睡衣（同源波斯语馈赠）" },
      { word: "serendipity", meaning: "机缘巧合（波斯童话词源）" },
    ],
    collocations: [
      { phrase: "a paradise on earth", meaning: "人间天堂" },
      { phrase: "fool's paradise", meaning: "虚幻的乐园；自欺欺人的幻想" },
    ],
    source_type: "curated",
  },

  avatar: {
    word: "avatar",
    phonetic: "/ˈævətɑː(r)/",
    meaning: "虚拟头像；化身；《阿凡达》",
    tags: ["梵语", "神话转科技", "互联网高频"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "你微信和游戏里的「头像 avatar」，在三千年前的古印度梵语里指的是「神明从天而降的肉身化身」！",
    morphemes: [
      { part: "ava-", gloss: "向下、降临", origin: "古梵语" },
      { part: "tāra (tarati)", gloss: "跨越、降临尘世（合称 avatāra「下凡」）", origin: "古梵语" },
    ],
    english_etymology:
      "From Sanskrit avatāra 'descent (of a deity from heaven to earth in bodily form)', from ava 'down' + tarati 'he crosses over'. Adopted in 1980s–1990s computer gaming and Neal Stephenson's Snow Crash for a user's digital persona.",
    chinese_story:
      "印度教神话里，保护神毗湿奴为了拯救苍生，曾十次「下凡」化作凡间形象，梵语叫 avatāra（ava- 向下 + tāra 跨越降临）。1985 年经典电脑游戏《创世纪 4》和 1992 年赛博朋克小说《雪崩》率先借用了这个神圣的词：现实世界里坐在屏幕前的「你」就像神明一样，在赛博空间里投射出一个可操控的虚拟分身——avatar！后来卡梅隆的电影《阿凡达》更是让全世界都知道了这颗三千年的梵语词。",
    timeline: [
      { era: "古印度 梵语", form: "avatāra", sense: "神祇降世化身的「下凡」" },
      { era: "1985–1992 科幻/游戏", form: "avatar", sense: "玩家在虚拟世界中的数字分身" },
      { era: "现代互联网", form: "avatar", sense: "社交头像；数字人化身", is_modern: true },
    ],
    cognates: [
      { word: "guru", meaning: "行业大牛/导师（同源古梵语）" },
      { word: "juggernaut", meaning: "巨无霸（同源印度文化）" },
    ],
    collocations: [
      { phrase: "digital avatar", meaning: "数字分身/虚拟化身" },
      { phrase: "profile avatar", meaning: "个人头像" },
    ],
    source_type: "curated",
  },

  shampoo: {
    word: "shampoo",
    phonetic: "/ʃæmˈpuː/",
    meaning: "洗发水；洗头",
    tags: ["印地语", "大英帝国", "日常惊喜"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "「洗发水 shampoo」原本根本不洗头，在印地语里是「用力揉按、推拿按摩」！",
    morphemes: [
      { part: "chāmpo (चांपो)", gloss: "命令式「按揉吧！推拿吧！」", origin: "印地语/梵语" },
    ],
    english_etymology:
      "From Hindi chāmpo, imperative of chāmpnā 'to press, knead, soothe, massage' (from Sanskrit capayati). Introduced to Britain in the 18th century for Indian head-and-body massage; shifted to 'washing hair with soap' around 1860.",
    chinese_story:
      "18 世纪英国东印度公司职员到了印度，迷上了当地舒筋活血的精油推拿按摩。印地语里「按一按、揉一揉」的命令式读作 chāmpo。1814 年，一位名叫迪恩·穆罕默德的印度移民在英国布莱顿海滨开了家豪华「印度药浴与推拿馆」，甚至成了英王乔治四世御用「洗头推拿师（Shampooing Surgeon）」。英国顾客最享受的莫过于推拿师涂着香草肥皂液猛揉头皮的那一步，于是到了 1860 年代，shampoo 就专指「洗发」和「洗发露」了！",
    timeline: [
      { era: "18世纪 印地语", form: "chāmpo", sense: "全身与头部的「推拿揉按」" },
      { era: "1814 英国布莱顿", form: "shampooing", sense: "风靡英国王室的印度药浴与头皮按摩" },
      { era: "1860s至今", form: "shampoo", sense: "洗发；洗发水", is_modern: true },
    ],
    cognates: [
      { word: "pajamas", meaning: "睡衣（同期经英属印度进入英国日常）" },
      { word: "guru", meaning: "导师（印度语言借词）" },
    ],
    collocations: [
      { phrase: "anti-dandruff shampoo", meaning: "去屑洗发水" },
      { phrase: "shampoo and conditioner", meaning: "洗发水与护发素" },
    ],
    source_type: "curated",
  },

  guru: {
    word: "guru",
    phonetic: "/ˈɡʊruː/",
    meaning: "大师；权威专家；精神导师",
    tags: ["梵语", "同源惊喜", "科技职场"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "硅谷最爱用的「大牛 / 导师 guru」，在梵语里字面意思是「有分量的、沉重的」，竟然和「重力 gravity」同源！",
    morphemes: [
      { part: "gurú", gloss: "厚重的、有分量的 → 德高望重之师", origin: "古梵语" },
    ],
    english_etymology:
      "From Hindi and Sanskrit gurú 'weighty, heavy, venerable; spiritual teacher', from Proto-Indo-European *gwr̥-ú- 'heavy'—making it a direct ancient cousin of Latin gravis and English gravity.",
    chinese_story:
      "我们中文夸一位宗师「德高望重」「说话有分量」，古印度人想得一模一样！梵语形容词 gurú 本义就是「沉重的、厚重的」，用来尊称学识渊博、压得住场子的精神导师。更神奇的是，把梵语 gurú 和拉丁语 gravis（沉重）放回原始印欧语一比对，它们竟出自同一颗祖词根 *gwr̥-ú-！也就是说，硅谷的「设计大师（design guru）」和砸中牛顿的「万有引力（gravity）」，其实是失散五千年的亲表兄弟！",
    timeline: [
      { era: "原始印欧语", form: "*gwr̥-ú-", sense: "沉重的、有分量的（同时演化出 gravity）" },
      { era: "古印度 梵语", form: "gurú", sense: "德高望重的灵性导师" },
      { era: "现代英语", form: "guru", sense: "行业权威、技术大牛、意见领袖", is_modern: true },
    ],
    cognates: [
      { word: "gravity", meaning: "重力；严肃（跨越五千年的印欧同源表亲！）" },
      { word: "avatar", meaning: "化身（同源古梵语）" },
    ],
    collocations: [
      { phrase: "marketing guru", meaning: "营销大师" },
      { phrase: "tech guru", meaning: "科技界大牛" },
    ],
    source_type: "curated",
  },

  juggernaut: {
    word: "juggernaut",
    phonetic: "/ˈdʒʌɡənɔːt/",
    meaning: "不可阻挡的庞大力量；行业巨无霸",
    tags: ["印地语/梵语", "宗教奇观", "外刊高频"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "外刊形容「势不可挡的巨无霸 juggernaut」，源自印度普里神庙每年数千人拉动的百吨巨型圣车！",
    morphemes: [
      { part: "jagat", gloss: "世界、宇宙", origin: "古梵语" },
      { part: "nātha", gloss: "主宰、守护神（合称 Jagannātha「宇宙之主」）", origin: "古梵语" },
    ],
    english_etymology:
      "From Hindi Jagannāth, from Sanskrit Jagannātha 'Lord of the Universe' (jagat 'world' + nātha 'lord'), a title of Krishna worshipped at Puri, India, whose massive annual temple chariot inspired 19c. English writers to call any unstoppable crushing force a 'juggernaut'.",
    chinese_story:
      "印度奥里萨邦普里城的贾格纳特神庙（Jagannātha，梵语意为「宇宙之主」），每年战车节都会请出十几米高、重达上百吨的巨型木雕圣车，由成千上万名信徒合力拉动巡游。中世纪和 19 世纪欧洲旅行者亲眼目睹这架如山移动、无人能挡的巨车（甚至传闻有人在狂热或拥挤中滚落车轮下），大为震撼，把它音译成 juggernaut。如今《经济学人》和科技新闻最爱用它形容横扫市场的「商业巨无霸」或「势不可挡的浪潮」。",
    timeline: [
      { era: "古印度 梵语", form: "Jagannātha", sense: "「宇宙之主」（普里神庙巨型战车）" },
      { era: "1850s 英语", form: "juggernaut", sense: "碾压一切、不可阻挡的巨力" },
      { era: "现代外刊", form: "juggernaut", sense: "行业巨无霸；势不可挡的趋势", is_modern: true },
    ],
    cognates: [
      { word: "avatar", meaning: "神明化身（同源印度教文化）" },
      { word: "tycoon", meaning: "商业巨头" },
    ],
    collocations: [
      { phrase: "economic juggernaut", meaning: "势不可挡的经济巨无霸" },
      { phrase: "unstoppable juggernaut", meaning: "不可阻挡的洪流" },
    ],
    source_type: "curated",
  },

  pajamas: {
    word: "pajamas",
    phonetic: "/pəˈdʒɑːməz/",
    meaning: "睡衣；宽大睡衣裤",
    tags: ["波斯语", "印地语", "服饰史"],
    lineage_id: "orient_silkroad",
    lineage_label: "丝绸、香料与东方传来的英语词",
    hook: "「睡衣 pajamas」字面意思其实是「腿上的衣服」，原本是南亚与波斯人白天穿出门的宽松抽绳裤！",
    morphemes: [
      { part: "pāy", gloss: "脚、腿（与拉丁语 ped- / 英语 foot 同源！）", origin: "波斯语" },
      { part: "jāmah", gloss: "衣物、长袍（合称 pāy-jāmah「腿衣」）", origin: "波斯语" },
    ],
    english_etymology:
      "From Hindi pāyjāmā, from Persian pāy-jāmah 'leg-garment', from pāy 'foot, leg' + jāmah 'clothing, garment'. Adopted by British colonists in India as comfortable lightweight sleeping attire, replacing stiff European nightshirts.",
    chinese_story:
      "19 世纪之前，欧洲男人睡觉大多穿着像长袍一样的笨重睡裙（nightshirt）。派驻印度的英国人受不了南亚酷暑，发现当地人白天穿的宽松抽绳棉裤实在太透气凉快了！这种裤子源自波斯语 pāy-jāmah（pāy 腿 + jāmah 衣服，直译就是「腿衣」）。英国人把它带回维多利亚时代的伦敦当成了新潮睡衣，拼作 pyjamas / pajamas，一举终结了欧洲几百年的男士睡裙史。",
    timeline: [
      { era: "波斯/莫卧儿时期", form: "pāy-jāmah", sense: "「腿部衣物」（宽松日常抽绳长裤）" },
      { era: "1870s 英国", form: "pyjamas / pajamas", sense: "取代欧洲睡袍的现代两件套睡衣" },
      { era: "现代", form: "pajamas", sense: "居家睡衣裤", is_modern: true },
    ],
    cognates: [
      { word: "paradise", meaning: "天堂（同源古波斯语）" },
      { word: "shampoo", meaning: "洗发水（同经英属印度进入日常）" },
    ],
    collocations: [
      { phrase: "a pair of pajamas", meaning: "一套睡衣" },
      { phrase: "pajama party", meaning: "睡衣派对" },
    ],
    source_type: "curated",
  },
};
