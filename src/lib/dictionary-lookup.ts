export interface ExternalDictEntry {
  word: string;
  phonetic: string;
  uk_phonetic?: string;
  us_phonetic?: string;
  pos: string;
  meaning: string;
  senses: string[];
  web_trans: string[];
  ai_definition: string;
  etymology: { value: string; desc: string; source: string } | null;
  homophone_mnemonic: {
    segments: { letters: string; association: string }[];
    story: string;
  } | null;
  rel_words: { pos: string; word: string; meaning: string }[];
  syno_groups: { pos: string; words: string[]; meaning: string }[];
  example: string;
  example_cn: string;
  examples: { en: string; cn: string; source?: string }[];
  collins: { tran: string; pos?: string; example?: string; example_cn?: string }[];
  auth_sents: { en: string; source?: string }[];
  special_domains: { major: string; meaning: string }[];
  collocations: { phrase: string; meaning: string }[];
  synonyms: string[];
  mnemonic: string;
  exam_types: string[];
  source: "youdao" | "fallback";
}

declare global {
  // eslint-disable-next-line no-var
  var __haohaoDictCache: Map<string, { ts: number; data: ExternalDictEntry | null }> | undefined;
}

const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const MAX_CACHE_ENTRIES = 800;

function getCache() {
  if (!globalThis.__haohaoDictCache) {
    globalThis.__haohaoDictCache = new Map();
  }
  return globalThis.__haohaoDictCache;
}

function cleanWikiLinks(str: string): string {
  return str.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => (b || a || "").trim());
}

function cleanHtml(str: string): string {
  return cleanWikiLinks(
    String(str || "")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function cleanMarkdownHtml(str: string): string {
  return cleanWikiLinks(
    String(str || "")
      .replace(/<span[^>]*class=["'][^"']*highlight[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi, "**$1**")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

function parsePosAndMeaning(trs: string[]): { pos: string; meaning: string } {
  if (!trs.length) return { pos: "", meaning: "" };
  const first = trs[0];
  const m = first.match(/^([a-zA-Z]+(?:\.[\/a-zA-Z]+)*\.?)\s+(.+)$/);
  const pos = m ? m[1] : "";
  const meaning = trs.join("；");
  return { pos, meaning };
}

function sameWord(a: unknown, b: string): boolean {
  const s1 = String(a || "").trim().toLowerCase();
  const s2 = b.trim().toLowerCase();
  if (!s1 || !s2) return false;
  return s1 === s2;
}

function parseEcWord(j: any): {
  returnPhrase: string;
  usPhone: string;
  ukPhone: string;
  phone: string;
  trs: string[];
  examTypes: string[];
} {
  const examTypes: string[] = Array.isArray(j?.ec?.exam_type)
    ? j.ec.exam_type.map((x: any) => String(x || "").trim()).filter(Boolean)
    : [];

  const rawWord = j?.ec?.word;
  // jsonversion=2 uses array ec.word[0]; jsonversion=4 uses object ec.word
  const w = Array.isArray(rawWord) ? rawWord[0] : rawWord;
  if (!w) {
    return { returnPhrase: "", usPhone: "", ukPhone: "", phone: "", trs: [], examTypes };
  }

  const returnPhrase =
    typeof w["return-phrase"] === "string"
      ? w["return-phrase"]
      : String(w["return-phrase"]?.l?.i || "").trim();

  const usPhone = w.usphone ? `/${String(w.usphone).trim()}/` : "";
  const ukPhone = w.ukphone ? `/${String(w.ukphone).trim()}/` : "";
  const phone = w.phone ? `/${String(w.phone).trim()}/` : "";

  const trs: string[] = [];
  if (Array.isArray(w.trs)) {
    for (const item of w.trs) {
      // v4 shape: { pos, tran }
      if (typeof item?.tran === "string") {
        const p = item?.pos ? `${String(item.pos).trim()} ` : "";
        const line = `${p}${item.tran.trim()}`.trim();
        if (line) trs.push(line);
        continue;
      }
      // v2 shape: { tr: [{ l: { i: ["adj. ..."] } }] }
      const nested = Array.isArray(item?.tr) ? item.tr : [];
      for (const n of nested) {
        const arr = n?.l?.i;
        if (Array.isArray(arr)) {
          for (const s of arr) {
            const clean = cleanHtml(String(s || ""));
            if (clean) trs.push(clean);
          }
        } else if (typeof arr === "string") {
          const clean = cleanHtml(arr);
          if (clean) trs.push(clean);
        }
      }
    }
  }

  return { returnPhrase, usPhone, ukPhone, phone, trs, examTypes };
}

export async function lookupExternalDictionary(rawQuery: string): Promise<ExternalDictEntry | null> {
  const query = rawQuery.trim();
  if (!query || query.length > 80) return null;

  const cacheKey = `v5:${query.toLowerCase()}`;
  const cache = getCache();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return hit.data;
  }

  try {
    // Use Youdao's public unsigned jsonapi?jsonversion=2 endpoint (100% consistent, never returns signed-API decoy words!)
    const [jsonRes, sugRes] = await Promise.allSettled([
      fetch(
        `https://dict.youdao.com/jsonapi?jsonversion=2&q=${encodeURIComponent(query)}`,
        {
          signal: AbortSignal.timeout(4500),
          headers: { "User-Agent": "Mozilla/5.0" },
        }
      ).then((r) => (r.ok ? r.json() : null)),
      fetch(
        `https://dict.youdao.com/suggest?num=5&ver=3.0&doctype=json&cache=false&le=en&q=${encodeURIComponent(query)}`,
        {
          signal: AbortSignal.timeout(2500),
          headers: { "User-Agent": "Mozilla/5.0" },
        }
      ).then((r) => (r.ok ? r.json() : null)),
    ]);

    const rawJson: any = jsonRes.status === "fulfilled" ? jsonRes.value : null;
    const sug: any = sugRes.status === "fulfilled" ? sugRes.value : null;

    // STRICT INVARIANT GUARD: reject any JSON payload whose input does not match our requested query!
    const j: any = rawJson && sameWord(rawJson.input, query) ? rawJson : null;

    const ec = parseEcWord(j);
    const ecMatches = !ec.returnPhrase || sameWord(ec.returnPhrase, query);
    const rawTrs = ecMatches ? ec.trs : [];

    const sugEntries: any[] = Array.isArray(sug?.data?.entries) ? sug.data.entries : [];
    const exactSug = sugEntries.find((e) => sameWord(e?.entry, query));

    // Web translations (only accept entries matching query)
    const webList = j?.web_trans?.["web-translation"];
    const primaryWeb = Array.isArray(webList)
      ? webList.find((w: any) => sameWord(w?.key, query)) || null
      : null;
    const webTrans: string[] = Array.isArray(primaryWeb?.trans)
      ? primaryWeb.trans
          .map((t: any) => cleanHtml(t?.value || ""))
          .filter(Boolean)
          .slice(0, 6)
      : [];

    // AI Definition — STRICTLY validate that aiWord matches query before accepting!
    const aiWordObj = j?.aiDefinition?.words?.[0];
    const aiDefinition =
      aiWordObj?.content && (!aiWordObj.word || sameWord(aiWordObj.word, query))
        ? cleanMarkdownHtml(aiWordObj.content)
        : "";

    const senses = rawTrs.length
      ? rawTrs
      : exactSug?.explain
      ? [String(exactSug.explain).trim()]
      : webTrans.length
      ? [`[专业/网络释义] ${webTrans.join("；")}`]
      : aiDefinition
      ? [aiDefinition.split("\n")[0].slice(0, 120)]
      : [];

    if (!senses.length) {
      cache.set(cacheKey, { ts: Date.now(), data: null });
      return null;
    }

    const phonetic = ec.usPhone || ec.ukPhone || ec.phone || "";

    // Multiple bilingual example sentences
    const rawSents: any[] = Array.isArray(j?.blng_sents_part?.["sentence-pair"])
      ? j.blng_sents_part["sentence-pair"]
      : [];
    const examples = rawSents
      .slice(0, 5)
      .map((s) => ({
        en: cleanHtml(s?.sentence || ""),
        cn: cleanHtml(s?.["sentence-translation"] || ""),
        source: cleanHtml(s?.source || ""),
      }))
      .filter((x) => x.en);

    const example = examples[0]?.en || "";
    const exampleCn = examples[0]?.cn || "";

    // Collins COBUILD authentic definitions + real scenario examples (validate headword if present)
    const collinsRoot = j?.collins?.collins_entries?.[0];
    const collinsMatches = !collinsRoot?.headword || sameWord(collinsRoot.headword, query);
    const rawCollins: any[] =
      collinsMatches && Array.isArray(collinsRoot?.entries?.entry)
        ? collinsRoot.entries.entry
        : [];
    const collins = rawCollins
      .slice(0, 5)
      .map((entry: any) => {
        const te = entry?.tran_entry?.[0];
        const tran = cleanHtml(te?.tran || "");
        const posLabel = cleanHtml(te?.pos_entry?.pos || "");
        const sent = te?.exam_sents?.sent?.[0];
        const exEn = cleanHtml(sent?.eng_sent || "");
        const exCn = cleanHtml(sent?.chn_sent || "");
        return {
          tran,
          pos: posLabel || undefined,
          example: exEn || undefined,
          example_cn: exCn || undefined,
        };
      })
      .filter((c: any) => c.tran || c.example);

    // Authoritative international press sentences (BBC, WSJ, FORBES, etc.)
    const rawAuthSents: any[] = Array.isArray(j?.auth_sents_part?.sent)
      ? j.auth_sents_part.sent
      : [];
    const authSents = rawAuthSents
      .slice(0, 4)
      .map((s: any) => ({
        en: cleanHtml(s?.foreign || ""),
        source: cleanHtml(s?.source || ""),
      }))
      .filter((s: any) => s.en);

    // Specialized academic / technical domains (CS, Economics, Physics, Math, etc.)
    const rawSpecial: any[] = Array.isArray(j?.special?.entries) ? j.special.entries : [];
    const specialDomains = rawSpecial
      .slice(0, 6)
      .map((s: any) => ({
        major: cleanHtml(s?.entry?.major || ""),
        meaning: cleanHtml(s?.entry?.trs?.[0]?.tr?.nat || ""),
      }))
      .filter((s: any) => s.major && s.meaning);

    // High-frequency collocations (phrs — handles both v2 { phr: { headword: { l: { i } }, trs } } and v4 flat shape)
    const phrsMatches = !j?.phrs?.word || sameWord(j.phrs.word, query);
    const rawPhrs = phrsMatches && Array.isArray(j?.phrs?.phrs) ? j.phrs.phrs : [];
    const collocations = rawPhrs
      .slice(0, 8)
      .map((p: any) => {
        const inner = p?.phr || p;
        const phrase = cleanHtml(
          typeof inner?.headword === "string"
            ? inner.headword
            : inner?.headword?.l?.i || ""
        );
        const meaning = cleanHtml(
          typeof inner?.translation === "string"
            ? inner.translation
            : inner?.trs?.[0]?.tr?.l?.i || ""
        );
        return { phrase, meaning };
      })
      .filter((c: any) => c.phrase && c.meaning);

    // Synonyms grouped by POS (handles both v2 { syno: { pos, ws, tran } } and v4 flat shape)
    const synoMatches = !j?.syno?.word || sameWord(j.syno.word, query);
    const rawSynos = synoMatches && Array.isArray(j?.syno?.synos) ? j.syno.synos : [];
    const synoGroups: { pos: string; words: string[]; meaning: string }[] = [];
    const synonyms: string[] = [];
    for (const rawGrp of rawSynos.slice(0, 4)) {
      const grp = rawGrp?.syno || rawGrp;
      const ws = (Array.isArray(grp?.ws) ? grp.ws : [])
        .map((w: any) => (typeof w === "string" ? w : String(w?.w || "")))
        .filter(Boolean);
      if (ws.length) {
        synoGroups.push({
          pos: String(grp?.pos || ""),
          words: ws.slice(0, 5),
          meaning: cleanHtml(grp?.tran || ""),
        });
        for (const w of ws) {
          if (synonyms.length < 8 && !synonyms.includes(w)) synonyms.push(w);
        }
      }
    }

    // Related words (word family / derivatives)
    const relMatches = !j?.rel_word?.word || sameWord(j.rel_word.word, query);
    const rawRels = relMatches && Array.isArray(j?.rel_word?.rels) ? j.rel_word.rels : [];
    const relWords: { pos: string; word: string; meaning: string }[] = [];
    for (const item of rawRels) {
      const rel = item?.rel;
      const pos = String(rel?.pos || "");
      for (const w of Array.isArray(rel?.words) ? rel.words : []) {
        if (w?.word && relWords.length < 10) {
          relWords.push({
            pos,
            word: String(w.word).trim(),
            meaning: cleanHtml(w.tran || ""),
          });
        }
      }
    }

    // Etymology — validate word matches query!
    const zhEtym = j?.etym?.etyms?.zh?.[0] || j?.etym?.etym?.zh?.[0] || null;
    const etymMatches = !zhEtym?.word || sameWord(zhEtym.word, query);
    const etymology =
      etymMatches && zhEtym && (zhEtym.value || zhEtym.desc)
        ? {
            value: cleanHtml(zhEtym.value || ""),
            desc: cleanHtml(zhEtym.desc || ""),
            source: cleanHtml(zhEtym.source || "词源辞典"),
          }
        : null;

    // Homophone / split mnemonic — validate word matches query!
    const hmMatches = !j?.wordMnemonic?.word || sameWord(j.wordMnemonic.word, query);
    const hm = hmMatches ? j?.wordMnemonic?.homophoneMnemonics?.[0] : null;
    const homophoneMnemonic =
      hm && (hm.story || hm.segments?.length)
        ? {
            segments: Array.isArray(hm.segments)
              ? hm.segments
                  .map((seg: any) => ({
                    letters: String(seg?.letters || ""),
                    association: String(seg?.association || ""),
                  }))
                  .filter((s: any) => s.letters || s.association)
              : [],
            story: cleanHtml(hm.story || ""),
          }
        : null;

    const mnemonic =
      homophoneMnemonic?.story ||
      etymology?.value ||
      (hmMatches ? cleanHtml(j?.wordMnemonic?.mnemonic || "") : "") ||
      "";

    const { pos, meaning } = parsePosAndMeaning(senses);

    const entry: ExternalDictEntry = {
      word: exactSug?.entry || (ecMatches && ec.returnPhrase) || query,
      phonetic,
      uk_phonetic: ec.ukPhone || undefined,
      us_phonetic: ec.usPhone || undefined,
      pos,
      meaning,
      senses,
      web_trans: webTrans,
      ai_definition: aiDefinition,
      etymology,
      homophone_mnemonic: homophoneMnemonic,
      rel_words: relWords,
      syno_groups: synoGroups,
      example,
      example_cn: exampleCn,
      examples,
      collins,
      auth_sents: authSents,
      special_domains: specialDomains,
      collocations,
      synonyms,
      mnemonic,
      exam_types: ec.examTypes,
      source: "youdao",
    };

    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, { ts: Date.now(), data: entry });
    return entry;
  } catch {
    return null;
  }
}
