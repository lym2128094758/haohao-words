"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookmarkPlus,
  CheckSquare,
  Download,
  Headphones,
  PenTool,
  Play,
  Printer,
  Search,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { personalVocabApi, studyToolsApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning, formatZhDateTime } from "@/lib/format";
import {
  exportWordListAnkiTsv,
  exportWordListCsv,
  openPrintableDictationSheet,
} from "@/lib/word-export";
import { useToast } from "@/components/ToastProvider";
import { GlassSelect } from "@/components/GlassSelect";
import { QuickCardWord, WordAiMemoryPanel } from "@/components/WordAiMemoryPanel";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";

type DatePreset = "all" | "today" | "7d" | "30d";
type MinWrongPreset = 1 | 2 | 3;

const LAST_COLLECT_KEY = "haohao_last_collect_vocab_id";

export default function WrongWordsPage() {
  const toast = useToast();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [draft, setDraft] = useState<any | null>(null);
  const [personalVocabs, setPersonalVocabs] = useState<any[]>([]);
  const [lastCollectId, setLastCollectId] = useState<string>("");

  // Multi-dimensional filters
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [bookFilter, setBookFilter] = useState<string>("all");
  const [minWrong, setMinWrong] = useState<MinWrongPreset>(1);
  const [keyword, setKeyword] = useState("");

  // Selection for custom practice batch
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [practiceMode, setPracticeMode] = useState<
    "dictation" | "listen_choice" | "spelling" | "choice"
  >("dictation");
  const [startingDraft, setStartingDraft] = useState(false);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  const load = useCallback(async () => {
    const [wRes, dRes, pRes] = await Promise.all([
      studyToolsApi.getWrongWords(),
      studyToolsApi.getWrongDraft().catch(() => ({ data: null })),
      personalVocabApi.list().catch(() => ({ data: [] })),
    ]);
    setItems(wRes.data || []);
    setDraft(dRes.data || null);
    const pvList = pRes.data || [];
    setPersonalVocabs(pvList);
    try {
      const saved = localStorage.getItem(LAST_COLLECT_KEY) || "";
      if (saved && pvList.some((v: any) => v.id === saved)) {
        setLastCollectId(saved);
      } else if (pvList[0]?.id) {
        setLastCollectId(pvList[0].id);
      }
    } catch {}
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const remove = async (id: string) => {
    await studyToolsApi.deleteWrongWord(id);
    setItems((prev) => prev.filter((w) => w.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    toast.success("已移出错词本");
  };

  // Distinct books appearing in wrong words
  const bookOptions = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const w of items) {
      const vid = w.vocabulary_id || "other";
      const vname = w.vocabulary_name || vid;
      const cur = map.get(vid);
      if (cur) cur.count += 1;
      else map.set(vid, { label: vname, count: 1 });
    }
    return [
      { value: "all", label: "全部所属词书", badge: `${items.length} 词` },
      ...Array.from(map.entries()).map(([value, info]) => ({
        value,
        label: info.label,
        badge: `${info.count} 词`,
      })),
    ];
  }, [items]);

  // Filtered wrong words
  const filteredItems = useMemo(() => {
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const kw = keyword.trim().toLowerCase();

    return items.filter((w) => {
      if (bookFilter !== "all" && (w.vocabulary_id || "other") !== bookFilter) return false;
      if ((w.wrong_count || 1) < minWrong) return false;
      if (datePreset !== "all") {
        const ts = Date.parse(w.last_wrong_at || "");
        if (!Number.isFinite(ts)) return false;
        if (datePreset === "today" && ts < todayStart.getTime()) return false;
        if (datePreset === "7d" && now - ts > 7 * 86400 * 1000) return false;
        if (datePreset === "30d" && now - ts > 30 * 86400 * 1000) return false;
      }
      if (kw) {
        const hay = `${w.word || ""} ${w.meaning || ""} ${w.vocabulary_name || ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [items, bookFilter, minWrong, datePreset, keyword]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((w) => selectedIds.has(w.id));

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const w of filteredItems) next.delete(w.id);
      } else {
        for (const w of filteredItems) next.add(w.id);
      }
      return next;
    });
  };

  const launchCustomPractice = async (targetList: any[]) => {
    if (!targetList.length) {
      toast.error("请先勾选至少 1 个错词");
      return;
    }
    setStartingDraft(true);
    try {
      const wordsPayload = targetList.map((w) => ({
        id: w.word_id || w.id,
        word: w.word,
        phonetic: w.phonetic || "",
        meaning: w.meaning || "",
        vocabulary_id: w.vocabulary_id || "",
        wrong_count: w.wrong_count || 1,
      }));
      await studyToolsApi.saveWrongDraft({
        words: wordsPayload,
        mode: practiceMode,
        current_index: 0,
        progress_num: 0,
      });
      router.push("/practice?source=wrong_draft");
    } catch {
      toast.error("创建错词专项练习失败，请重试");
    } finally {
      setStartingDraft(false);
    }
  };

  const quickCollectToPersonal = async (w: any, vocabId: string) => {
    if (!vocabId) {
      toast.error("请先在「自建词库」中创建一个词库");
      return;
    }
    try {
      if (w.word_id) {
        await personalVocabApi.addPublicWordToCollection(vocabId, w.word_id);
      } else {
        await personalVocabApi.addCustomWord(vocabId, {
          word: w.word,
          phonetic: w.phonetic,
          meaning: w.meaning,
        });
      }
      setLastCollectId(vocabId);
      try {
        localStorage.setItem(LAST_COLLECT_KEY, vocabId);
      } catch {}
      const targetName = personalVocabs.find((v) => v.id === vocabId)?.name || "自建词库";
      toast.success(`已收藏「${w.word}」到「${targetName}」`);
    } catch {
      toast.error("收藏失败，可能已存在于该词库");
    }
  };

  const navWords: QuickCardWord[] = filteredItems.map((w) => ({
    id: w.word_id || w.id,
    word: w.word,
    phonetic: w.phonetic,
    meaning: w.meaning,
    vocabulary_id: w.vocabulary_id,
    vocabulary_name: w.vocabulary_name || "我的错词本",
    source: w.word_id ? ("public" as const) : ("dictionary" as const),
  }));

  const selectedList = useMemo(
    () => items.filter((w) => selectedIds.has(w.id)),
    [items, selectedIds]
  );

  const lastCollectVocabName = useMemo(
    () => personalVocabs.find((v) => v.id === lastCollectId)?.name || "",
    [personalVocabs, lastCollectId]
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">学习工具 · 错词本</h1>
          <p className="mt-1 text-xs text-[#696a6d]">
            按日期、词书、错误次数精准筛选，支持勾选题组「选词再练」与断点草稿续学。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full bg-black/[0.045] p-1">
            <Link
              href="/study-tools/new-words"
              className="rounded-full px-3.5 py-1 text-xs font-medium text-[#52525b] hover:text-[#111318]"
            >
              生词本
            </Link>
            <Link
              href="/study-tools/wrong-words"
              className="rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#111318] shadow-xs"
            >
              错词本 ({items.length})
            </Link>
            <Link
              href="/my-vocabularies"
              className="rounded-full px-3.5 py-1 text-xs font-medium text-[#52525b] hover:text-[#111318]"
            >
              自建词库
            </Link>
          </div>
        </div>
      </div>

      {/* Active Unfinished Error Practice Draft Banner */}
      {draft && draft.status === "active" && draft.words?.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-amber-300/65 bg-amber-50/85 px-5 py-3.5 text-xs text-amber-950 backdrop-blur-md">
          <div>
            <p className="font-semibold">
              未完成的错词专项草稿：已推进 {draft.progress_num} / {draft.words.length} 词
            </p>
            <p className="mt-0.5 text-[11px] text-amber-800/80">
              上次更新：{formatZhDateTime(draft.updated_at)} · 点击立即从第{" "}
              {Math.min(draft.words.length, Math.max(draft.current_index, draft.progress_num) + 1)}{" "}
              词续练
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/practice?source=wrong_draft"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              <Play className="h-3 w-3" /> 继续上次错词练习
            </Link>
            <button
              type="button"
              onClick={async () => {
                await studyToolsApi.deleteWrongDraft().catch(() => {});
                setDraft(null);
                toast.info("已放弃未完成的错词草稿");
              }}
              className="rounded-full border border-amber-400/60 bg-white/80 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-white"
            >
              放弃草稿
            </button>
          </div>
        </div>
      )}

      {/* Multi-Dimensional Filter & Batch Action Bar */}
      <section className="glass-panel mt-5 rounded-[26px] p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          {/* Search input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索错词英文、中文释义或词书名…"
              className="h-10 w-full rounded-2xl border border-black/[0.08] bg-white/80 pl-10 pr-4 text-xs outline-none focus:border-[#0066d6]"
            />
          </div>

          {/* Book filter */}
          <GlassSelect
            ariaLabel="按所属词书筛选"
            variant="field"
            value={bookFilter}
            onChange={(v) => setBookFilter(v)}
            options={bookOptions}
          />
        </div>

        {/* Date & Wrong-Count Pill Filters */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-[#696a6d]">时间：</span>
            {(
              [
                { id: "all", label: "全部" },
                { id: "today", label: "今天" },
                { id: "7d", label: "近 7 天" },
                { id: "30d", label: "近 30 天" },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDatePreset(d.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  datePreset === d.id
                    ? "bg-[#1d1d1f] text-white"
                    : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                }`}
              >
                {d.label}
              </button>
            ))}

            <span className="ml-2 text-[11px] text-[#696a6d]">错次：</span>
            {([1, 2, 3] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setMinWrong(cnt)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  minWrong === cnt
                    ? "bg-red-600 text-white"
                    : "bg-black/[0.045] text-[#52525b] hover:bg-black/[0.08]"
                }`}
              >
                {cnt === 1 ? "全部错次" : `≥ ${cnt} 次`}
              </button>
            ))}
          </div>

          {/* Remember last personal collection switcher */}
          {personalVocabs.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#696a6d]">
              <span>快捷收藏目标：</span>
              <div className="w-40">
                <GlassSelect
                  ariaLabel="快捷收藏目标词库"
                  variant="default"
                  value={lastCollectId}
                  onChange={(v) => {
                    setLastCollectId(v);
                    try {
                      localStorage.setItem(LAST_COLLECT_KEY, v);
                    } catch {}
                  }}
                  options={personalVocabs.map((pv) => ({
                    value: pv.id,
                    label: pv.name,
                    badge: `${pv.word_count} 词`,
                  }))}
                />
              </div>
            </div>
          )}
        </div>

        {/* Batch Selection & Launch Toolbar */}
        {filteredItems.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.045] px-3 py-1.5 text-xs font-medium text-[#101113] hover:bg-black/[0.08]"
              >
                {allFilteredSelected ? (
                  <CheckSquare className="h-3.5 w-3.5 text-[#0066d6]" />
                ) : (
                  <Square className="h-3.5 w-3.5 text-[#696a6d]" />
                )}
                {allFilteredSelected ? "取消全选当前结果" : `全选当前 ${filteredItems.length} 词`}
              </button>
              {selectedIds.size > 0 && (
                <span className="text-xs font-medium text-[#0066d6]">
                  已勾选 {selectedIds.size} 词
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full bg-black/[0.045] p-0.5 text-[11px]">
                {(
                  [
                    { id: "dictation", label: "听写" },
                    { id: "listen_choice", label: "听音选义" },
                    { id: "spelling", label: "默写" },
                    { id: "choice", label: "看词选义" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPracticeMode(m.id)}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      practiceMode === m.id
                        ? "bg-white text-[#101113] shadow-2xs"
                        : "text-[#696a6d]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={startingDraft}
                onClick={() =>
                  launchCustomPractice(selectedList.length > 0 ? selectedList : filteredItems)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#bd541d] px-4 py-1.5 text-xs font-medium text-white shadow-xs hover:brightness-110 disabled:opacity-50"
              >
                <PenTool className="h-3.5 w-3.5" />
                {selectedList.length > 0
                  ? `选词再练 (${selectedList.length} 词)`
                  : `练当前筛选 (${filteredItems.length} 词)`}
              </button>
              <button
                type="button"
                onClick={() => setWalkmanOpen(true)}
                className="glass-pill-blue inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#1759a8]"
              >
                <Headphones className="h-3.5 w-3.5" /> 磨耳朵连播
              </button>
              <button
                type="button"
                onClick={() =>
                  openPrintableDictationSheet(
                    (selectedList.length > 0 ? selectedList : filteredItems).map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                    })),
                    "我的错词本"
                  )
                }
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Printer className="h-3.5 w-3.5" /> A4 默写纸
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedList.length > 0 ? selectedList : filteredItems;
                  exportWordListAnkiTsv(
                    target.map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                      tag: w.vocabulary_name || "wrong-words",
                    })),
                    "错词本"
                  );
                  toast.success(`已导出 ${target.length} 词为 Anki .tsv`);
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> Anki
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedList.length > 0 ? selectedList : filteredItems;
                  exportWordListCsv(
                    target.map((w) => ({
                      word: w.word,
                      phonetic: w.phonetic,
                      meaning: w.meaning,
                      tag: w.vocabulary_name || "错词本",
                    })),
                    "错词本"
                  );
                  toast.success(`已导出 ${target.length} 词为 CSV`);
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Wrong Words List */}
      <div className="mt-5 space-y-2.5">
        {loading ? (
          <p className="py-12 text-center text-sm text-[#696a6d]">加载中…</p>
        ) : filteredItems.length ? (
          filteredItems.map((w, idx) => {
            const checked = selectedIds.has(w.id);
            return (
              <div
                key={w.id}
                className={`glass-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-4 transition ${
                  checked ? "ring-2 ring-[#0066d6]/45" : ""
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelect(w.id)}
                    className="mt-0.5 shrink-0 text-[#696a6d] hover:text-[#0066d6]"
                    aria-label={`勾选 ${w.word}`}
                  >
                    {checked ? (
                      <CheckSquare className="h-5 w-5 text-[#0066d6]" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      {w.vocabulary_id && w.word_id ? (
                        <Link
                          href={`/vocabulary/${w.vocabulary_id}?wordId=${w.word_id}&q=${encodeURIComponent(w.word)}`}
                          className="font-en-display text-base font-bold text-[#101113] hover:text-[#0066d6] hover:underline"
                        >
                          {w.word}
                        </Link>
                      ) : (
                        <strong className="font-en-display text-base">{w.word}</strong>
                      )}
                      <span className="text-xs text-[#696a6d]">{w.phonetic}</span>
                      <span className="rounded-full bg-red-500/12 px-2 py-0.5 text-[11px] font-medium text-red-700">
                        错误 {w.wrong_count} 次
                      </span>
                      {w.vocabulary_name && (
                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-[#52525b]">
                          {w.vocabulary_name}
                        </span>
                      )}
                      {w.last_wrong_at && (
                        <span className="text-[10px] text-[#8e8e93]">
                          {formatZhDateTime(w.last_wrong_at)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#52525b]">{formatWordMeaning("", w.meaning)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {lastCollectId && (
                    <button
                      type="button"
                      onClick={() => quickCollectToPersonal(w, lastCollectId)}
                      title={`一键收藏到「${lastCollectVocabName}」`}
                      className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#52525b] hover:text-[#101113]"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" /> 收藏
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPanelWord(navWords[idx])}
                    className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                  >
                    <Sparkles className="h-3 w-3" /> 速记卡
                  </button>
                  <button
                    type="button"
                    onClick={() => speakWord(w.word)}
                    className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full"
                    aria-label={`朗读 ${w.word}`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(w.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#71717a] hover:bg-red-500/10 hover:text-[#dc2626]"
                    aria-label="移出错词本"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="glass-panel rounded-[26px] py-14 text-center text-sm text-[#696a6d]">
            {items.length ? "当前筛选条件下暂无匹配错词，试试放宽日期或错误次数筛选。" : "太棒了！目前错词本为空。"}
          </div>
        )}
      </div>

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        wordsList={navWords}
        currentIndex={panelWord ? navWords.findIndex((x) => x.word === panelWord.word) : -1}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        jumpHref={
          panelWord?.vocabulary_id && panelWord.id
            ? `/vocabulary/${panelWord.vocabulary_id}?wordId=${panelWord.id}&q=${encodeURIComponent(panelWord.word)}`
            : undefined
        }
      />
      <AudioWalkmanPlayer
        open={walkmanOpen}
        title="错词本专项连播"
        words={selectedList.length > 0 ? selectedList : filteredItems}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}
