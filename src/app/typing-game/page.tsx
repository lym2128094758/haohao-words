"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Heart,
  Keyboard,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { playFeedbackTone } from "@/lib/dictation-grader";
import { speakWord } from "@/lib/speech";
import { vocabApi } from "@/lib/api-client";
import { recordLocalStudyIncrement } from "@/lib/daily-goal";
import { GlassSelect } from "@/components/GlassSelect";

type ArenaTab = "squid" | "benchmark";
type SquidPhase = "idle" | "green" | "yellow" | "red" | "won" | "eliminated";
type Difficulty = "standard" | "hardcore";

interface TypingWord {
  word: string;
  meaning: string;
}

const WORD_PACKS: { id: string; name: string; words: TypingWord[] }[] = [
  {
    id: "ielts",
    name: "雅思听力/写作高频词",
    words: [
      { word: "accommodation", meaning: "住宿；膳食供应" },
      { word: "sustainable", meaning: "可持续的" },
      { word: "curriculum", meaning: "课程体系" },
      { word: "renewable", meaning: "可再生的" },
      { word: "infrastructure", meaning: "基础设施" },
      { word: "registration", meaning: "注册；登记" },
      { word: "questionnaire", meaning: "调查问卷" },
      { word: "laboratory", meaning: "实验室" },
      { word: "architecture", meaning: "建筑学；结构" },
      { word: "environment", meaning: "环境" },
      { word: "exhibition", meaning: "展览会" },
      { word: "orientation", meaning: "迎新；方向" },
      { word: "conservation", meaning: "自然保护" },
      { word: "scholarship", meaning: "奖学金" },
      { word: "volunteer", meaning: "志愿者" },
      { word: "destination", meaning: "目的地" },
      { word: "alternative", meaning: "替代方案" },
      { word: "committee", meaning: "委员会" },
    ],
  },
  {
    id: "cet",
    name: "四六级 / 考研核心词",
    words: [
      { word: "resilience", meaning: "韧性；复原力" },
      { word: "mitigate", meaning: "减轻；缓和" },
      { word: "ubiquitous", meaning: "无处不在的" },
      { word: "pragmatic", meaning: "务实的" },
      { word: "coherent", meaning: "连贯的" },
      { word: "indispensable", meaning: "不可或缺的" },
      { word: "paradigm", meaning: "范式；典范" },
      { word: "cultivate", meaning: "培养；耕作" },
      { word: "ambiguous", meaning: "模棱两可的" },
      { word: "catalyst", meaning: "催化剂" },
      { word: "vulnerable", meaning: "脆弱的" },
      { word: "serendipity", meaning: "意外发现" },
      { word: "complacency", meaning: "自满情绪" },
      { word: "prestige", meaning: "威望；声望" },
      { word: "innovation", meaning: "创新" },
      { word: "efficiency", meaning: "效率" },
    ],
  },
  {
    id: "economist",
    name: "外刊高阶学术词",
    words: [
      { word: "unprecedented", meaning: "史无前例的" },
      { word: "volatility", meaning: "剧烈波动" },
      { word: "equilibrium", meaning: "均衡；平衡" },
      { word: "bureaucracy", meaning: "官僚体制" },
      { word: "jurisdiction", meaning: "司法管辖权" },
      { word: "surveillance", meaning: "监控；监视" },
      { word: "deteriorate", meaning: "恶化；退化" },
      { word: "consolidate", meaning: "巩固；合并" },
      { word: "proliferate", meaning: "激增；扩散" },
      { word: "legitimate", meaning: "合法的；合理的" },
      { word: "empirical", meaning: "实证的" },
      { word: "incentive", meaning: "激励；动机" },
      { word: "precedent", meaning: "先例" },
      { word: "consensus", meaning: "共识" },
    ],
  },
];

const BENCHMARK_PASSAGES = [
  {
    id: "ielts_task2",
    title: "雅思 Task 2 · 远程办公",
    text: "While remote work offers employees unprecedented flexibility and reduces urban commuting emissions, organizations must cultivate deliberate collaboration rituals so that spontaneous mentorship and team cohesion do not gradually erode.",
  },
  {
    id: "tech_ai",
    title: "外刊科技 · AI 与批判思维",
    text: "Artificial intelligence has become an indispensable assistant in modern classrooms, yet critical thinking remains the decisive human advantage. Students who verify evidence and question assumptions will thrive in any technological era.",
  },
  {
    id: "green_city",
    title: "城市规划 · 可持续社区",
    text: "Practical policies are urgently needed to mitigate the environmental risks of rapid urban expansion. Investing in public transit, renewable energy, and accessible green spaces creates resilient neighborhoods for future generations.",
  },
  {
    id: "public_health",
    title: "公共健康 · 睡眠与专注力",
    text: "Empirical research consistently demonstrates that chronic sleep deprivation impairs memory consolidation and emotional regulation. Establishing predictable evening routines is therefore one of the simplest ways to sustain cognitive performance.",
  },
  {
    id: "economy_supply",
    title: "经济学人 · 全球供应链",
    text: "Overly concentrated supply chains leave major industries vulnerable to sudden geopolitical or climate shocks. Forward-looking companies now diversify regional suppliers rather than optimizing exclusively for the lowest short-term cost.",
  },
  {
    id: "education_lifelong",
    title: "高等教育 · 终身学习范式",
    text: "As industries evolve at an accelerating pace, a single university degree no longer guarantees a forty-year career. Lifelong learning represents a pragmatic paradigm shift that equips graduates to adapt across disciplines.",
  },
  {
    id: "marine_ecology",
    title: "自然科学 · 海洋生态修复",
    text: "Coastal seagrass meadows capture carbon far faster than tropical forests while shielding shorelines from storm erosion. Restoring degraded marine habitats requires coordinated regulations that balance local fisheries with long-term conservation.",
  },
  {
    id: "architecture_museum",
    title: "文化艺术 · 公共博物馆价值",
    text: "Free admission to national museums democratizes cultural heritage and inspires curiosity among young visitors from every background. Digital archives further extend this reach, allowing scholars worldwide to inspect fragile manuscripts.",
  },
  {
    id: "consumer_habits",
    title: "社会现象 · 理性消费主义",
    text: "Algorithmic advertising makes impulsive purchasing effortless, yet growing numbers of young adults embrace minimalist habits. Prioritizing durable craftsmanship over disposable trends lowers household waste and reduces financial anxiety.",
  },
  {
    id: "space_exploration",
    title: "前沿探索 · 商业航天协作",
    text: "Reusable launch vehicles have dramatically reduced the expense of placing Earth-observation satellites into orbit. Accurate climate monitoring, disaster warning networks, and rural broadband now depend on this expanding orbital infrastructure.",
  },
  {
    id: "psychology_habit",
    title: "行为心理 · 微习惯与复利",
    text: "Ambitious goals often collapse when motivation dips after the first enthusiastic week. By shrinking daily commitments into effortless five-minute rituals, learners build steady momentum that compounds into remarkable fluency over months.",
  },
  {
    id: "energy_grid",
    title: "能源转型 · 智能储能电网",
    text: "Generating electricity from wind and solar panels has become remarkably affordable, yet matching intermittent supply with evening peak demand remains challenging. Large-scale battery arrays and flexible pricing policies are closing that gap.",
  },
];

function getWpmTier(wpm: number): { label: string; color: string; advice: string } {
  if (wpm < 25) {
    return {
      label: "速度较慢",
      color: "text-red-600 bg-red-500/12",
      advice: "可能影响机考按时完成写作，建议每天练 5 分钟盲打，先稳步冲到 30 词/分钟。",
    };
  }
  if (wpm < 30) {
    return {
      label: "有待提升",
      color: "text-amber-700 bg-amber-500/12",
      advice: "基本可以完成输入，建议继续熟悉键位并提升至 30–40 词/分钟，为检查语法留足时间。",
    };
  }
  if (wpm < 40) {
    return {
      label: "速度适中",
      color: "text-[#0055b8] bg-[#0066d6]/12",
      advice: "已达到雅思/托福机考建议范围，请继续保持低误触率与拼写准确率。",
    };
  }
  if (wpm < 55) {
    return {
      label: "输入流畅",
      color: "text-emerald-700 bg-emerald-500/12",
      advice: "打字速度足够游刃有余完成考试，可以把核心精力集中在论证深度与精准用词上。",
    };
  }
  return {
    label: "输入熟练",
    color: "text-violet-700 bg-violet-500/12",
    advice: "打字速度非常充裕，机考场景下几乎不存在输入瓶颈！",
  };
}

function playSquidTone(kind: "green" | "yellow" | "red" | "alarm" | "win") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (kind === "green") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (kind === "yellow") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(493.88, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === "red") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === "alarm") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.35);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    }
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // ignore Web Audio autoplay blocks
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const DEFAULT_TARGET_WORD_COUNT = 15;

export default function TypingGamePage() {
  const [tab, setTab] = useState<ArenaTab>("squid");
  const [books, setBooks] = useState<any[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>("ielts-high");
  const [targetWordCount, setTargetWordCount] = useState<number>(DEFAULT_TARGET_WORD_COUNT);
  const [loadingWords, setLoadingWords] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [soundOn, setSoundOn] = useState(true);
  const [speakOnComplete, setSpeakOnComplete] = useState(true);

  // Squid Game state
  const [phase, setPhase] = useState<SquidPhase>("idle");
  const [queue, setQueue] = useState<TypingWord[]>(() =>
    WORD_PACKS[0].words.slice(0, DEFAULT_TARGET_WORD_COUNT)
  );
  const [wordIdx, setWordIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [lives, setLives] = useState(3);
  const [correctChars, setCorrectChars] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [shakeAlarm, setShakeAlarm] = useState(false);
  const [bestRecordWpm, setBestRecordWpm] = useState<number>(0);
  const [phaseMsLeft, setPhaseMsLeft] = useState<number>(0);

  const phaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseTickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<SquidPhase>(phase);
  phaseRef.current = phase;

  // Benchmark state
  const [passageIdx, setPassageIdx] = useState(0);
  const [benchInput, setBenchInput] = useState("");
  const [benchStart, setBenchStart] = useState<number | null>(null);
  const [benchEnd, setBenchEnd] = useState<number | null>(null);
  const [benchNow, setBenchNow] = useState<number>(Date.now());

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = Number(localStorage.getItem("haohao_squid_best_wpm") || "0");
      if (Number.isFinite(saved) && saved > 0) setBestRecordWpm(saved);
    }
    vocabApi
      .getVocabularies()
      .then((res) => setBooks(res.data || []))
      .catch(() => {});
  }, []);

  const clearTimers = useCallback(() => {
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
    if (phaseTickRef.current) {
      clearInterval(phaseTickRef.current);
      phaseTickRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const schedulePhase = useCallback(
    (next: "green" | "yellow" | "red") => {
      clearTimers();
      setPhase(next);
      phaseRef.current = next;
      if (soundOn) playSquidTone(next);

      const durationMs =
        next === "green"
          ? 2800 + Math.floor(Math.random() * 2200)
          : next === "yellow"
          ? difficulty === "hardcore"
            ? 750
            : 1050
          : 1700 + Math.floor(Math.random() * 1100);

      const endAt = Date.now() + durationMs;
      setPhaseMsLeft(durationMs);

      phaseTickRef.current = setInterval(() => {
        setPhaseMsLeft(Math.max(0, endAt - Date.now()));
      }, 60);

      phaseTimerRef.current = setTimeout(() => {
        if (phaseRef.current === "won" || phaseRef.current === "eliminated" || phaseRef.current === "idle") {
          return;
        }
        if (next === "green") schedulePhase("yellow");
        else if (next === "yellow") schedulePhase("red");
        else schedulePhase("green");
      }, durationMs);
    },
    [clearTimers, difficulty, soundOn]
  );

  const startSquidGame = useCallback(async () => {
    setLoadingWords(true);
    let picked: TypingWord[] = [];
    try {
      const res = await vocabApi.getWords(selectedBookId, {
        mode: "practice",
        limit: Math.min(100, targetWordCount * 3),
      });
      const raw: any[] = res.data?.words || [];
      picked = raw
        .filter((w) => /^[A-Za-z-]{3,16}$/.test(String(w.word || "").trim()))
        .slice(0, targetWordCount)
        .map((w) => ({
          word: String(w.word).trim(),
          meaning: String(w.meaning || "").slice(0, 48),
        }));
    } catch {
      picked = [];
    } finally {
      setLoadingWords(false);
    }
    if (picked.length < 5) {
      picked = shuffle(WORD_PACKS[0].words).slice(0, targetWordCount);
    }
    setQueue(picked);
    setWordIdx(0);
    setTyped("");
    setLives(difficulty === "hardcore" ? 1 : 3);
    setCorrectChars(0);
    setTotalKeystrokes(0);
    setStreak(0);
    setBestStreak(0);
    setStartedAt(Date.now());
    setFinishedAt(null);
    setShakeAlarm(false);
    schedulePhase("green");
  }, [difficulty, schedulePhase, selectedBookId, targetWordCount]);

  const resetSquid = useCallback(() => {
    clearTimers();
    setPhase("idle");
    setTyped("");
    setWordIdx(0);
    setFinishedAt(null);
    setShakeAlarm(false);
  }, [clearTimers]);

  const currentWord = queue[wordIdx] || queue[0];

  const triggerRedLightPenalty = useCallback(() => {
    if (soundOn) playSquidTone("alarm");
    setShakeAlarm(true);
    setTimeout(() => setShakeAlarm(false), 550);
    setStreak(0);
    setLives((prev) => {
      const nextLives = prev - 1;
      if (nextLives <= 0) {
        clearTimers();
        setPhase("eliminated");
        phaseRef.current = "eliminated";
        setFinishedAt(Date.now());
      }
      return Math.max(0, nextLives);
    });
  }, [clearTimers, soundOn]);

  // Global keyboard handler for Squid Game
  useEffect(() => {
    if (tab !== "squid") return;
    if (phase === "idle" || phase === "won" || phase === "eliminated") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        resetSquid();
        return;
      }
      if (e.key.length !== 1 && e.key !== "Backspace") return;
      e.preventDefault();

      // RED LIGHT -> instant penalty / elimination!
      if (phaseRef.current === "red") {
        triggerRedLightPenalty();
        return;
      }

      if (e.key === "Backspace") {
        setTyped((prev) => prev.slice(0, -1));
        return;
      }

      if (!/^[a-zA-Z-]$/.test(e.key)) return;
      const expectedChar = currentWord.word[typed.length];
      setTotalKeystrokes((n) => n + 1);

      if (expectedChar && e.key.toLowerCase() === expectedChar.toLowerCase()) {
        const nextTyped = typed + expectedChar;
        setTyped(nextTyped);
        setCorrectChars((n) => n + 1);
        setStreak((s) => {
          const ns = s + 1;
          setBestStreak((b) => Math.max(b, ns));
          return ns;
        });

        // Completed current word!
        if (nextTyped.length >= currentWord.word.length) {
          recordLocalStudyIncrement("word", 1);
          if (speakOnComplete) {
            speakWord(currentWord.word, { accent: "en-US", rate: 1.05 });
          } else if (soundOn) {
            playFeedbackTone("correct");
          }

          if (wordIdx + 1 >= queue.length) {
            clearTimers();
            const now = Date.now();
            setPhase("won");
            phaseRef.current = "won";
            setFinishedAt(now);
            if (soundOn) playSquidTone("win");
            if (startedAt) {
              const mins = Math.max(0.05, (now - startedAt) / 60000);
              const wpm = Math.round((correctChars + 1) / 5 / mins);
              setBestRecordWpm((prev) => {
                const best = Math.max(prev, wpm);
                try {
                  localStorage.setItem("haohao_squid_best_wpm", String(best));
                } catch {}
                return best;
              });
            }
          } else {
            setWordIdx((idx) => idx + 1);
            setTyped("");
          }
        }
      } else {
        setStreak(0);
        if (soundOn) playFeedbackTone("wrong");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    clearTimers,
    correctChars,
    currentWord,
    phase,
    queue.length,
    resetSquid,
    soundOn,
    speakOnComplete,
    startedAt,
    tab,
    triggerRedLightPenalty,
    typed,
    wordIdx,
  ]);

  const squidElapsedSec = useMemo(() => {
    if (!startedAt) return 0;
    const end = finishedAt || Date.now();
    return Math.max(1, Math.round((end - startedAt) / 1000));
  }, [startedAt, finishedAt, phaseMsLeft]);

  const squidWpm = useMemo(() => {
    if (!startedAt || correctChars === 0) return 0;
    const end = finishedAt || Date.now();
    const mins = Math.max(0.05, (end - startedAt) / 60000);
    return Math.round(correctChars / 5 / mins);
  }, [correctChars, startedAt, finishedAt, phaseMsLeft]);

  const squidAccuracy = totalKeystrokes
    ? Math.round((correctChars / totalKeystrokes) * 100)
    : 100;
  const progressPct = Math.round(
    ((wordIdx + (phase === "won" ? 1 : 0)) / Math.max(1, queue.length)) * 100
  );

  // Benchmark live clock
  useEffect(() => {
    if (tab !== "benchmark" || !benchStart || benchEnd) return;
    const id = setInterval(() => setBenchNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [tab, benchStart, benchEnd]);

  const passage = BENCHMARK_PASSAGES[passageIdx];
  const benchCorrectChars = useMemo(() => {
    let ok = 0;
    for (let i = 0; i < benchInput.length && i < passage.text.length; i++) {
      if (benchInput[i] === passage.text[i]) ok += 1;
    }
    return ok;
  }, [benchInput, passage.text]);

  const benchWpm = useMemo(() => {
    if (!benchStart || benchCorrectChars === 0) return 0;
    const end = benchEnd || benchNow;
    const mins = Math.max(0.05, (end - benchStart) / 60000);
    return Math.round(benchCorrectChars / 5 / mins);
  }, [benchCorrectChars, benchStart, benchEnd, benchNow]);

  const benchAcc = benchInput.length
    ? Math.round((benchCorrectChars / benchInput.length) * 100)
    : 100;
  const benchTier = getWpmTier(benchWpm);

  const handleBenchChange = (val: string) => {
    if (benchEnd) return;
    if (!benchStart && val.length > 0) {
      setBenchStart(Date.now());
    }
    setBenchInput(val);
    if (val.length >= passage.text.length) {
      setBenchEnd(Date.now());
      if (soundOn) playSquidTone("win");
    }
  };

  const resetBench = (nextIdx = passageIdx) => {
    setPassageIdx(nextIdx);
    setBenchInput("");
    setBenchStart(null);
    setBenchEnd(null);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      {/* Header */}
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
              英语极速打字竞技场
            </h1>
            <p className="text-xs text-[#696a6d]">
              「123 木头人」反应闯关 + 雅思机考 WPM 速度评级 · 边记高频词边练盲打
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                resetSquid();
                setTab("squid");
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition ${
                tab === "squid" ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-rose-500" /> 123 木头人闯关
            </button>
            <button
              type="button"
              onClick={() => {
                resetSquid();
                setTab("benchmark");
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition ${
                tab === "benchmark" ? "bg-white text-[#101113] shadow-2xs" : "text-[#696a6d]"
              }`}
            >
              <Gauge className="h-3.5 w-3.5 text-[#0066d6]" /> 机考 WPM 评测
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#52525b]"
            title={soundOn ? "关闭音效" : "开启音效"}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {tab === "squid" ? (
        <section
          className={`glass-panel rounded-[32px] p-6 transition-all sm:p-8 ${
            shakeAlarm
              ? "ring-4 ring-red-500/70"
              : phase === "red"
              ? "ring-2 ring-red-500/45"
              : phase === "yellow"
              ? "ring-2 ring-amber-400/60"
              : phase === "green"
              ? "ring-2 ring-emerald-500/45"
              : ""
          }`}
        >
          {/* Top Metrics & Full 24-Book Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-60 sm:w-72">
                <GlassSelect
                  ariaLabel="选择打字词书"
                  variant="field"
                  value={selectedBookId}
                  onChange={(v) => setSelectedBookId(v)}
                  options={
                    books.length
                      ? books.map((b) => ({
                          value: b.id,
                          label: b.name,
                          badge: `${Number(b.total_words).toLocaleString()} 词`,
                        }))
                      : [
                          { value: "ielts-high", label: "雅思高频词库", badge: "10,922 词" },
                          { value: "cet4-core", label: "四级核心词库", badge: "5,164 词" },
                        ]
                  }
                />
              </div>
              <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-xs">
                {[10, 15, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={phase !== "idle" && phase !== "won" && phase !== "eliminated"}
                    onClick={() => setTargetWordCount(n)}
                    className={`rounded-full px-2.5 py-1 font-medium transition disabled:opacity-50 ${
                      targetWordCount === n ? "bg-[#1d1d1f] text-white" : "text-[#52525b]"
                    }`}
                  >
                    {n}词
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="hidden rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-800 xl:inline">
                已直连 24 本词库 · 125,760 词
              </span>
              <button
                type="button"
                disabled={phase !== "idle" && phase !== "won" && phase !== "eliminated"}
                onClick={() =>
                  setDifficulty((d) => (d === "standard" ? "hardcore" : "standard"))
                }
                className={`rounded-full px-3 py-1 font-medium transition disabled:opacity-50 ${
                  difficulty === "hardcore"
                    ? "bg-rose-600 text-white"
                    : "glass-pill text-[#52525b]"
                }`}
              >
                {difficulty === "hardcore" ? "地狱模式（1命秒杀）" : "标准模式（3条命）"}
              </button>
              <button
                type="button"
                onClick={() => setSpeakOnComplete((v) => !v)}
                className={`rounded-full px-3 py-1 font-medium transition ${
                  speakOnComplete ? "bg-[#0066d6]/12 text-[#0055b8]" : "glass-pill text-[#696a6d]"
                }`}
              >
                {speakOnComplete ? "拼完朗读开" : "拼完静音"}
              </button>
            </div>
          </div>

          {/* Watcher Doll & Signal HUD */}
          <div
            className={`mt-6 rounded-[26px] border p-6 text-center transition-colors ${
              phase === "red"
                ? "border-red-500/40 bg-red-500/[0.09]"
                : phase === "yellow"
                ? "border-amber-500/40 bg-amber-500/[0.1]"
                : phase === "green"
                ? "border-emerald-500/35 bg-emerald-500/[0.08]"
                : "border-white/70 bg-white/60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: difficulty === "hardcore" ? 1 : 3 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 transition ${
                      i < lives ? "fill-rose-500 text-rose-500" : "text-black/15"
                    }`}
                  />
                ))}
                <span className="ml-1 font-medium text-[#52525b]">
                  进度 {Math.min(wordIdx + (phase === "won" ? 1 : 0), queue.length)} / {queue.length} 词
                </span>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs text-[#52525b]">
                <span>WPM: <strong className="text-[#101113]">{squidWpm}</strong></span>
                <span>准确率: <strong className="text-emerald-700">{squidAccuracy}%</strong></span>
                <span>连击: <strong className="text-amber-600">{streak}</strong></span>
                {bestRecordWpm > 0 && (
                  <span className="hidden sm:inline">
                    历史最佳: <strong className="text-[#0066d6]">{bestRecordWpm} WPM</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Progress Track */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/[0.07]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  phase === "red"
                    ? "bg-red-500"
                    : phase === "yellow"
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Animated Watcher Icon & Status Text */}
            <div className="mt-5 flex flex-col items-center">
              <div
                className={`flex h-20 w-20 items-center justify-center rounded-full shadow-md transition-all duration-300 ${
                  phase === "red"
                    ? "scale-110 bg-red-600 text-white"
                    : phase === "yellow"
                    ? "scale-105 bg-amber-500 text-white"
                    : phase === "green"
                    ? "bg-emerald-600 text-white"
                    : phase === "won"
                    ? "bg-[#0066d6] text-white"
                    : phase === "eliminated"
                    ? "bg-neutral-800 text-red-400"
                    : "bg-[#1d1d1f] text-white"
                }`}
              >
                {phase === "red" ? (
                  <Eye className="h-10 w-10 animate-pulse" />
                ) : phase === "yellow" ? (
                  <ShieldAlert className="h-10 w-10 animate-bounce" />
                ) : phase === "green" ? (
                  <EyeOff className="h-10 w-10" />
                ) : phase === "won" ? (
                  <Trophy className="h-10 w-10" />
                ) : (
                  <Keyboard className="h-9 w-9" />
                )}
              </div>

              <h2 className="mt-3 text-lg font-bold tracking-tight text-[#101113] sm:text-xl">
                {phase === "idle" && "等待入场 · 准备迎接 123 木头人挑战"}
                {phase === "green" && "绿灯通行 · 娃娃正在背身，输入通道开放，快打！"}
                {phase === "yellow" && "黄灯预警 · 娃娃正在转头，马上停手！"}
                {phase === "red" && "红灯禁打 · 正面监视中，输入会触发淘汰！"}
                {phase === "won" && "🎉 恭喜抵达终点！成功通关"}
                {phase === "eliminated" && "💥 目标已锁定 · 红灯期间移动被淘汰"}
              </h2>
              <p className="mt-1 text-xs text-[#696a6d]">
                {phase === "idle"
                  ? "规则：绿灯背身狂敲单词，黄灯准备刹车，红灯正面扫描时绝对不要碰键盘！按 Esc 随时重置。"
                  : phase === "green" || phase === "yellow" || phase === "red"
                  ? `当前阶段剩余约 ${(phaseMsLeft / 1000).toFixed(1)} 秒 · 直接使用物理键盘输入，无需点击输入框`
                  : `本局耗时 ${squidElapsedSec} 秒 · 速度 ${squidWpm} WPM · 准确率 ${squidAccuracy}% · 最高连击 ${bestStreak}`}
              </p>
            </div>

            {/* Active Word Display */}
            {(phase === "green" || phase === "yellow" || phase === "red") && currentWord && (
              <div className="mt-6 rounded-2xl bg-white/85 px-6 py-6 shadow-xs backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-center gap-0.5 font-en-display text-3xl font-bold tracking-wider sm:text-5xl">
                  {currentWord.word.split("").map((ch, idx) => {
                    const isDone = idx < typed.length;
                    const isCurrent = idx === typed.length;
                    return (
                      <span
                        key={idx}
                        className={`rounded-md px-0.5 transition-all ${
                          isDone
                            ? "text-emerald-600"
                            : isCurrent
                            ? phase === "red"
                              ? "bg-red-500/20 text-red-700 underline decoration-red-500"
                              : "bg-[#0066d6]/15 text-[#0055b8] underline decoration-[#0066d6]"
                            : "text-[#101113]/35"
                        }`}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm font-medium text-[#52525b]">{currentWord.meaning}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              {phase === "idle" || phase === "won" || phase === "eliminated" ? (
                <button
                  type="button"
                  disabled={loadingWords}
                  onClick={startSquidGame}
                  className="glass-btn-dark inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  {loadingWords
                    ? "正在从词库抽词…"
                    : phase === "idle"
                    ? "开始木头人挑战"
                    : "再来一局"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetSquid}
                  className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-[#52525b]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 放弃并重置 (Esc)
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* TAB 2: IELTS TYPING WPM BENCHMARK */
        <section className="glass-panel rounded-[32px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {BENCHMARK_PASSAGES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => resetBench(idx)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    passageIdx === idx
                      ? "bg-[#1d1d1f] text-white"
                      : "bg-black/[0.05] text-[#52525b] hover:bg-black/[0.09]"
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => resetBench(passageIdx)}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[#52525b]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 重新计时
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="glass-subcard rounded-2xl p-4 text-center">
              <p className="text-[11px] text-[#696a6d]">实时速度</p>
              <strong className="mt-1 block font-mono text-2xl font-bold text-[#101113]">
                {benchWpm} <span className="text-xs font-normal text-[#696a6d]">WPM</span>
              </strong>
            </div>
            <div className="glass-subcard rounded-2xl p-4 text-center">
              <p className="text-[11px] text-[#696a6d]">输入准确率</p>
              <strong className="mt-1 block font-mono text-2xl font-bold text-emerald-700">
                {benchAcc}%
              </strong>
            </div>
            <div className="glass-subcard rounded-2xl p-4 text-center">
              <p className="text-[11px] text-[#696a6d]">机考速度评级</p>
              <span
                className={`mt-1.5 inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${benchTier.color}`}
              >
                {benchStart ? benchTier.label : "开始输入即测"}
              </span>
            </div>
          </div>

          {/* Reference Passage with Per-Character Diff */}
          <div className="mt-5 rounded-[24px] border border-white/70 bg-white/75 p-5 font-en-display text-lg leading-relaxed tracking-wide">
            {passage.text.split("").map((ch, idx) => {
              const typedCh = benchInput[idx];
              let cls = "text-[#101113]/45";
              if (typedCh !== undefined) {
                cls =
                  typedCh === ch
                    ? "text-emerald-700 font-medium"
                    : "bg-red-500/20 text-red-700 rounded";
              } else if (idx === benchInput.length) {
                cls = "bg-[#0066d6]/18 text-[#0055b8] rounded underline";
              }
              return (
                <span key={idx} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>

          <textarea
            rows={4}
            value={benchInput}
            onChange={(e) => handleBenchChange(e.target.value)}
            disabled={Boolean(benchEnd)}
            spellCheck={false}
            placeholder="点击此处直接照上方学术段落打字，敲下第一个字符即自动开始 WPM 计时…"
            className="mt-4 w-full rounded-2xl border border-black/[0.12] bg-white/85 p-4 font-en-display text-base leading-relaxed outline-none focus:border-[#0066d6]"
          />

          {benchStart && (
            <div className="mt-4 rounded-2xl border border-black/[0.08] bg-white/75 p-4 text-xs text-[#52525b]">
              <strong className="text-[#101113]">机考写作节奏诊断（{benchTier.label}）：</strong>
              {benchTier.advice}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
