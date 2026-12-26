// Minimal Pairs & Phonemic Ear-Training Dataset: 84 Curated Pairs (168 Words) across 6 Blind-Spot Categories
// Designed specifically for Chinese learners' most common listening & spelling confusions.

export type MinimalPairCategoryId =
  | "long_short_vowel"
  | "front_vowel"
  | "dental_fricative"
  | "liquid_nasal"
  | "voiced_voiceless"
  | "stress_shift";

export interface MinimalPairItem {
  id: string;
  category: MinimalPairCategoryId;
  contrastLabel: string;
  wordA: string;
  phoneticA: string;
  meaningA: string;
  sentenceA: string;
  wordB: string;
  phoneticB: string;
  meaningB: string;
  sentenceB: string;
  mouthTip: string;
}

export interface MinimalPairCategoryMeta {
  id: MinimalPairCategoryId;
  name: string;
  short: string;
  contrast: string;
  tagline: string;
  badgeCls: string;
}

export const MINIMAL_PAIR_CATEGORIES: MinimalPairCategoryMeta[] = [
  {
    id: "long_short_vowel",
    name: "长短元音听辨",
    short: "长短元音",
    contrast: "/iː/ vs /ɪ/ · /uː/ vs /ʊ/ · /ɑː/ vs /ʌ/",
    tagline: "肌肉紧张度与音长双维度辨析，告别 sheep/ship 与 pool/pull 听混",
    badgeCls: "bg-[#0066d6]/12 text-[#0055b8]",
  },
  {
    id: "front_vowel",
    name: "梅花音与前元音",
    short: "前元音 /æ/ /e/",
    contrast: "/æ/ vs /e/ vs /eɪ/",
    tagline: "攻克 bad/bed、pan/pen、taste/test 等雅思高频听写丢分重灾区",
    badgeCls: "bg-violet-500/12 text-violet-800",
  },
  {
    id: "dental_fricative",
    name: "咬舌齿擦音陷阱",
    short: "齿擦音 /θ/ /ð/",
    contrast: "/θ/ vs /s/ /t/ · /ð/ vs /d/ /z/",
    tagline: "纠正 think/sink、worth/worse、three/tree 舌尖轻触上齿背发音",
    badgeCls: "bg-emerald-500/12 text-emerald-800",
  },
  {
    id: "liquid_nasal",
    name: "流音 /l/ /r/ 与前后鼻音",
    short: "/l/ /r/ & /n/ /ŋ/",
    contrast: "/l/ vs /r/ · /n/ vs /ŋ/",
    tagline: "区分 light/right、collect/correct、thin/thing 舌尖抵龈与卷舌差异",
    badgeCls: "bg-amber-500/14 text-amber-900",
  },
  {
    id: "voiced_voiceless",
    name: "清浊辅音与尾音辨析",
    short: "清浊尾音",
    contrast: "/s/ vs /z/ · /f/ vs /v/ · /p/ vs /b/",
    tagline: "注意浊辅音前元音自动拉长的隐性线索（price vs prize / loose vs lose）",
    badgeCls: "bg-sky-500/12 text-sky-800",
  },
  {
    id: "stress_shift",
    name: "名动同形重音移位",
    short: "重音移位",
    contrast: "前重(名词) vs 后重(动词)",
    tagline: "前重为名、后重为动：精准听出 REcord/reCORD 与 DEsert/deSERT",
    badgeCls: "bg-rose-500/12 text-rose-800",
  },
];

type RawPairTuple = [
  id: string,
  category: MinimalPairCategoryId,
  contrastLabel: string,
  wordA: string,
  phoneticA: string,
  meaningA: string,
  sentenceA: string,
  wordB: string,
  phoneticB: string,
  meaningB: string,
  sentenceB: string,
  mouthTip: string
];

const RAW_PAIRS: RawPairTuple[] = [
  // ==================== 1. LONG VS SHORT VOWELS (14) ====================
  ["lv-01", "long_short_vowel", "/iː/ vs /ɪ/", "sheep", "/ʃiːp/", "n. 绵羊", "Dozens of white sheep grazed on the hillside.", "ship", "/ʃɪp/", "n. 轮船", "The cargo ship docked at the harbor before dawn.", "/iː/ 嘴角向两侧拉开紧绷；/ɪ/ 嘴唇放松短促，音色偏向轻「诶」。"],
  ["lv-02", "long_short_vowel", "/iː/ vs /ɪ/", "seat", "/siːt/", "n. 座位", "Please keep your seat number ready at the gate.", "sit", "/sɪt/", "v. 坐下", "You may sit anywhere in the quiet reading lounge.", "听辨关键不只是长短，/ɪ/ 的舌位明显更低更放松。"],
  ["lv-03", "long_short_vowel", "/iː/ vs /ɪ/", "beat", "/biːt/", "v. 击败；节拍", "Maintain a steady beat during shadowing practice.", "bit", "/bɪt/", "n. 一点儿", "The morning breeze felt a bit chilly near the coast.", "注意 /iː/ 饱满拉长，/ɪ/ 干脆收尾，切忌都读成中文「衣」。"],
  ["lv-04", "long_short_vowel", "/iː/ vs /ɪ/", "leave", "/liːv/", "v. 离开", "The airport shuttle will leave in ten minutes.", "live", "/lɪv/", "v. 居住", "Most postgraduate students live near the north campus.", "雅思 Part 1 租房高频混淆 pair，务必结合元音紧度辨别。"],
  ["lv-05", "long_short_vowel", "/iː/ vs /ɪ/", "cheap", "/tʃiːp/", "adj. 便宜的", "Off-peak rail tickets are surprisingly cheap online.", "chip", "/tʃɪp/", "n. 芯片；薯条", "A single chip outage slowed global car production.", "cheap 的 /iː/ 有清晰滑动拉长感，chip 短促清脆。"],
  ["lv-06", "long_short_vowel", "/iː/ vs /ɪ/", "reach", "/riːtʃ/", "v. 到达；达成", "Solid-state cells will soon reach cost parity.", "rich", "/rɪtʃ/", "adj. 丰富的；富有的", "Wetland mud is remarkably rich in organic carbon.", "先分辨 /iː/ 嘴角展平，再感受 /ɪ/ 下巴略微下垂。"],
  ["lv-07", "long_short_vowel", "/iː/ vs /ɪ/", "feel", "/fiːl/", "v. 感觉", "Junior staff should feel safe voicing early concerns.", "fill", "/fɪl/", "v. 填满", "Please fill in the online housing form by Friday.", "在 /l/ 之前的 /iː/ 会听出轻微过渡音 /iːəl/，fill 则紧凑短促。"],
  ["lv-08", "long_short_vowel", "/iː/ vs /ɪ/", "heat", "/hiːt/", "n. 热量", "Asphalt roads emit trapped heat long after sunset.", "hit", "/hɪt/", "v. 击中；达到", "Summer temperatures hit a record high in August.", "heat 紧张拉长；hit 气流急促爆发后立刻收住。"],
  ["lv-09", "long_short_vowel", "/uː/ vs /ʊ/", "pool", "/puːl/", "n. 泳池；资源池", "Hospitals can pool anonymized data securely.", "pull", "/pʊl/", "v. 拉；牵引", "Pull the handle gently to open the archive drawer.", "/uː/ 双唇撮圆前突；/ʊ/ 双唇微松、口腔更开、短促有力。"],
  ["lv-10", "long_short_vowel", "/uː/ vs /ʊ/", "fool", "/fuːl/", "n. 愚人；v. 欺骗", "Polished fluency can fool careless fact-checkers.", "full", "/fʊl/", "adj. 满的", "Full-time students receive a fifty percent discount.", "full 的 /ʊ/ 嘴唇不要过度撅圆，否则听起来就像 fool。"],
  ["lv-11", "long_short_vowel", "/uː/ vs /ʊ/", "suit", "/suːt/", "n. 西装；v. 适合", "Choose a study schedule that suits your circadian rhythm.", "soot", "/sʊt/", "n. 煤烟；烟灰", "Electric buses eliminate black diesel soot from streets.", "suit 唇形紧圆长音；soot 松弛短音。"],
  ["lv-12", "long_short_vowel", "/ɑː/ vs /ʌ/", "cart", "/kɑːt/", "n. 手推车", "Return your library book cart near the elevator.", "cut", "/kʌt/", "v. 削减；切割", "Passive cooling can cut summer power loads sharply.", "英音中 /ɑː/ 口腔深开、长音；/ʌ/ 开口较小、舌面居中且短促。"],
  ["lv-13", "long_short_vowel", "/ɑː/ vs /ʌ/", "dark", "/dɑːk/", "adj. 黑暗的", "The cycling path gets dark quickly after seven.", "duck", "/dʌk/", "n. 鸭子；v. 闪避", "Wild ducks nested peacefully along the quiet lagoon.", "dark 发音位置靠喉部深处；duck 靠口腔中部短促爆发。"],
  ["lv-14", "long_short_vowel", "/ɑː/ vs /ʌ/", "heart", "/hɑːt/", "n. 心脏；核心", "Trust lies at the very heart of resilient teams.", "hut", "/hʌt/", "n. 小木屋", "Alpine hikers sheltered inside a timber mountain hut.", "听英音无卷舌时，长音 /ɑː/ 与短音 /ʌ/ 的时长差距极为关键。"],

  // ==================== 2. FRONT VOWELS /æ/ vs /e/ vs /eɪ/ (14) ====================
  ["fv-01", "front_vowel", "/æ/ vs /e/", "bad", "/bæd/", "adj. 糟糕的", "Heavy smog creates bad visibility along the valley.", "bed", "/bed/", "n. 床；河床", "Seagrass roots stabilize the sandy seabed against storms.", "/æ/（梅花音）下巴大幅下拉、嘴角向两侧展平；/e/ 仅自然微张一指宽。"],
  ["fv-02", "front_vowel", "/æ/ vs /e/", "man", "/mæn/", "n. 男人（单数）", "A local man guided us to the historic windcatcher.", "men", "/men/", "n. 男人们（复数）", "Both men and women joined the weekend coastal survey.", "雅思听力单复数必考点：听下巴张开度辨别 man (/æ/) 与 men (/e/)！"],
  ["fv-03", "front_vowel", "/æ/ vs /e/", "pan", "/pæn/", "n. 平底锅", "Warm the olive oil gently in a heavy iron pan.", "pen", "/pen/", "n. 钢笔", "Keep a black pen ready for the paper listening test.", "/æ/ 声音更低沉浑厚，/e/ 更轻快靠前。"],
  ["fv-04", "front_vowel", "/æ/ vs /e/", "sad", "/sæd/", "adj. 悲伤的", "Losing century-old coastal marshes is a sad outcome.", "said", "/sed/", "v. 说（过去式）", "The advisor said early drafts need clearer signposting.", "注意 said 拼作 ai 但读短元音 /e/，绝不是 /eɪ/ 或 /æ/。"],
  ["fv-05", "front_vowel", "/æ/ vs /e/", "flash", "/flæʃ/", "n. 闪光；瞬间", "Lightning illuminated the ridge in a brief flash.", "flesh", "/fleʃ/", "n. 血肉；果肉", "Case studies add concrete flesh to abstract theories.", "flash 压低舌根发 /æ/；flesh 保持轻松中开口 /e/。"],
  ["fv-06", "front_vowel", "/æ/ vs /e/", "track", "/træk/", "n. 轨道；轨迹", "Telemetry sensors track bus arrivals in real time.", "trek", "/trek/", "n./v. 长途徒步", "The geology students completed a three-day highland trek.", "track（轨道/追踪）与 trek（艰苦跋涉）在旅游与科技听力均常出现。"],
  ["fv-07", "front_vowel", "/æ/ vs /e/", "band", "/bænd/", "n. 频段；乐队；分数段", "Aim for band seven or above in IELTS academic writing.", "bend", "/bend/", "v./n. 弯曲；拐角", "Slow down before the sharp bend on the coastal road.", "band 的 /æ/ 后接鼻音 /n/ 时会自带轻微鼻化拉长。"],
  ["fv-08", "front_vowel", "/æ/ vs /e/", "sand", "/sænd/", "n. 沙子", "Fine coastal sand drifted across the wooden boardwalk.", "send", "/send/", "v. 发送", "Send your revised abstract before Friday afternoon.", "sand 开口宽大；send 干脆短促。"],
  ["fv-09", "front_vowel", "/æ/ vs /e/", "tan", "/tæn/", "adj. 棕褐色的", "She carried a worn tan leather field notebook.", "ten", "/ten/", "num. 十", "Checked domestic luggage allows up to ten kilograms free.", "雅思 Part 1 数字题极易把 ten 听走样，注意 /e/ 口型克制。"],
  ["fv-10", "front_vowel", "/eɪ/ vs /e/", "taste", "/teɪst/", "n./v. 品味；品尝", "Algorithms infer taste from past browsing clicks.", "test", "/test/", "n./v. 测试", "Controlled trials test every new medical hypothesis.", "/eɪ/ 是双元音，有明显从 /e/ 滑向 /ɪ/ 的收口动作；/e/ 保持单一不动。"],
  ["fv-11", "front_vowel", "/eɪ/ vs /e/", "late", "/leɪt/", "adj. 迟的；晚期的", "Synaptic plasticity continues well into late adulthood.", "let", "/let/", "v. 允许；出租", "Open archives let historians trace medieval trade routes.", "注意双元音 /eɪ/ 的长度约为单元音 /e/ 的两倍。"],
  ["fv-12", "front_vowel", "/eɪ/ vs /e/", "pain", "/peɪn/", "n. 疼痛；代价", "Short-term fiscal pain often buys lasting resilience.", "pen", "/pen/", "n. 笔", "Underline key constraints with a bright highlighter pen.", "pain 双元音饱满滑动，pen 单元音短促收尾。"],
  ["fv-13", "front_vowel", "/eɪ/ vs /e/", "main", "/meɪn/", "adj. 主要的", "The car park lies north of the main entrance.", "men", "/men/", "n. 男人们", "Both young men volunteered at the wetland reserve.", "Part 2 地图题超高频词 main entrance，听准双元音滑动！"],
  ["fv-14", "front_vowel", "/eɪ/ vs /e/", "sail", "/seɪl/", "v. 航行；n. 帆", "Polynesian canoes could sail across vast open swells.", "sell", "/sel/", "v. 售卖", "Independent bookshops sell curated editions online.", "sail 先滑出 /eɪ/ 再接暗 /l/；sell 直接从 /e/ 落向 /l/。"],

  // ==================== 3. DENTAL FRICATIVES /θ/ /ð/ vs /s/ /z/ /d/ /t/ (14) ====================
  ["df-01", "dental_fricative", "/θ/ vs /s/", "think", "/θɪŋk/", "v. 思考", "Critical learners think independently beyond headlines.", "sink", "/sɪŋk/", "n. 汇/水槽；v. 下沉", "Coastal seagrass meadows act as a powerful carbon sink.", "/θ/ 舌尖轻贴上下齿之间送气，气流柔和发闷；/s/ 舌尖在齿龈后，高频嘶嘶声尖锐！"],
  ["df-02", "dental_fricative", "/θ/ vs /s/", "thick", "/θɪk/", "adj. 厚的；浓密的", "Myelin sheaths grow thick along active neural tracts.", "sick", "/sɪk/", "adj. 生病的", "Stay home whenever you feel sick during flu season.", "听辨诀窍：/s/ 像高频白噪音，/θ/ 声音更低沉柔和。"],
  ["df-03", "dental_fricative", "/θ/ vs /s/", "thank", "/θæŋk/", "v. 感谢", "Great leaders publicly thank dissenters for flagging flaws.", "sank", "/sæŋk/", "v. 下沉（过去式）", "The ancient merchant vessel sank off the rocky reef.", "咬舌发 /θ/ 气流分散；/s/ 气流集中冲向门牙缝。"],
  ["df-04", "dental_fricative", "/θ/ vs /s/", "thumb", "/θʌm/", "n. 拇指", "As a rule of thumb, review stubborn words before sleep.", "sum", "/sʌm/", "n. 总和；金额", "A modest sum of seed funding launched the community lab.", "注意 thumb 结尾的 b 不发音，仅差首音 /θ/ 与 /s/！"],
  ["df-05", "dental_fricative", "/θ/ vs /s/", "path", "/pɑːθ/", "n. 小路；路径", "The shaded river path connects three campus libraries.", "pass", "/pɑːs/", "n. 通行证；v. 通过", "Full-time students get half off annual transit passes.", "词尾 /θ/ 突然轻咬舌尖断气，/s/ 带有明亮刺耳尾音。"],
  ["df-06", "dental_fricative", "/θ/ vs /s/", "mouth", "/maʊθ/", "n. 嘴；河口", "Tidal currents slow down near the broad river mouth.", "mouse", "/maʊs/", "n. 老鼠；鼠标", "Controlled mouse studies revealed gut-brain stress links.", "听力极易混淆词对：留意尾音是否带尖锐嘶声 /s/。"],
  ["df-07", "dental_fricative", "/θ/ vs /s/", "worth", "/wɜːθ/", "adj. 值得的", "Undivided focus is an economic asset worth protecting.", "worse", "/wɜːs/", "adj. 更糟的", "Ignoring early anomalies makes failures far worse.", "雅思口语和听力高频失分点：worth 务必轻咬舌尖！"],
  ["df-08", "dental_fricative", "/θ/ vs /s/", "truth", "/truːθ/", "n. 真相", "Dense jargon often hides weak logic rather than truth.", "truce", "/truːs/", "n. 休战；停火", "Rival factions agreed to an unexpected summer truce.", "词尾清齿擦音 /θ/ 与清齿龈擦音 /s/ 精准对比。"],
  ["df-09", "dental_fricative", "/ð/ vs /z/", "breathe", "/briːð/", "v. 呼吸", "Alpine air feels crisp and cool to breathe at dawn.", "breeze", "/briːz/", "n. 微风", "Persian windcatchers funnel cool breezes into courtyards.", "/ð/ 舌尖轻咬声带震动，音色沉闷；/z/ 呈明亮嗡嗡金属感。"],
  ["df-10", "dental_fricative", "/ð/ vs /d/", "they", "/ðeɪ/", "pron. 他们", "They construct flexible mental maps using landmarks.", "day", "/deɪ/", "n. 白天；一天", "Adult day tickets cost eighteen dollars online.", "/ð/ 持续摩擦出气；/d/ 舌尖顶住上齿龈彻底阻断后再爆破！"],
  ["df-11", "dental_fricative", "/ð/ vs /d/", "then", "/ðen/", "adv. 然后；当时", "Verify intermediate hypotheses, then emit the answer.", "den", "/den/", "n. 兽穴；书房", "Red foxes sheltered quietly inside a woodland den.", "切忌把 they / then 懒读成 day / den，听辨看开头有无爆破感。"],
  ["df-12", "dental_fricative", "/ð/ vs /d/", "those", "/ðəʊz/", "pron. 那些", "Those archival maps reveal ancient coastal trade hubs.", "doze", "/dəʊz/", "v. 打盹", "Fatigued drivers can easily doze off on quiet highways.", "开头摩擦持续音 /ð/ vs. 瞬时爆破音 /d/。"],
  ["df-13", "dental_fricative", "/θ/ vs /t/", "three", "/θriː/", "num. 三", "The guided coastal walking tour lasts three hours.", "tree", "/triː/", "n. 树", "Radiocarbon labs calibrate dates against ancient tree rings.", "three 开头先咬舌送气 /θ/ 再卷舌 /r/；tree 则是塞擦音 /tr/ 一次爆破！"],
  ["df-14", "dental_fricative", "/θ/ vs /t/", "theme", "/θiːm/", "n. 主题", "The central theme of the symposium is urban resilience.", "team", "/tiːm/", "n. 团队", "An interdisciplinary team audited the clinical trial.", "切忌把 theme 听成或读成 team，注意开头无 /t/ 爆破气流。"],

  // ==================== 4. LIQUIDS /l/ /r/ & NASALS /n/ /ŋ/ (14) ====================
  ["ln-01", "liquid_nasal", "/l/ vs /r/", "light", "/laɪt/", "n. 光线；adj. 轻的", "In light of fresh data, flood walls were raised.", "right", "/raɪt/", "adj. 正确的；右边的", "Turn right two hundred metres past the stone fountain.", "/l/ 舌尖必须明确顶住上齿龈；/r/ 舌尖悬空微卷且双唇略微前突。"],
  ["ln-02", "liquid_nasal", "/l/ vs /r/", "lead", "/liːd/", "v. 引领；导致", "Single-source supply chains can lead to sudden halts.", "read", "/riːd/", "v. 阅读", "Deep reading requires sustained, undivided concentration.", "听辨要点：/r/ 开头自带低沉圆唇共振，/l/ 更清亮靠前。"],
  ["ln-03", "liquid_nasal", "/l/ vs /r/", "glass", "/ɡlɑːs/", "n. 玻璃", "Glass curtain walls absorb solar heat all afternoon.", "grass", "/ɡrɑːs/", "n. 草地", "Coastal seagrass grows far faster than lawn grass.", "辅音连缀 /gl/ vs /gr/：注意 /g/ 之后舌尖是触龈还是悬空卷舌。"],
  ["ln-04", "liquid_nasal", "/l/ vs /r/", "collect", "/kəˈlekt/", "v. 收集", "Sensors collect ambient noise metrics every minute.", "correct", "/kəˈrekt/", "adj./v. 正确的；纠正", "Immediate error feedback helps correct stubborn mistakes.", "雅思听写超级高频混淆对！集中听第二个音节首音 /l/ vs /r/。"],
  ["ln-05", "liquid_nasal", "/l/ vs /r/", "play", "/pleɪ/", "v. 演奏；发挥作用", "Wetlands play a vital role in absorbing storm surges.", "pray", "/preɪ/", "v. 祈祷", "Sailors once prayed for calm winds before voyages.", "/pl/ 舌尖弹起，/pr/ 双唇微拢带卷舌质感。"],
  ["ln-06", "liquid_nasal", "/l/ vs /r/", "fly", "/flaɪ/", "v. 飞行", "Arctic terns fly remarkable distances each autumn.", "fry", "/fraɪ/", "v. 油炸", "Lightly fry the garlic before adding fresh herbs.", "f 之后瞬间分辨舌尖顶龈 /l/ 还是卷舌 /r/。"],
  ["ln-07", "liquid_nasal", "/l/ vs /r/", "long", "/lɒŋ/", "adj. 长的", "Long-horizon curiosity drives scientific breakthroughs.", "wrong", "/rɒŋ/", "adj. 错误的", "Reviewing your wrong words daily cuts forgetting sharply.", "wrong 中的 w 静音，与 long 构成纯粹 /l/ vs /r/ 对立！"],
  ["ln-08", "liquid_nasal", "/l/ vs /r/", "alive", "/əˈlaɪv/", "adj. 活着的", "Vibrant local shops keep mid-rise streets alive at dusk.", "arrive", "/əˈraɪv/", "v. 到达", "The express coastal ferry will arrive at pier three.", "词中 /l/ vs /r/ 最考验盲听注意力，反复对比两词中间音节。"],
  ["ln-09", "liquid_nasal", "/n/ vs /ŋ/", "thin", "/θɪn/", "adj. 薄的；稀薄的", "Thin ceramic films separate battery electrodes cleanly.", "thing", "/θɪŋ/", "n. 事物", "Habitual context-switching is the worst thing for focus.", "/n/ 舌尖抵上齿龈（前鼻音）；/ŋ/ 舌后部抬起贴软腭（后鼻音），口腔更空阔！"],
  ["ln-10", "liquid_nasal", "/n/ vs /ŋ/", "sin", "/sɪn/", "n. 罪过；忌讳", "Fabricating citations is an unforgivable scholarly sin.", "sing", "/sɪŋ/", "v. 唱歌", "Songbirds sing louder in noisy metropolitan corridors.", "听尾音共鸣：/ŋ/ 共鸣靠后且带喉腔浑厚感，绝不额外发 /g/ 爆破。"],
  ["ln-11", "liquid_nasal", "/n/ vs /ŋ/", "win", "/wɪn/", "v. 赢得", "Open-standard rivals win loyal users by cutting lock-in.", "wing", "/wɪŋ/", "n. 翅膀；建筑翼楼", "The rare book archive sits inside the east wing.", "雅思 Part 2 博物馆地图题常考 east wing / west wing，别听成 win！"],
  ["ln-12", "liquid_nasal", "/n/ vs /ŋ/", "ban", "/bæn/", "v./n. 禁止", "Several ports introduced a ban on unregulated dredging.", "bang", "/bæŋ/", "n./v. 巨响；猛撞", "A loose shutter slammed shut with a sudden bang.", "前鼻音 /n/ 收尾轻巧，后鼻音 /ŋ/ 使前面元音听起来略带鼻腔共振。"],
  ["ln-13", "liquid_nasal", "/n/ vs /ŋ/", "ran", "/ræn/", "v. 跑（过去式）", "The pilot summer exchange ran for six full weeks.", "rang", "/ræŋ/", "v. 响铃（过去式）", "The hall bell rang five minutes before the lecture.", "对比前鼻 /n/ 与后鼻 /ŋ/ 尾音落点。"],
  ["ln-14", "liquid_nasal", "/n/ vs /ŋ/", "fan", "/fæn/", "n. 风扇；爱好者", "Passive cooling lowers reliance on mechanical fans.", "fang", "/fæŋ/", "n. 毒牙；尖牙", "Venomous desert vipers fold their hollow fangs inward.", "注意 /ŋ/ 发音时舌尖始终平放于下齿背后，切勿抬起。"],

  // ==================== 5. VOICED VS VOICELESS CONSONANTS (14) ====================
  ["vv-01", "voiced_voiceless", "/p/ vs /b/", "pack", "/pæk/", "v. 打包；n. 词包", "Pack at least two litres of water for alpine trails.", "back", "/bæk/", "n. 背部；adv. 返回", "Trace every quantitative claim back to its source.", "/p/ 送气强烈（纸片会被吹动）；/b/ 不送气、声带提前震动。"],
  ["vv-02", "voiced_voiceless", "/k/ vs /ɡ/", "coat", "/kəʊt/", "n. 外套；涂层", "Apply a reflective white coat across flat urban roofs.", "goat", "/ɡəʊt/", "n. 山羊", "Mountain goats navigate sheer limestone cliffs easily.", "/k/ 强送气爆破；/g/ 浑厚浊音无明显送气。"],
  ["vv-03", "voiced_voiceless", "/t/ vs /d/", "time", "/taɪm/", "n. 时间", "International students may work part-time during term.", "dime", "/daɪm/", "n. 十美分硬币", "Quality audio archives are worth every single dime.", "清塞音 /t/ 强送气，浊塞音 /d/ 柔和震动声带。"],
  ["vv-04", "voiced_voiceless", "/p/ vs /b/", "cap", "/kæp/", "n. 上限；帽子", "Regulators placed a strict cap on seasonal fishing quotas.", "cab", "/kæb/", "n. 出租车", "We hailed an electric cab outside the railway terminal.", "英语黄金听辨规律：词尾浊辅音 /b/ 会让前面的元音 /æ/ 自动拉长约 1.5 倍！"],
  ["vv-05", "voiced_voiceless", "/s/ vs /z/", "rice", "/raɪs/", "n. 大米", "Wetland terraces have sustained rice farming for centuries.", "rise", "/raɪz/", "v./n. 上升", "Nocturnal temperatures rise faster in asphalt districts.", "重点听元音长度：rise 的 /aɪ/ 比 rice 明显更长更饱满！"],
  ["vv-06", "voiced_voiceless", "/s/ vs /z/", "price", "/praɪs/", "n. 价格", "Customers tolerate modest price changes in useful ecosystems.", "prize", "/praɪz/", "n. 奖项", "The breakthrough monograph won an international science prize.", "price 干脆短促清音 /s/；prize 元音拉长浊音 /z/。"],
  ["vv-07", "voiced_voiceless", "/s/ vs /z/", "advice", "/ədˈvaɪs/", "n. 建议（不可数）", "Practical advice from frontline practitioners beats theory.", "advise", "/ədˈvaɪz/", "v. 建议（动词）", "Hikers advise carrying warm layers on high ridges.", "词性听辨杀手锏：名词 advice 尾音清 /s/，动词 advise 尾音浊 /z/ 且元音更长！"],
  ["vv-08", "voiced_voiceless", "/s/ vs /z/", "loose", "/luːs/", "adj. 松动的", "Tighten any loose bolts before the field expedition.", "lose", "/luːz/", "v. 丢失；失去", "Drivers often lose spatial memory when relying on GPS.", "不仅拼写差一个 o，听感上 lose 的 /uː/ 更长且尾音震动声带。"],
  ["vv-09", "voiced_voiceless", "/f/ vs /v/", "safe", "/seɪf/", "adj. 安全的", "Metric pressures reward safe, incremental papers.", "save", "/seɪv/", "v. 节省；拯救", "Delta study plans save hundreds of review hours.", "safe 尾音 /f/ 短促轻吹；save 元音 /eɪ/ 明显拖长并震动下唇。"],
  ["vv-10", "voiced_voiceless", "/f/ vs /v/", "leaf", "/liːf/", "n. 树叶", "Each green leaf drives photosynthesis using sunlight.", "leave", "/liːv/", "v. 离开；留下", "Clear standards leave no room for ambiguous claims.", "leave 的 /iː/ 持续时长显著大于 leaf！"],
  ["vv-11", "voiced_voiceless", "/f/ vs /v/", "proof", "/pruːf/", "n. 证据；证明", "Independent replication offers the strongest scientific proof.", "prove", "/pruːv/", "v. 证明", "Controlled experiments can falsify or prove a hypothesis.", "名清动浊规律：名词 proof (/f/)，动词 prove (/v/)。"],
  ["vv-12", "voiced_voiceless", "/f/ vs /v/", "belief", "/bɪˈliːf/", "n. 信念；看法", "Contrary to popular belief, near-miss reports signal safety.", "believe", "/bɪˈliːv/", "v. 相信", "Spatial scientists believe paper maps sharpen memory.", "同组名清动浊规律：belief (/f/) vs. believe (/v/)。"],
  ["vv-13", "voiced_voiceless", "/θ/ vs /ð/", "cloth", "/klɒθ/", "n. 布料", "Wipe the optical lens with a lint-free microfiber cloth.", "clothe", "/kləʊð/", "v. 给…穿衣", "Aid groups worked tirelessly to feed and clothe refugees.", "cloth 短元音 + 清 /θ/；clothe 双元音 + 浊 /ð/。"],
  ["vv-14", "voiced_voiceless", "/s/ vs /z/", "use (n.)", "/juːs/", "n. 使用；用途", "Mixed-use ground floors nurture lively city sidewalks.", "use (v.)", "/juːz/", "v. 使用", "Arctic terns use magnetic fields as a migration compass.", "同形不同音：名词 use 读清音 /juːs/，动词 use 读浊音 /juːz/！"],

  // ==================== 6. NOUN-VERB STRESS SHIFT (14) ====================
  ["ss-01", "stress_shift", "前重(名) vs 后重(动)", "record (n.)", "/ˈrekɔːd/", "n. 记录；档案", "Global surface heat set a new instrumental record.", "record (v.)", "/rɪˈkɔːd/", "v. 记录；录制", "Field sensors record wetland water salinity hourly.", "黄金口诀「名重前、动重后」：名词 RE-cord (/e/)，动词 re-CORD (/ɪ/)！"],
  ["ss-02", "stress_shift", "前重(名) vs 后重(动)", "present (n.)", "/ˈpreznt/", "n. 礼物；现在", "We must balance present needs with future ecology.", "present (v.)", "/prɪˈzent/", "v. 呈现；展示", "Researchers will present their calibration findings Friday.", "名词 PRE-sent，动词 pre-SENT，重音移位直接改变词性。"],
  ["ss-03", "stress_shift", "前重(名) vs 后重(动)", "project (n.)", "/ˈprɒdʒekt/", "n. 项目；课题", "The ten-year seagrass restoration project yielded hope.", "project (v.)", "/prəˈdʒekt/", "v. 预测；投射", "Demographers project rapid urban growth across Asia.", "名词 PRO-ject，动词 pro-JECT（预测推算）。"],
  ["ss-04", "stress_shift", "前重(名) vs 后重(动)", "contract (n.)", "/ˈkɒntrækt/", "n. 合同；协议", "Read every renewal clause before signing the contract.", "contract (v.)", "/kənˈtrækt/", "v. 收缩；感染", "Solid electrodes expand and contract across cycles.", "名词 CON-tract（合同），动词 con-TRACT（收缩）——元音直接弱读为 /ə/！"],
  ["ss-05", "stress_shift", "前重(名) vs 后重(动)", "protest (n.)", "/ˈprəʊtest/", "n. 抗议活动", "Local residents staged a peaceful protest over noise.", "protest (v.)", "/prəˈtest/", "v. 抗议；反对", "Commuters protested against abrupt rail fare hikes.", "名词 PRO-test，动词 pro-TEST。"],
  ["ss-06", "stress_shift", "前重(名) vs 后重(动)", "permit (n.)", "/ˈpɜːmɪt/", "n. 许可证", "Visitors need a research permit to enter the reserve.", "permit (v.)", "/pəˈmɪt/", "v. 允许；准许", "Clean weather will permit coastal drone mapping today.", "名词 PER-mit（许可证），动词 per-MIT（允许）。"],
  ["ss-07", "stress_shift", "前重(名) vs 后重(动)", "conflict (n.)", "/ˈkɒnflɪkt/", "n. 冲突；矛盾", "Disclose any financial conflict of interest clearly.", "conflict (v.)", "/kənˈflɪkt/", "v. 相冲突", "Short-term ad metrics conflict with deep reading habits.", "名词 CON-flict，动词 con-FLICT。"],
  ["ss-08", "stress_shift", "前重(名) vs 后重(动)", "subject (n.)", "/ˈsʌbdʒɪkt/", "n. 学科；受试者", "Each study subject completed twenty recall trials.", "subject (v.)", "/səbˈdʒekt/", "v. 使遭受", "Lab engineers subject batteries to extreme heat stress.", "名词 SUB-ject（学科/实验对象），动词 sub-JECT（使经受考验）。"],
  ["ss-09", "stress_shift", "前重(名) vs 后重(动)", "object (n.)", "/ˈɒbdʒɪkt/", "n. 物体；目标", "Radar detected a tiny reflective object near shore.", "object (v.)", "/əbˈdʒekt/", "v. 反对", "Neighbors objected to building a windowless tower.", "名词 OB-ject（物体），动词 ob-JECT (to)（反对）。"],
  ["ss-10", "stress_shift", "前重(名) vs 后重(动)", "increase (n.)", "/ˈɪŋkriːs/", "n. 增长", "The chart shows a steady increase in solar capacity.", "increase (v.)", "/ɪnˈkriːs/", "v. 增加", "Thicker myelin sheaths increase neural signal speed.", "雅思图表口语高频词：名词 IN-crease，动词 in-CREASE。"],
  ["ss-11", "stress_shift", "前重(名) vs 后重(动)", "export (n.)", "/ˈekspɔːt/", "n. 出口商品", "Clean energy equipment is now a leading regional export.", "export (v.)", "/ɪkˈspɔːt/", "v. 出口；导出", "Open tools let users export personal vocabularies freely.", "名词 EX-port，动词 ex-PORT。"],
  ["ss-12", "stress_shift", "前重(名) vs 后重(动)", "progress (n.)", "/ˈprəʊɡres/", "n. 进步；进展", "Daily spaced review produces measurable progress fast.", "progress (v.)", "/prəˈɡres/", "v. 推进；进步", "As algorithms progress, grounding matters even more.", "名词 PRO-gress，动词 pro-GRESS。"],
  ["ss-13", "stress_shift", "前重(名) vs 后重(动)", "desert (n.)", "/ˈdezət/", "n. 沙漠", "Passive Persian windcatchers cooled arid desert homes.", "desert (v.)", "/dɪˈzɜːt/", "v. 抛弃；荒废", "Migrating workers gradually deserted the dry mining town.", "注意 desert 作动词读 /dɪˈzɜːt/，与甜点 dessert 完全同音！"],
  ["ss-14", "stress_shift", "前重(名) vs 后重(形)", "content (n.)", "/ˈkɒntent/", "n. 内容；含量", "High-fiber content supports a diverse gut microbiome.", "content (adj.)", "/kənˈtent/", "adj. 满意的", "Curious scientists are never content with easy guesses.", "名词 CON-tent（内容），形容词 con-TENT（心满意足的）。"],
];

export const MINIMAL_PAIRS: MinimalPairItem[] = RAW_PAIRS.map(
  ([
    id,
    category,
    contrastLabel,
    wordA,
    phoneticA,
    meaningA,
    sentenceA,
    wordB,
    phoneticB,
    meaningB,
    sentenceB,
    mouthTip,
  ]) => ({
    id,
    category,
    contrastLabel,
    wordA,
    phoneticA,
    meaningA,
    sentenceA,
    wordB,
    phoneticB,
    meaningB,
    sentenceB,
    mouthTip,
  })
);
