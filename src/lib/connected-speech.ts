// Pure deterministic Connected Speech Annotator for English listening training
// Marks:
// 1) Consonant-to-Vowel linking (‿) e.g. "an‿apple", "pick‿it‿up"
// 2) Plosive elision / incomplete explosion () e.g. "goo(d) day", "nex(t) week"
// 3) Function-word weak forms (IPA weak-form hint) e.g. "to /tə/", "for /fə/", "and /ən/"

export interface AnnotatedSpeechToken {
  raw: string;
  core: string;
  leadingPunct: string;
  trailingPunct: string;
  weakFormIpa?: string;
  elidedFinalChar?: string; // e.g. 'd' in "good" before "day" -> "goo(d)"
  linkAfter?: boolean; // draw ‿ between this token and the next token
  linkReason?: string;
}

const WEAK_FORMS: Record<string, string> = {
  a: "/ə/",
  an: "/ən/",
  and: "/ən/",
  are: "/ə/",
  as: "/əz/",
  at: "/ət/",
  but: "/bət/",
  can: "/kən/",
  could: "/kəd/",
  do: "/də/",
  does: "/dəz/",
  for: "/fə/",
  from: "/frəm/",
  had: "/həd/",
  has: "/həz/",
  have: "/həv/",
  her: "/ə/",
  him: "/ɪm/",
  his: "/ɪz/",
  must: "/məst/",
  of: "/əv/",
  or: "/ə/",
  our: "/ɑː/",
  shall: "/ʃəl/",
  should: "/ʃəd/",
  some: "/səm/",
  than: "/ðən/",
  that: "/ðət/",
  the: "/ðə/",
  them: "/ðəm/",
  there: "/ðə/",
  to: "/tə/",
  us: "/əs/",
  was: "/wəz/",
  we: "/wɪ/",
  were: "/wə/",
  will: "/əl/",
  would: "/wəd/",
  you: "/jə/",
  your: "/jə/",
};

const PLOSIVE_LETTERS = new Set(["p", "b", "t", "d", "k", "g"]);
const CONSONANT_START_RE = /^[bcdfghjklmnpqrstvwxyz]/i;
const VOWEL_START_EXCEPTIONS_CONSONANT = /^(uni|use|usu|euro|one|once)/i;
const VOWEL_START_SILENT_H = /^(hour|honest|honor|honour|heir)/i;

function startsWithVowelSound(word: string): boolean {
  const w = word.toLowerCase();
  if (!w) return false;
  if (VOWEL_START_SILENT_H.test(w)) return true;
  if (VOWEL_START_EXCEPTIONS_CONSONANT.test(w)) return false;
  return /^[aeiou]/.test(w);
}

function endsWithConsonantSound(word: string): boolean {
  const w = word.toLowerCase();
  if (!w) return false;
  // Silent final 'e' after consonant (e.g., "make", "take", "have", "time") still ends in consonant sound!
  if (w.endsWith("e") && w.length >= 3 && /[bcdfghjklmnpqrstvwxz]e$/.test(w)) {
    return true;
  }
  return /[bcdfghjklmnpqrstvwxz]$/.test(w);
}

function endsWithPlosiveLetter(word: string): string | undefined {
  const w = word.toLowerCase();
  if (w.length < 3) return undefined;
  const last = w[w.length - 1];
  if (PLOSIVE_LETTERS.has(last)) {
    // Avoid marking "-ed" after t/d where it's pronounced /ɪd/, or "-ng"
    if (w.endsWith("ng")) return undefined;
    return word[word.length - 1];
  }
  return undefined;
}

export function annotateConnectedSpeech(sentence: string): AnnotatedSpeechToken[] {
  const parts = String(sentence || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const tokens: AnnotatedSpeechToken[] = parts.map((raw) => {
    const m = raw.match(/^([^A-Za-z0-9']*)([A-Za-z0-9'-]+)([^A-Za-z0-9']*)$/);
    const leadingPunct = m ? m[1] : "";
    const core = m ? m[2] : raw;
    const trailingPunct = m ? m[3] : "";
    const lower = core.toLowerCase();
    return {
      raw,
      core,
      leadingPunct,
      trailingPunct,
      weakFormIpa: WEAK_FORMS[lower],
    };
  });

  for (let i = 0; i < tokens.length - 1; i++) {
    const cur = tokens[i];
    const next = tokens[i + 1];
    // Pause punctuation breaks connected speech
    if (/[,;:.!?—–]/.test(cur.trailingPunct) || /^["'(]/.test(next.leadingPunct)) {
      continue;
    }
    const curW = cur.core;
    const nextW = next.core;
    if (!curW || !nextW) continue;

    // 1. Consonant-to-Vowel Linking (e.g., "an‿apple", "take‿it‿out")
    if (endsWithConsonantSound(curW) && startsWithVowelSound(nextW)) {
      cur.linkAfter = true;
      cur.linkReason = "辅元连读";
      continue;
    }

    // 2. Plosive Elision / Incomplete Explosion (e.g., "goo(d) morning", "nex(t) time")
    const plosive = endsWithPlosiveLetter(curW);
    if (plosive && CONSONANT_START_RE.test(nextW) && !VOWEL_START_SILENT_H.test(nextW)) {
      cur.elidedFinalChar = plosive;
      // Same consonant boundary also gets gemination link
      if (plosive.toLowerCase() === nextW[0].toLowerCase()) {
        cur.linkAfter = true;
        cur.linkReason = "同音叠合";
      }
    }
  }

  return tokens;
}

export function summarizeConnectedSpeechStats(tokens: AnnotatedSpeechToken[]): {
  links: number;
  elisions: number;
  weakForms: number;
} {
  let links = 0;
  let elisions = 0;
  let weakForms = 0;
  for (const t of tokens) {
    if (t.linkAfter) links++;
    if (t.elidedFinalChar) elisions++;
    if (t.weakFormIpa) weakForms++;
  }
  return { links, elisions, weakForms };
}
