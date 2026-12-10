"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, History, RotateCcw, Volume2, XCircle } from "lucide-react";
import { personalVocabApi, practiceApi, studyToolsApi, vocabApi } from "@/lib/api-client";
import { getSpeechPrefs, speakWord } from "@/lib/speech";
import { useToast } from "@/components/ToastProvider";
import { formatZhDateTime } from "@/lib/format";
import { GlassSelect } from "@/components/GlassSelect";

type SourceKind = "public" | "wrong" | "new" | "personal";
type PracticeMode = "dictation" | "spelling" | "choice";

function PracticeInner() {
  const searchParams = useSearchParams();
  const initialSource = (searchParams.get("source") as SourceKind) || "public";
  const initialVocab = searchParams.get("vocab") || "cet4-core";
  const toast = useToast();

  const [books, setBooks] = useState<any[]>([]);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);

  const [sourceKind, setSourceKind] = useState<SourceKind>(
    ["public", "wrong", "new", "personal"].includes(initialSource) ? initialSource : "public"
  );
  const [selectedVocab, setSelectedVocab] = useState(initialVocab);
  const [selectedPersonalId, setSelectedPersonalId] = useState(
    initialSource === "personal" ? initialVocab : ""
  );
  const [mode, setMode] = useState<PracticeMode>("dictation");
  const [questionCount, setQuestionCount] = useState<number>(10);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [words, setWords] = useState<any[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"idle" | "correct" | "wrong">("idle");
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [done, setDone] = useState(false);
  const [startedAt, setStartedAt] = useState(0);

  const loadMeta = useCallback(() => {
    vocabApi.getVocabularies().then((r) => setBooks(r.data || [])).catch(() => {});
    personalVocabApi
      .list()
      .then((r) => {
        const list = r.data || [];
        setPersonalVocabs(list);
        setSelectedPersonalId((prev) => prev || list[0]?.id || "");
      })
      .catch(() => {});
    practiceApi.getHistory().then((r) => setHistory(r.data || [])).catch(() => {});
    practiceApi.getStatistics().then((r) => setSummary(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const startSession = useCallback(async () => {
    let list: any[] = [];
    let vocabTag = selectedVocab;

    if (sourceKind === "wrong") {
      const r = await studyToolsApi.getWrongWords();
      list = (r.data || []).slice(0, questionCount).map((w: any) => ({
        id: w.word_id,
        word: w.word,
        phonetic: w.phonetic,
        pos: "",
        meaning: w.meaning,
        example_cn: "",
      }));
      vocabTag = "__wrong__";
    } else if (sourceKind === "new") {
      const r = await studyToolsApi.getNewWords();
      list = (r.data || []).slice(0, questionCount);
      vocabTag = "__new__";
    } else if (sourceKind === "personal") {
      if (!selectedPersonalId) return toast.error("请先选择一个自建词库");
      const r = await personalVocabApi.getWords(selectedPersonalId);
      list = (r.data || []).slice(0, questionCount).map((w: any, i: number) => ({
        id: 900000 + i,
        word: w.word,
        phonetic: w.phonetic,
        pos: "",
        meaning: w.meaning,
        example_cn: w.example || "",
      }));
      vocabTag = selectedPersonalId;
    } else {
      const wRes = await vocabApi.getWords(selectedVocab, { mode: "practice", limit: questionCount });
      list = wRes.data.words || [];
    }

    if (!list.length) return toast.error("当前选定范围内暂无可练习单词");

    const sRes = await practiceApi.start(vocabTag, mode, list.length);
    setSessionId(sRes.data.id);
    setWords(list);
    setIndex(0);
    setInput("");
    setFeedback("idle");
    setCorrectCount(0);
    setWrongCount(0);
    setDone(false);
    setStartedAt(Date.now());
    if (mode !== "spelling" && getSpeechPrefs().autoPlayInPractice) {
      speakWord(list[0].word);
    }
  }, [mode, questionCount, selectedPersonalId, selectedVocab, sourceKind, toast]);

  const current = words[index];

  // Deterministic 4 choices for "choice" mode
  const choiceOptions = useMemo(() => {
    if (mode !== "choice" || !current) return [];
    const fallbackDistractors = [
      "放弃；遗弃；中止",
      "准确的；精确的",
      "缓解；减轻（压力）",
      "无处不在的；随处可见的",
      "有韧性的；能迅速恢复的",
      "模棱两可的；含糊不清的",
    ];
    const pool = words
      .filter((w) => w.word !== current.word && w.meaning !== current.meaning)
      .map((w) => w.meaning);
    for (const d of fallbackDistractors) {
      if (pool.length >= 3) break;
      if (d !== current.meaning && !pool.includes(d)) pool.push(d);
    }
    const opts = [current.meaning, ...pool.slice(0, 3)];
    // Simple deterministic shuffle by index
    for (let i = opts.length - 1; i > 0; i--) {
      const j = (index * 7 + i * 13 + current.word.length) % (i + 1);
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }, [mode, current, words, index]);

  const submitAnswer = async (userAnswer: string, ok: boolean) => {
    if (!current || !sessionId || feedback !== "idle") return;
    setFeedback(ok ? "correct" : "wrong");
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    const nextWrong = ok ? wrongCount : wrongCount + 1;
    setCorrectCount(nextCorrect);
    setWrongCount(nextWrong);

    await practiceApi.submit({
      session_id: sessionId,
      word_id: current.id < 900000 ? current.id : 0,
      question_type: mode,
      user_answer: userAnswer,
      correct_answer: mode === "choice" ? current.meaning : current.word,
      is_correct: ok,
      time_spent_seconds: 5,
    });

    if (!ok && current.id < 900000) {
      toast.info(`已自动加入错词本：${current.word}`);
    }
  };

  const handleSpellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    const ok = input.trim().toLowerCase() === current.word.trim().toLowerCase();
    await submitAnswer(input.trim(), ok);
  };

  const handleNext = useCallback(async () => {
    if (index + 1 >= words.length) {
      if (sessionId) {
        await practiceApi.complete({
          session_id: sessionId,
          correct_answers: correctCount,
          wrong_answers: wrongCount,
          duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
        });
      }
      setDone(true);
      loadMeta();
      return;
    }
    const nextIdx = index + 1;
    setIndex(nextIdx);
    setInput("");
    setFeedback("idle");
    if (mode !== "spelling" && getSpeechPrefs().autoPlayInPractice) {
      speakWord(words[nextIdx].word);
    }
  }, [index, words, sessionId, correctCount, wrongCount, startedAt, loadMeta, mode]);

  // Hands-free keyboard flow: Enter -> Next after answer; 1/2/3/4 -> pick choice option
  useEffect(() => {
    if (!sessionId || done || !current) return;
    const onKey = (e: KeyboardEvent) => {
      if (feedback !== "idle" && e.key === "Enter") {
        e.preventDefault();
        handleNext();
        return;
      }
      if (mode === "choice" && feedback === "idle" && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = choiceOptions[idx];
        if (opt) {
          e.preventDefault();
          submitAnswer(opt, opt === current.meaning);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, done, current, feedback, mode, choiceOptions, handleNext]);

  return (
    <main className="mx-auto grid w-full gap-6 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 2xl:px-10">
      {/* Main Practice Workspace */}
      <section className="glass-panel rounded-[32px] p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[#101113]">听写、默写与速测练习</h1>
        <p className="mt-1 text-xs text-[#696a6d]">
          支持公共词库、错词本专项、生词本与自建词库；答错的公共词条会自动记入「错词本」。
        </p>

        {!sessionId ? (
          <div className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#696a6d]">练习来源</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: "public", label: "公共词库" },
                  { id: "wrong", label: "错词本专项" },
                  { id: "new", label: "生词本专项" },
                  { id: "personal", label: "我的自建词库" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSourceKind(s.id as SourceKind)}
                    className={`h-10 rounded-xl text-xs font-medium transition ${
                      sourceKind === s.id
                        ? "bg-[#1d1d1f] text-white"
                        : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {sourceKind === "public" && (
              <div>
                <label className="block text-xs font-medium text-[#696a6d]">选择公共词库</label>
                <div className="mt-2">
                  <GlassSelect
                    ariaLabel="选择公共词库"
                    variant="field"
                    value={selectedVocab}
                    onChange={(v) => setSelectedVocab(v)}
                    options={books.map((b) => ({
                      value: b.id,
                      label: b.name,
                      badge: `${Number(b.total_words).toLocaleString()} 词`,
                      description: b.subtitle,
                    }))}
                  />
                </div>
              </div>
            )}

            {sourceKind === "personal" && (
              <div>
                <label className="block text-xs font-medium text-[#696a6d]">选择我的自建词库</label>
                <div className="mt-2">
                  <GlassSelect
                    ariaLabel="选择我的自建词库"
                    variant="field"
                    value={selectedPersonalId}
                    onChange={(v) => setSelectedPersonalId(v)}
                    placeholder="请先创建自建词库"
                    options={personalVocabs.map((v) => ({
                      value: v.id,
                      label: v.name,
                      badge: `${v.word_count} 词`,
                    }))}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#696a6d]">练习模式</label>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {[
                  { id: "dictation", title: "语音听写", desc: "播放发音 + 释义提示拼写" },
                  { id: "spelling", title: "看义默写", desc: "根据中文释义默写拼写" },
                  { id: "choice", title: "英译中四选一", desc: "看单词与发音快速选义" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id as PracticeMode)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      mode === m.id
                        ? "border-[#1d1d1f] bg-[#f5f5f7]"
                        : "border-[#e5e5e6] bg-white hover:bg-[#fafafa]"
                    }`}
                  >
                    <p className="text-sm font-semibold">{m.title}</p>
                    <p className="mt-1 text-xs text-[#696a6d]">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#696a6d]">每轮题量</label>
              <div className="mt-2 flex gap-2">
                {[10, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      questionCount === n
                        ? "bg-[#1d1d1f] text-white"
                        : "bg-[#f4f4f5] text-[#52525b] hover:bg-[#e4e4e7]"
                    }`}
                  >
                    {n} 题
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startSession}
              className="glass-btn-dark h-12 w-full rounded-full text-sm font-medium text-white"
            >
              开始本轮练习
            </button>
          </div>
        ) : done ? (
          <div className="mt-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#059669]" />
            <h2 className="mt-3 text-xl font-semibold">本轮练习完成</h2>
            <p className="mt-2 text-sm text-[#696a6d]">
              正确 {correctCount} 题 · 错误 {wrongCount} 题 · 正确率{" "}
              {Math.round((correctCount / Math.max(1, words.length)) * 100)}%
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startSession}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-6 text-sm font-medium text-white"
              >
                <RotateCcw className="h-4 w-4" /> 再来一轮
              </button>
              <button
                type="button"
                onClick={() => setSessionId(null)}
                className="inline-flex h-11 items-center rounded-full border border-[#e5e5e6] px-6 text-sm font-medium text-[#101113]"
              >
                切换词库/模式
              </button>
              <Link
                href="/study-tools/wrong-words"
                className="inline-flex h-11 items-center rounded-full border border-[#e5e5e6] px-6 text-sm font-medium text-[#101113]"
              >
                查看错词本
              </Link>
            </div>
          </div>
        ) : current ? (
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-[#696a6d]">
              <span>
                第 {index + 1} / {words.length} 题
              </span>
              <div className="flex items-center gap-3">
                <span>
                  正确 {correctCount} · 错误 {wrongCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSessionId(null)}
                  className="text-[#3079d7] hover:underline"
                >
                  退出本轮
                </button>
              </div>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f2]">
              <div
                className="h-full rounded-full bg-[#1d1d1f] transition-all"
                style={{ width: `${((index + 1) / words.length) * 100}%` }}
              />
            </div>

            {mode === "choice" ? (
              <div className="mt-6">
                <div className="rounded-2xl bg-[#f5f5f7] p-6 text-center">
                  <h2 className="text-3xl font-semibold tracking-tight text-[#101113]">
                    {current.word}
                  </h2>
                  {current.phonetic && (
                    <p className="mt-1 text-xs text-[#696a6d]">{current.phonetic}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => speakWord(current.word)}
                    className="mx-auto mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-medium text-[#101113] shadow-xs"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> 播放发音
                  </button>
                </div>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {choiceOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={feedback !== "idle"}
                      onClick={() => submitAnswer(opt, opt === current.meaning)}
                      className={`rounded-2xl border p-4 text-left text-sm transition ${
                        feedback !== "idle" && opt === current.meaning
                          ? "border-[#16a34a] bg-[#dcfce7] text-[#166534]"
                          : "border-[#e5e5e6] bg-white hover:border-[#1d1d1f] hover:bg-[#fafafa]"
                      }`}
                    >
                      <span className="mr-2 font-mono text-xs text-[#696a6d]">
                        {["A", "B", "C", "D"][i]}.
                      </span>
                      {opt}
                    </button>
                  ))}
                </div>
                {feedback !== "idle" && (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-11 rounded-full bg-[#3079d7] px-6 text-sm font-medium text-white"
                    >
                      {index + 1 >= words.length ? "查看成绩" : "下一题 →"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="mt-6 rounded-2xl bg-[#f5f5f7] p-6 text-center">
                  <button
                    type="button"
                    onClick={() => speakWord(current.word)}
                    className="mx-auto inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-[#101113] shadow-xs hover:bg-[#fafafa]"
                  >
                    <Volume2 className="h-4 w-4" /> 播放发音
                  </button>
                  <p className="mt-4 text-lg font-semibold text-[#101113]">
                    {current.pos} {current.meaning}
                  </p>
                  {current.example_cn && (
                    <p className="mt-1 text-xs text-[#696a6d]">{current.example_cn}</p>
                  )}
                </div>

                <form onSubmit={handleSpellSubmit} className="mt-5 flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={feedback !== "idle"}
                    autoFocus
                    placeholder="请输入英文单词拼写…"
                    className="h-12 flex-1 rounded-2xl border border-[#dedee0] px-4 text-base outline-none focus:border-[#1d1d1f]"
                  />
                  {feedback === "idle" ? (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="h-12 rounded-2xl bg-[#1d1d1f] px-6 text-sm font-medium text-white disabled:opacity-45"
                    >
                      提交
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="h-12 rounded-2xl bg-[#3079d7] px-6 text-sm font-medium text-white"
                    >
                      {index + 1 >= words.length ? "查看成绩" : "下一题"}
                    </button>
                  )}
                </form>
              </>
            )}

            {feedback !== "idle" && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-2xl p-4 text-sm ${
                  feedback === "correct"
                    ? "bg-[#dcfce7] text-[#166534]"
                    : "bg-[#fee2e2] text-[#991b1b]"
                }`}
              >
                {feedback === "correct" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {feedback === "correct"
                    ? `回答正确！${current.word} ${current.phonetic}`
                    : `正确答案：${current.word} ${current.phonetic} — ${current.meaning}`}
                </span>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Practice Statistics & History Sidebar */}
      <aside className="space-y-4">
        {summary && (
          <div className="glass-panel rounded-[26px] p-5">
            <h2 className="text-sm font-semibold text-[#101113]">累计练习成绩</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="glass-subcard rounded-xl p-3">
                <p className="text-[11px] text-[#696a6d]">完成轮次</p>
                <strong className="text-lg font-semibold">{summary.total_sessions} 次</strong>
              </div>
              <div className="glass-subcard rounded-xl p-3">
                <p className="text-[11px] text-[#696a6d]">平均正确率</p>
                <strong className="text-lg font-semibold text-[#059669]">{summary.accuracy}%</strong>
              </div>
            </div>
          </div>
        )}

        <div className="glass-panel rounded-[26px] p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101113]">
            <History className="h-4 w-4" /> 最近练习记录
          </h2>
          {history.length ? (
            <ul className="mt-3 space-y-2">
              {history.slice(0, 8).map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#fafafa] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#101113]">{h.vocabulary_name}</p>
                    <p className="text-[11px] text-[#8e8e93]">
                      {formatZhDateTime(h.completed_at || h.started_at)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      h.accuracy >= 80
                        ? "bg-[#dcfce7] text-[#166534]"
                        : "bg-[#fef3c7] text-[#b45309]"
                    }`}
                  >
                    {h.accuracy}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-center text-xs text-[#8e8e93]">完成一轮练习后将自动记录在此</p>
          )}
        </div>
      </aside>
    </main>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">加载中…</div>}>
      <PracticeInner />
    </Suspense>
  );
}
