import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { findConfusableWords, searchAllWords } from "@/lib/vocab-store";
import { EXTRA_CONFUSABLE_GROUPS } from "@/lib/confusables-extra";

export const dynamic = "force-dynamic";

export interface ConfusableWordItem {
  word: string;
  phonetic: string;
  meaning: string;
  tip: string;
}

export interface ConfusableGroup {
  id: string;
  title: string;
  category: string;
  words: ConfusableWordItem[];
  quiz: {
    sentence: string;
    answer: string;
    translation: string;
    explanation: string;
  };
}

const BASE_CONFUSABLE_GROUPS: ConfusableGroup[] = [
  {
    id: "adapt-adopt-adept",
    title: "adapt / adopt / adept",
    category: "元音一字之差",
    words: [
      { word: "adapt", phonetic: "/əˈdæpt/", meaning: "v. 适应；改编", tip: "apt = 适合 → 调整去适应" },
      { word: "adopt", phonetic: "/əˈdɒpt/", meaning: "v. 采纳；收养", tip: "opt = 选择 → 选定并采纳" },
      { word: "adept", phonetic: "/əˈdept/", meaning: "adj. 熟练的，擅长的", tip: "e 像 expert → 专家般熟练" },
    ],
    quiz: {
      sentence: "The committee decided to ______ a stricter policy on plastic packaging.",
      answer: "adopt",
      translation: "委员会决定采纳更严格的塑料包装政策。",
      explanation: "搭配 policy 表示「采纳政策」用 adopt；adapt 表示适应/改编，adept 是形容词。",
    },
  },
  {
    id: "affect-effect",
    title: "affect / effect",
    category: "词性与词义易混",
    words: [
      { word: "affect", phonetic: "/əˈfekt/", meaning: "v. 影响；使感动", tip: "a 开头 = Action（动词：施加影响）" },
      { word: "effect", phonetic: "/ɪˈfekt/", meaning: "n. 效果，影响；v. 促成实现", tip: "e 开头 = End result（名词：结果/效应）" },
    ],
    quiz: {
      sentence: "Prolonged sleep deprivation can seriously ______ cognitive performance.",
      answer: "affect",
      translation: "长期睡眠不足会严重影响认知表现。",
      explanation: "情态动词 can 后缺动词原形表示「影响」，应用 affect。",
    },
  },
  {
    id: "principal-principle",
    title: "principal / principle",
    category: "同音异形词",
    words: [
      { word: "principal", phonetic: "/ˈprɪnsəpl/", meaning: "adj. 主要的；n. 校长；本金", tip: "词尾 pal = 伙伴 → 校长也是人" },
      { word: "principle", phonetic: "/ˈprɪnsəpl/", meaning: "n. 原则，原理，信条", tip: "词尾 ple = rule（规则/原则）" },
    ],
    quiz: {
      sentence: "The experiment is based on the basic ______ of thermodynamics.",
      answer: "principle",
      translation: "该实验基于热力学的基本原理。",
      explanation: "表示「原理、原则」必须用 principle。",
    },
  },
  {
    id: "complement-compliment",
    title: "complement / compliment",
    category: "元音一字之差",
    words: [
      { word: "complement", phonetic: "/ˈkɒmplɪment/", meaning: "v./n. 补充，相辅相成", tip: "中间 e = complEte（补全）" },
      { word: "compliment", phonetic: "/ˈkɒmplɪmənt/", meaning: "v./n. 赞美，恭维", tip: "中间 i = I like you（赞美）" },
    ],
    quiz: {
      sentence: "Her analytical skills perfectly ______ his creative vision.",
      answer: "complement",
      translation: "她的分析能力与他的创意远见完美互补。",
      explanation: "表示「互补、相辅相成」用带 e 的 complement。",
    },
  },
  {
    id: "economic-economical",
    title: "economic / economical",
    category: "同根形容词辨析",
    words: [
      { word: "economic", phonetic: "/ˌiːkəˈnɒmɪk/", meaning: "adj. 经济（学）的，经济上的", tip: "宏观经济：economic growth / policy" },
      { word: "economical", phonetic: "/ˌiːkəˈnɒmɪkl/", meaning: "adj. 省钱的，节俭的，合算的", tip: "日常省钱：economical car / fuel" },
    ],
    quiz: {
      sentence: "Hybrid vehicles are far more ______ to run in heavy city traffic.",
      answer: "economical",
      translation: "混合动力汽车在拥堵的城市交通中开起来省钱得多。",
      explanation: "强调「省油省钱、经济实惠」用 economical。",
    },
  },
  {
    id: "ensure-insure-assure",
    title: "ensure / insure / assure",
    category: "前缀一字之差",
    words: [
      { word: "ensure", phonetic: "/ɪnˈʃʊə(r)/", meaning: "v. 确保，保证（某事发生）", tip: "ensure + 事/that 从句" },
      { word: "insure", phonetic: "/ɪnˈʃʊə(r)/", meaning: "v. 给……投保，买保险", tip: "in- 联想 insurance（保险）" },
      { word: "assure", phonetic: "/əˈʃʊə(r)/", meaning: "v. 向（某人）保证，使放心", tip: "assure + 人 + of / that" },
    ],
    quiz: {
      sentence: "Double-checking every citation will ______ the accuracy of your paper.",
      answer: "ensure",
      translation: "逐条复核引文可以确保你论文的准确性。",
      explanation: "直接接「某事（the accuracy）」表示确保，用 ensure。",
    },
  },
  {
    id: "precede-proceed",
    title: "precede / proceed",
    category: "高频考研/雅思易混",
    words: [
      { word: "precede", phonetic: "/prɪˈsiːd/", meaning: "v. 在……之前发生，先于", tip: "pre- = 之前（先于）" },
      { word: "proceed", phonetic: "/prəˈsiːd/", meaning: "v. 继续进行，前进", tip: "pro- = 向前（继续推进）" },
    ],
    quiz: {
      sentence: "After a brief pause, the speaker decided to ______ with the presentation.",
      answer: "proceed",
      translation: "短暂暂停后，演讲者决定继续进行展示。",
      explanation: "固定搭配 proceed with 表示「继续进行」。",
    },
  },
  {
    id: "discrete-discreet",
    title: "discrete / discreet",
    category: "同音异形词",
    words: [
      { word: "discrete", phonetic: "/dɪˈskriːt/", meaning: "adj. 离散的，各自独立的", tip: "两个 e 被 t 隔开 → 分离独立的" },
      { word: "discreet", phonetic: "/dɪˈskriːt/", meaning: "adj. 谨慎的，守口如瓶的", tip: "两个 e 紧挨悄悄话 → 谨慎保密" },
    ],
    quiz: {
      sentence: "The dataset is divided into four ______ categories for statistical analysis.",
      answer: "discrete",
      translation: "该数据集被划分为四个各自独立的类别以便统计分析。",
      explanation: "学术统计里「互不重叠的独立类别」用 discrete。",
    },
  },
  {
    id: "eminent-imminent",
    title: "eminent / imminent",
    category: "读音形体双近",
    words: [
      { word: "eminent", phonetic: "/ˈemɪnənt/", meaning: "adj. 杰出的，著名的", tip: "e- 向外突出 → 杰出学者" },
      { word: "imminent", phonetic: "/ˈɪmɪnənt/", meaning: "adj. 迫在眉睫的，即将发生的", tip: "im- 迫近 → 危机/风暴迫近" },
    ],
    quiz: {
      sentence: "Meteorologists warned that a severe tropical storm was ______.",
      answer: "imminent",
      translation: "气象学家警告称一场强热带风暴即将来临。",
      explanation: "形容风暴、危险「迫在眉睫」用 imminent。",
    },
  },
  {
    id: "sensitive-sensible",
    title: "sensitive / sensible",
    category: "同根高频陷阱",
    words: [
      { word: "sensitive", phonetic: "/ˈsensətɪv/", meaning: "adj. 敏感的，体贴的，灵敏的", tip: "情绪/皮肤/传感器敏感" },
      { word: "sensible", phonetic: "/ˈsensəbl/", meaning: "adj. 明智的，合情理的", tip: "有 common sense → 明智稳妥" },
    ],
    quiz: {
      sentence: "Keeping an emergency fund is a very ______ financial decision.",
      answer: "sensible",
      translation: "保留一笔应急资金是非常明智的财务决定。",
      explanation: "形容决定「明智合理」用 sensible，不要误写成 sensitive。",
    },
  },
  {
    id: "historic-historical",
    title: "historic / historical",
    category: "同根形容词辨析",
    words: [
      { word: "historic", phonetic: "/hɪˈstɒrɪk/", meaning: "adj. 有重大历史意义的", tip: "historic moment / victory" },
      { word: "historical", phonetic: "/hɪˈstɒrɪkl/", meaning: "adj. 历史（学）的，与历史有关的", tip: "historical novel / research" },
    ],
    quiz: {
      sentence: "The peace treaty marked a truly ______ turning point for the region.",
      answer: "historic",
      translation: "这项和平条约标志着该地区一个真正具有历史意义的转折点。",
      explanation: "强调「具有重大历史意义」用 historic。",
    },
  },
  {
    id: "perspective-prospective",
    title: "perspective / prospective",
    category: "前缀一字之差",
    words: [
      { word: "perspective", phonetic: "/pəˈspektɪv/", meaning: "n. 视角，观点；透视法", tip: "per- 穿透看 → 观察视角" },
      { word: "prospective", phonetic: "/prəˈspektɪv/", meaning: "adj. 潜在的，未来的，预期的", tip: "pro- 向前看 → 潜在客户/未来学生" },
    ],
    quiz: {
      sentence: "The university hosts open days every autumn for ______ students.",
      answer: "prospective",
      translation: "这所大学每年秋天都会为潜在申请学生举办开放日。",
      explanation: "表示「未来的、潜在的」学生或客户用 prospective。",
    },
  },
  {
    id: "industrial-industrious",
    title: "industrial / industrious",
    category: "后缀一字之差",
    words: [
      { word: "industrial", phonetic: "/ɪnˈdʌstriəl/", meaning: "adj. 工业的，产业的", tip: "industrial revolution 工业革命" },
      { word: "industrious", phonetic: "/ɪnˈdʌstriəs/", meaning: "adj. 勤奋的，勤勉的", tip: "-ous 表人品特质 → 勤劳的" },
    ],
    quiz: {
      sentence: "Known for being remarkably ______, she completed the thesis ahead of schedule.",
      answer: "industrious",
      translation: "她以极其勤奋著称，提前完成了学位论文。",
      explanation: "形容人「勤奋努力」用 industrious。",
    },
  },
  {
    id: "stationary-stationery",
    title: "stationary / stationery",
    category: "同音异形词",
    words: [
      { word: "stationary", phonetic: "/ˈsteɪʃənri/", meaning: "adj. 静止的，不动的", tip: "a = stAnding（站着不动）" },
      { word: "stationery", phonetic: "/ˈsteɪʃənri/", meaning: "n. 文具，信纸", tip: "e = pEn / papEr（纸笔文具）" },
    ],
    quiz: {
      sentence: "The train remained completely ______ for twenty minutes due to a signal fault.",
      answer: "stationary",
      translation: "由于信号故障，列车完全静止了二十分钟。",
      explanation: "表示「静止不动」用带 a 的 stationary。",
    },
  },
  {
    id: "conscience-conscious",
    title: "conscience / conscious",
    category: "拼写高频重灾区",
    words: [
      { word: "conscience", phonetic: "/ˈkɒnʃəns/", meaning: "n. 良心，道德心", tip: "con + science（内心的道德标尺）" },
      { word: "conscious", phonetic: "/ˈkɒnʃəs/", meaning: "adj. 有意识的，清醒的", tip: "-ous 形容词 → 清醒的/意识到的" },
    ],
    quiz: {
      sentence: "Modern consumers are increasingly ______ of the carbon footprint of their purchases.",
      answer: "conscious",
      translation: "现代消费者越来越意识到自己购物行为带来的碳足迹。",
      explanation: "be conscious of 表示「意识到……」，需用形容词 conscious。",
    },
  },
  {
    id: "respectable-respectful-respective",
    title: "respectable / respectful / respective",
    category: "三胞胎高频词",
    words: [
      { word: "respectable", phonetic: "/rɪˈspektəbl/", meaning: "adj. 体面的，值得尊敬的", tip: "-able 值得被尊敬的" },
      { word: "respectful", phonetic: "/rɪˈspektfl/", meaning: "adj. 恭敬的，有礼貌的", tip: "-ful 充满敬意的（对别人）" },
      { word: "respective", phonetic: "/rɪˈspektɪv/", meaning: "adj. 各自的，分别的", tip: "in their respective fields 在各自领域" },
    ],
    quiz: {
      sentence: "After the conference, delegates returned to their ______ countries.",
      answer: "respective",
      translation: "会议结束后，代表们各自返回了自己的国家。",
      explanation: "表示「各自的、分别的」必须用 respective。",
    },
  },
  {
    id: "continual-continuous",
    title: "continual / continuous",
    category: "同根形容词辨析",
    words: [
      { word: "continual", phonetic: "/kənˈtɪnjuəl/", meaning: "adj. 频繁反复的（有间断）", tip: "反复发生：continual interruptions" },
      { word: "continuous", phonetic: "/kənˈtɪnjuəs/", meaning: "adj. 连续不断的（无间断）", tip: "一气呵成：continuous rain for 10 hours" },
    ],
    quiz: {
      sentence: "The machine requires a ______ power supply without even a one-second break.",
      answer: "continuous",
      translation: "这台机器需要不间断的持续供电，哪怕一秒都不能停。",
      explanation: "强调「毫无间断的持续」用 continuous。",
    },
  },
  {
    id: "altitude-attitude-aptitude",
    title: "altitude / attitude / aptitude",
    category: "形近三胞胎",
    words: [
      { word: "altitude", phonetic: "/ˈæltɪtjuːd/", meaning: "n. 海拔，高度", tip: "alt = 高（high altitude 高海拔）" },
      { word: "attitude", phonetic: "/ˈætɪtjuːd/", meaning: "n. 态度，看法", tip: "tt = 态度" },
      { word: "aptitude", phonetic: "/ˈæptɪtjuːd/", meaning: "n. 天资，才能，倾向", tip: "apt = 擅长 → 天赋才能" },
    ],
    quiz: {
      sentence: "Climbers often experience headaches when ascending rapidly to high ______.",
      answer: "altitude",
      translation: "登山者快速攀升至高海拔地区时常会出现头痛。",
      explanation: "表示「海拔高度」用 altitude。",
    },
  },
];

const CURATED_CONFUSABLE_GROUPS: ConfusableGroup[] = [
  ...BASE_CONFUSABLE_GROUPS,
  ...EXTRA_CONFUSABLE_GROUPS,
];

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const includeWrong = req.nextUrl.searchParams.get("fromWrong") === "1";

  // Mode A: Dynamic confusable cluster lookup for any specific word
  if (q) {
    const exact = searchAllWords(q, 5).find((w) => w.word.toLowerCase() === q.toLowerCase());
    const neighbors = findConfusableWords(q, 5);
    return NextResponse.json({
      success: true,
      data: {
        query: q,
        base: exact
          ? { word: exact.word, phonetic: exact.phonetic, meaning: exact.meaning }
          : { word: q, phonetic: "", meaning: "当前检索词" },
        neighbors,
      },
    });
  }

  // Mode B: Return curated groups + optional personalized confusable clusters from user's wrong words
  const dynamicGroups: ConfusableGroup[] = [];
  if (includeWrong) {
    const db = readDb();
    const user = getAuthUser(req, db);
    if (user) {
      const userWrongs = db.wrongWords.filter((w) => w.user_id === user.id).slice(0, 8);
      for (const ww of userWrongs) {
        const neighbors = findConfusableWords(ww.word, 3);
        if (!neighbors.length) continue;
        const words: ConfusableWordItem[] = [
          {
            word: ww.word,
            phonetic: ww.phonetic || "",
            meaning: ww.meaning || "",
            tip: `你的错词本（出错 ×${ww.wrong_count}）`,
          },
          ...neighbors.slice(0, 2).map((n) => ({
            word: n.word,
            phonetic: n.phonetic || "",
            meaning: n.meaning || "",
            tip: `仅差 ${n.distance} 个字母的形近词`,
          })),
        ];
        dynamicGroups.push({
          id: `wrong_${ww.id}`,
          title: words.map((x) => x.word).join(" / "),
          category: "我的错词形近组",
          words,
          quiz: {
            sentence: `选出表示「${(ww.meaning || "").slice(0, 32)}」的正确拼写：`,
            answer: ww.word,
            translation: `${ww.word} ${ww.phonetic || ""} — ${ww.meaning}`,
            explanation: `你曾在错词本里写错过 ${ww.word}，注意区分它与 ${neighbors
              .slice(0, 2)
              .map((n) => n.word)
              .join(" / ")} 的细微拼写差异。`,
          },
        });
      }
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      groups: [...dynamicGroups, ...CURATED_CONFUSABLE_GROUPS],
      curated_count: CURATED_CONFUSABLE_GROUPS.length,
      personalized_count: dynamicGroups.length,
    },
  });
}
