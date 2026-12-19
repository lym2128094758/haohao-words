// Pre-authored, human-crafted bilingual mini-dramas (0-API cost Tier-0 hits!)
// Backported and expanded from the contest static showcase into the full-stack theater engine.
// Users clicking curated words get instant rich drama scenes with 0 LLM tokens;
// clicking "AI 换新剧情" (forceRefresh=true) still calls the LLM to craft a brand-new episode.

import type { DramaGenreId, DramaLine } from "./drama-theater-engine";

export interface CuratedDramaSpec {
  title: string;
  setting: string;
  lines: DramaLine[];
  challenge_prompt: string;
  sentence_with_blank: string;
  success_reaction: {
    speaker: string;
    role_tag: string;
    text: string;
  };
  memory_anchor: string;
}

const CURATED_DRAMA_BANK: Record<string, Partial<Record<DramaGenreId, CuratedDramaSpec>>> = {
  alcohol: {
    palace_drama: {
      title: "《御药房秘方 · alcohol》",
      setting: "养心殿偏殿药香氤氲，西洋传教士呈上一只琉璃蒸馏瓶",
      lines: [
        {
          speaker: "太医院院判",
          role_tag: "太医",
          stage_dir: "举起琉璃瓶细观蓝焰",
          text: "「回皇上，此清液遇火燃青焰，番邦唤作酒精，古时竟是西域女子描眉用的极细锑粉之名。」",
        },
        {
          speaker: "御前总管",
          role_tag: "总管",
          stage_dir: "恍然大悟，连连称奇",
          text: "「从描眉细粉化作提纯烈酒？难怪太医们拿它净拭金针，西洋医典上是这么记的——」",
          en_line: "The imperial physician dabbed pure alcohol onto the silver needle before treating the wound.",
        },
        {
          speaker: "太医院院判",
          role_tag: "太医",
          stage_dir: "指向药方空白处",
          text: "「请小主亲手补全这味意为『酒精』的番邦正名，以便录入御药房秘档！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全御药房医典中表示「酒精」的关键词：",
      sentence_with_blank:
        "The imperial physician dabbed pure ______ onto the silver needle before treating the wound.",
      success_reaction: {
        speaker: "太医院院判",
        role_tag: "太医",
        text: "「正是 alcohol！从极细眼粉提纯到酒之精华，小主过目不忘！」",
      },
      memory_anchor: "记住「从极细眼粉 al-kuḥl 提纯到酒之精华」的画面，alcohol 永远不会忘。",
    },
    workplace_drama: {
      title: "《周五团建避坑局 · alcohol》",
      setting: "陆家嘴天台清吧，项目刚顺利上线，实习生盯着酒单发愁",
      lines: [
        {
          speaker: "技术总监",
          role_tag: "总监",
          stage_dir: "笑着摆手解围",
          text: "「别紧张，组里一半人要开车回家——点无酒精莫吉托就行，今晚没人劝酒。」",
        },
        {
          speaker: "产品经理",
          role_tag: "PM",
          stage_dir: "举杯科普冷知识",
          text: "「顺便分享个冷知识：这个词最早在阿拉伯语里是描眉眼线粉！老外点无酒精饮品常这么说——」",
          en_line: "Since she had an early flight tomorrow, she asked the bartender for an alcohol-free cocktail.",
        },
        {
          speaker: "技术总监",
          role_tag: "总监",
          stage_dir: "把酒单推给你",
          text: "「来，帮实习生把『无酒精鸡尾酒』里的核心词补全！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全职场聚餐高频表达「无酒精的（_____-free）」：",
      sentence_with_blank:
        "Since she had an early flight tomorrow, she asked the bartender for an ______-free cocktail.",
      success_reaction: {
        speaker: "技术总监",
        role_tag: "总监",
        text: "「alcohol-free！地道又体面，这局团建满分收官！」",
      },
      memory_anchor: "职场聚餐高频地道表达：alcohol-free（无酒精的）。",
    },
  },

  salary: {
    palace_drama: {
      title: "《户部发盐饷 · salary》",
      setting: "盛夏烈日下的古罗马边塞军营，百夫长敲着装满雪白海盐的木匣",
      lines: [
        {
          speaker: "军需官",
          role_tag: "军需官",
          stage_dir: "掀开红布露出雪白精盐",
          text: "「诸位的月度『盐钱』已到！收好了，这可是行军打仗的命根子，亦是后世薪水一词的由来。」",
        },
        {
          speaker: "老兵",
          role_tag: "老兵",
          stage_dir: "掂量盐袋大笑",
          text: "「两千年后人们还说偷懒的兵『不值他的盐钱』！放进现代求职语境就是这句——」",
          en_line: "After three years of steady growth, she finally negotiated a well-deserved raise in her annual salary.",
        },
        {
          speaker: "军需官",
          role_tag: "军需官",
          stage_dir: "递上军饷花名册",
          text: "「签领前考你一题：源自拉丁语『盐 sal』、指固定薪水的是哪个词？」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全句中意为「年薪 / 固定薪水」的词：",
      sentence_with_blank:
        "After three years of steady growth, she finally negotiated a well-deserved raise in her annual ______.",
      success_reaction: {
        speaker: "军需官",
        role_tag: "军需官",
        text: "「正是 salary！记住『挣盐钱』，永远不会和按小时算的 wage 混了！」",
      },
      memory_anchor: "sal（盐）→ salary（买盐的军饷 → 现代固定薪水），一秒记住「挣盐钱」。",
    },
    workplace_drama: {
      title: "《谈薪心理战 · salary》",
      setting: "HR 办公室落地窗前，Offer 终面最后一轮，阳光洒在玻璃茶几上",
      lines: [
        {
          speaker: "HRBP",
          role_tag: "HR",
          stage_dir: "翻开作品集，微笑发问",
          text: "「我们对你的全栈项目非常认可，这个岗位你心理预期的固定薪资范围是多少？」",
        },
        {
          speaker: "资深导师",
          role_tag: "导师",
          stage_dir: "在耳麦里悄悄支招",
          text: "「记住谈薪黄金原则：签字前一定问清基础薪资包不含年终奖——」",
          en_line: "Before signing the offer, always clarify whether the quoted salary includes year-end bonuses.",
        },
        {
          speaker: "HRBP",
          role_tag: "HR",
          stage_dir: "递上英文版 Offer 确认函",
          text: "「请核对确认函里的核心词：指月薪/年薪固定报酬的是哪一项？」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全英文 Offer 确认函中表示「固定薪资」的词：",
      sentence_with_blank:
        "Before signing the offer, always clarify whether the quoted ______ includes year-end bonuses.",
      success_reaction: {
        speaker: "HRBP",
        role_tag: "HR",
        text: "「精准锁定 salary！恭喜拿下心仪 Offer，下周一欢迎入职！」",
      },
      memory_anchor: "固定月薪/年薪用 salary，按小时算的零工工资才用 wage。",
    },
  },

  deadline: {
    workplace_drama: {
      title: "《23:58 极限交稿 · deadline》",
      setting: "深夜十一点五十五分的工位，只剩屏幕蓝光和半杯冰美式",
      lines: [
        {
          speaker: "主程",
          role_tag: "研发",
          stage_dir: "手指悬在回车键上紧盯构建日志",
          text: "「离比赛截止只剩五分钟了——打包是不是零报错全绿通过了？」",
        },
        {
          speaker: "设计师",
          role_tag: "设计",
          stage_dir: "举起双手欢呼",
          text: "「刚把 3D 封面导出！咱们全员齐心冲刺，终于压线赶上了！」",
          en_line: "Thanks to the whole team pulling together, we managed to meet the tight deadline right on time.",
        },
        {
          speaker: "主程",
          role_tag: "研发",
          stage_dir: "指向提交日志空白处",
          text: "「最后一步写完复盘：表示『最后期限 / 截止红线』的高频词是哪个？」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全高频搭配「按期赶上紧迫的截止日期（meet the tight _____）」：",
      sentence_with_blank:
        "Thanks to the whole team pulling together, we managed to meet the tight ______ right on time.",
      success_reaction: {
        speaker: "设计师",
        role_tag: "设计",
        text: "「meet the deadline 提前九十秒压线通关！全员击掌下班！」",
      },
      memory_anchor: "原是战俘营「越线即毙」的死线，如今是每个打工人和 ddl 战士最懂的词。",
    },
    campus_life: {
      title: "《凌晨宿舍保卫战 · deadline》",
      setting: "大学宿舍书桌前，论文查重进度条卡在 99%",
      lines: [
        {
          speaker: "室友甲",
          role_tag: "室友",
          stage_dir: "猛灌一口冰拿铁",
          text: "「为什么我永远只在交稿最后期限前三小时，才突然进入超神心流状态？」",
        },
        {
          speaker: "室友乙",
          role_tag: "室友",
          stage_dir: "拍拍肩膀发来忠告",
          text: "「因为截止日期就是第一生产力！不过千万记住学姐血泪教训——」",
          en_line: "Never wait until ten minutes before the deadline to upload a huge video attachment.",
        },
        {
          speaker: "室友乙",
          role_tag: "室友",
          stage_dir: "指着教务系统提示条",
          text: "「选出系统提示里代表『截止期限』的词，咱们这就点提交！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全校园避坑金句中表示「截止时间」的词：",
      sentence_with_blank:
        "Never wait until ten minutes before the ______ to upload a huge video attachment.",
      success_reaction: {
        speaker: "室友甲",
        role_tag: "室友",
        text: "「deadline 准时提交成功！明早终于可以睡个安稳觉啦！」",
      },
      memory_anchor: "高频搭配：meet a deadline（按期完成）/ tight deadline（紧迫期限）。",
    },
  },

  travel: {
    ancient_travel: {
      title: "《西出阳关漫漫路 · travel》",
      setting: "大唐渭城晨雨微润，商队驼铃声声待发",
      lines: [
        {
          speaker: "长安客商",
          role_tag: "商旅",
          stage_dir: "勒住缰绳回望长安城门",
          text: "「西洋人把远行叫 travel，词根竟是中世纪的『三叉刑具』——走过一趟河西走廊风沙的都懂。」",
        },
        {
          speaker: "同行侠客",
          role_tag: "侠客",
          stage_dir: "朗声一笑轻拍行囊",
          text: "「可咱们照样轻装上路！记住老驴友这句铁律，一路风霜都会酿成下酒好故事——」",
          en_line: "If you want to travel light across mountain passes, leave half the luggage behind.",
        },
        {
          speaker: "长安客商",
          role_tag: "商旅",
          stage_dir: "递来通关文牒",
          text: "「城门将启，请点出『轻装出行（_____ light）』里的核心动词！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全地道表达「轻装旅行（_____ light）」：",
      sentence_with_blank:
        "If you want to ______ light across mountain passes, leave half the luggage behind.",
      success_reaction: {
        speaker: "同行侠客",
        role_tag: "侠客",
        text: "「travel light！轻装出关，前路风光尽收眼底！」",
      },
      memory_anchor: "记住「古代出门像上刑（trepalium）」，travel 与兄弟词 travail（苦工）一起拿下。",
    },
  },

  bankrupt: {
    workplace_drama: {
      title: "《砸碎长凳那一天 · bankrupt》",
      setting: "文艺复兴威尼斯钱庄街角，人群围观兑换木凳碎成两截",
      lines: [
        {
          speaker: "威尼斯商人",
          role_tag: "商人",
          stage_dir: "指着街角碎裂的兑换长凳",
          text: "「快看——执达官把他的钱庄板凳当众砸断了！意大利语叫 banca rotta，他正式破产了。」",
        },
        {
          speaker: "金融学徒",
          role_tag: "学徒",
          stage_dir: "恍然大悟，疾笔记录",
          text: "「原来 bank 是长凳，rupt 是碎裂！放到今天的创业复盘会上，警钟长鸣就是这句——」",
          en_line: "After two years of reckless expansion without cash reserves, the startup nearly went bankrupt.",
        },
        {
          speaker: "威尼斯商人",
          role_tag: "商人",
          stage_dir: "合上账本考问学徒",
          text: "「记住『砸断板凳』的画面：形容『破产（go _____）』应该填哪个词？」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全金融高频表达「破产（go _____）」：",
      sentence_with_blank:
        "After two years of reckless expansion without cash reserves, the startup nearly went ______.",
      success_reaction: {
        speaker: "金融学徒",
        role_tag: "学徒",
        text: "「go bankrupt！bank（长凳）+ rupt（断裂），这堂金融词源课一辈子忘不了！」",
      },
      memory_anchor: "bank（钱庄长凳）+ rupt（碎裂）= 砸断板凳宣告破产 bankrupt。",
    },
  },

  resilience: {
    sci_fi_magic: {
      title: "《深空护盾重启 · resilience》",
      setting: "「启明号」舰桥警报渐息，能量护盾在陨石风暴后缓缓回弹",
      lines: [
        {
          speaker: "副舰长",
          role_tag: "副舰长",
          stage_dir: "紧盯全息舰体读数",
          text: "「船体压力刚才飙到 98%，可新型记忆合金竟然在风暴过后瞬间弹回原形了！」",
        },
        {
          speaker: "总工程师",
          role_tag: "总工",
          stage_dir: "微笑敲击控制台",
          text: "「这正是拉丁语 re-salire（被压下去立刻弹跳回来）的真谛！航行日志里写得最好的一句便是——」",
          en_line: "What sets great builders apart isn't avoiding failure, but their quiet resilience after every setback.",
        },
        {
          speaker: "副舰长",
          role_tag: "副舰长",
          stage_dir: "打开舰桥归档界面",
          text: "「把这枚代表『逆境复原韧性』的词写入启明号碑铭吧！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全句中代表「韧性 / 逆境复原力」的高级词汇：",
      sentence_with_blank:
        "What sets great builders apart isn't avoiding failure, but their quiet ______ after every setback.",
      success_reaction: {
        speaker: "总工程师",
        role_tag: "总工",
        text: "「resilience 写入完成！护盾满血复活，启明号继续向深空进发！」",
      },
      memory_anchor: "re-（回）+ salire（跳跃）= 压不垮的回弹力 resilience。",
    },
  },

  algorithm: {
    ancient_travel: {
      title: "《丝路算经密码 · algorithm》",
      setting: "九世纪巴格达智慧宫灯火通明，羊皮纸上整齐排列着阿拉伯数字",
      lines: [
        {
          speaker: "丝路译师",
          role_tag: "译师",
          stage_dir: "轻抚波斯数学家花剌子模的手稿",
          text: "「你知道吗？后世程序员天天挂在嘴边的『算法』，其实原本是一位中亚数学家的拉丁化姓氏！」",
        },
        {
          speaker: "穿越程序员",
          role_tag: "穿越者",
          stage_dir: "眼神一亮，脱口而出",
          text: "「al-Khwārizmī！原来每次优化代码，我都在向一千年前的智慧宫致敬——」",
          en_line: "A well-designed algorithm can search through millions of records in a fraction of a second.",
        },
        {
          speaker: "丝路译师",
          role_tag: "译师",
          stage_dir: "递上羽毛笔",
          text: "「请在这页算经扉页，补全代表『算法』的现代英语真名！」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全句中意为「算法」的核心词汇：",
      sentence_with_blank:
        "A well-designed ______ can search through millions of records in a fraction of a second.",
      success_reaction: {
        speaker: "丝路译师",
        role_tag: "译师",
        text: "「正是 algorithm！从波斯花剌子模到现代 AI 时代，跨越千年的智慧接力！」",
      },
      memory_anchor: "al-Khwārizmī（花剌子模）→ algorithm（算术步骤 → 现代算法）。",
    },
  },

  serendipity: {
    daily_life: {
      title: "《旧书店偶遇 · serendipity》",
      setting: "雨后周日下午的转角独立书店，空气里飘着旧纸和肉桂拿铁香",
      lines: [
        {
          speaker: "书店老板",
          role_tag: "店主",
          stage_dir: "递来一本夹着旧明信片的绝版书",
          text: "「你本来只想进门躲雨，结果随手翻到找了三年的绝版书——英语里专门有个美妙词形容这种不期而遇的好运！」",
        },
        {
          speaker: "老顾客",
          role_tag: "好友",
          stage_dir: "接过书微笑感叹",
          text: "「源自锡兰三王子童话的那个词！就像我遇见导师那天——」",
          en_line: "Meeting my mentor on that rainy train ride felt like pure serendipity.",
        },
        {
          speaker: "书店老板",
          role_tag: "店主",
          stage_dir: "在书签背面留出一格空白",
          text: "「猜猜看，代表『意外发现珍奇事物的机缘巧合』的是哪个词？」",
          is_challenge: true,
        },
      ],
      challenge_prompt: "补全句中意为「机缘巧合 / 意外好运」的浪漫词汇：",
      sentence_with_blank: "Meeting my mentor on that rainy train ride felt like pure ______.",
      success_reaction: {
        speaker: "书店老板",
        role_tag: "店主",
        text: "「pure serendipity！愿你学英语的每一天都有这样的惊喜邂逅。」",
      },
      memory_anchor: "Serendip（锡兰古名）+ -ity = 像锡兰三王子一样不经意撞见好运 serendipity。",
    },
  },
};

export function findCuratedDramaSpec(
  word: string,
  genre: DramaGenreId
): CuratedDramaSpec | null {
  const lw = (word || "").trim().toLowerCase();
  const byWord = CURATED_DRAMA_BANK[lw];
  if (!byWord) return null;
  return byWord[genre] || null;
}

export function hasCuratedDramaScene(word: string, genre: DramaGenreId): boolean {
  return Boolean(findCuratedDramaSpec(word, genre));
}
