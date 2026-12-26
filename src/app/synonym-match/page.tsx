"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import { playFeedbackTone } from "@/lib/dictation-grader";
import { EXTRA_SYNONYM_PAIRS } from "@/lib/ielts-synonyms-extra";

interface SynonymPair {
  id: number;
  category: string;
  questionExpr: string;
  audioExpr: string;
  meaning: string;
  scene: string;
}

const BASE_SYNONYM_PAIRS: SynonymPair[] = [
  // 1. 数量与趋势变化
  { id: 1, category: "数量与趋势", questionExpr: "increase rapidly", audioExpr: "surge / rocket", meaning: "急剧增长", scene: "Part 4 图表与数据趋势" },
  { id: 2, category: "数量与趋势", questionExpr: "decrease gradually", audioExpr: "decline / drop off", meaning: "逐渐下降", scene: "Part 4 人口与销量变化" },
  { id: 3, category: "数量与趋势", questionExpr: "a large number of", audioExpr: "numerous / plenty of", meaning: "大量的", scene: "听读全场景高频" },
  { id: 4, category: "数量与趋势", questionExpr: "rare / scarce", audioExpr: "uncommon / hard to find", meaning: "稀缺的；罕见的", scene: "生物与考古话题" },
  { id: 5, category: "数量与趋势", questionExpr: "half", audioExpr: "50% / fifty per cent", meaning: "一半；50%", scene: "Part 1/2 票价与比例" },
  { id: 6, category: "数量与趋势", questionExpr: "double", audioExpr: "twice as many / twofold", meaning: "翻倍；两倍", scene: "Part 3 调研样本对比" },
  { id: 7, category: "数量与趋势", questionExpr: "at most / maximum", audioExpr: "up to / no more than", meaning: "至多；上限为", scene: "Part 1 行李限重/人数上限" },
  { id: 8, category: "数量与趋势", questionExpr: "at least / minimum", audioExpr: "no fewer than / starting from", meaning: "至少；起步价", scene: "Part 1 租金与课程门槛" },
  { id: 9, category: "数量与趋势", questionExpr: "fluctuate", audioExpr: "vary / go up and down", meaning: "波动；起伏", scene: "气候与市场价格" },
  { id: 10, category: "数量与趋势", questionExpr: "remain stable", audioExpr: "stay constant / level off", meaning: "保持平稳", scene: "Part 4 曲线描述" },
  { id: 61, category: "数量与趋势", questionExpr: "almost / nearly", audioExpr: "approximately / roughly / close to", meaning: "大约；将近", scene: "听读估算数据表达" },
  { id: 62, category: "数量与趋势", questionExpr: "majority", audioExpr: "most of / over half", meaning: "大多数", scene: "问卷比例与人群统计" },

  // 2. 原因、问题与解决
  { id: 11, category: "原因与问题", questionExpr: "cause / lead to", audioExpr: "trigger / result in", meaning: "引发；导致", scene: "因果逻辑必考" },
  { id: 12, category: "原因与问题", questionExpr: "solve / tackle", audioExpr: "address / resolve", meaning: "解决；应对", scene: "方案讨论与环保政策" },
  { id: 13, category: "原因与问题", questionExpr: "reduce / ease", audioExpr: "mitigate / alleviate", meaning: "减轻；缓解", scene: "风险管理与城市问题" },
  { id: 14, category: "原因与问题", questionExpr: "drawback / flaw", audioExpr: "shortcoming / limitation", meaning: "缺点；局限性", scene: "Part 3 课题优缺点评估" },
  { id: 15, category: "原因与问题", questionExpr: "obstacle / barrier", audioExpr: "hurdle / hindrance", meaning: "障碍；阻力", scene: "科研与商业推广难点" },
  { id: 16, category: "原因与问题", questionExpr: "lack of", audioExpr: "shortage of / insufficient", meaning: "缺乏；不足", scene: "资金/样本/资源不足" },
  { id: 17, category: "原因与问题", questionExpr: "dangerous / risky", audioExpr: "hazardous / perilous", meaning: "危险的；有风险的", scene: "户外安全与工业规范" },
  { id: 18, category: "原因与问题", questionExpr: "prevent / stop", audioExpr: "halt / deter / prohibit", meaning: "阻止；禁止", scene: "规章制度与生态保护" },
  { id: 19, category: "原因与问题", questionExpr: "worsen", audioExpr: "deteriorate / exacerbate", meaning: "恶化；加剧", scene: "环境退化与健康问题" },
  { id: 20, category: "原因与问题", questionExpr: "damage / harm", audioExpr: "impair / undermine", meaning: "损害；削弱", scene: "学术阅读高频动词" },
  { id: 63, category: "原因与问题", questionExpr: "main reason", audioExpr: "primary factor / chief cause", meaning: "主要原因", scene: "Part 4 讲座归因" },
  { id: 64, category: "原因与问题", questionExpr: "unavoidable", audioExpr: "inevitable / cannot be avoided", meaning: "不可避免的", scene: "技术与社会变迁" },

  // 3. 观点、态度与对比
  { id: 21, category: "观点与态度", questionExpr: "agree with", audioExpr: "endorse / share the view", meaning: "同意；赞成", scene: "Part 3 师生共识判断" },
  { id: 22, category: "观点与态度", questionExpr: "disagree / oppose", audioExpr: "object to / question", meaning: "反对；质疑", scene: "Part 3 意见分歧" },
  { id: 23, category: "观点与态度", questionExpr: "surprising", audioExpr: "unexpected / astonishing", meaning: "出乎意料的", scene: "实验结果评价" },
  { id: 24, category: "观点与态度", questionExpr: "important / key", audioExpr: "vital / crucial / indispensable", meaning: "至关重要的", scene: "主旨强调信号" },
  { id: 25, category: "观点与态度", questionExpr: "ignore / neglect", audioExpr: "overlook / disregard", meaning: "忽视；忽略", scene: "研究盲区批判" },
  { id: 26, category: "观点与态度", questionExpr: "similar", audioExpr: "resemble / comparable to", meaning: "相似的；可比拟的", scene: "A/B 方案对比" },
  { id: 27, category: "观点与态度", questionExpr: "different", audioExpr: "distinct / diverse / vary from", meaning: "不同的；多样的", scene: "分类与比较题" },
  { id: 28, category: "观点与态度", questionExpr: "doubtful / unsure", audioExpr: "skeptical / unconvinced", meaning: "持怀疑态度的", scene: "说话人态度选择题" },
  { id: 29, category: "观点与态度", questionExpr: "practical / useful", audioExpr: "pragmatic / feasible / viable", meaning: "务实的；可行的", scene: "可行性评估" },
  { id: 30, category: "观点与态度", questionExpr: "outdated", audioExpr: "obsolete / out of date", meaning: "过时的；淘汰的", scene: "技术迭代与文献筛选" },
  { id: 65, category: "观点与态度", questionExpr: "unclear / vague", audioExpr: "ambiguous / equivocal", meaning: "模棱两可的；含糊的", scene: "学术论证与条款审视" },
  { id: 66, category: "观点与态度", questionExpr: "support / back", audioExpr: "advocate / champion / favor", meaning: "支持；提倡", scene: "政策与学术立场" },

  // 4. 校园、旅游与生活场景
  { id: 31, category: "校园与生活", questionExpr: "free of charge", audioExpr: "complimentary / no extra fee", meaning: "免费的", scene: "Part 1/2 酒店与门票" },
  { id: 32, category: "校园与生活", questionExpr: "book in advance", audioExpr: "reserve beforehand", meaning: "提前预订", scene: "活动报名与餐厅" },
  { id: 33, category: "校园与生活", questionExpr: "nearby / close to", audioExpr: "adjacent to / within walking distance", meaning: "紧邻；步行可达", scene: "Part 2 地图题定位" },
  { id: 34, category: "校园与生活", questionExpr: "rebuild / repair", audioExpr: "renovate / refurbish / restore", meaning: "翻修；修复", scene: "博物馆/古城建筑史" },
  { id: 35, category: "校园与生活", questionExpr: "beginner", audioExpr: "novice / first-timer", meaning: "初学者；新手", scene: "运动俱乐部与课程" },
  { id: 36, category: "校园与生活", questionExpr: "local residents", audioExpr: "inhabitants / the community", meaning: "当地居民", scene: "市政规划与旅游影响" },
  { id: 37, category: "校园与生活", questionExpr: "annual", audioExpr: "once a year / yearly", meaning: "每年的", scene: "会员费与节日周期" },
  { id: 38, category: "校园与生活", questionExpr: "suitable for", audioExpr: "ideal for / tailored to", meaning: "适合于；专为…定制", scene: "路线与课程推荐" },
  { id: 39, category: "校园与生活", questionExpr: "delay / postpone", audioExpr: "put off / reschedule", meaning: "推迟；改期", scene: "日程变更干扰项" },
  { id: 40, category: "校园与生活", questionExpr: "cancel", audioExpr: "call off / no longer available", meaning: "取消；不再提供", scene: "高频转折排除项" },
  { id: 67, category: "校园与生活", questionExpr: "place to stay", audioExpr: "accommodation / lodging", meaning: "住宿", scene: "Part 1 租房与旅游" },
  { id: 68, category: "校园与生活", questionExpr: "on time", audioExpr: "punctual / ahead of schedule", meaning: "准时的", scene: "交通与活动安排" },

  // 5. 科研、环境与社会
  { id: 41, category: "学术与环境", questionExpr: "protect / save", audioExpr: "conserve / preserve / safeguard", meaning: "保护；保存", scene: "生态与文化遗产" },
  { id: 42, category: "学术与环境", questionExpr: "destroy / wipe out", audioExpr: "eradicate / devastate", meaning: "摧毁；根除", scene: "物种灭绝与灾害" },
  { id: 43, category: "学术与环境", questionExpr: "adapt to", audioExpr: "adjust to / evolve to cope with", meaning: "适应", scene: "生物进化与气候变化" },
  { id: 44, category: "学术与环境", questionExpr: "replace", audioExpr: "substitute for / take the place of", meaning: "替代；取代", scene: "新能源与材料革新" },
  { id: 45, category: "学术与环境", questionExpr: "spread widely", audioExpr: "proliferate / become ubiquitous", meaning: "迅速扩散；普及", scene: "科技与文化传播" },
  { id: 46, category: "学术与环境", questionExpr: "proof / evidence", audioExpr: "empirical data / findings", meaning: "证据；实证发现", scene: "Part 4 科研论证" },
  { id: 47, category: "学术与环境", questionExpr: "predict", audioExpr: "forecast / anticipate / project", meaning: "预测；预期", scene: "气象与经济展望" },
  { id: 48, category: "学术与环境", questionExpr: "rely on", audioExpr: "depend on / count on", meaning: "依赖；依靠", scene: "能源与导航机制" },
  { id: 49, category: "学术与环境", questionExpr: "encourage", audioExpr: "foster / stimulate / give an incentive", meaning: "鼓励；激励", scene: "政策引导与教育" },
  { id: 50, category: "学术与环境", questionExpr: "strict rules", audioExpr: "stringent regulations / tight controls", meaning: "严格法规", scene: "环保与行业监管" },
  { id: 69, category: "学术与环境", questionExpr: "die out", audioExpr: "become extinct / vanish", meaning: "灭绝；消失", scene: "Part 4 生物保护" },
  { id: 70, category: "学术与环境", questionExpr: "native / local", audioExpr: "indigenous / endemic", meaning: "本土的；原生的", scene: "动植物与文化起源" },

  // 6. 商业、职场与抽象动词
  { id: 51, category: "职场与动作", questionExpr: "cooperate", audioExpr: "collaborate / join forces", meaning: "合作；协作", scene: "跨学科与企业合作" },
  { id: 52, category: "职场与动作", questionExpr: "allocate / assign", audioExpr: "distribute / set aside", meaning: "分配；拨出", scene: "预算与任务分工" },
  { id: 53, category: "职场与动作", questionExpr: "check / examine", audioExpr: "inspect / verify / scrutinize", meaning: "核查；细查", scene: "质检与文献审核" },
  { id: 54, category: "职场与动作", questionExpr: "attract", audioExpr: "draw / appeal to / lure", meaning: "吸引", scene: "旅游与人才招聘" },
  { id: 55, category: "职场与动作", questionExpr: "show / demonstrate", audioExpr: "illustrate / reveal / indicate", meaning: "展示；揭示", scene: "报告与图表结论" },
  { id: 56, category: "职场与动作", questionExpr: "use / employ", audioExpr: "utilize / adopt / harness", meaning: "利用；采用", scene: "技术应用与能源利用" },
  { id: 57, category: "职场与动作", questionExpr: "focus on", audioExpr: "concentrate on / prioritize", meaning: "专注于；优先考虑", scene: "研究重点与目标" },
  { id: 58, category: "职场与动作", questionExpr: "combine", audioExpr: "integrate / merge / blend", meaning: "融合；合并", scene: "跨界设计与企业整合" },
  { id: 59, category: "职场与动作", questionExpr: "produce / make", audioExpr: "generate / manufacture / yield", meaning: "产生；制造；产出", scene: "发电与农业产量" },
  { id: 60, category: "职场与动作", questionExpr: "improve / boost", audioExpr: "enhance / elevate / strengthen", meaning: "提升；增强", scene: "效率与体验升级" },
  { id: 71, category: "职场与动作", questionExpr: "simplify", audioExpr: "streamline / cut red tape", meaning: "简化；精简流程", scene: "企业管理与效率提升" },
  { id: 72, category: "职场与动作", questionExpr: "confirm / prove", audioExpr: "corroborate / validate / verify", meaning: "证实；验证", scene: "实验与报告复核" },
];

const SYNONYM_PAIRS: SynonymPair[] = [...BASE_SYNONYM_PAIRS, ...EXTRA_SYNONYM_PAIRS];

const CATEGORIES = ["全部", ...Array.from(new Set(SYNONYM_PAIRS.map((p) => p.category)))];

export default function SynonymMatchPage() {
  const [tab, setTab] = useState<"browse" | "quiz">("browse");
  const [category, setCategory] = useState("全部");
  const [q, setQ] = useState("");

  // Quiz state
  const [quizList, setQuizList] = useState<SynonymPair[]>(() =>
    [...SYNONYM_PAIRS].sort(() => Math.random() - 0.5).slice(0, 15)
  );
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return SYNONYM_PAIRS.filter((p) => {
      if (category !== "全部" && p.category !== category) return false;
      if (!kw) return true;
      return (
        p.questionExpr.toLowerCase().includes(kw) ||
        p.audioExpr.toLowerCase().includes(kw) ||
        p.meaning.toLowerCase().includes(kw) ||
        p.scene.toLowerCase().includes(kw)
      );
    });
  }, [category, q]);

  const currentQuiz = quizList[quizIdx] || null;
  const quizOptions = useMemo(() => {
    if (!currentQuiz) return [];
    const distractors = SYNONYM_PAIRS.filter((x) => x.id !== currentQuiz.id)
      .sort((a, b) => ((a.id * 17 + quizIdx * 13) % 31) - ((b.id * 17 + quizIdx * 13) % 31))
      .slice(0, 3)
      .map((x) => x.audioExpr);
    const all = [currentQuiz.audioExpr, ...distractors];
    for (let i = all.length - 1; i > 0; i--) {
      const j = (currentQuiz.id * 7 + i * 11) % (i + 1);
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  }, [currentQuiz, quizIdx]);

  const startQuiz = () => {
    const pool =
      category === "全部"
        ? SYNONYM_PAIRS
        : SYNONYM_PAIRS.filter((p) => p.category === category);
    const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(15, pool.length));
    setQuizList(picked);
    setQuizIdx(0);
    setQuizScore(0);
    setQuizStreak(0);
    setQuizAnswered(null);
    setTab("quiz");
  };

  const handlePickQuiz = (opt: string) => {
    if (!currentQuiz || quizAnswered) return;
    const ok = opt === currentQuiz.audioExpr;
    setQuizAnswered(opt);
    playFeedbackTone(ok ? "correct" : "wrong");
    if (ok) {
      setQuizScore((s) => s + 1);
      setQuizStreak((st) => st + 1);
    } else {
      setQuizStreak(0);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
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
              高频同义替换词对库 &amp; 速配训练
            </h1>
            <p className="text-xs text-[#696a6d]">
              收录 {SYNONYM_PAIRS.length} 组雅思/考研听读核心同义替换（题面表达 ↔ 录音/原文替换），攻克换词听不出痛点
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("browse")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition ${
              tab === "browse" ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#0066d6]" /> 词对速览 ({SYNONYM_PAIRS.length})
          </button>
          <button
            type="button"
            onClick={startQuiz}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition ${
              tab === "quiz" ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-600" /> 极速配对测验
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                category === cat
                  ? "bg-[#1d1d1f] text-white"
                  : "glass-pill text-[#52525b] hover:bg-white/90"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索英文替换或中文释义…"
              className="glass-input h-9 w-full rounded-full pl-9 pr-4 text-xs outline-none"
            />
          </div>
        )}
      </div>

      {tab === "browse" ? (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="glass-card flex flex-col justify-between rounded-[22px] p-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="rounded-full bg-[#0066d6]/12 px-2 py-0.5 font-semibold text-[#0055b8]">
                    {p.category}
                  </span>
                  <span className="text-[#8e8e93]">{p.scene}</span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-en-display text-sm font-semibold text-[#101113]">
                      {p.questionExpr}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakWord(p.questionExpr)}
                      className="glass-pill rounded-full p-1 text-[#52525b]"
                      aria-label={`朗读 ${p.questionExpr}`}
                    >
                      <Volume2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#0066d6]">
                    <ArrowLeftRight className="h-3 w-3 shrink-0" />
                    <span className="font-en-display font-semibold">{p.audioExpr}</span>
                    <button
                      type="button"
                      onClick={() => speakWord(p.audioExpr.split("/")[0].trim())}
                      className="ml-auto glass-pill rounded-full p-1 text-[#0066d6]"
                      aria-label={`朗读 ${p.audioExpr}`}
                    >
                      <Volume2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 border-t border-black/[0.06] pt-2 text-xs text-[#52525b]">
                {p.meaning}
              </p>
            </div>
          ))}
        </section>
      ) : quizIdx >= quizList.length ? (
        <section className="glass-panel rounded-[32px] p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-3 text-xl font-semibold text-[#101113]">同义替换速配完成！</h2>
          <p className="mt-2 text-sm text-[#52525b]">
            命中 <strong className="text-emerald-700">{quizScore}</strong> / {quizList.length} 组 · 正确率{" "}
            <strong>{Math.round((quizScore / Math.max(1, quizList.length)) * 100)}%</strong>
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={startQuiz}
              className="glass-btn-dark inline-flex h-11 items-center gap-1.5 rounded-full px-6 text-xs font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" /> 再来一组
            </button>
            <button
              type="button"
              onClick={() => setTab("browse")}
              className="glass-pill inline-flex h-11 items-center rounded-full px-5 text-xs font-medium text-[#101113]"
            >
              返回词对表
            </button>
          </div>
        </section>
      ) : currentQuiz ? (
        <section className="glass-panel mx-auto max-w-2xl rounded-[32px] p-6 sm:p-8">
          <div className="flex items-center justify-between text-xs text-[#696a6d]">
            <span>
              第 <strong className="text-[#101113]">{quizIdx + 1}</strong> / {quizList.length} 题 ·{" "}
              {currentQuiz.category}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
              <Flame className="h-3.5 w-3.5" /> 连击 {quizStreak}
            </span>
          </div>

          <div className="mt-5 rounded-[24px] border border-white/75 bg-white/75 p-7 text-center">
            <p className="text-xs text-[#696a6d]">题面常见表达（请选出录音/原文中的高频同义替换）：</p>
            <h2 className="mt-2 font-en-display text-3xl font-bold text-[#101113]">
              {currentQuiz.questionExpr}
            </h2>
            <p className="mt-1.5 text-sm text-[#52525b]">{currentQuiz.meaning}</p>
            <button
              type="button"
              onClick={() => speakWord(currentQuiz.questionExpr)}
              className="glass-pill mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs text-[#101113]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#0066d6]" /> 听题面发音
            </button>
          </div>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {quizOptions.map((opt, i) => {
              const isRight = opt === currentQuiz.audioExpr;
              const isPicked = quizAnswered === opt;
              let cls = "border-black/[0.08] bg-white/85 hover:border-[#0066d6]";
              if (quizAnswered) {
                if (isRight) cls = "border-emerald-500 bg-emerald-500/12 text-emerald-900";
                else if (isPicked) cls = "border-red-500 bg-red-500/12 text-red-800";
              }
              return (
                <button
                  key={i}
                  type="button"
                  disabled={Boolean(quizAnswered)}
                  onClick={() => handlePickQuiz(opt)}
                  className={`rounded-2xl border p-4 text-left font-en-display text-sm font-semibold transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizAnswered && (
            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-[#696a6d]">常考场景：{currentQuiz.scene}</span>
              <button
                type="button"
                onClick={() => {
                  setQuizAnswered(null);
                  setQuizIdx((n) => n + 1);
                }}
                className="h-10 rounded-full bg-[#0066d6] px-6 text-xs font-semibold text-white"
              >
                {quizIdx + 1 >= quizList.length ? "查看成绩" : "下一题 →"}
              </button>
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
