"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clapperboard,
  HelpCircle,
  Loader2,
  RefreshCw,
  Settings2,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { dramaTheaterApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";

export const THEATER_GENRES = [
  { id: "palace_drama", label: "宫廷风云", emoji: "🏯", accent: "from-rose-500/15 to-amber-500/15 text-rose-900 border-rose-300/50" },
  { id: "workplace_drama", label: "职场风云", emoji: "💼", accent: "from-sky-500/15 to-indigo-500/15 text-sky-900 border-sky-300/50" },
  { id: "ancient_travel", label: "长安穿越", emoji: "🏮", accent: "from-amber-500/15 to-orange-500/15 text-amber-900 border-amber-300/50" },
  { id: "sci_fi_magic", label: "科幻星舰", emoji: "🚀", accent: "from-violet-500/15 to-cyan-500/15 text-violet-900 border-violet-300/50" },
  { id: "kids_fantasy", label: "奇趣童话", emoji: "✨", accent: "from-emerald-500/15 to-teal-500/15 text-emerald-900 border-emerald-300/50" },
  { id: "campus_life", label: "校园备考", emoji: "🎓", accent: "from-blue-500/15 to-sky-500/15 text-blue-900 border-blue-300/50" },
  { id: "daily_life", label: "实用日常", emoji: "☕", accent: "from-stone-500/12 to-amber-500/12 text-stone-900 border-stone-300/50" },
] as const;

export type TheaterGenreId = (typeof THEATER_GENRES)[number]["id"];

const GENRE_STORAGE_KEY = "haohao_drama_genre_v1";

export interface InteractiveDramaCardProps {
  word: string;
  wordId?: number;
  phonetic?: string;
  pos?: string;
  meaning?: string;
  example?: string;
  exampleCn?: string;
  initialGenre?: TheaterGenreId;
  compact?: boolean;
  onOpenApiSettings?: () => void;
}

const ROLE_AVATAR_STYLES = [
  "bg-gradient-to-br from-rose-500 to-amber-500 text-white",
  "bg-gradient-to-br from-blue-600 to-cyan-500 text-white",
  "bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white",
  "bg-gradient-to-br from-emerald-600 to-teal-500 text-white",
];

function renderBlankSentence(sentence: string, revealedWord: string | null) {
  const parts = sentence.split("______");
  if (parts.length <= 1) return sentence;
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <span
          className={`mx-1 inline-flex items-center rounded-lg px-2.5 py-0.5 font-semibold transition-all ${
            revealedWord
              ? "bg-emerald-500/15 text-emerald-800 ring-1 ring-emerald-500/35"
              : "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/35"
          }`}
        >
          {revealedWord || "______"}
        </span>
      )}
    </React.Fragment>
  ));
}

export function InteractiveDramaCard({
  word,
  wordId,
  phonetic,
  pos,
  meaning,
  example,
  exampleCn,
  initialGenre,
  compact = false,
  onOpenApiSettings,
}: InteractiveDramaCardProps) {
  const [genre, setGenre] = useState<TheaterGenreId>(() => {
    if (initialGenre) return initialGenre;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(GENRE_STORAGE_KEY) as TheaterGenreId | null;
      if (saved && THEATER_GENRES.some((g) => g.id === saved)) return saved;
    }
    return "palace_drama";
  });

  const [scene, setScene] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);

  const reqIdRef = useRef(0);

  const loadScene = useCallback(
    async (targetGenre: TheaterGenreId, forceRefresh = false) => {
      const cleanWord = (word || "").trim();
      if (!cleanWord) return;
      const myReq = ++reqIdRef.current;
      setLoading(true);
      setError("");
      setSelectedChoice(null);
      setWrongAttempts([]);
      setSolved(false);

      try {
        const res = await dramaTheaterApi.generateScene({
          word_id: wordId,
          word: cleanWord,
          phonetic,
          pos,
          meaning,
          example,
          example_cn: exampleCn,
          genre: targetGenre,
          force_refresh: forceRefresh,
        });
        if (reqIdRef.current !== myReq) return;
        setScene(res.data);
      } catch (err: any) {
        if (reqIdRef.current !== myReq) return;
        setError(err?.message || "情景剧场加载失败，请重试");
      } finally {
        if (reqIdRef.current === myReq) setLoading(false);
      }
    },
    [word, wordId, phonetic, pos, meaning, example, exampleCn]
  );

  useEffect(() => {
    loadScene(genre, false);
  }, [genre, loadScene]);

  const handleSelectGenre = (next: TheaterGenreId) => {
    setGenre(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(GENRE_STORAGE_KEY, next);
      } catch {}
    }
  };

  const handlePickOption = (optWord: string) => {
    if (!scene?.challenge || solved) return;
    setSelectedChoice(optWord);
    if (optWord.toLowerCase() === String(scene.challenge.correct_word).toLowerCase()) {
      setSolved(true);
      speakWord(scene.challenge.correct_word);
    } else {
      setWrongAttempts((prev) => (prev.includes(optWord) ? prev : [...prev, optWord]));
    }
  };

  const genreMeta = THEATER_GENRES.find((g) => g.id === genre) || THEATER_GENRES[0];
  const isLlm = Boolean(scene?.source_type && String(scene.source_type).startsWith("llm:"));

  return (
    <div className="space-y-3.5">
      {/* Genre Selector Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {THEATER_GENRES.map((g) => {
          const active = g.id === genre;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectGenre(g.id)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "glass-btn-dark text-white"
                  : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08] hover:text-[#101113]"
              }`}
            >
              <span>{g.emoji}</span>
              <span>{g.label}</span>
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="glass-subcard flex min-h-[220px] flex-col items-center justify-center gap-2.5 rounded-2xl p-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
          <p className="text-xs font-medium text-[#3f3f46]">
            正在编排「{genreMeta.emoji} {genreMeta.label}」专属情景互动剧…
          </p>
          <p className="text-[11px] text-[#8e8e93]">
            为「{word}」定制角色台词、英文语境与互动闯关
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => loadScene(genre, true)}
            className="mt-2.5 rounded-full bg-red-600 px-3.5 py-1 font-medium text-white hover:bg-red-700"
          >
            重试加载
          </button>
        </div>
      )}

      {/* Loaded Drama Scene */}
      {!loading && !error && scene && (
        <div className="space-y-3">
          {/* Scene Title Banner */}
          <div
            className={`rounded-2xl border bg-gradient-to-r p-4 ${genreMeta.accent}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-tight">
                  <Clapperboard className="h-4 w-4 shrink-0" />
                  <span>{scene.title}</span>
                </h3>
                <p className="mt-1 text-xs leading-relaxed opacity-85">{scene.setting}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => loadScene(genre, true)}
                  title="重新编排另一版剧情"
                  className="inline-flex h-7 items-center gap-1 rounded-full bg-white/75 px-2.5 text-[11px] font-medium text-[#1d1d1f] shadow-xs backdrop-blur-sm transition hover:bg-white"
                >
                  <RefreshCw className="h-3 w-3" /> 换一版
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.07] pt-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium opacity-80">
                <Sparkles className="h-3 w-3" />
                {isLlm
                  ? `AI 专属定制 (${String(scene.source_type).replace(/^llm:/, "")})${scene.cached ? " · 已缓存" : ""}`
                  : scene.source_type === "curated-drama"
                  ? "馆藏精编剧本 · 0 API 消耗秒出（点「换一版」可由 AI 现编新剧）"
                  : "离线动态剧场 · 配置大模型 API 可解锁无限原创剧情"}
              </span>
              {!isLlm &&
                scene.source_type !== "curated-drama" &&
                (onOpenApiSettings ? (
                  <button
                    type="button"
                    onClick={onOpenApiSettings}
                    className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 font-semibold text-[#0066d6] hover:bg-white"
                  >
                    <Settings2 className="h-3 w-3" /> 配置 API
                  </button>
                ) : (
                  <Link
                    href="/ai-memory?config=1"
                    className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 font-semibold text-[#0066d6] hover:bg-white"
                  >
                    <Settings2 className="h-3 w-3" /> 配置 API
                  </Link>
                ))}
            </div>
          </div>

          {/* Dialogue Script Bubbles */}
          <div className="space-y-2.5">
            {(scene.lines || []).map((line: any, idx: number) => {
              const avatarStyle = ROLE_AVATAR_STYLES[idx % ROLE_AVATAR_STYLES.length];
              return (
                <div
                  key={idx}
                  className="glass-subcard flex items-start gap-3 rounded-2xl p-3.5"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-xs font-bold shadow-xs ${avatarStyle}`}
                  >
                    {String(line.speaker || "角").slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#101113]">{line.speaker}</span>
                      {line.role_tag && (
                        <span className="rounded-full bg-black/[0.055] px-2 py-0.5 text-[10px] font-medium text-[#52525b]">
                          {line.role_tag}
                        </span>
                      )}
                      {line.stage_dir && (
                        <span className="text-[11px] italic text-[#8e8e93]">
                          （{line.stage_dir}）
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#27272a]">
                      {line.text}
                    </p>
                    {line.en_line && (
                      <div className="mt-2 flex items-start justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs text-[#101113] ring-1 ring-black/[0.05]">
                        <span className="font-medium leading-relaxed">
                          {solved ? line.en_line : renderBlankSentence(
                            scene.challenge?.sentence_with_blank || line.en_line,
                            null
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakWord(line.en_line)}
                          title="朗读这句英文台词"
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#3f3f46] hover:bg-black/[0.1]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Dialogue Challenge Box */}
          {scene.challenge && (
            <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-b from-amber-50/85 to-white/85 p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  互动台词闯关
                </span>
                {!solved && (
                  <button
                    type="button"
                    onClick={() => {
                      setSolved(true);
                      setSelectedChoice(scene.challenge.correct_word);
                    }}
                    className="text-[11px] text-[#6e6e73] hover:text-[#101113]"
                  >
                    直接揭晓
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-xs text-[#52525b]">{scene.challenge.prompt}</p>

              <div className="mt-2.5 rounded-xl bg-white/90 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#101113] ring-1 ring-black/[0.06]">
                {renderBlankSentence(
                  scene.challenge.sentence_with_blank,
                  solved ? scene.challenge.correct_word : null
                )}
              </div>

              {/* 4 Choice Chips */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(scene.challenge.options || []).map((opt: any, idx: number) => {
                  const isCorrectOpt =
                    opt.word.toLowerCase() === String(scene.challenge.correct_word).toLowerCase();
                  const isWrongPicked = wrongAttempts.includes(opt.word);
                  const isRightPicked = solved && isCorrectOpt;

                  return (
                    <button
                      key={`${opt.word}_${idx}`}
                      type="button"
                      disabled={solved || isWrongPicked}
                      onClick={() => handlePickOption(opt.word)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all ${
                        isRightPicked
                          ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                          : isWrongPicked
                          ? "border-orange-300 bg-orange-50 text-orange-700 opacity-75"
                          : "border-black/[0.08] bg-white/85 text-[#101113] hover:border-[#007aff]/40 hover:bg-white active:scale-[0.99]"
                      }`}
                    >
                      <span className="truncate font-semibold">{opt.word}</span>
                      {isRightPicked ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : isWrongPicked ? (
                        <XCircle className="h-4 w-4 shrink-0" />
                      ) : (
                        <span className="shrink-0 font-mono text-[10px] opacity-45">
                          {String.fromCharCode(65 + idx)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Wrong attempt clue */}
              {!solved && wrongAttempts.length > 0 && (
                <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-[11px] text-orange-800">
                  <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{scene.challenge.fail_hint}</span>
                </div>
              )}

              {/* Success Reaction + Memory Anchor */}
              {solved && (
                <div className="mt-3 space-y-2.5 border-t border-emerald-500/20 pt-3">
                  {scene.challenge.success_reaction && (
                    <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50/90 p-3 text-xs text-emerald-950 ring-1 ring-emerald-500/25">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                        {String(scene.challenge.success_reaction.speaker || "角").slice(0, 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          {scene.challenge.success_reaction.speaker}
                          <span className="ml-1.5 font-normal text-emerald-700">· 剧情推进</span>
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          {scene.challenge.success_reaction.text}
                        </p>
                      </div>
                    </div>
                  )}

                  {scene.memory_anchor && (
                    <div className="rounded-xl bg-[#1d1d1f] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-100">
                      <span className="mr-1.5 font-semibold text-amber-400">记忆锚点</span>
                      {scene.memory_anchor}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Cross-link to Multi-word Batch Story Studio */}
          {!compact && (
            <div className="flex items-center justify-between rounded-2xl bg-black/[0.03] px-3.5 py-2.5 text-[11px] text-[#52525b]">
              <span>想把今天一串生词编成一整集《深宫记词传》？</span>
              <Link
                href={`/ai-memory?tab=batch&genre=${genre}`}
                className="shrink-0 font-semibold text-[#0066d6] hover:underline"
              >
                去多词串烧剧场 →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
