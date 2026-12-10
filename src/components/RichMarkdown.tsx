"use client";

import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#111318]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-black/[0.055] px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-[#1d1d1f]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#3f3f46]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function isTableLine(line: string): boolean {
  const t = line.trim();
  return t.startsWith("|") && t.endsWith("|") && t.split("|").length >= 3;
}

function isSeparatorLine(line: string): boolean {
  const t = line.trim();
  if (!isTableLine(t)) return false;
  const cells = t
    .slice(1, -1)
    .split("|")
    .map((c) => c.trim());
  return cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split("|")
    .map((c) => c.trim());
}

export function RichMarkdown({ content }: { content: string }) {
  const rawLines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Markdown Table block
    if (isTableLine(trimmed) && i + 1 < rawLines.length && isSeparatorLine(rawLines[i + 1])) {
      const headers = parseCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < rawLines.length && isTableLine(rawLines[i])) {
        rows.push(parseCells(rawLines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          data-memory-table=""
          className="my-3 overflow-x-auto rounded-2xl border border-black/[0.06] bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          <table className="w-full min-w-[340px] border-collapse text-left text-[13px] leading-relaxed">
            <thead>
              <tr className="border-b border-black/[0.06] bg-black/[0.025]">
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#1d1d1f]"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className="border-b border-black/[0.045] last:border-b-0 hover:bg-white/50"
                >
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2.5 align-top text-[#27272a]">
                      {renderInline(row[ci] || "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Multi-line Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith("> ")) {
        quoteLines.push(rawLines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="my-2.5 space-y-1 rounded-2xl border-l-[3px] border-[#d97706]/60 bg-amber-50/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-[#3f3f46]"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi}>{renderInline(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h4 key={`h3-${i}`} className="pt-2 text-[14px] font-semibold text-[#1d1d1f]">
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push(
        <h3
          key={`h2-${i}`}
          className="flex items-center gap-2 pt-3 text-[16px] font-bold tracking-tight text-[#111318]"
        >
          <span className="h-4 w-1 rounded-full bg-amber-500" aria-hidden="true" />
          <span>{renderInline(trimmed.slice(3))}</span>
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push(
        <h2 key={`h1-${i}`} className="pt-2 text-[18px] font-bold tracking-tight text-[#111318]">
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      i++;
      continue;
    }

    // Unordered list
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const items: string[] = [];
      while (
        i < rawLines.length &&
        (rawLines[i].trim().startsWith("- ") || rawLines[i].trim().startsWith("* "))
      ) {
        items.push(rawLines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1.5 pl-1">
          {items.map((it, ii) => (
            <li key={ii} className="flex items-start gap-2 leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500/80" />
              <span className="min-w-0 flex-1">{renderInline(it)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^\d+\.\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1.5 pl-5 leading-relaxed">
          {items.map((it, ii) => (
            <li key={ii}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph
    blocks.push(
      <p key={`p-${i}`} className="whitespace-pre-wrap leading-relaxed">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className="space-y-2.5 text-[14.5px] leading-7 text-[#1d1d1f]">{blocks}</div>;
}
