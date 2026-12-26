"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Filter,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";
import { EXTRA_PREDICTION_QUESTIONS } from "@/lib/ielts-prediction-extra";

interface PredictionOption {
  id: string;
  label: string;
  valid: boolean;
  reason: string;
}

interface PredictionQuestion {
  id: number;
  section: "Part 1" | "Part 2" | "Part 3" | "Part 4";
  topic: string;
  limitHint: string;
  beforeBlank: string;
  afterBlank: string;
  answer: string;
  altAnswers?: string[];
  fullSentence: string;
  tip: string;
  options: PredictionOption[];
}

const BASE_QUESTIONS: PredictionQuestion[] = [
  {
    id: 1,
    section: "Part 1",
    topic: "校园住宿咨询",
    limitHint: "ONE WORD AND/OR A NUMBER",
    beforeBlank: "The refundable deposit for the bicycle locker is ",
    afterBlank: " paid in cash at reception.",
    answer: "$45",
    altAnswers: ["45 dollars", "forty-five dollars"],
    fullSentence: "The refundable deposit for the bicycle locker is $45 paid in cash at reception.",
    tip: "看到 deposit / cost / fee / paid in cash，空位几乎必然是具体金额（带货币符号或数字+货币单位）。",
    options: [
      { id: "amount", label: "金额 / 数字（如 $45）", valid: true, reason: "deposit + paid in cash 明确限定空位为金额。" },
      { id: "person", label: "人名 / 姓氏", valid: false, reason: "押金不可能是人名。" },
      { id: "adj", label: "形容词（如 expensive）", valid: false, reason: "后面紧跟 paid in cash，需要具体数值而非泛泛形容词。" },
      { id: "date", label: "具体日期（如 12 May）", valid: false, reason: "句意问的是押金数额，不是日期。" },
    ],
  },
  {
    id: 2,
    section: "Part 1",
    topic: "健身中心会员登记",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "New members must bring a valid ",
    afterBlank: " to collect their access card.",
    answer: "passport",
    altAnswers: ["photograph", "ID"],
    fullSentence: "New members must bring a valid passport to collect their access card.",
    tip: "空位前是不定冠词 a + 形容词 valid，语法上锁定「单数可数名词」，语义上属于证件/凭证类物品。",
    options: [
      { id: "sing_noun", label: "单数可数名词（证件/物品）", valid: true, reason: "a valid ___ 在语法上严格要求单数可数名词。" },
      { id: "pl_noun", label: "复数名词（如 documents）", valid: false, reason: "前面有冠词 a，不能直接填复数名词。" },
      { id: "verb", label: "动词原形", valid: false, reason: "形容词 valid 后不能接动词原形。" },
      { id: "uncountable", label: "不可数名词（如 information）", valid: false, reason: "前面有不定冠词 a，排除不可数名词。" },
    ],
  },
  {
    id: 3,
    section: "Part 1",
    topic: "海滨博物馆导览",
    limitHint: "ONE WORD AND/OR A NUMBER",
    beforeBlank: "The free shuttle departs every ",
    afterBlank: " from the main railway station.",
    answer: "15 minutes",
    altAnswers: ["15 mins", "fifteen minutes"],
    fullSentence: "The free shuttle departs every 15 minutes from the main railway station.",
    tip: "departs every ___ 是雅思 Part 1 最高频班车频率句型，必考「时间间隔（数字+时间单位）」或「星期几」。",
    options: [
      { id: "interval", label: "时间间隔（如 15 minutes / hour）", valid: true, reason: "departs every ___ 典型表达发车时间间隔。" },
      { id: "weekday", label: "周期时间词（如 Tuesday / morning）", valid: true, reason: "语法上 every Tuesday / every morning 同样可以合法填入空位。" },
      { id: "place", label: "地点 / 建筑名称", valid: false, reason: "地点已在后面的 from the main railway station 给出。" },
      { id: "adj", label: "形容词", valid: false, reason: "every 后需要接时间/频率名词表达。" },
    ],
  },
  {
    id: 4,
    section: "Part 2",
    topic: "湿地公园生态介绍",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Visitors can observe rare water birds from the wooden ",
    afterBlank: " overlooking the lake.",
    answer: "tower",
    altAnswers: ["platform", "bridge"],
    fullSentence: "Visitors can observe rare water birds from the wooden tower overlooking the lake.",
    tip: "from the wooden ___ overlooking the lake：材质 wooden 修饰建筑/设施名词，且能俯瞰湖面，锁定「具体场所/建筑物名词」。",
    options: [
      { id: "structure", label: "建筑物 / 观景设施名词", valid: true, reason: "wooden 修饰人造设施，from + overlooking 锁定观景地点。" },
      { id: "sing_noun", label: "单数名词（符合 the wooden ___）", valid: true, reason: "结合语境多为单数具体设施名（如 tower / platform）。" },
      { id: "num", label: "百分比或数字", valid: false, reason: "wooden 后不可能接纯数字。" },
      { id: "adv", label: "副词", valid: false, reason: "介词 from + the + 形容词后必须接名词。" },
    ],
  },
  {
    id: 5,
    section: "Part 2",
    topic: "社区志愿服务项目",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Volunteers are encouraged to wear comfortable ",
    afterBlank: " because the trail can be muddy.",
    answer: "boots",
    altAnswers: ["shoes", "clothes"],
    fullSentence: "Volunteers are encouraged to wear comfortable boots because the trail can be muddy.",
    tip: "wear comfortable ___ 且前面无冠词 a/an，说明空位只能是「复数可数名词（鞋袜/衣物）」或「不可数名词（clothing）」。",
    options: [
      { id: "pl_wear", label: "复数名词（鞋履/衣物类，如 boots）", valid: true, reason: "无冠词 a 且搭配 wear comfortable，典型考复数衣物鞋履。" },
      { id: "uncount_wear", label: "不可数名词（如 clothing / footwear）", valid: true, reason: "语法上不可数总称词同样无需冠词，完全合法。" },
      { id: "sing_wear", label: "单数可数名词（如 coat / shoe）", valid: false, reason: "前面缺少冠词 a，单数可数名词不符合语法。" },
      { id: "verb_ing", label: "动名词（-ing）", valid: false, reason: "wear comfortable 后必须接穿着物品名词。" },
    ],
  },
  {
    id: 6,
    section: "Part 3",
    topic: "学术论文开题讨论",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Both students agree that the initial survey had an overly small ",
    afterBlank: " to draw reliable conclusions.",
    answer: "sample",
    altAnswers: ["scope", "budget"],
    fullSentence: "Both students agree that the initial survey had an overly small sample to draw reliable conclusions.",
    tip: "an overly small ___ 明确锁定单数可数名词；结合 survey + reliable conclusions，在科研语境中高度指向 sample（样本）/ scale（规模）。",
    options: [
      { id: "sing_academic", label: "单数可数名词（科研概念，如 sample）", valid: true, reason: "an + overly small 锁定单数可数名词，且与 survey 搭配紧密。" },
      { id: "pl_noun", label: "复数名词（如 participants）", valid: false, reason: "前面有不定冠词 an，不能填复数名词。" },
      { id: "adj", label: "形容词", valid: false, reason: "small 已经是形容词，后面缺少中心名词。" },
      { id: "person", label: "具体人名", valid: false, reason: "语境讨论研究局限，不可能是人名。" },
    ],
  },
  {
    id: 7,
    section: "Part 3",
    topic: "历史课程田野调查",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Dr. Patel recommends comparing the newspaper archive with local ",
    afterBlank: " from the same decade.",
    answer: "diaries",
    altAnswers: ["records", "letters", "maps"],
    fullSentence: "Dr. Patel recommends comparing the newspaper archive with local diaries from the same decade.",
    tip: "comparing A with local ___：前无冠词，且与 newspaper archive 形成并列对比，必考「史料/文献类复数名词或不可数名词」。",
    options: [
      { id: "pl_source", label: "复数名词（文献/记录类，如 diaries / records）", valid: true, reason: "与 newspaper archive 并列且无冠词，复数文献词最契合。" },
      { id: "uncount_source", label: "不可数名词（如 evidence / data）", valid: true, reason: "语法上 local evidence / local data 同样完全成立。" },
      { id: "verb", label: "动词过去式", valid: false, reason: "介词 with + 形容词 local 后必须接名词。" },
      { id: "number", label: "具体年份数字", valid: false, reason: "年份概念已在 from the same decade 中出现。" },
    ],
  },
  {
    id: 8,
    section: "Part 4",
    topic: "城市微气候讲座",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Planting street trees can significantly reduce summer ",
    afterBlank: " in densely built districts.",
    answer: "temperatures",
    altAnswers: ["heat", "pollution"],
    fullSentence: "Planting street trees can significantly reduce summer temperatures in densely built districts.",
    tip: "reduce summer ___：动词 reduce 后接负面/可量化现象，且前无冠词，因此「不可数名词（heat/noise）」与「复数名词（temperatures/emissions）」均合法。",
    options: [
      { id: "uncount_phen", label: "不可数名词（如 heat / noise / pollution）", valid: true, reason: "reduce summer + 不可数环境名词语法语义双匹配。" },
      { id: "pl_phen", label: "复数名词（如 temperatures / emissions）", valid: true, reason: "无冠词时复数名词也是雅思 Part 4 最常见答案形态。" },
      { id: "sing_phen", label: "单数可数名词（如 building）", valid: false, reason: "无冠词不能直接填单数可数名词。" },
      { id: "adj", label: "形容词（如 hot）", valid: false, reason: "reduce 是及物动词，需要名词作宾语。" },
    ],
  },
  {
    id: 9,
    section: "Part 4",
    topic: "古代航海技术讲座",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Early Pacific navigators relied heavily on ocean ",
    afterBlank: " and star patterns to steer their canoes.",
    answer: "currents",
    altAnswers: ["swells", "winds"],
    fullSentence: "Early Pacific navigators relied heavily on ocean currents and star patterns to steer their canoes.",
    tip: "and 连接平行结构：ocean ___ and star patterns，右侧是复数名词 patterns，左侧高度对称预判「自然现象类复数名词（currents / waves / winds）」。",
    options: [
      { id: "pl_nature", label: "复数名词（与 star patterns 并列对称）", valid: true, reason: "A and B 平行结构中，复数名词最符合对称性与无冠词语法。" },
      { id: "uncount_nature", label: "不可数名词（如 wildlife / weather）", valid: true, reason: "语法上 ocean + 不可数名词也能与 star patterns 并列。" },
      { id: "verb", label: "动词原形", valid: false, reason: "relied on 后需接名词短语。" },
      { id: "ord", label: "序数词（如 1st）", valid: false, reason: "与航海导航依据语义不符。" },
    ],
  },
  {
    id: 10,
    section: "Part 4",
    topic: "生物仿生学讲座",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Engineers copied the kingfisher's beak to make high-speed trains much ",
    afterBlank: " when entering tunnels.",
    answer: "quieter",
    altAnswers: ["faster", "smoother"],
    fullSentence: "Engineers copied the kingfisher's beak to make high-speed trains much quieter when entering tunnels.",
    tip: "make + 宾语 + much + ___：make sb./sth. + adj. 句型叠加程度副词 much，语法铁律锁定「形容词比较级（-er）」！",
    options: [
      { id: "comp_adj", label: "形容词比较级（如 quieter / faster）", valid: true, reason: "much 修饰形容词时只能接比较级，这是极强的语法信号。" },
      { id: "noun", label: "普通名词", valid: false, reason: "much 后接可数名词或单数形容词原级均不合搭配。" },
      { id: "base_adj", label: "形容词原级（如 quiet）", valid: false, reason: "不能说 much quiet，必须用比较级 quieter。" },
      { id: "date", label: "日期或数字", valid: false, reason: "与 make trains much ___ 句法冲突。" },
    ],
  },
  {
    id: 11,
    section: "Part 1",
    topic: "社区诊所预约",
    limitHint: "ONE WORD AND/OR A NUMBER",
    beforeBlank: "Patient's residential address: 28 ",
    afterBlank: " Avenue, Northbridge.",
    answer: "Hawthorn",
    altAnswers: ["Maple", "Oakwood"],
    fullSentence: "Patient's residential address: 28 Hawthorn Avenue, Northbridge.",
    tip: "数字 + ___ + Avenue / Road / Street 必考「街道专有名词」，听音时做好听拼写（spelling）的准备！",
    options: [
      { id: "street", label: "街道专有名词（可能需要听字母拼写）", valid: true, reason: "28 ___ Avenue 是最经典的英式地址格式，中间为街名。" },
      { id: "postcode", label: "邮编（如 NW3 4AB）", valid: false, reason: "邮编位于地址末尾，不会夹在门牌号和 Avenue 之间。" },
      { id: "verb", label: "动词过去式", valid: false, reason: "地址栏不填动词。" },
      { id: "price", label: "货币金额", valid: false, reason: "与居住地址无关。" },
    ],
  },
  {
    id: 12,
    section: "Part 1",
    topic: "暑期帆船体验课",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Course price includes wetsuit, life jacket, and hot ",
    afterBlank: " after sailing.",
    answer: "lunch",
    altAnswers: ["drinks", "soup", "snacks"],
    fullSentence: "Course price includes wetsuit, life jacket, and hot lunch after sailing.",
    tip: "hot ___ after sailing 且前无冠词，锁定「不可数饮食名词（lunch / soup / tea）」或「复数饮食名词（drinks / snacks）」。",
    options: [
      { id: "food_uncount", label: "不可数餐饮名词（如 lunch / soup / coffee）", valid: true, reason: "hot 修饰餐饮且无冠词，不可数食物/饮品最自然。" },
      { id: "food_pl", label: "复数餐饮名词（如 drinks / meals / snacks）", valid: true, reason: "语法上 hot drinks / hot meals 同样完全合法。" },
      { id: "sing_eq", label: "单数可数装备词（如 helmet）", valid: false, reason: "前面没有冠词 a，且 hot 不修饰装备。" },
      { id: "adv", label: "副词", valid: false, reason: "hot 是形容词，后需接中心名词。" },
    ],
  },
  {
    id: 13,
    section: "Part 1",
    topic: "图书证遗失补办",
    limitHint: "ONE WORD AND/OR A NUMBER",
    beforeBlank: "The replacement card will be ready to collect on ",
    afterBlank: " afternoon.",
    answer: "Thursday",
    altAnswers: ["Friday", "Tuesday"],
    fullSentence: "The replacement card will be ready to collect on Thursday afternoon.",
    tip: "on ___ afternoon 必考「星期几（Monday–Sunday）」或具体某一天，注意不要把字母拼错（尤其是 Wednesday / Thursday / Tuesday）！",
    options: [
      { id: "weekday", label: "星期名词（如 Thursday / Friday）", valid: true, reason: "介词 on + ___ + afternoon 几乎 100% 考星期几。" },
      { id: "month", label: "月份（如 October）", valid: false, reason: "月份用 in October，不与 afternoon 直接搭配。" },
      { id: "place", label: "楼层或房间号", valid: false, reason: "afternoon 前需要时间词而非地点。" },
      { id: "adj", label: "形容词（如 sunny）", valid: false, reason: "取卡时间需要明确星期几而非天气形容词。" },
    ],
  },
  {
    id: 14,
    section: "Part 1",
    topic: "二手家具集市",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "The antique dining table is made of solid ",
    afterBlank: " with six matching chairs.",
    answer: "oak",
    altAnswers: ["pine", "wood", "mahogany"],
    fullSentence: "The antique dining table is made of solid oak with six matching chairs.",
    tip: "made of solid ___ 考家具/工艺品材质（不可数材质名词：oak / pine / wood / brass / silver）。",
    options: [
      { id: "material", label: "不可数材质名词（如 oak / wood / steel）", valid: true, reason: "made of solid ___ 典型考查木材或金属材质。" },
      { id: "pl_people", label: "职业复数名词", valid: false, reason: "made of 后接材料而非人物。" },
      { id: "date", label: "具体年份", valid: false, reason: "solid 后接材质名词，不接年份。" },
      { id: "verb_ing", label: "动词 -ing", valid: false, reason: "不符合 made of solid + 材质搭配。" },
    ],
  },
  {
    id: 15,
    section: "Part 2",
    topic: "古城艺术节导览",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Families with young children should avoid the evening ",
    afterBlank: " because of loud fireworks.",
    answer: "parade",
    altAnswers: ["concert", "show", "performance"],
    fullSentence: "Families with young children should avoid the evening parade because of loud fireworks.",
    tip: "the evening ___ 锁定单数活动/演出名词，结合后面的 fireworks，指向户外节庆活动（parade / concert / carnival）。",
    options: [
      { id: "event_sing", label: "单数活动/演出名词（如 parade / concert）", valid: true, reason: "the evening ___ + loud fireworks 明确指向晚间节庆活动。" },
      { id: "event_pl", label: "复数活动名词（如 concerts / shows）", valid: true, reason: "语法上 the evening concerts 同样可以合法填入空位。" },
      { id: "adj", label: "形容词", valid: false, reason: "avoid 后需要宾语名词。" },
      { id: "num", label: "纯数字", valid: false, reason: "evening 后不会接纯数字作宾语。" },
    ],
  },
  {
    id: 16,
    section: "Part 2",
    topic: "植物园温室改造",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "The glass roof was replaced to improve natural ",
    afterBlank: " for tropical plants.",
    answer: "ventilation",
    altAnswers: ["lighting", "humidity", "drainage"],
    fullSentence: "The glass roof was replaced to improve natural ventilation for tropical plants.",
    tip: "improve natural ___ for plants：无冠词，锁定「不可数环境条件名词（ventilation / light / drainage / humidity）」。",
    options: [
      { id: "env_uncount", label: "不可数环境条件名词（如 ventilation / light）", valid: true, reason: "improve natural ___ + 无冠词，典型考通风/采光/排水等不可数名词。" },
      { id: "pl_noun", label: "复数名词（如 conditions / habitats）", valid: true, reason: "语法上 improve natural conditions 也完全合法。" },
      { id: "sing_noun", label: "单数可数名词（如 window）", valid: false, reason: "缺少冠词 a/the，不可填单数可数名词。" },
      { id: "person", label: "人名或职位", valid: false, reason: "natural 不修饰人名。" },
    ],
  },
  {
    id: 17,
    section: "Part 2",
    topic: "电台职场播客",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "All new apprentices spend their first month shadowing a senior ",
    afterBlank: " on site.",
    answer: "engineer",
    altAnswers: ["technician", "architect", "manager"],
    fullSentence: "All new apprentices spend their first month shadowing a senior engineer on site.",
    tip: "shadowing a senior ___：a + senior 铁定锁定「单数职业/岗位人物名词」。",
    options: [
      { id: "job_sing", label: "单数职业/职位名词（如 engineer / designer）", valid: true, reason: "shadow a senior ___ 意为跟随资深从业者见习，锁定单数职业名词。" },
      { id: "job_pl", label: "复数职业名词（如 engineers）", valid: false, reason: "前面有不定冠词 a，排除复数。" },
      { id: "place", label: "城市名称", valid: false, reason: "senior 不修饰城市名。" },
      { id: "verb", label: "动词原形", valid: false, reason: "a senior 后必须接单数可数名词。" },
    ],
  },
  {
    id: 18,
    section: "Part 2",
    topic: "市中心交通新政",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Delivery vans are prohibited from entering the historic zone during ",
    afterBlank: " hours.",
    answer: "peak",
    altAnswers: ["business", "morning", "shopping"],
    fullSentence: "Delivery vans are prohibited from entering the historic zone during peak hours.",
    tip: "during ___ hours 是高频固定搭配，空位需要「限定词/形容词/名词定语」（peak / rush / office / business / daytime）。",
    options: [
      { id: "mod_hours", label: "修饰 hours 的定语词（如 peak / business / morning）", valid: true, reason: "during ___ hours 需要时间属性限定词修饰 hours。" },
      { id: "verb_past", label: "动词过去式", valid: false, reason: "不能直接放在 during 与 hours 之间。" },
      { id: "adv", label: "方式副词（如 quickly）", valid: false, reason: "副词不能直接修饰名词 hours。" },
      { id: "currency", label: "金额数字", valid: false, reason: "与限行时段无关。" },
    ],
  },
  {
    id: 19,
    section: "Part 3",
    topic: "心理学实验设计",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "The tutor warns that asking leading questions could introduce ",
    afterBlank: " into the interview data.",
    answer: "bias",
    altAnswers: ["errors", "distortion", "noise"],
    fullSentence: "The tutor warns that asking leading questions could introduce bias into the interview data.",
    tip: "introduce ___ into data：科研实验高频搭配，考查「负面干扰类不可数名词（bias / distortion）」或「复数名词（errors）」。",
    options: [
      { id: "uncount_sci", label: "不可数科研术语（如 bias / distortion）", valid: true, reason: "introduce bias into data 是雅思 Part 3/4 极高频学术搭配。" },
      { id: "pl_sci", label: "复数名词（如 errors / flaws）", valid: true, reason: "无冠词时 introduce errors into data 语法语义均通顺。" },
      { id: "adj", label: "形容词（如 biased）", valid: false, reason: "introduce 是及物动词，需要名词宾语。" },
      { id: "sing_sci", label: "单数可数名词（如 mistake）", valid: false, reason: "缺少冠词 a，单数可数名词不合法。" },
    ],
  },
  {
    id: 20,
    section: "Part 3",
    topic: "可持续包装课题",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Seaweed film dissolves rapidly, yet its high production ",
    afterBlank: " prevents mass adoption.",
    answer: "cost",
    altAnswers: ["expense", "price", "complexity"],
    fullSentence: "Seaweed film dissolves rapidly, yet its high production cost prevents mass adoption.",
    tip: "注意后面的单数动词 prevents！说明空位主语必须是「单数名词或不可数名词」（production cost / expense），直接排除复数 costs！",
    options: [
      { id: "sing_uncount", label: "单数或不可数名词（如 cost / expense）", valid: true, reason: "谓语动词 prevents 为第三人称单数，严格要求主语为单数或不可数名词！" },
      { id: "pl_noun", label: "复数名词（如 costs / prices）", valid: false, reason: "主谓一致陷阱！后面的动词是 prevents（单数），填入复数会语法错误。" },
      { id: "adj", label: "形容词（如 expensive）", valid: false, reason: "its high production 后缺少中心名词作主语。" },
      { id: "verb", label: "动词原形", valid: false, reason: "不能作 prevents 的主语。" },
    ],
  },
  {
    id: 21,
    section: "Part 3",
    topic: "建筑声学汇报",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "To test how sound bounces off curved ceilings, they built a scale ",
    afterBlank: " out of cardboard.",
    answer: "model",
    altAnswers: ["replica", "prototype"],
    fullSentence: "To test how sound bounces off curved ceilings, they built a scale model out of cardboard.",
    tip: "a scale ___ out of cardboard：a + scale 固定搭配锁定单数名词 model / replica。",
    options: [
      { id: "sing_obj", label: "单数可数名词（如 model / replica）", valid: true, reason: "build a scale model 是建筑与工程类固定高频搭配。" },
      { id: "pl_obj", label: "复数名词（如 models）", valid: false, reason: "前面有不定冠词 a，排除复数。" },
      { id: "uncount", label: "不可数材料词（如 paper）", valid: false, reason: "前面有 a 且材料已在后面的 out of cardboard 给出。" },
      { id: "adv", label: "副词", valid: false, reason: "a scale 后必须接单数名词。" },
    ],
  },
  {
    id: 22,
    section: "Part 3",
    topic: "语言习得研讨",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Children exposed to two languages early tend to show stronger cognitive ",
    afterBlank: " in problem-solving tasks.",
    answer: "flexibility",
    altAnswers: ["control", "skills", "abilities"],
    fullSentence: "Children exposed to two languages early tend to show stronger cognitive flexibility in problem-solving tasks.",
    tip: "show stronger cognitive ___：形容词比较级 + 学术形容词后接「抽象不可数能力名词（flexibility / control）」或「复数名词（skills）」。",
    options: [
      { id: "abs_uncount", label: "抽象不可数名词（如 flexibility / control）", valid: true, reason: "cognitive flexibility / control 是心理学与教育学经典表达。" },
      { id: "abs_pl", label: "复数能力名词（如 skills / abilities）", valid: true, reason: "无冠词时 cognitive skills 同样完全符合语法与语义。" },
      { id: "verb", label: "动词原形", valid: false, reason: "stronger cognitive 后必须接名词。" },
      { id: "date", label: "时间或年份", valid: false, reason: "与认知能力语义不符。" },
    ],
  },
  {
    id: 23,
    section: "Part 4",
    topic: "深海热泉生态讲座",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Instead of sunlight, bacteria near hydrothermal vents derive energy from ",
    afterBlank: " dissolved in the water.",
    answer: "minerals",
    altAnswers: ["chemicals", "sulfur", "compounds"],
    fullSentence: "Instead of sunlight, bacteria near hydrothermal vents derive energy from minerals dissolved in the water.",
    tip: "derive energy from ___ dissolved in water：能溶解在水中的化学物质，且前无冠词，必为「复数物质名词（minerals / chemicals）」或「不可数物质名词（sulfur / methane）」。",
    options: [
      { id: "pl_chem", label: "复数物质名词（如 minerals / chemicals）", valid: true, reason: "无冠词且后接过去分词 dissolved，复数化学物质最贴切。" },
      { id: "uncount_chem", label: "不可数物质名词（如 sulfur / gas / salt）", valid: true, reason: "语法与科学常识上不可数化学元素同样合法。" },
      { id: "sing_chem", label: "单数可数名词（如 rock）", valid: false, reason: "缺少冠词，且 rock 不会 dissolved in water。" },
      { id: "adj", label: "形容词", valid: false, reason: "介词 from 后需要名词作宾语。" },
    ],
  },
  {
    id: 24,
    section: "Part 4",
    topic: "工业革命制陶史",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Canal networks enabled pottery factories to transport fragile goods with far less ",
    afterBlank: " than horse-drawn carts.",
    answer: "breakage",
    altAnswers: ["damage", "loss", "delay"],
    fullSentence: "Canal networks enabled pottery factories to transport fragile goods with far less breakage than horse-drawn carts.",
    tip: "关键语法锁死信号：**less + 不可数名词**！（可数复数要用 fewer，因此看到 far less 立刻锁定不可数名词 breakage / damage / cost！）",
    options: [
      { id: "uncount_less", label: "不可数名词（如 damage / breakage / delay）", valid: true, reason: "far less 后面语法上严格要求不可数名词！" },
      { id: "pl_fewer", label: "复数可数名词（如 accidents / delays）", valid: false, reason: "语法陷阱：复数可数名词应搭配 fewer 而非 less。" },
      { id: "adj", label: "形容词（如 broken）", valid: false, reason: "with far less 后缺少名词宾语。" },
      { id: "person", label: "职业人物名", valid: false, reason: "语境谈易碎品运输损耗，非人物。" },
    ],
  },
  {
    id: 25,
    section: "Part 4",
    topic: "极地冰芯气候研究",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Tiny air bubbles trapped inside Antarctic ice preserve an accurate record of past ",
    afterBlank: " levels.",
    answer: "carbon",
    altAnswers: ["oxygen", "methane", "pollution"],
    fullSentence: "Tiny air bubbles trapped inside Antarctic ice preserve an accurate record of past carbon levels.",
    tip: "past ___ levels：修饰 levels 的定语名词（气体/化学成分名：carbon / methane / oxygen / CO2），常为单数或不可数名词作定语。",
    options: [
      { id: "noun_mod", label: "物质/气体定语名词（如 carbon / oxygen / methane）", valid: true, reason: "air bubbles + past ___ levels 高度指向大气成分名词作定语。" },
      { id: "verb_past", label: "动词过去式", valid: false, reason: "不能放在 past 与 levels 之间。" },
      { id: "adv", label: "副词", valid: false, reason: "副词不能直接修饰名词 levels。" },
      { id: "ord", label: "序数词（如 3rd）", valid: false, reason: "与冰芯气泡记录大气成分语义不符。" },
    ],
  },
  {
    id: 26,
    section: "Part 4",
    topic: "古代图书馆建筑史",
    limitHint: "ONE WORD ONLY",
    beforeBlank: "Thick limestone walls helped keep the manuscript vaults cool and ",
    afterBlank: " throughout the Mediterranean summer.",
    answer: "dry",
    altAnswers: ["dark", "stable", "quiet"],
    fullSentence: "Thick limestone walls helped keep the manuscript vaults cool and dry throughout the Mediterranean summer.",
    tip: "keep + 宾语 + cool and ___：and 连接并列形容词原级，结合保护手稿（manuscript vaults），锁定环境状态形容词（dry / dark / stable）。",
    options: [
      { id: "adj_env", label: "形容词原级（与 cool 并列，如 dry / dark）", valid: true, reason: "cool and ___ 平行结构锁定形容词原级，描述手稿保存环境。" },
      { id: "noun", label: "复数名词", valid: false, reason: "无法与形容词 cool 构成对称并列。" },
      { id: "adv", label: "副词（如 dryly）", valid: false, reason: "keep sth. + adj. 宾补结构不用副词。" },
      { id: "num", label: "百分比数字", valid: false, reason: "语法与搭配均不成立。" },
    ],
  },
];

const QUESTIONS: PredictionQuestion[] = [
  ...BASE_QUESTIONS,
  ...EXTRA_PREDICTION_QUESTIONS,
];

export default function AnswerPredictionPage() {
  const [sectionFilter, setSectionFilter] = useState<"ALL" | "Part 1" | "Part 2" | "Part 3" | "Part 4">("ALL");
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [records, setRecords] = useState<{ id: number; passed: boolean; picked: string[] }[]>([]);
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [autoPlayOnReveal, setAutoPlayOnReveal] = useState(true);

  const activeList = useMemo(() => {
    const bySection =
      sectionFilter === "ALL"
        ? QUESTIONS
        : QUESTIONS.filter((q) => q.section === sectionFilter);
    if (!onlyWrongMode) return bySection;
    const wrongIds = new Set(records.filter((r) => !r.passed).map((r) => r.id));
    const filtered = bySection.filter((q) => wrongIds.has(q.id));
    return filtered.length ? filtered : bySection;
  }, [onlyWrongMode, records, sectionFilter]);

  const current = activeList[idx] || activeList[0];
  const isFinished = idx >= activeList.length;

  const toggleOpt = (id: string) => {
    if (submitted) return;
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    if (!current || submitted || selected.length === 0) return;
    const validIds = current.options.filter((o) => o.valid).map((o) => o.id).sort();
    const pickedSorted = [...selected].sort();
    const passed =
      validIds.length === pickedSorted.length &&
      validIds.every((v, i) => v === pickedSorted[i]);
    playFeedbackTone(passed ? "correct" : "wrong");
    setSubmitted(true);
    if (autoPlayOnReveal) {
      window.setTimeout(() => {
        speakWord(current.fullSentence, { accent: "en-GB", rate: 0.95 });
      }, 260);
    }
    setRecords((prev) => {
      const rest = prev.filter((r) => r.id !== current.id);
      return [...rest, { id: current.id, passed, picked: selected }];
    });
  };

  const handleNext = () => {
    setSubmitted(false);
    setSelected([]);
    setIdx((n) => n + 1);
  };

  const restart = (wrongOnly = false) => {
    setOnlyWrongMode(wrongOnly);
    setIdx(0);
    setSelected([]);
    setSubmitted(false);
    if (!wrongOnly) setRecords([]);
  };

  const passedCount = records.filter((r) => r.passed).length;
  const wrongCount = records.filter((r) => !r.passed).length;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#52525b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> 返回首页
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#101113] sm:text-2xl">
              雅思听力 · 答案词预判训练
            </h1>
            <p className="text-xs text-[#696a6d]">
              听录音前先凭空位前后语法与语境线索，多选锁定所有合法的词性与答案类别
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-full bg-black/[0.05] p-1">
            {(["ALL", "Part 1", "Part 2", "Part 3", "Part 4"] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setSectionFilter(sec);
                  setIdx(0);
                  setSelected([]);
                  setSubmitted(false);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  sectionFilter === sec ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                }`}
              >
                {sec === "ALL" ? `全部 (${QUESTIONS.length})` : sec}
              </button>
            ))}
          </div>
          <span className="glass-pill rounded-full px-3 py-1.5 text-[#52525b]">
            已达标 <strong className="text-emerald-700">{passedCount}</strong> / {QUESTIONS.length}
          </span>
          {wrongCount > 0 && (
            <button
              type="button"
              onClick={() => restart(true)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-amber-500/15 px-3 font-medium text-amber-900"
            >
              <Filter className="h-3.5 w-3.5" /> 仅刷错题 ({wrongCount})
            </button>
          )}
        </div>
      </div>

      {!isFinished && current ? (
        <section className="glass-panel rounded-[32px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#0066d6]/12 px-3 py-1 font-semibold text-[#0055b8]">
                {current.section} · {current.topic}
              </span>
              <span className="rounded-full bg-black/[0.05] px-2.5 py-1 font-mono text-[11px] text-[#52525b]">
                {current.limitHint}
              </span>
            </div>
            <span className="font-mono text-[#696a6d]">
              {idx + 1} / {activeList.length}
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
            <div
              className="h-full rounded-full bg-[#0066d6] transition-all"
              style={{ width: `${Math.round(((idx + 1) / activeList.length) * 100)}%` }}
            />
          </div>

          {/* Context Question Card + Real British Neural TTS Audio Controls */}
          <div className="mt-5 rounded-[24px] border border-white/75 bg-white/75 p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[#696a6d]">
                题干语境（先看语法预判，也可随时播放英音真题原句听辨）：
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakWord(current.fullSentence, { accent: "en-GB", rate: 0.95 })}
                  className="glass-pill-blue inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#1759a8]"
                >
                  <Volume2 className="h-3 w-3" /> 听英音原句
                </button>
                <button
                  type="button"
                  onClick={() => speakWord(current.fullSentence, { accent: "en-GB", rate: 0.75 })}
                  className="glass-pill inline-flex h-7 items-center rounded-full px-2.5 font-mono text-[10.5px] font-medium text-[#52525b]"
                >
                  0.75x 慢读
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1 pl-1 text-[10.5px] text-[#696a6d]">
                  <input
                    type="checkbox"
                    checked={autoPlayOnReveal}
                    onChange={(e) => setAutoPlayOnReveal(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#0066d6]"
                  />
                  核对后自动播音
                </label>
              </div>
            </div>
            <p className="mt-3 font-en-display text-lg leading-relaxed text-[#101113] sm:text-xl">
              {current.beforeBlank}
              <span className="mx-1 inline-block min-w-[96px] rounded-lg border-b-2 border-[#0066d6] bg-[#0066d6]/[0.09] px-3 py-0.5 text-center font-semibold text-[#0055b8]">
                {submitted ? current.answer : "________"}
              </span>
              {current.afterBlank}
            </p>
          </div>

          {/* Multi-select Options */}
          <div className="mt-5">
            <p className="text-xs font-medium text-[#696a6d]">
              请选择所有在<strong>语法和语义上都可以填入空位</strong>的选项（支持多选）：
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {current.options.map((opt) => {
                const isPicked = selected.includes(opt.id);
                let cardStyle =
                  "border-black/[0.08] bg-white/80 hover:border-[#1d1d1f] hover:bg-white";
                let badge: string | null = null;
                let badgeCls = "";

                if (!submitted && isPicked) {
                  cardStyle = "border-[#0066d6] bg-[#0066d6]/[0.08] shadow-2xs";
                } else if (submitted) {
                  if (opt.valid && isPicked) {
                    cardStyle = "border-emerald-500 bg-emerald-500/[0.1]";
                    badge = "已选 · 正确";
                    badgeCls = "bg-emerald-600 text-white";
                  } else if (opt.valid && !isPicked) {
                    cardStyle = "border-amber-500 bg-amber-500/[0.1]";
                    badge = "漏选 · 符合空位要求";
                    badgeCls = "bg-amber-600 text-white";
                  } else if (!opt.valid && isPicked) {
                    cardStyle = "border-red-500 bg-red-500/[0.1]";
                    badge = "误选";
                    badgeCls = "bg-red-600 text-white";
                  } else {
                    cardStyle = "border-black/[0.06] bg-white/55 opacity-75";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitted}
                    onClick={() => toggleOpt(opt.id)}
                    className={`rounded-2xl border p-4 text-left transition ${cardStyle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#101113]">{opt.label}</span>
                      {badge && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                        >
                          {badge}
                        </span>
                      )}
                    </div>
                    {submitted && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">{opt.reason}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#8e8e93]">
              已选 {selected.length} 项
            </span>
            {!submitted ? (
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={handleSubmit}
                className="glass-btn-dark h-11 rounded-full px-7 text-sm font-medium text-white disabled:opacity-45"
              >
                提交预判核对
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="h-11 rounded-full bg-[#0066d6] px-7 text-sm font-medium text-white"
              >
                {idx + 1 >= activeList.length ? "查看本组总结" : "下一题 →"}
              </button>
            )}
          </div>

          {/* Revealed Original IELTS Answer & Audio */}
          {submitted && (
            <div className="mt-5 rounded-[22px] border border-[#0066d6]/25 bg-[#0066d6]/[0.05] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[#101113]">
                  原题答案：<span className="font-en-display text-[#0055b8]">{current.answer}</span>
                  {current.altAnswers?.length ? (
                    <span className="ml-2 text-xs font-normal text-[#696a6d]">
                      （其他合理写法：{current.altAnswers.join(" / ")}）
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => speakWord(current.fullSentence, { accent: "en-GB", rate: 0.95 })}
                  className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#101113]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 听英音原句
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52525b]">
                <strong className="text-[#101113]">预判核心心法：</strong>
                {current.tip}
              </p>
            </div>
          )}
        </section>
      ) : (
        /* Summary Screen */
        <section className="glass-panel rounded-[32px] p-8 text-center">
          <Compass className="mx-auto h-12 w-12 text-[#0066d6]" />
          <h2 className="mt-3 text-xl font-semibold text-[#101113]">本组答案词预判训练完成！</h2>
          <p className="mt-2 text-sm text-[#52525b]">
            已达标 <strong className="text-emerald-700">{passedCount}</strong> 题 · 未达标{" "}
            <strong className="text-red-600">{wrongCount}</strong> 题 · 预判准确率{" "}
            <strong className="text-[#101113]">
              {Math.round((passedCount / Math.max(1, records.length)) * 100)}%
            </strong>
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {wrongCount > 0 && (
              <button
                type="button"
                onClick={() => restart(true)}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-amber-600 px-6 text-xs font-semibold text-white"
              >
                <XCircle className="h-4 w-4" /> 只练未达标的 {wrongCount} 题
              </button>
            )}
            <button
              type="button"
              onClick={() => restart(false)}
              className="glass-btn-dark inline-flex h-11 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" /> 再练一整组
            </button>
            <Link
              href="/practice?mode=sentence"
              className="glass-pill inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#101113]"
            >
              <Sparkles className="h-4 w-4 text-[#0066d6]" /> 去练整句语义挖空听写
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
