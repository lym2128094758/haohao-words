"use client";

import React from "react";

const BG_PALETTES = [
  ["#fde68a", "#f59e0b"],
  ["#bfdbfe", "#3b82f6"],
  ["#bbf7d0", "#10b981"],
  ["#fecdd3", "#f43f5e"],
  ["#ddd6fe", "#8b5cf6"],
  ["#fed7aa", "#ea580c"],
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function AvatarSvg({ seed, className = "h-full w-full" }: { seed: string; className?: string }) {
  const h = hashSeed(seed || "haohao");
  const [bg, accent] = BG_PALETTES[h % BG_PALETTES.length];
  const shirt = BG_PALETTES[(h >> 3) % BG_PALETTES.length][1];
  const smileY = 44 + (h % 3);

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="32" fill={bg} />
      <circle cx="32" cy="59" r="20" fill={shirt} />
      <circle cx="32" cy="30" r="14" fill="#fde3c8" />
      <path d="M18 28c0-9 6-15 14-15s14 6 14 15c-4-4-9-6-14-6s-10 2-14 6z" fill={accent} />
      <circle cx="27" cy="31" r="1.8" fill="#1d1d1f" />
      <circle cx="37" cy="31" r="1.8" fill="#1d1d1f" />
      <path
        d={`M27 ${smileY - 6} Q32 ${smileY - 2} 37 ${smileY - 6}`}
        fill="none"
        stroke="#1d1d1f"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#1d1d1f] text-sm font-bold text-white shadow-sm">
        好
      </span>
      {!compact && (
        <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#101113]">
          好好记单词
        </span>
      )}
    </span>
  );
}
