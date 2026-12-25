export function formatZhDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(iso));
}

const LEADING_POS_RE =
  /^((?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|aux|pl|abbr|a|ad)(?:\.(?:\/(?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|aux|pl|abbr|a|ad))*)?\.?)(?=\s|[\u4e00-\u9fff（(]|$)/i;

/**
 * Clean dictionary glosses across the app:
 * - Fixes malformed dictionary artifacts like "ad；v." -> "adv.", "<史>"/"<哲>" angle-bracket tags
 * - Prevents doubled POS prefixes ("n. n.瓶颈" -> "n. 瓶颈")
 * - Deduplicates repeated semicolon clauses ("报告；报道；报告" -> "报告；报道")
 * - Strips redundant trailing "(adj.)" / "(vt.)" when POS already appears at the front
 */
export function formatWordMeaning(pos?: string | null, meaning?: string | null): string {
  const cleanPos = String(pos || "").trim();
  let cleanMeaning = String(meaning || "")
    .replace(/\bad[；;]v\./gi, "adv.")
    .replace(/<[\u4e00-\u9fff]{1,4}>/g, "")
    .replace(/([\u4e00-\u9fff])((?:n|v|vt|vi|adj|adv)\.)(?=[\u4e00-\u9fff])/gi, "$1；$2 ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleanMeaning) return "暂无释义";

  // Deduplicate repeated semicolon clauses while preserving order
  const rawClauses = cleanMeaning.split(/[；;]+/).map((s) => s.trim()).filter(Boolean);
  if (rawClauses.length > 1) {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const c of rawClauses) {
      const key = c.replace(/^([a-zA-Z./]+\s*)/, "").trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(c);
    }
    if (unique.length) cleanMeaning = unique.join("；");
  }

  // Normalize missing space right after leading POS like "n.瓶颈" -> "n. 瓶颈"
  cleanMeaning = cleanMeaning.replace(
    /^((?:n|v|vt|vi|adj|adv|prep|conj|pron|num|art|int|aux|pl|abbr)\.)(?=[\u4e00-\u9fff（(])/i,
    "$1 "
  );

  // Strip trailing redundant "(adj.)" / "(vt.)" / "(n.)" if meaning or pos already indicates it
  const trailingPosMatch = cleanMeaning.match(/\s*[（(]([a-zA-Z./]{1,8}\.?)[）)]\s*$/);
  const leadingPosMatch = cleanMeaning.match(LEADING_POS_RE);

  if (trailingPosMatch) {
    const tPos = trailingPosMatch[1].replace(/\.$/, "").toLowerCase();
    const lPos = (leadingPosMatch?.[1] || cleanPos).replace(/\.$/, "").toLowerCase();
    if (lPos && (lPos === tPos || lPos.includes(tPos) || tPos.startsWith(lPos[0]))) {
      cleanMeaning = cleanMeaning.slice(0, trailingPosMatch.index).trim();
    }
  }

  if (cleanPos && !leadingPosMatch) {
    return `${cleanPos} ${cleanMeaning}`;
  }
  return cleanMeaning;
}
