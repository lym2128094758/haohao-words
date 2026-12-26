"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Headphones,
  Loader2,
  Network,
  PenTool,
  ScrollText,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { speakWord } from "@/lib/speech";
import { AudioWalkmanPlayer } from "@/components/AudioWalkmanPlayer";

interface FeaturedRoot {
  id: string;
  query: string;
  label: string;
  gloss: string;
  origin: string;
  group: "motion" | "perception" | "structure" | "life";
  groupLabel: string;
}

interface GraphWordNode {
  word: string;
  phonetic: string;
  meaning: string;
  book: string;
  prefix_part?: string;
  prefix_gloss?: string;
  root_part?: string;
  suffix_part?: string;
  suffix_gloss?: string;
  morpheme_formula?: string;
  branch_color?: string;
}

interface RootGraphExplorerProps {
  dark?: boolean;
  onInspectWord: (word: string) => void;
}

const GROUP_FILTERS = [
  { id: "all", label: "全部 36 词根" },
  { id: "motion", label: "动作与方向" },
  { id: "perception", label: "观察与言语" },
  { id: "structure", label: "建构与变化" },
  { id: "life", label: "生命与时间" },
] as const;

export default function RootGraphExplorer({ dark = false, onInspectWord }: RootGraphExplorerProps) {
  const router = useRouter();
  const [catalog, setCatalog] = useState<FeaturedRoot[]>([]);
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [searchQ, setSearchQ] = useState("");
  const [activeRoot, setActiveRoot] = useState<FeaturedRoot | null>(null);
  const [loading, setLoading] = useState(true);
  const [familyRule, setFamilyRule] = useState<{ part: string; gloss: string; origin: string } | null>(null);
  const [nodes, setNodes] = useState<GraphWordNode[]>([]);
  const [selectedWord, setSelectedWord] = useState<GraphWordNode | null>(null);
  const [walkmanOpen, setWalkmanOpen] = useState(false);

  const loadRootFamily = useCallback(async (queryPart: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/etymology/root-family?part=${encodeURIComponent(queryPart)}&limit=16`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json?.success && json.data) {
        setFamilyRule(json.data.rule || null);
        const list: GraphWordNode[] = json.data.words || [];
        setNodes(list);
        setSelectedWord(list[0] || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/etymology/root-family?catalog=1")
      .then((r) => r.json())
      .then((json) => {
        const list: FeaturedRoot[] = json?.data?.featured || [];
        setCatalog(list);
        const def = list.find((r) => r.id === "spect") || list[0] || null;
        if (def) {
          setActiveRoot(def);
          loadRootFamily(def.query);
        }
      })
      .catch(() => setLoading(false));
  }, [loadRootFamily]);

  const visibleRoots = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return catalog.filter((r) => {
      if (groupFilter !== "all" && r.group !== groupFilter) return false;
      if (!q) return true;
      return (
        r.label.toLowerCase().includes(q) ||
        r.gloss.toLowerCase().includes(q) ||
        r.origin.toLowerCase().includes(q)
      );
    });
  }, [catalog, groupFilter, searchQ]);

  // Compute radial dual-orbit SVG coordinates (780 x 500)
  const positionedNodes = useMemo(() => {
    const cx = 390;
    const cy = 250;
    const total = nodes.length;
    return nodes.map((n, idx) => {
      const angle = (idx / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
      const rx = idx % 2 === 0 ? 295 : 235;
      const ry = idx % 2 === 0 ? 196 : 148;
      const x = cx + Math.cos(angle) * rx;
      const y = cy + Math.sin(angle) * ry;
      // Subtle curve control point
      const midX = cx + Math.cos(angle + 0.1) * (rx * 0.52);
      const midY = cy + Math.sin(angle + 0.1) * (ry * 0.52);
      return { ...n, x, y, midX, midY };
    });
  }, [nodes]);

  const handleLaunchDictation = () => {
    if (!nodes.length) return;
    try {
      sessionStorage.setItem(
        "haohao_practice_custom_words_handoff",
        JSON.stringify({
          label: `词根图谱专项听写 · ${activeRoot?.label || familyRule?.part || "词根家族"}（${nodes.length} 词）`,
          words: nodes.map((w, idx) => ({
            id: 958000 + idx,
            word: w.word,
            phonetic: w.phonetic || "",
            meaning: w.meaning || "",
          })),
        })
      );
    } catch {}
    router.push("/practice?source=handoff");
  };

  return (
    <div className="space-y-5">
      {/* Root Selector & Group Filter Bar */}
      <section
        className={`rounded-[26px] border p-5 ${
          dark ? "border-[#2f3124] bg-[#181912] text-[#f2eee1]" : "glass-panel"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Network className="h-4 w-4 text-[#0066d6]" /> 交互式拉丁 / 希腊词根辐射图谱
            </h2>
            <p className={`mt-0.5 text-xs ${dark ? "text-[#a8a491]" : "text-[#696a6d]"}`}>
              选一个核心词根，瞬间展开前缀分色派生关系网，点击任意节点发声拆解，并可把整张词根网一键送去听写或磨耳朵。
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8e8e93]" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="搜词根或含义（如 看 / 写 / duct）…"
              className="glass-input h-9 w-full rounded-full pl-8 pr-3 text-xs outline-none"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {GROUP_FILTERS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                groupFilter === g.id
                  ? "glass-btn-dark text-white"
                  : dark
                  ? "bg-white/10 text-[#d8d3c0]"
                  : "glass-pill text-[#52525b]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* 36 High-Yield Root Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {visibleRoots.map((r) => {
            const isActive = activeRoot?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setActiveRoot(r);
                  loadRootFamily(r.query);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
                  isActive
                    ? "bg-[#0066d6] font-semibold text-white shadow-sm"
                    : dark
                    ? "bg-white/[0.07] text-[#e9e4d4] hover:bg-white/[0.14]"
                    : "glass-pill text-[#27272a] hover:bg-white"
                }`}
              >
                <span className="font-en-display font-bold">{r.label}</span>
                <span className={`text-[10.5px] ${isActive ? "text-white/85" : "opacity-65"}`}>
                  {r.gloss.split("、")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Interactive Radial SVG Graph + Active Word Formula Spotlight */}
      <section className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* Radial SVG Constellation */}
        <div
          className={`relative overflow-hidden rounded-[28px] border p-4 sm:p-5 ${
            dark ? "border-[#2f3124] bg-[#14150f]" : "glass-panel"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#0066d6]/12 px-2.5 py-0.5 font-semibold text-[#0055b8]">
                核心词根：{activeRoot?.label || familyRule?.part || "spect"}
              </span>
              <span className={dark ? "text-[#a8a491]" : "text-[#696a6d]"}>
                {activeRoot?.origin || familyRule?.origin} · 辐射 {nodes.length} 个高频同源词
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!nodes.length}
                onClick={() => setWalkmanOpen(true)}
                className="glass-pill-blue inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-[#1759a8] disabled:opacity-45"
              >
                <Headphones className="h-3.5 w-3.5" /> 整网磨耳朵
              </button>
              <button
                type="button"
                disabled={!nodes.length}
                onClick={handleLaunchDictation}
                className="glass-btn-dark inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-[11px] font-medium text-white disabled:opacity-45"
              >
                <PenTool className="h-3.5 w-3.5" /> 听写全家族 ({nodes.length})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex h-[380px] items-center justify-center gap-2 text-xs text-[#696a6d]">
              <Loader2 className="h-4 w-4 animate-spin text-[#0066d6]" /> 正在构建词根辐射关系网…
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 780 500"
                className="mx-auto h-auto w-full min-w-[540px] select-none"
                role="img"
                aria-label="词根词缀辐射关系图谱"
              >
                <defs>
                  <radialGradient id="rootCoreGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle Orbit Rings */}
                <ellipse
                  cx={390}
                  cy={250}
                  rx={235}
                  ry={148}
                  fill="none"
                  stroke={dark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)"}
                  strokeDasharray="4 6"
                />
                <ellipse
                  cx={390}
                  cy={250}
                  rx={295}
                  ry={196}
                  fill="none"
                  stroke={dark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)"}
                  strokeDasharray="3 7"
                />

                {/* Curved Prefix-Colored Connecting Edges */}
                {positionedNodes.map((node) => {
                  const isSel = selectedWord?.word === node.word;
                  const strokeColor = node.branch_color || "#0066d6";
                  return (
                    <g key={`edge-${node.word}`}>
                      <path
                        d={`M 390 250 Q ${node.midX} ${node.midY} ${node.x} ${node.y}`}
                        fill="none"
                        stroke={strokeColor}
                        strokeOpacity={isSel ? 0.9 : 0.3}
                        strokeWidth={isSel ? 2.6 : 1.4}
                      />
                      {node.prefix_part && (
                        <text
                          x={node.midX}
                          y={node.midY - 3}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="600"
                          fill={strokeColor}
                          opacity={isSel ? 1 : 0.72}
                        >
                          {node.prefix_part}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Center Root Nucleus */}
                <circle cx={390} cy={250} r={86} fill="url(#rootCoreGlow)" />
                <circle
                  cx={390}
                  cy={250}
                  r={62}
                  fill={dark ? "#1d222e" : "#101113"}
                  stroke="#60a5fa"
                  strokeWidth={2.5}
                />
                <text
                  x={390}
                  y={244}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="17"
                  fontWeight="700"
                  fontFamily="Georgia, serif"
                >
                  {activeRoot?.label || familyRule?.part || "root"}
                </text>
                <text
                  x={390}
                  y={266}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="11"
                >
                  {(activeRoot?.gloss || familyRule?.gloss || "").slice(0, 11)}
                </text>

                {/* Outer Cognate Word Nodes */}
                {positionedNodes.map((node) => {
                  const isSel = selectedWord?.word === node.word;
                  const color = node.branch_color || "#0066d6";
                  const boxW = Math.max(82, Math.min(138, node.word.length * 8.4 + 26));
                  return (
                    <g
                      key={`node-${node.word}`}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => {
                        setSelectedWord(node);
                        speakWord(node.word);
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      <rect
                        x={-boxW / 2}
                        y={-18}
                        width={boxW}
                        height={36}
                        rx={18}
                        fill={
                          isSel
                            ? color
                            : dark
                            ? "rgba(32,35,28,0.94)"
                            : "rgba(255,255,255,0.92)"
                        }
                        stroke={color}
                        strokeWidth={isSel ? 2.2 : 1.2}
                      />
                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="700"
                        fill={isSel ? "#ffffff" : dark ? "#f7f3e6" : "#101113"}
                      >
                        {node.word}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        {/* Right Panel: Selected Node Morpheme Breakdown + Full Family List */}
        <div
          className={`flex flex-col justify-between rounded-[28px] border p-5 ${
            dark ? "border-[#2f3124] bg-[#181912] text-[#f2eee1]" : "glass-panel"
          }`}
        >
          {selectedWord ? (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <strong className="font-en-display text-2xl font-bold">
                      {selectedWord.word}
                    </strong>
                    {selectedWord.phonetic && (
                      <span className="font-mono text-xs opacity-70">{selectedWord.phonetic}</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-85">{selectedWord.meaning}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakWord(selectedWord.word)}
                  aria-label={`朗读 ${selectedWord.word}`}
                  className="glass-pill inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0066d6]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {/* Morpheme Formula Box */}
              <div
                className={`rounded-2xl p-3.5 text-xs ${
                  dark ? "bg-white/[0.06]" : "glass-subcard"
                }`}
              >
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0066d6]">
                  <Sparkles className="h-3.5 w-3.5" /> 词义推导公式
                </p>
                <p className="mt-1.5 font-medium leading-relaxed">
                  {selectedWord.morpheme_formula ||
                    `${selectedWord.prefix_part || ""}${selectedWord.root_part || activeRoot?.label} → ${selectedWord.meaning}`}
                </p>
                {selectedWord.book && (
                  <p className="mt-1 text-[10.5px] opacity-65">收录词书：{selectedWord.book}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onInspectWord(selectedWord.word)}
                className="glass-pill-blue inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-[#1759a8]"
              >
                <ScrollText className="h-3.5 w-3.5" /> 查看「{selectedWord.word}」完整词源典故卡
              </button>
            </div>
          ) : (
            <p className="py-10 text-center text-xs opacity-65">点击左侧图谱任意节点查看词义推导</p>
          )}

          {/* Compact Scrollable Cognate Directory */}
          <div className="mt-4 border-t border-black/[0.08] pt-3">
            <p className="mb-2 text-[11px] font-semibold opacity-70">
              同根词速览（点击高亮并朗读）
            </p>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {nodes.map((n) => {
                const isSel = selectedWord?.word === n.word;
                return (
                  <button
                    key={n.word}
                    type="button"
                    onClick={() => {
                      setSelectedWord(n);
                      speakWord(n.word);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                      isSel
                        ? "bg-[#0066d6]/14 font-semibold text-[#0055b8]"
                        : dark
                        ? "hover:bg-white/[0.06]"
                        : "hover:bg-black/[0.04]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-en-display font-semibold">{n.word}</span>
                      {n.prefix_part && (
                        <span
                          className="ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: `${n.branch_color || "#0066d6"}18`,
                            color: n.branch_color || "#0066d6",
                          }}
                        >
                          {n.prefix_part}
                        </span>
                      )}
                      <p className="truncate text-[10.5px] opacity-70">{n.meaning}</p>
                    </div>
                    <Volume2 className="h-3.5 w-3.5 shrink-0 opacity-50" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <AudioWalkmanPlayer
        open={walkmanOpen}
        title={`词根家族 · ${activeRoot?.label || familyRule?.part || "词根"}`}
        words={nodes}
        onClose={() => setWalkmanOpen(false)}
      />
    </div>
  );
}
