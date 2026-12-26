"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Edit3,
  FileUp,
  FolderPlus,
  Headphones,
  Package,
  PenTool,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { personalVocabApi } from "@/lib/api-client";
import { speakWord } from "@/lib/speech";
import { formatWordMeaning } from "@/lib/format";
import {
  exportWordListAnkiTsv,
  exportWordListCsv,
  exportWordListEudicCsv,
  exportWordListMaiMemoTxt,
  openPrintableDictationSheet,
} from "@/lib/word-export";
import { useToast } from "@/components/ToastProvider";
import type { QuickCardWord } from "@/components/WordAiMemoryPanel";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";

const WordAiMemoryPanel = dynamic(
  () => import("@/components/WordAiMemoryPanel").then((m) => m.WordAiMemoryPanel),
  { ssr: false }
);

const STATUS_CYCLE = ["unlearned", "learning", "mastered"] as const;
const STATUS_TEXT: Record<string, { label: string; cls: string }> = {
  unlearned: { label: "未学习", cls: "bg-[#f4f4f5] text-[#52525b]" },
  learning: { label: "学习中", cls: "bg-[#e0edfc] text-[#195899]" },
  mastered: { label: "已掌握", cls: "bg-[#dcfce7] text-[#166534]" },
};

function MyVocabulariesInner() {
  const sp = useSearchParams();
  const initialVocabId = sp.get("vocabId");
  const toast = useToast();
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialVocabId);
  const [words, setWords] = useState<any[]>([]);
  const [newName, setNewName] = useState("");
  const [importText, setImportText] = useState("");

  // Edit vocab rename state
  const [editingVocabId, setEditingVocabId] = useState<string | null>(null);
  const [editingVocabName, setEditingVocabName] = useState("");

  // Edit single word state
  const [editingWord, setEditingWord] = useState<any | null>(null);
  const [panelWord, setPanelWord] = useState<QuickCardWord | null>(null);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  // Smart Batch Audit & Enrich Preview state (supports Anki .apkg/.tsv, Eudic XML/CSV, MaiMemo TXT)
  const [resolvingBatch, setResolvingBatch] = useState(false);
  const [importingBatch, setImportingBatch] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [detectedSource, setDetectedSource] = useState<{
    formatLabel: string;
    suggestedDeckName: string;
    warning?: string | null;
  } | null>(null);
  const [auditSummary, setAuditSummary] = useState<{
    raw_count: number;
    unique_count: number;
    duplicate_in_input: number;
    already_in_vocab: number;
    auto_enriched: number;
    unmatched: number;
  } | null>(null);
  const [auditItems, setAuditItems] = useState<
    {
      word: string;
      phonetic: string;
      meaning: string;
      example: string;
      tag?: string;
      source_books: string[];
      etymology_hint: string;
      matched_catalog: boolean;
      already_in_vocab: boolean;
      selected: boolean;
    }[]
  >([]);

  const loadList = useCallback(async () => {
    const res = await personalVocabApi.list();
    const list = res.data || [];
    setVocabs(list);
    setActiveId((prev) => (prev && list.some((v: any) => v.id === prev) ? prev : list[0]?.id ?? null));
  }, []);

  const loadWords = useCallback(async (id: string) => {
    const res = await personalVocabApi.getWords(id);
    setWords(res.data || []);
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (activeId) loadWords(activeId);
    else setWords([]);
  }, [activeId, loadWords]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await personalVocabApi.create(newName.trim());
    setNewName("");
    toast.success("自建词库已创建");
    await loadList();
    setActiveId(res.data.id);
  };

  const handleRenameSave = async (id: string) => {
    if (!editingVocabName.trim()) return;
    await personalVocabApi.update(id, { name: editingVocabName.trim() });
    setEditingVocabId(null);
    toast.success("词库已重命名");
    await loadList();
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= vocabs.length) return;
    const copy = [...vocabs];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setVocabs(copy);
    await personalVocabApi.saveOrder(copy.map((v) => v.id));
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !importText.trim()) return;
    const res = await personalVocabApi.importText(activeId, importText);
    setImportText("");
    setAuditSummary(null);
    setAuditItems([]);
    const skipped = (res.data as any)?.skipped_duplicates || 0;
    toast.success(
      skipped > 0
        ? `成功导入 ${res.data.imported} 词（自动跳过 ${skipped} 个重复词，并已补全音标与释义）`
        : `成功导入 ${res.data.imported} 个词条（已自动补全音标与释义）`
    );
    await Promise.all([loadWords(activeId), loadList()]);
  };

  const handleSmartResolve = async (rawOverride?: string) => {
    const sourceText = rawOverride ?? importText;
    if (!activeId || !sourceText.trim()) return;
    setResolvingBatch(true);
    setDetectedSource(null);
    try {
      const res = await personalVocabApi.resolveBatch(sourceText, activeId);
      setAuditSummary(res.data.summary);
      setAuditItems(
        (res.data.items || []).map((it) => ({
          ...it,
          selected: !it.already_in_vocab,
        }))
      );
      toast.success(
        `体检完成：自动补全 ${res.data.summary.auto_enriched} 词，发现 ${
          res.data.summary.duplicate_in_input + res.data.summary.already_in_vocab
        } 处重复`
      );
    } catch (err: any) {
      toast.error(err?.message || "全库体检失败");
    } finally {
      setResolvingBatch(false);
    }
  };

  const handleConfirmStructuredImport = async (createNewDeckName?: string) => {
    const chosen = auditItems.filter((it) => it.selected);
    if (!chosen.length) {
      toast.info("请至少勾选 1 个词条");
      return;
    }
    setImportingBatch(true);
    try {
      let targetId = activeId;
      if (createNewDeckName) {
        const created = await personalVocabApi.create(createNewDeckName.trim().slice(0, 48));
        targetId = created.data.id;
      }
      if (!targetId) {
        toast.info("请先新建或选择一个词库");
        return;
      }
      const res = await personalVocabApi.importStructured(
        targetId,
        chosen.map((it) => ({
          word: it.word,
          phonetic: it.phonetic,
          meaning: it.meaning,
          example: it.example,
        })),
        true
      );
      setImportText("");
      setAuditSummary(null);
      setAuditItems([]);
      setDetectedSource(null);
      toast.success(
        createNewDeckName
          ? `已新建「${createNewDeckName}」并导入 ${res.data.imported} 个词条`
          : res.data.skipped_duplicates > 0
          ? `成功导入 ${res.data.imported} 个智能补全词条（跳过 ${res.data.skipped_duplicates} 个已存在词）`
          : `成功导入 ${res.data.imported} 个智能补全词条`
      );
      await loadList();
      setActiveId(targetId);
      await loadWords(targetId);
    } catch (err: any) {
      toast.error(err?.message || "批量导入失败");
    } finally {
      setImportingBatch(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    e.target.value = "";
    setResolvingBatch(true);
    try {
      const res = await personalVocabApi.parseFile(file, activeId);
      setDetectedSource({
        formatLabel: res.data.format_label,
        suggestedDeckName: res.data.suggested_deck_name,
        warning: res.data.warning,
      });
      setAuditSummary(res.data.summary);
      setAuditItems(
        (res.data.items || []).map((it) => ({
          ...it,
          selected: !it.already_in_vocab,
        }))
      );
      toast.success(
        `已识别【${res.data.format_label}】：提取 ${res.data.summary.unique_count} 词，全库补全 ${res.data.summary.auto_enriched} 词`
      );
    } catch (err: any) {
      toast.error(err?.message || "词库文件解析失败");
    } finally {
      setResolvingBatch(false);
    }
  };

  const handleCycleStatus = async (w: any) => {
    const cur = STATUS_CYCLE.indexOf(w.status || "unlearned");
    const nextStatus = STATUS_CYCLE[(cur + 1) % STATUS_CYCLE.length];
    await personalVocabApi.updateWord(w.id, { status: nextStatus });
    setWords((prev) => prev.map((item) => (item.id === w.id ? { ...item, status: nextStatus } : item)));
  };

  const handleSaveWordEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWord) return;
    await personalVocabApi.updateWord(editingWord.id, {
      word: editingWord.word,
      phonetic: editingWord.phonetic,
      meaning: editingWord.meaning,
      example: editingWord.example,
    });
    setEditingWord(null);
    toast.success("词条已更新");
    if (activeId) await loadWords(activeId);
  };

  const handleDeleteVocab = async (id: string) => {
    await personalVocabApi.remove(id);
    toast.success("词库已删除");
    await loadList();
  };

  const handleDeleteWord = async (wordId: string) => {
    await personalVocabApi.removeWord(wordId);
    setWords((prev) => prev.filter((w) => w.id !== wordId));
    await loadList();
  };

  const activeVocab = vocabs.find((v) => v.id === activeId);
  const navWords: QuickCardWord[] = words.map((w) => ({
    id: w.id,
    word: w.word,
    phonetic: w.phonetic,
    meaning: w.meaning,
    example: w.example,
    status: w.status || "unlearned",
    source: "personal" as const,
    vocabulary_id: activeId || undefined,
    vocabulary_name: activeVocab ? `我的词库 · ${activeVocab.name}` : "我的自建词库",
  }));

  return (
    <main className="mx-auto grid w-full gap-6 px-4 pb-20 pt-6 sm:px-6 md:grid-cols-[300px_minmax(0,1fr)] lg:px-8 2xl:px-10">
      <section className="space-y-4">
        <div className="glass-panel rounded-[26px] p-5">
          <h1 className="text-lg font-semibold">我的自建词库</h1>
          <form onSubmit={handleCreate} className="mt-3 flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="新建词库名称"
              className="h-10 min-w-0 flex-1 rounded-full border border-[#dedee0] px-3.5 text-xs outline-none focus:border-[#1d1d1f]"
            />
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1 rounded-full bg-[#1d1d1f] px-3.5 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" /> 新建
            </button>
          </form>

          <ul className="mt-4 space-y-1.5">
            {vocabs.map((v, idx) => (
              <li
                key={v.id}
                className={`rounded-xl px-3 py-2.5 text-xs transition ${
                  v.id === activeId ? "bg-[#1d1d1f] text-white" : "hover:bg-[#f5f5f7]"
                }`}
              >
                {editingVocabId === v.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      value={editingVocabName}
                      onChange={(e) => setEditingVocabName(e.target.value)}
                      className="h-7 min-w-0 flex-1 rounded-lg bg-white px-2 text-xs text-[#101113] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameSave(v.id)}
                      className="rounded-lg bg-[#3079d7] px-2 py-1 text-[11px] text-white"
                    >
                      保存
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveId(v.id)}
                      className="min-w-0 flex-1 truncate text-left font-medium"
                    >
                      {v.name} <span className="opacity-70">({v.word_count})</span>
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        className="p-1 opacity-70 hover:opacity-100 disabled:opacity-25"
                        title="上移"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === vocabs.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        className="p-1 opacity-70 hover:opacity-100 disabled:opacity-25"
                        title="下移"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVocabId(v.id);
                          setEditingVocabName(v.name);
                        }}
                        className="p-1 opacity-70 hover:opacity-100"
                        title="重命名"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVocab(v.id)}
                        className="p-1 opacity-70 hover:opacity-100"
                        title="删除词库"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-5">
        {activeId && activeVocab ? (
          <>
            <div className="glass-panel rounded-[26px] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-[#101113]">{activeVocab.name}</h2>
                  <p className="mt-0.5 text-xs text-[#696a6d]">
                    共 {words.length} 个词条 · 兼容 Anki `.apkg` / 欧路词典 XML·CSV / 墨墨背单词 TXT 双向迁移
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {words.length > 0 && (
                    <>
                      <Link
                        href={`/practice?source=personal&vocab=${activeId}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 text-xs font-medium text-white"
                      >
                        <PenTool className="h-3.5 w-3.5" /> 听写此词库
                      </Link>
                      <button
                        type="button"
                        onClick={() => setWalkmanOpen(true)}
                        className="glass-pill-blue inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-xs font-medium text-[#1759a8]"
                      >
                        <Headphones className="h-3.5 w-3.5" /> 磨耳朵连播
                      </button>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setExportMenuOpen((v) => !v)}
                          className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#101113]"
                        >
                          <Package className="h-3.5 w-3.5 text-[#0066d6]" /> 多端导出 ▾
                        </button>
                        {exportMenuOpen && (
                          <div className="glass-panel absolute right-0 top-11 z-30 w-64 space-y-1 rounded-2xl p-2 shadow-xl">
                            <p className="px-2.5 py-1 text-[10.5px] font-semibold text-[#8e8e93]">
                              跨工具双向迁移导出
                            </p>
                            <a
                              href={personalVocabApi.exportUrl(activeId, "apkg")}
                              download
                              onClick={() => {
                                setExportMenuOpen(false);
                                toast.success(`正在打包 Anki 真牌组包「${activeVocab.name}.apkg」`);
                              }}
                              className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[#0055b8] transition hover:bg-[#0066d6]/10"
                            >
                              <span>Anki 牌组安装包 (.apkg)</span>
                              <span className="rounded bg-[#0066d6]/15 px-1.5 py-0.5 text-[10px]">双击直导</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setExportMenuOpen(false);
                                exportWordListAnkiTsv(
                                  words.map((w) => ({
                                    word: w.word,
                                    phonetic: w.phonetic,
                                    meaning: w.meaning,
                                    example: w.example,
                                    tag: activeVocab.name,
                                  })),
                                  activeVocab.name
                                );
                                toast.success(`已导出 ${words.length} 词为 Anki .tsv`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-[#1d1d1f] transition hover:bg-black/[0.05]"
                            >
                              <span>Anki 制表符笔记 (.tsv)</span>
                              <span className="text-[10px] text-[#8e8e93]">含标签列</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExportMenuOpen(false);
                                exportWordListEudicCsv(
                                  words.map((w) => ({
                                    word: w.word,
                                    phonetic: w.phonetic,
                                    meaning: w.meaning,
                                    example: w.example,
                                    tag: activeVocab.name,
                                  })),
                                  activeVocab.name
                                );
                                toast.success(`已导出 ${words.length} 词为欧路词典 CSV`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-[#1d1d1f] transition hover:bg-black/[0.05]"
                            >
                              <span>欧路词典生词本 (.csv)</span>
                              <span className="text-[10px] text-[#8e8e93]">含音标释义</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExportMenuOpen(false);
                                exportWordListMaiMemoTxt(
                                  words.map((w) => ({ word: w.word })),
                                  activeVocab.name
                                );
                                toast.success(`已导出 ${words.length} 词为墨墨分章词库 (.txt)`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-[#1d1d1f] transition hover:bg-black/[0.05]"
                            >
                              <span>墨墨背单词云词库 (.txt)</span>
                              <span className="text-[10px] text-[#8e8e93]">#List 自动分章</span>
                            </button>
                            <div className="my-1 border-t border-black/[0.06]" />
                            <button
                              type="button"
                              onClick={() => {
                                setExportMenuOpen(false);
                                exportWordListCsv(
                                  words.map((w) => ({
                                    word: w.word,
                                    phonetic: w.phonetic,
                                    meaning: w.meaning,
                                    example: w.example,
                                    tag: activeVocab.name,
                                  })),
                                  activeVocab.name
                                );
                                toast.success(`已导出 ${words.length} 词为 Excel CSV`);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-[#52525b] transition hover:bg-black/[0.05]"
                            >
                              <span>通用 Excel 表格 (.csv)</span>
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExportMenuOpen(false);
                                openPrintableDictationSheet(
                                  words.map((w) => ({
                                    word: w.word,
                                    phonetic: w.phonetic,
                                    meaning: w.meaning,
                                  })),
                                  activeVocab.name
                                );
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-[#52525b] transition hover:bg-black/[0.05]"
                            >
                              <span>A4 默写练习卷</span>
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  <label className="glass-pill-blue inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1759a8]">
                    <FileUp className="h-3.5 w-3.5" /> 导入 .apkg / 欧路 / 墨墨
                    <input
                      type="file"
                      accept=".apkg,.tsv,.csv,.txt,.xml"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <a
                    href={personalVocabApi.templateUrl("csv")}
                    download
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#e5e5e6] px-3 text-xs text-[#52525b] hover:bg-[#f5f5f7]"
                  >
                    <Download className="h-3.5 w-3.5" /> 模板
                  </a>
                </div>
              </div>

              <form onSubmit={handleImport} className="mt-4 space-y-3 border-t border-[#f0f0f2] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#52525b]">
                    <Upload className="h-3.5 w-3.5" /> 多格式智能导入（支持直接上传 Anki `.apkg`/`.tsv`、欧路 XML/CSV、墨墨 `#List` TXT，或粘贴任意词表自动补全音标释义与词源）
                  </p>
                </div>
                <textarea
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={
                    "可直接粘贴纯英文单词表（换行/逗号/空格分隔），或带释义格式：\nresilient, ubiquitous, mitigate, pragmatic\nsymbiosis - 共生关系"
                  }
                  className="w-full rounded-2xl border border-[#dedee0] p-3.5 text-xs outline-none focus:border-[#1d1d1f]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!importText.trim() || resolvingBatch}
                    onClick={() => handleSmartResolve()}
                    className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[#1759a8] disabled:opacity-45"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {resolvingBatch ? "正在全库匹配体检…" : "全库智能体检与补全"}
                  </button>
                  <button
                    type="submit"
                    disabled={!importText.trim()}
                    className="h-9 rounded-full bg-[#1d1d1f] px-5 text-xs font-medium text-white disabled:opacity-45"
                  >
                    直接去重导入
                  </button>
                </div>

                {/* Smart Audit & Enrich Preview Panel */}
                {auditSummary && auditItems.length > 0 && (
                  <div className="glass-subcard mt-3 space-y-3 rounded-2xl p-4">
                    {detectedSource && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0066d6]/20 bg-[#0066d6]/[0.06] px-3 py-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#0066d6] px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                            已识别：{detectedSource.formatLabel}
                          </span>
                          <span className="font-medium text-[#101113]">
                            原牌组/文件名：{detectedSource.suggestedDeckName}
                          </span>
                          {detectedSource.warning && (
                            <span className="text-[11px] text-amber-800">{detectedSource.warning}</span>
                          )}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-full bg-[#1d1d1f] px-2.5 py-0.5 font-semibold text-white">
                          去重后 {auditSummary.unique_count} 词
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-700">
                          全库补全 {auditSummary.auto_enriched} 词
                        </span>
                        {auditSummary.duplicate_in_input > 0 && (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-800">
                            合并输入重复 {auditSummary.duplicate_in_input}
                          </span>
                        )}
                        {auditSummary.already_in_vocab > 0 && (
                          <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-medium text-[#0055b8]">
                            本词库已有 {auditSummary.already_in_vocab}（已默认取消勾选）
                          </span>
                        )}
                        {auditSummary.unmatched > 0 && (
                          <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[#52525b]">
                            词库未收录 {auditSummary.unmatched}（可手填释义）
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAuditSummary(null);
                          setAuditItems([]);
                          setDetectedSource(null);
                        }}
                        className="glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
                        aria-label="收起体检预览"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                      {auditItems.map((it, idx) => (
                        <div
                          key={`${it.word}-${idx}`}
                          className={`flex flex-wrap items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                            it.already_in_vocab
                              ? "border-black/[0.05] bg-black/[0.025] opacity-70"
                              : "border-black/[0.07] bg-white/75"
                          }`}
                        >
                          <label className="flex min-w-0 flex-1 items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={it.selected}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setAuditItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, selected: checked } : row
                                  )
                                );
                              }}
                              className="mt-1 h-3.5 w-3.5 rounded accent-[#0066d6]"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <strong className="font-en-display text-sm text-[#101113]">
                                  {it.word}
                                </strong>
                                {it.phonetic && (
                                  <span className="font-mono text-[11px] text-[#696a6d]">
                                    {it.phonetic}
                                  </span>
                                )}
                                {it.already_in_vocab && (
                                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-[#0055b8]">
                                    本词库已有
                                  </span>
                                )}
                                {it.source_books.slice(0, 2).map((bk) => (
                                  <span
                                    key={bk}
                                    className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-[#52525b]"
                                  >
                                    {bk}
                                  </span>
                                ))}
                              </div>
                              <input
                                value={it.meaning}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setAuditItems((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, meaning: val } : row
                                    )
                                  );
                                }}
                                placeholder="补充中文释义（留空则记为自定义词条）"
                                className="h-7 w-full rounded-lg border border-black/[0.08] bg-white/90 px-2.5 text-[11px] text-[#27272a] outline-none focus:border-[#0066d6]"
                              />
                              {it.etymology_hint && (
                                <p className="truncate text-[10.5px] text-amber-800">
                                  词源：{it.etymology_hint}
                                </p>
                              )}
                            </div>
                          </label>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAuditItems((prev) =>
                            prev.map((row) => ({ ...row, selected: !row.already_in_vocab }))
                          )
                        }
                        className="text-[11px] font-medium text-[#0066d6] hover:underline"
                      >
                        仅勾选本词库新词
                      </button>
                      <div className="flex flex-wrap items-center gap-2">
                        {detectedSource?.suggestedDeckName && (
                          <button
                            type="button"
                            disabled={importingBatch || !auditItems.some((it) => it.selected)}
                            onClick={() =>
                              handleConfirmStructuredImport(detectedSource.suggestedDeckName)
                            }
                            className="glass-pill-blue inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[#1759a8] disabled:opacity-45"
                          >
                            <FolderPlus className="h-3.5 w-3.5" />
                            新建「{detectedSource.suggestedDeckName.slice(0, 12)}」并导入
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={importingBatch || !auditItems.some((it) => it.selected)}
                          onClick={() => handleConfirmStructuredImport()}
                          className="glass-btn-dark inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-medium text-white disabled:opacity-45"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {importingBatch
                            ? "正在导入…"
                            : `导入当前词库 (${auditItems.filter((it) => it.selected).length} 词)`}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="space-y-2">
              {words.map((w) => {
                const st = STATUS_TEXT[w.status || "unlearned"] || STATUS_TEXT.unlearned;
                return (
                  <div
                    key={w.id}
                    className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <strong className="text-base">{w.word}</strong>
                        {w.phonetic && <span className="text-xs text-[#696a6d]">{w.phonetic}</span>}
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(w)}
                          title="点击切换掌握度"
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${st.cls}`}
                        >
                          {st.label}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-[#52525b]">{formatWordMeaning("", w.meaning)}</p>
                      {w.example && <p className="mt-0.5 text-[11px] text-[#8e8e93]">{w.example}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPanelWord(navWords.find((nw) => nw.id === w.id) || null)
                        }
                        className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#1759a8]"
                      >
                        <Sparkles className="h-3 w-3" /> 速记卡
                      </button>
                      <button
                        type="button"
                        onClick={() => speakWord(w.word)}
                        className="glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingWord({ ...w })}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[#3f3f46]"
                        title="编辑词条"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWord(w.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#71717a] hover:bg-[#fee2e2] hover:text-[#dc2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {!words.length && (
                <p className="py-10 text-center text-sm text-[#696a6d]">当前词库暂无单词</p>
              )}
            </div>
          </>
        ) : (
          <p className="py-16 text-center text-sm text-[#696a6d]">请先在左侧新建一个词库</p>
        )}
      </section>

      {/* Edit single word modal */}
      {editingWord && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => setEditingWord(null)}
        >
          <form
            onSubmit={handleSaveWordEdit}
            onClick={(e) => e.stopPropagation()}
            className="glass-popover animate-glass-pop w-full max-w-md space-y-3 rounded-[28px] p-6"
          >
            <h3 className="text-base font-semibold">编辑词条</h3>
            <input
              value={editingWord.word}
              onChange={(e) => setEditingWord({ ...editingWord, word: e.target.value })}
              placeholder="英文单词"
              className="h-10 w-full rounded-xl border border-[#dedee0] px-3 text-sm"
            />
            <input
              value={editingWord.phonetic || ""}
              onChange={(e) => setEditingWord({ ...editingWord, phonetic: e.target.value })}
              placeholder="音标（可选）"
              className="h-10 w-full rounded-xl border border-[#dedee0] px-3 text-sm"
            />
            <input
              value={editingWord.meaning || ""}
              onChange={(e) => setEditingWord({ ...editingWord, meaning: e.target.value })}
              placeholder="中文释义"
              className="h-10 w-full rounded-xl border border-[#dedee0] px-3 text-sm"
            />
            <textarea
              rows={2}
              value={editingWord.example || ""}
              onChange={(e) => setEditingWord({ ...editingWord, example: e.target.value })}
              placeholder="例句（可选）"
              className="w-full rounded-xl border border-[#dedee0] p-3 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingWord(null)}
                className="h-9 rounded-full border border-[#e5e5e6] px-4 text-xs"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-9 rounded-full bg-[#1d1d1f] px-5 text-xs font-medium text-white"
              >
                保存修改
              </button>
            </div>
          </form>
        </div>
      )}

      <WordAiMemoryPanel
        open={Boolean(panelWord)}
        word={panelWord}
        wordsList={navWords}
        currentIndex={panelWord ? navWords.findIndex((nw) => nw.id === panelWord.id) : -1}
        onSelectWord={(w) => setPanelWord(w)}
        onClose={() => setPanelWord(null)}
        onUpdateStatus={async (w, status) => {
          if (!w.id) return;
          await personalVocabApi.updateWord(String(w.id), { status });
          setWords((prev) =>
            prev.map((item) => (item.id === w.id ? { ...item, status } : item))
          );
          setPanelWord((prev) => (prev && prev.id === w.id ? { ...prev, status } : prev));
        }}
      />
      <AudioWalkmanPlayer
        open={walkmanOpen}
        title={activeVocab?.name || "自建词库"}
        words={words}
        onClose={() => setWalkmanOpen(false)}
      />
    </main>
  );
}

export default function MyVocabulariesPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#696a6d]">加载中…</div>}>
      <MyVocabulariesInner />
    </Suspense>
  );
}
