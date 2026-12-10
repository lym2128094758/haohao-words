export function formatZhDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(iso));
}

// Removes redundant duplicate POS tags like "adj. 自发的... (adj.)" or "n. n. 探测"
export function formatWordMeaning(pos?: string | null, meaning?: string | null): string {
  const cleanPos = String(pos || "").trim();
  let cleanMeaning = String(meaning || "").trim();
  if (!cleanMeaning) return "暂无释义";

  // Strip trailing redundant "(adj.)" / "(vt.)" / "(n.)" if meaning or pos already indicates it
  const trailingPosMatch = cleanMeaning.match(/\s*[（(]([a-zA-Z./]{1,8}\.?)[）)]\s*$/);
  const leadingPosMatch = cleanMeaning.match(/^([a-zA-Z]+(?:\.[\/a-zA-Z]+)*\.?)\s+/);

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
