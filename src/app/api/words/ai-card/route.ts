import { NextRequest, NextResponse } from "next/server";
import { lookupExternalDictionary } from "@/lib/dictionary-lookup";
import { findConfusableWords, findWordBooks, getCocaRank, getWordById, searchAllWords } from "@/lib/vocab-store";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const wordId = Number(body.word_id || 0);
  const queryWord = String(body.word || "").trim();

  const item =
    (wordId ? getWordById(wordId) : undefined) ||
    (queryWord
      ? searchAllWords(queryWord, 5).find((w) => w.word.toLowerCase() === queryWord.toLowerCase())
      : undefined);

  const lookupWord = item?.word || queryWord;
  if (!lookupWord) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "请提供有效单词" } },
      { status: 400 }
    );
  }

  const ext = await lookupExternalDictionary(lookupWord);
  if (!item && !ext) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: `未找到「${lookupWord}」的词典释义` } },
      { status: 404 }
    );
  }

  const cocaRank = getCocaRank(lookupWord);
  const examBooks = findWordBooks(lookupWord);
  const confusables = findConfusableWords(lookupWord, 5);

  const mergedColls = [...(item?.collocations || [])];
  for (const c of ext?.collocations || []) {
    if (!mergedColls.some((x) => x.phrase.toLowerCase() === c.phrase.toLowerCase())) {
      mergedColls.push(c);
    }
  }

  const mergedExamples = [...(ext?.examples || [])];
  if (item?.example && !mergedExamples.some((e) => e.en === item.example)) {
    mergedExamples.unshift({ en: item.example, cn: item.example_cn || "" });
  }

  return NextResponse.json({
    success: true,
    data: {
      word: item?.word || ext?.word || lookupWord,
      phonetic: item?.phonetic || ext?.phonetic || "",
      us_phonetic: ext?.us_phonetic || item?.phonetic || "",
      uk_phonetic: ext?.uk_phonetic || "",
      pos: item?.pos || ext?.pos || "",
      meaning: item?.meaning || ext?.meaning || "",
      senses: ext?.senses || (item?.meaning ? [item.meaning] : []),
      web_trans: ext?.web_trans || [],
      ai_definition: ext?.ai_definition || "",
      summary:
        ext?.ai_definition ||
        `${item?.word || ext?.word || lookupWord}（${item?.pos || ext?.pos || "词条"}）核心释义为「${item?.meaning || ext?.meaning || ""}」。`,
      etymology: ext?.etymology || null,
      homophone_mnemonic: ext?.homophone_mnemonic || null,
      mnemonic:
        item?.mnemonic ||
        ext?.homophone_mnemonic?.story ||
        ext?.etymology?.value ||
        "",
      roots: item?.roots || [],
      rel_words: ext?.rel_words || [],
      syno_groups: ext?.syno_groups || [],
      example: mergedExamples[0]?.en || "",
      example_cn: mergedExamples[0]?.cn || "",
      examples: mergedExamples.slice(0, 5),
      collins: ext?.collins || [],
      auth_sents: ext?.auth_sents || [],
      special_domains: ext?.special_domains || [],
      collocations: mergedColls.slice(0, 8),
      confusions: [
        ...(item?.confusions || []).map((c) => ({
          word: c.word,
          meaning: "",
          difference: c.difference,
        })),
        ...confusables.map((c) => ({
          word: c.word,
          phonetic: c.phonetic,
          meaning: c.meaning,
          difference: c.distance === 1 ? "仅 1 字母之差（高危形近词）" : "词形相近",
        })),
      ].slice(0, 6),
      coca_rank: cocaRank < 999999 ? cocaRank : null,
      exam_tags: [...new Set(examBooks.map((b) => b.level))].slice(0, 6),
      source: item ? "vocab+dict" : "dictionary",
    },
  });
}
