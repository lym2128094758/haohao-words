import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { lookupExternalDictionary } from "@/lib/dictionary-lookup";
import { getCocaRank, searchAllWords } from "@/lib/vocab-store";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const limit = Math.max(1, Math.min(60, Number(req.nextUrl.searchParams.get("limit") || 40)));
  const exactOnly = req.nextUrl.searchParams.get("exact") === "1";

  if (!q) {
    return NextResponse.json({
      success: true,
      data: [],
      meta: { query: "", has_exact: false, dictionary: null, exact_count: 0, related_count: 0 },
    });
  }

  const db = readDb();
  const user = getAuthUser(req, db);
  const statuses = user ? db.wordStatuses[String(user.id)] || {} : {};
  const newWordSet = new Set(user ? db.newWords[String(user.id)] || [] : []);
  const qLower = q.toLowerCase();

  // 1. Search public 24 wordbooks
  const publicMatches = searchAllWords(q, limit).map((w) => {
    const wl = w.word.toLowerCase();
    const match_type =
      wl === qLower
        ? "exact"
        : wl.startsWith(qLower)
        ? "prefix"
        : wl.includes(qLower)
        ? "contains"
        : "meaning";
    const rank = getCocaRank(w.word);
    return {
      ...w,
      source: "public" as const,
      match_type,
      coca_rank: rank < 999999 ? rank : null,
      status: statuses[w.id] || "unlearned",
      in_new_words: newWordSet.has(w.id),
    };
  });

  // 2. Search user's personal vocabularies too (matching reference site)
  const personalMatches: any[] = [];
  if (user) {
    const userVocabMap = new Map(
      db.personalVocabs.filter((v) => v.user_id === user.id).map((v) => [v.id, v.name])
    );
    for (const pw of db.personalWords) {
      const vocabName = userVocabMap.get(pw.vocab_id);
      if (!vocabName) continue;
      const wl = pw.word.toLowerCase();
      const ml = (pw.meaning || "").toLowerCase();
      let match_type: "exact" | "prefix" | "contains" | "meaning" | null = null;
      if (wl === qLower) match_type = "exact";
      else if (wl.startsWith(qLower)) match_type = "prefix";
      else if (wl.includes(qLower)) match_type = "contains";
      else if (ml.includes(qLower)) match_type = "meaning";

      if (match_type) {
        personalMatches.push({
          id: pw.id,
          word: pw.word,
          phonetic: pw.phonetic || "",
          pos: "",
          meaning: pw.meaning || "",
          example: pw.example || "",
          example_cn: "",
          vocabulary_id: pw.vocab_id,
          vocabulary_name: `我的词库 · ${vocabName}`,
          source: "personal" as const,
          match_type,
          coca_rank: null,
          status: pw.status || "unlearned",
          in_new_words: false,
        });
      }
    }
  }

  const priority = { exact: 0, prefix: 1, contains: 2, meaning: 3 };
  let combined = [...personalMatches, ...publicMatches].sort(
    (a, b) => priority[a.match_type as keyof typeof priority] - priority[b.match_type as keyof typeof priority]
  );

  const exactItems = combined.filter((item) => item.match_type === "exact");
  const hasExact = exactItems.length > 0;

  if (exactOnly) {
    combined = exactItems;
  } else {
    combined = combined.slice(0, limit);
  }

  // 3. Always fetch live online dictionary entry for English/specialized terms
  //    (especially critical when query is a specialized term like URL, API, Kubernetes, OAuth, etc.,
  //     or when user wants full authoritative senses & bilingual examples)
  const looksLookupable = /^[a-zA-Z0-9][a-zA-Z0-9\s\-'.+/]{0,48}$/.test(q);
  const dictionary = looksLookupable ? await lookupExternalDictionary(q) : null;

  return NextResponse.json({
    success: true,
    data: combined,
    meta: {
      query: q,
      has_exact: hasExact,
      exact_count: exactItems.length,
      related_count: Math.max(0, combined.length - exactItems.length),
      dictionary,
    },
  });
}
