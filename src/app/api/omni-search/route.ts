import { NextRequest, NextResponse } from "next/server";
import { searchAllWords } from "@/lib/vocab-store";
import { CURATED_WORD_LIST } from "@/lib/etymology-curated";
import { ROOT_RULES } from "@/lib/etymology-morphemes";
import { ALL_COLLOCATIONS } from "@/lib/collocations-data";
import { ALL_POLYSEMY } from "@/lib/polysemy-data";
import { MINIMAL_PAIRS } from "@/lib/minimal-pairs-data";
import { READER_PASSAGES } from "@/lib/reader-passages";
import { DISSECTED_SENTENCES, getDissectedFullEnglish } from "@/lib/reader-syntax-data";
import { STUDY_GUIDES } from "@/lib/study-guides-data";

export const dynamic = "force-dynamic";

export interface OmniHit {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  href: string;
  speakText?: string;
}

export interface OmniGroup {
  id: string;
  label: string;
  hits: OmniHit[];
}

export async function GET(req: NextRequest) {
  const raw = String(req.nextUrl.searchParams.get("q") || "").trim();
  if (!raw) {
    return NextResponse.json({
      success: true,
      data: { query: "", total_hits: 0, groups: [] },
    });
  }

  const q = raw.toLowerCase();
  const groups: OmniGroup[] = [];

  // 1. Master 20,954-Word Catalog
  const wordHits: OmniHit[] = searchAllWords(raw, 5).map((w) => ({
    id: `w-${w.id}`,
    title: w.word,
    subtitle: `${w.phonetic ? `${w.phonetic} · ` : ""}${w.meaning}`,
    badge: w.vocabulary_name,
    href: `/search?q=${encodeURIComponent(w.word)}`,
    speakText: w.word,
  }));
  if (wordHits.length) {
    groups.push({ id: "words", label: "全站词库", hits: wordHits });
  }

  // 2. Etymology & 36 Root Graph
  const etymHits: OmniHit[] = [];
  for (const r of ROOT_RULES) {
    if (etymHits.length >= 2) break;
    if (
      r.part.toLowerCase().includes(q) ||
      r.gloss.toLowerCase().includes(q) ||
      r.origin.toLowerCase().includes(q)
    ) {
      etymHits.push({
        id: `root-${r.part}`,
        title: `词根 ${r.part}`,
        subtitle: `${r.gloss} · ${r.origin}`,
        badge: "词根图谱",
        href: `/etymology?tab=graph`,
      });
    }
  }
  for (const e of CURATED_WORD_LIST) {
    if (etymHits.length >= 4) break;
    if (
      e.word.toLowerCase().includes(q) ||
      e.meaning.toLowerCase().includes(q) ||
      e.hook.toLowerCase().includes(q)
    ) {
      etymHits.push({
        id: `etym-${e.word}`,
        title: e.word,
        subtitle: e.hook || e.meaning,
        badge: "词源典故",
        href: `/etymology?q=${encodeURIComponent(e.word)}`,
        speakText: e.word,
      });
    }
  }
  if (etymHits.length) {
    groups.push({ id: "etymology", label: "词源与词根图谱", hits: etymHits });
  }

  // 3. Collocation Lab (210)
  const collocHits: OmniHit[] = [];
  for (const c of ALL_COLLOCATIONS) {
    if (collocHits.length >= 4) break;
    if (
      c.phrase.toLowerCase().includes(q) ||
      c.meaningCn.toLowerCase().includes(q) ||
      c.examTip.toLowerCase().includes(q) ||
      c.example.toLowerCase().includes(q)
    ) {
      collocHits.push({
        id: `col-${c.id}`,
        title: c.phrase,
        subtitle: `${c.meaningCn} · ${c.examTip}`,
        badge: c.level,
        href: `/collocations`,
        speakText: c.phrase,
      });
    }
  }
  if (collocHits.length) {
    groups.push({ id: "collocations", label: "高频搭配 (210 组)", hits: collocHits });
  }

  // 4. Polysemy Traps (150)
  const polyHits: OmniHit[] = [];
  for (const p of ALL_POLYSEMY) {
    if (polyHits.length >= 4) break;
    if (
      p.word.toLowerCase().includes(q) ||
      p.examMeaning.toLowerCase().includes(q) ||
      p.commonMeaning.toLowerCase().includes(q) ||
      p.memoryHook.toLowerCase().includes(q)
    ) {
      polyHits.push({
        id: `poly-${p.id}`,
        title: `${p.word} (${p.examPos})`,
        subtitle: `考场僻义：${p.examMeaning} ｜ 旧义：${p.commonMeaning}`,
        badge: "熟词僻义",
        href: `/polysemy`,
        speakText: p.word,
      });
    }
  }
  if (polyHits.length) {
    groups.push({ id: "polysemy", label: "熟词僻义 (150 词)", hits: polyHits });
  }

  // 5. Minimal Pairs (84)
  const mpHits: OmniHit[] = [];
  for (const m of MINIMAL_PAIRS) {
    if (mpHits.length >= 3) break;
    if (
      m.wordA.toLowerCase().includes(q) ||
      m.wordB.toLowerCase().includes(q) ||
      m.meaningA.toLowerCase().includes(q) ||
      m.meaningB.toLowerCase().includes(q) ||
      m.contrastLabel.toLowerCase().includes(q) ||
      m.mouthTip.toLowerCase().includes(q)
    ) {
      mpHits.push({
        id: `mp-${m.id}`,
        title: `${m.wordA} ${m.phoneticA}  vs  ${m.wordB} ${m.phoneticB}`,
        subtitle: `${m.meaningA} / ${m.meaningB} · ${m.contrastLabel}`,
        badge: "辨音对立",
        href: `/minimal-pairs`,
        speakText: m.wordA.replace(/\s*\([^)]*\)/g, ""),
      });
    }
  }
  if (mpHits.length) {
    groups.push({ id: "minimal_pairs", label: "听音辨音标 (84 组)", hits: mpHits });
  }

  // 6. Reader Passages (18) & Dissected Complex Sentences (54)
  const readerHits: OmniHit[] = [];
  for (const p of READER_PASSAGES) {
    if (readerHits.length >= 2) break;
    if (
      p.title.toLowerCase().includes(q) ||
      p.titleCn.toLowerCase().includes(q) ||
      p.takeaway.toLowerCase().includes(q) ||
      p.text.toLowerCase().includes(q)
    ) {
      readerHits.push({
        id: `rp-${p.id}`,
        title: p.titleCn,
        subtitle: `${p.source} · ${p.title}`,
        badge: p.categoryLabel,
        href: `/reader`,
      });
    }
  }
  for (const s of DISSECTED_SENTENCES) {
    if (readerHits.length >= 4) break;
    const fullEn = getDissectedFullEnglish(s);
    if (
      s.patternTag.toLowerCase().includes(q) ||
      s.fullCn.toLowerCase().includes(q) ||
      s.examTip.toLowerCase().includes(q) ||
      fullEn.toLowerCase().includes(q)
    ) {
      readerHits.push({
        id: `syn-${s.id}`,
        title: `长难句 · ${s.patternTag}`,
        subtitle: `${s.skeletonEn} — ${s.skeletonCn}`,
        badge: s.difficulty,
        href: `/reader`,
        speakText: s.skeletonEn,
      });
    }
  }
  if (readerHits.length) {
    groups.push({ id: "reader_syntax", label: "外刊与长难句解剖", hits: readerHits });
  }

  // 7. Study Guides (8 Chapters)
  const guideHits: OmniHit[] = [];
  for (const ch of STUDY_GUIDES) {
    for (const sec of ch.sections) {
      if (guideHits.length >= 4) break;
      const haystack = `${ch.title} ${sec.heading} ${sec.summary} ${sec.bullets.join(" ")}`.toLowerCase();
      if (haystack.includes(q)) {
        guideHits.push({
          id: `g-${ch.id}-${sec.id}`,
          title: sec.heading,
          subtitle: sec.summary.slice(0, 88),
          badge: ch.shortTitle,
          href: `/guides`,
        });
      }
    }
    if (guideHits.length >= 4) break;
  }
  if (guideHits.length) {
    groups.push({ id: "guides", label: "备考知识文档", hits: guideHits });
  }

  const totalHits = groups.reduce((sum, g) => sum + g.hits.length, 0);
  return NextResponse.json({
    success: true,
    data: {
      query: raw,
      total_hits: totalHits,
      groups,
    },
  });
}
