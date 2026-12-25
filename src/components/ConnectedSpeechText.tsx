"use client";

import React, { useMemo } from "react";
import {
  annotateConnectedSpeech,
  summarizeConnectedSpeechStats,
} from "@/lib/connected-speech";
import { speakWord } from "@/lib/speech";

interface ConnectedSpeechTextProps {
  sentence: string;
  accent?: "en-US" | "en-GB";
  rate?: number;
  showLegend?: boolean;
  highlightIndex?: number; // optional karaoke highlight word index for Shadowing
  className?: string;
}

export function ConnectedSpeechText({
  sentence,
  accent = "en-GB",
  rate = 0.92,
  showLegend = true,
  highlightIndex = -1,
  className = "",
}: ConnectedSpeechTextProps) {
  const tokens = useMemo(() => annotateConnectedSpeech(sentence), [sentence]);
  const stats = useMemo(() => summarizeConnectedSpeechStats(tokens), [tokens]);

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline gap-y-2 font-en-display text-[17px] leading-[2.1] text-[#101113]">
        {tokens.map((tok, idx) => {
          const isKaraokeActive = highlightIndex >= 0 && idx === highlightIndex;
          const isKaraokePast = highlightIndex >= 0 && idx < highlightIndex;
          const hasElision = Boolean(tok.elidedFinalChar && tok.core.length >= 3);
          const bodyText = hasElision ? tok.core.slice(0, -1) : tok.core;

          return (
            <React.Fragment key={`${tok.raw}_${idx}`}>
              <button
                type="button"
                onClick={() =>
                  speakWord(tok.core, { accent, rate: Math.max(0.75, rate - 0.1) })
                }
                title={
                  tok.weakFormIpa
                    ? `功能词弱读 ${tok.weakFormIpa}（点击慢速单听）`
                    : hasElision
                    ? `尾音 (${tok.elidedFinalChar}) 失去爆破/轻读（点击单听）`
                    : "点击单听此词"
                }
                className={`group relative inline-flex items-baseline rounded-lg px-1 transition ${
                  isKaraokeActive
                    ? "scale-[1.04] bg-[#0066d6] text-white shadow-xs"
                    : isKaraokePast
                    ? "text-[#0055b8]"
                    : tok.weakFormIpa
                    ? "text-[#71717a] hover:bg-black/[0.05] hover:text-[#101113]"
                    : "hover:bg-[#0066d6]/10 hover:text-[#0055b8]"
                }`}
              >
                {tok.leadingPunct}
                <span>{bodyText}</span>
                {hasElision && (
                  <span
                    className={`rounded px-0.5 text-[0.88em] font-semibold ${
                      isKaraokeActive
                        ? "bg-white/25 text-amber-100"
                        : "bg-amber-500/15 text-amber-800"
                    }`}
                  >
                    ({tok.elidedFinalChar})
                  </span>
                )}
                {tok.trailingPunct}
                {tok.weakFormIpa && !isKaraokeActive && (
                  <span className="ml-0.5 font-mono text-[10px] text-[#8e8e93]">
                    {tok.weakFormIpa}
                  </span>
                )}
              </button>

              {tok.linkAfter ? (
                <span
                  title={tok.linkReason || "连读"}
                  className="mx-0.5 select-none font-bold text-[#0066d6]"
                >
                  ‿
                </span>
              ) : (
                <span className="w-1.5" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {showLegend && (
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[#696a6d]">
          <span className="inline-flex items-center gap-1">
            <strong className="text-[#0066d6]">‿</strong> 辅元连读 ({stats.links})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="rounded bg-amber-500/15 px-1 font-semibold text-amber-800">(t)</span>{" "}
            失爆吞音 ({stats.elisions})
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="text-[#71717a]">灰字 /ə/</span> 弱读功能词 ({stats.weakForms})
          </span>
        </div>
      )}
    </div>
  );
}
