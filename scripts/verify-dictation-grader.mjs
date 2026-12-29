// Offline verification script for src/lib/dictation-grader.ts
// Reproduces ALL 24 spelling-grading test cases from 判题测试.md
// plus chapter-resume & error-practice-draft state machine tests from 流程测试.md.

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const graderTsPath = path.resolve(process.cwd(), "src/lib/dictation-grader.ts");
const source = fs.readFileSync(graderTsPath, "utf8");
const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

const mod = { exports: {} };
const fn = new Function("exports", "require", "module", transpiled);
fn(mod.exports, require, mod);

const sentenceTsPath = path.resolve(process.cwd(), "src/lib/sentence-dictation.ts");
const sentenceSrc = fs.readFileSync(sentenceTsPath, "utf8");
const sentenceTranspiled = ts.transpileModule(sentenceSrc, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const sentenceMod = { exports: {} };
const customReq = (id) => (id === "./dictation-grader" ? mod.exports : require(id));
new Function("exports", "require", "module", sentenceTranspiled)(
  sentenceMod.exports,
  customReq,
  sentenceMod
);

const pathologyTsPath = path.resolve(process.cwd(), "src/lib/spelling-pathology.ts");
const pathologySrc = fs.readFileSync(pathologyTsPath, "utf8");
const pathologyTranspiled = ts.transpileModule(pathologySrc, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const pathologyMod = { exports: {} };
new Function("exports", "require", "module", pathologyTranspiled)(
  pathologyMod.exports,
  require,
  pathologyMod
);
const { classifySpellingMistake, buildExpectedLetterDiff } = pathologyMod.exports;

const {
  gradeDictationAnswer,
  advanceErrorPracticeDraft,
  resolveDraftResumeIndex,
  prepareChapterResumeOrder,
} = mod.exports;

const curatedDataTsPath = path.resolve(process.cwd(), "src/lib/sentence-curated-data.ts");
const curatedDataSrc = fs.readFileSync(curatedDataTsPath, "utf8");
const curatedDataTranspiled = ts.transpileModule(curatedDataSrc, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const curatedDataMod = { exports: {} };
new Function("exports", "require", "module", curatedDataTranspiled)(
  curatedDataMod.exports,
  require,
  curatedDataMod
);

const {
  assembleClozeSentence,
  buildSentenceCloze,
  foldDiacritics,
  gradeSentenceDictation,
} = sentenceMod.exports;

const {
  CURATED_SENTENCE_PACKS,
  IELTS_NUMBER_UNIT_DRILLS,
} = curatedDataMod.exports;

const cases = [
  ["cat", "   ", false, {}],
  ["cat", "cats", false, {}],
  ["Apple", "apple", false, {}],
  ["Apple", "apple", true, { ignoreCase: true }],
  ["café", "cafe", true, {}],
  ["ice cream", "icecream", true, {}],
  ["icecream", "ice cream", false, {}],
  ["well-known", "well known", true, {}],
  ["don't", "dont", false, {}],
  ["1,000", "1000", true, {}],
  ["colour", "color", true, { spelling_combinations: ["color"] }],
  ["car", "auto", true, { equivalent_answers: '["auto"]' }],
  ["run", "ran", true, { various_words: "ran" }],
  ["cat", "dog", false, { equivalent_answers: "dog,fox" }],
  // IELTS number / ordinal / unit smart mode (cases 15-24)
  ["twenty-one", "21", true, { ieltsNumberMode: true }],
  ["1st", "first", true, { ieltsNumberMode: true }],
  ["1st", "1", false, { ieltsNumberMode: true }],
  ["5 kg", "5 kilograms", true, { ieltsNumberMode: true }],
  ["5 kg", "5000 g", false, { ieltsNumberMode: true }],
  ["$5", "5 euros", false, { ieltsNumberMode: true }],
  ["50%", "50 per cent", true, { ieltsNumberMode: true }],
  ["a half", "0.5", true, { ieltsNumberMode: true }],
  ["１２", "12", true, { ieltsNumberMode: true }],
  ["café", "cafe", false, { ieltsNumberMode: true }],
];

let failed = 0;
console.log("=== 24 Spelling Grader Verification Cases ===");
for (let i = 0; i < cases.length; i++) {
  const [word, input, expected, opt] = cases[i];
  const spec = {
    word,
    spelling_combinations: opt.spelling_combinations,
    equivalent_answers: opt.equivalent_answers,
    various_words: opt.various_words,
  };
  const res = gradeDictationAnswer(spec, input, {
    ignoreCase: Boolean(opt.ignoreCase),
    ieltsNumberMode: Boolean(opt.ieltsNumberMode),
  });
  const ok = res.isCorrect === expected;
  if (!ok) failed++;
  console.log(
    `[${ok ? "PASS" : "FAIL"}] #${String(i + 1).padStart(2, "0")} "${word}" vs "${
      input.trim() ? input : "<3 spaces>"
    }" => expected=${expected}, actual=${res.isCorrect}`
  );
}

console.log("\n=== Flow State Machine Verification Cases ===");
function assertEq(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`[${ok ? "PASS" : "FAIL"}] ${name} => ${JSON.stringify(actual)}`);
}

// Error draft monotonic advance tests
const baseDraft = {
  words: [
    { id: 11, word: "a", meaning: "a" },
    { id: 12, word: "b", meaning: "b" },
    { id: 13, word: "c", meaning: "c" },
  ],
  current_index: 0,
  progress_num: 0,
  status: "active",
  updated_at: "",
};
const d1 = advanceErrorPracticeDraft(baseDraft, "12");
assertEq("string ID matches numeric ID & advances to 2", [d1.current_index, d1.progress_num], [2, 2]);
const d2 = advanceErrorPracticeDraft({ ...baseDraft, current_index: 2, progress_num: 2 }, 11);
assertEq("late earlier result does not move progress backwards", [d2.current_index, d2.progress_num], [2, 2]);
const d3 = advanceErrorPracticeDraft({ ...baseDraft, current_index: 1, progress_num: 1 }, 99);
assertEq("unknown word ID keeps position unchanged", [d3.current_index, d3.progress_num], [1, 1]);

// Draft resume index tests
assertEq("draft resume picks larger progress", resolveDraftResumeIndex({ current_index: 1, progress_num: 2 }, 4, null), 2);
assertEq("explicit index 0 takes priority", resolveDraftResumeIndex({ current_index: 1, progress_num: 2 }, 4, 0), 0);
assertEq("out-of-bounds index clamps to last word", resolveDraftResumeIndex({ current_index: 20, progress_num: 20 }, 4, null), 3);

// Chapter sequential resume tests
const chWords = [{ id: 1 }, { id: 2 }, { id: 3 }];
const r1 = prepareChapterResumeOrder(chWords, [2, 99], "batch_demo");
assertEq("sequential resume skips completed word & reuses batch", [r1.orderedWords.map((w) => w.id), r1.orderedWords[r1.startIndex]?.id, r1.reusedBatchKey], [[2, 1, 3], 1, "batch_demo"]);
const r2 = prepareChapterResumeOrder(chWords, [], "batch_demo");
assertEq("empty progress starts at first word with null batch", [r2.orderedWords.map((w) => w.id), r2.orderedWords[r2.startIndex]?.id, r2.reusedBatchKey], [[1, 2, 3], 1, null]);
const r3 = prepareChapterResumeOrder(chWords, [1, 2, 3], "batch_demo");
assertEq("100% completed chapter handled safely without undefined", [r3.allCompleted, r3.orderedWords[r3.startIndex]?.id], [true, 1]);

console.log("\n=== Sentence Dictation LCS Diff Verification Cases ===");
const s1 = gradeSentenceDictation(
  "True resilience is forged by learning from failure.",
  "true resilience is forged by learning from failure"
);
assertEq("exact sentence ignores trailing period & case", [s1.isExact, s1.accuracy], [true, 100]);

const s2 = gradeSentenceDictation(
  "We must mitigate the risk quickly.",
  "We must mitgate the quickly"
);
assertEq(
  "sentence diff spots typo + missing word accurately",
  [
    s2.isExact,
    s2.tokens.some((t) => t.status === "wrong" && t.expected === "mitigate" && t.actual === "mitgate"),
    s2.tokens.some((t) => t.status === "missing" && t.expected === "risk"),
  ],
  [false, true, true]
);

const s3 = gradeSentenceDictation("They have twenty-one seats.", "They have 21 seats", {
  ieltsNumberMode: true,
});
assertEq("IELTS number equivalence inside sentence", [s3.isExact, s3.accuracy], [true, 100]);

const s4 = gradeSentenceDictation("Visitors choose their preferred colour.", "Visitors choose their preferred color", {
  acceptUkUs: true,
});
assertEq("UK/US variant inside sentence", [s4.isExact, s4.accuracy], [true, 100]);

const s5 = gradeSentenceDictation("Hello world.", "   ");
assertEq("blank sentence input fails cleanly", [s5.isPass, s5.accuracy], [false, 0]);

assertEq(
  "curated IELTS drill pack & 6 sentence packs (168+ sentences) loaded",
  [
    IELTS_NUMBER_UNIT_DRILLS.length >= 60,
    CURATED_SENTENCE_PACKS.length === 6,
    CURATED_SENTENCE_PACKS.reduce((s, p) => s + p.items.length, 0) >= 160,
  ],
  [true, true, true]
);

// Multi-token equivalence DP & Semantic Cloze tests
const s6 = gradeSentenceDictation(
  "Students receive a 50% discount on annual passes.",
  "Students receive a 50 per cent discount on annual passes",
  { ieltsNumberMode: true }
);
assertEq("multi-token 50% <-> 50 per cent zero-cost DP match", [s6.isExact, s6.accuracy], [true, 100]);

const s7 = gradeSentenceDictation(
  "The deposit is $45 and you cannot cancel late.",
  "The deposit is 45 dollars and you can not cancel late",
  { ieltsNumberMode: true }
);
assertEq("multi-token $45 <-> 45 dollars and cannot <-> can not", [s7.isExact, s7.accuracy], [true, 100]);

assertEq("diacritic folding handles café & résumé", foldDiacritics("café résumé naïve"), "cafe resume naive");

const clozeSegs = buildSentenceCloze(
  "Full-time students receive a 50% discount on annual passes.",
  "discount",
  ["answer_expression", "key_constraint"]
);
const clozeBlanks = clozeSegs.filter((s) => s.blank);
const filledMap = Object.fromEntries(clozeBlanks.map((b) => [b.id, b.text]));
assertEq(
  "semantic cloze extracts blanks & reassembles exact sentence",
  [clozeBlanks.length >= 2, assembleClozeSentence(clozeSegs, filledMap)],
  [true, "Full-time students receive a 50% discount on annual passes."]
);

console.log("\n=== Spelling Pathology Classifier & Diff Verification Cases ===");
assertEq("double_letter: accommodate vs accomodate", classifySpellingMistake("accommodate", "accomodate"), "double_letter");
assertEq("suffix_trap: accessible vs accessable", classifySpellingMistake("accessible", "accessable"), "suffix_trap");
assertEq("transposition: receive vs recieve", classifySpellingMistake("receive", "recieve"), "transposition");
assertEq("vowel_confusion: separate vs seperate", classifySpellingMistake("separate", "seperate"), "vowel_confusion");
assertEq("silent_omission: environment vs enviroment", classifySpellingMistake("environment", "enviroment"), "silent_omission");
const diffAcc = buildExpectedLetterDiff("accommodate", "accomodate");
assertEq(
  "letter diff pinpoints exact missing 'm' in accommodate",
  diffAcc.filter((t) => t.kind === "missing").map((t) => t.char),
  ["m"]
);

// === Syntax Dissection Library & Anki/Eudic/MaiMemo Bidirectional Codec Cases ===
console.log("\n=== Syntax Dissection & Vocabulary Exchange Codec Verification ===");
const syntaxMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/reader-syntax-data.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(syntaxMod.exports, require, syntaxMod);

const { DISSECTED_SENTENCES, getDissectedFullEnglish } = syntaxMod.exports;
const uniquePassageIds = new Set(DISSECTED_SENTENCES.map((s) => s.passageId));
assertEq(
  "54 dissected sentences cover all 18 reader passages with core + skeleton + template",
  [
    DISSECTED_SENTENCES.length === 54,
    uniquePassageIds.size === 18,
    DISSECTED_SENTENCES.every(
      (s) =>
        s.segments.some((seg) => seg.role === "core") &&
        Boolean(s.skeletonEn) &&
        Boolean(s.templateFrame) &&
        getDissectedFullEnglish(s).length > 30
    ),
  ],
  [true, true, true]
);

const exchangeMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/vocab-exchange.ts"), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    }
  ).outputText
)(exchangeMod.exports, require, exchangeMod);

const {
  buildAnkiApkgBuffer,
  parseAnkiApkgBuffer,
  parseExchangeText,
  buildMaiMemoTxtString,
} = exchangeMod.exports;

const sampleWords = [
  {
    word: "resilience",
    phonetic: "/rɪˈzɪljəns/",
    meaning: "n. 韧性；复原力",
    example: "Institutional resilience depends on adaptive curiosity.",
  },
  {
    word: "mitigate",
    phonetic: "/ˈmɪtɪɡeɪt/",
    meaning: "v. 缓解；减轻",
    example: "Practical policies mitigate urban risks.",
  },
  {
    word: "ubiquitous",
    phonetic: "/juːˈbɪkwɪtəs/",
    meaning: "adj. 无处不在的",
    example: "Smartphones have become ubiquitous.",
  },
];

const apkgBuf = buildAnkiApkgBuffer("雅思外刊精读牌组", sampleWords);
const decodedApkg = parseAnkiApkgBuffer(apkgBuf, "ielts.apkg");
assertEq(
  "Anki .apkg binary round-trip preserves ZIP magic, deck name, and all 3 notes",
  [
    apkgBuf[0] === 0x50 && apkgBuf[1] === 0x4b,
    decodedApkg.format,
    decodedApkg.deckName,
    decodedApkg.items.length,
    decodedApkg.items[0].word,
    decodedApkg.items[0].phonetic,
    decodedApkg.items[0].meaning,
  ],
  [true, "anki_apkg", "雅思外刊精读牌组", 3, "resilience", "/rɪˈzɪljəns/", "n. 韧性；复原力"]
);

const eudicXmlParsed = parseExchangeText(
  `<wordbook><item><word>paradigm</word><phonetic>/ˈpærədaɪm/</phonetic><trans><![CDATA[n. 范式；典范]]></trans><tags>考研</tags></item></wordbook>`,
  "eudic.xml"
);
assertEq(
  "Eudic XML wordbook auto-detected and decoded accurately",
  [eudicXmlParsed.format, eudicXmlParsed.items[0].word, eudicXmlParsed.items[0].meaning],
  ["eudic_xml", "paradigm", "n. 范式；典范"]
);

const maimemoTxt = buildMaiMemoTxtString(sampleWords, 2);
const maimemoParsed = parseExchangeText(maimemoTxt, "maimemo.txt");
assertEq(
  "MaiMemo grouped #List TXT round-trip preserves chapters & all words",
  [maimemoParsed.format, maimemoParsed.items.length, maimemoParsed.items[0].tag, maimemoParsed.items[2].tag],
  ["maimemo_txt", 3, "List 1", "List 2"]
);

const ankiTsvParsed = parseExchangeText(
  `#separator:tab\n#html:true\n<b>pragmatic</b><br><span style="color:#666">/præɡˈmætɪk/</span>\tadj. 务实的<br><br><i>A pragmatic balance benefits society.</i>\tIELTS`,
  "deck_anki.tsv"
);
assertEq(
  "Anki HTML .tsv parser strips tags and extracts word/phonetic/meaning/example",
  [
    ankiTsvParsed.format,
    ankiTsvParsed.items[0].word,
    ankiTsvParsed.items[0].phonetic,
    ankiTsvParsed.items[0].meaning,
  ],
  ["anki_tsv", "pragmatic", "/præɡˈmætɪk/", "adj. 务实的"]
);

// === Collocation Lab 210-Item Dataset Integrity Check ===
const collocExtraMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/collocations-extra.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(collocExtraMod.exports, require, collocExtraMod);

const collocMod = { exports: {} };
const collocReq = (id) => (id === "./collocations-extra" ? collocExtraMod.exports : require(id));
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/collocations-data.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(collocMod.exports, collocReq, collocMod);

const { ALL_COLLOCATIONS, COLLOCATION_TRACKS } = collocMod.exports;
const uniqueCollocIds = new Set(ALL_COLLOCATIONS.map((c) => c.id));
const tracksAll35 = COLLOCATION_TRACKS.every(
  (t) => ALL_COLLOCATIONS.filter((c) => c.track === t.id).length === 35
);
const allValidBlanks = ALL_COLLOCATIONS.every(
  (c) =>
    c.promptTemplate.includes("___") &&
    c.distractors.length === 3 &&
    !c.distractors.includes(c.blanked) &&
    Boolean(c.example) &&
    Boolean(c.exampleCn) &&
    Boolean(c.examTip)
);
assertEq(
  "Collocation Lab has 210 unique items (35x6 tracks) with valid blanks & traps",
  [ALL_COLLOCATIONS.length, uniqueCollocIds.size, tracksAll35, allValidBlanks],
  [210, 210, true, true]
);

// === Polysemy 150-Item & Minimal Pairs 84-Pair Integrity Checks ===
const polyExtraMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/polysemy-extra.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(polyExtraMod.exports, require, polyExtraMod);

const polyMod = { exports: {} };
const polyReq = (id) => (id === "./polysemy-extra" ? polyExtraMod.exports : require(id));
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/polysemy-data.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(polyMod.exports, polyReq, polyMod);

const { ALL_POLYSEMY, POLYSEMY_CATEGORIES } = polyMod.exports;
const uniquePolyIds = new Set(ALL_POLYSEMY.map((p) => p.id));
const polyCatsAll30 = POLYSEMY_CATEGORIES.every(
  (c) => ALL_POLYSEMY.filter((p) => p.category === c.id).length === 30
);
const polyAllValid = ALL_POLYSEMY.every(
  (p) =>
    Boolean(p.word) &&
    Boolean(p.commonMeaning) &&
    Boolean(p.examMeaning) &&
    p.extraDistractors.length === 2 &&
    Boolean(p.examExample) &&
    Boolean(p.examExampleCn) &&
    Boolean(p.memoryHook)
);
assertEq(
  "Polysemy Lab has 150 unique entries (30x5 categories) with valid traps & hooks",
  [ALL_POLYSEMY.length, uniquePolyIds.size, polyCatsAll30, polyAllValid],
  [150, 150, true, true]
);

const mpMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/minimal-pairs-data.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(mpMod.exports, require, mpMod);

const { MINIMAL_PAIRS, MINIMAL_PAIR_CATEGORIES } = mpMod.exports;
const uniqueMpIds = new Set(MINIMAL_PAIRS.map((m) => m.id));
const mpCatsAll14 = MINIMAL_PAIR_CATEGORIES.every(
  (c) => MINIMAL_PAIRS.filter((m) => m.category === c.id).length === 14
);
const mpAllValid = MINIMAL_PAIRS.every(
  (m) =>
    Boolean(m.wordA) &&
    Boolean(m.wordB) &&
    Boolean(m.phoneticA) &&
    Boolean(m.phoneticB) &&
    Boolean(m.sentenceA) &&
    Boolean(m.sentenceB) &&
    Boolean(m.mouthTip)
);
assertEq(
  "Minimal Pairs Lab has 84 unique pairs (14x6 categories, 168 words) with IPA & mouth tips",
  [MINIMAL_PAIRS.length, uniqueMpIds.size, mpCatsAll14, mpAllValid],
  [84, 84, true, true]
);

const morphBuilderMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/morpheme-builder-data.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(morphBuilderMod.exports, require, morphBuilderMod);

const { MORPHEME_CHALLENGES, MORPHEME_GROUPS } = morphBuilderMod.exports;
const uniqueMorphIds = new Set(MORPHEME_CHALLENGES.map((m) => m.id));
const morphGroupsAll30 = MORPHEME_GROUPS.every(
  (g) => MORPHEME_CHALLENGES.filter((m) => m.group === g.id).length === 30
);
const morphAllValid = MORPHEME_CHALLENGES.every(
  (m) =>
    Boolean(m.word) &&
    m.pieces.length >= 2 &&
    m.distractors.length >= 3 &&
    Boolean(m.spellingNote) &&
    Boolean(m.example) &&
    Boolean(m.exampleCn)
);
assertEq(
  "Morpheme Builder has 120 unique challenges (30x4 groups) with pieces, distractors & rules",
  [MORPHEME_CHALLENGES.length, uniqueMorphIds.size, morphGroupsAll30, morphAllValid],
  [120, 120, true, true]
);

// === Speech Shadowing Alignment & IELTS Speaking Fluency Scorer Cases ===
console.log("\n=== Speech Shadowing & IELTS Speaking Scorer Verification ===");
const speechMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/speech-scorer.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(speechMod.exports, require, speechMod);

const { scoreShadowingSpeech, scoreIeltsSpeakingResponse } = speechMod.exports;

const shRes = scoreShadowingSpeech(
  "White sheep grazed peacefully across the quiet green valley.",
  "White ship grazed peacefully across the green valley",
  3.33
);
assertEq(
  "Shadowing scorer pinpoints substituted 'sheep->ship', omitted 'quiet', and ideal WPM",
  [
    shRes.matchedCount,
    shRes.substitutedCount,
    shRes.omittedCount,
    shRes.alignment.find((t) => t.expected === "sheep")?.status,
    shRes.alignment.find((t) => t.expected === "quiet")?.status,
    shRes.paceStatus,
  ],
  [7, 1, 1, "substituted", "omitted", "ideal"]
);

const spkRes = scoreIeltsSpeakingResponse(
  "Personally, living abroad really helped broaden my horizons. For instance, I had to strike a balance between demanding research and social life. Um, actually, that being said, independent study ultimately improved my resilience and practical communication skills across diverse campus communities.",
  18,
  [
    { phrase: "broaden one's horizons", meaning: "开阔眼界" },
    { phrase: "strike a balance", meaning: "取得平衡" },
    { phrase: "once in a blue moon", meaning: "千载难逢" },
  ],
  "Part 1"
);
assertEq(
  "IELTS Speaking scorer detects collocations, fillers, discourse markers & ideal pace",
  [
    spkRes.matchedCollocations.length,
    spkRes.missedCollocations.length,
    spkRes.fillerCount >= 2,
    spkRes.discourseMarkers.includes("personally") && spkRes.discourseMarkers.includes("for instance"),
    spkRes.paceStatus === "ideal",
  ],
  [2, 1, true, true, true]
);

// === Audio Compare MIME Negotiation & RMS Waveform Helper Cases ===
const audioCmpMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/audio-compare.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(audioCmpMod.exports, require, audioCmpMod);

const { pickBestRecordingMimeType, computeRmsBarLevels } = audioCmpMod.exports;
assertEq(
  "Audio MIME negotiation selects Safari mp4 when webm unavailable and opus when available",
  [
    pickBestRecordingMimeType((m) => m === "audio/webm;codecs=opus"),
    pickBestRecordingMimeType((m) => m === "audio/mp4"),
    pickBestRecordingMimeType(() => false),
  ],
  ["audio/webm;codecs=opus", "audio/mp4", ""]
);

const silentData = new Array(64).fill(128);
const loudData = Array.from({ length: 64 }, (_, i) => (i % 2 === 0 ? 220 : 36));
const silentBars = computeRmsBarLevels(silentData, 8);
const loudBars = computeRmsBarLevels(loudData, 8);
assertEq(
  "RMS waveform visualizer maps silence to baseline 8% and loud voice near 100%",
  [silentBars.length, silentBars[0], loudBars.length, loudBars[0] >= 85],
  [8, 8, 8, true]
);

// === PWA Offline Pack Pre-Warming URL Builder Cases ===
const offlineSpeechMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/speech.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(offlineSpeechMod.exports, require, offlineSpeechMod);

const offlinePackMod = { exports: {} };
const offlineRequire = (id) => {
  if (id === "./speech") return offlineSpeechMod.exports;
  return require(id);
};
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/offline-pack.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(offlinePackMod.exports, offlineRequire, offlinePackMod);

const { buildNeuralTtsUrl } = offlineSpeechMod.exports;
const { buildOfflinePackTtsUrls } = offlinePackMod.exports;

const packUrls = buildOfflinePackTtsUrls(
  [
    { word: "resilient", meaning: "adj. 有韧性的；能复原的", example: "Resilient systems recover fast." },
    { word: "resilient", meaning: "adj. 有韧性的；能复原的", example: "Resilient systems recover fast." },
    { word: "pragmatic", meaning: "adj. 务实的", example: "Take a pragmatic approach." },
  ],
  { accent: "en-GB", includeChineseMeaning: true, includeExamples: true, maxItems: 50 }
);
assertEq(
  "Offline pack URL builder deduplicates clips and matches speech.ts exact /api/tts cache keys",
  [
    packUrls.length,
    packUrls[0] === buildNeuralTtsUrl("resilient", "en-GB"),
    packUrls.some((u) => u.includes("accent=zh-CN")),
    packUrls.includes(buildNeuralTtsUrl("Take a pragmatic approach.", "en-GB")),
  ],
  [6, true, true, true]
);

const cappedUrls = buildOfflinePackTtsUrls(
  [
    { word: "alpha", meaning: "n. 阿尔法" },
    { word: "beta", meaning: "n. 贝塔" },
    { word: "gamma", meaning: "n. 伽马" },
  ],
  { accent: "en-US", includeChineseMeaning: false, includeExamples: false, maxItems: 2 }
);
assertEq(
  "Offline pack URL builder respects maxItems cap and includeChineseMeaning=false",
  cappedUrls,
  [buildNeuralTtsUrl("alpha", "en-US"), buildNeuralTtsUrl("beta", "en-US")]
);

// === Shared Agent Memory Secret Guard, Search & Markdown Renderer Cases ===
const agentMemoryMod = { exports: {} };
const agentMemoryRequire = (id) => {
  if (id === "./db") return { getAuthUser: () => null, readDb: () => ({}) };
  return require(id);
};
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/agent-memory.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }
  ).outputText
)(agentMemoryMod.exports, agentMemoryRequire, agentMemoryMod);

const { containsSensitiveSecret, normalizeProjectSlug, searchSharedMemory, renderSharedMemoryMarkdown } = agentMemoryMod.exports;
assertEq(
  "Shared memory secret guard blocks API keys & private keys while allowing normal notes",
  [
    Boolean(containsSensitiveSecret("leaked sk-1234567890abcdefghijklmnop")),
    Boolean(containsSensitiveSecret("-----BEGIN RSA PRIVATE KEY-----")),
    Boolean(containsSensitiveSecret("SMTP_PASS=mySecret12345")),
    containsSensitiveSecret("Deployed PWA offline cache v4 to https://42.194.236.167"),
  ],
  [true, true, true, null]
);

const seedMemoryDoc = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "docs/AGENT_MEMORY.json"), "utf8")
);
const memSearch = searchSharedMemory(seedMemoryDoc, "sqlite");
const renderedMemoryMd = renderSharedMemoryMarkdown(seedMemoryDoc, {
  storageEngine: "sqlite-wal",
  walMode: true,
  collections: 29,
});
assertEq(
  "Shared memory seed parses cleanly, searches across modules/milestones & renders multi-project Markdown dossier",
  [
    seedMemoryDoc.modules.length >= 10,
    seedMemoryDoc.exclusions.length >= 5,
    memSearch.milestones.length >= 1,
    renderedMemoryMd.includes("多项目统一跨 Agent 共享记忆中枢") && renderedMemoryMd.includes("[REJECTED]"),
    normalizeProjectSlug("My Quant Bot v2!"),
  ],
  [true, true, true, true, "my-quant-bot-v2"]
);

// === Client Batch JSON Importer Parser Verification Cases ===
const memClientMod = { exports: {} };
new Function(
  "exports",
  "require",
  "module",
  ts.transpileModule(
    fs.readFileSync(path.resolve(process.cwd(), "src/lib/agent-memory-client.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText
)(memClientMod.exports, require, memClientMod);

const { parseBatchMemoryInput } = memClientMod.exports;
const fencedBatch = parseBatchMemoryInput(
  'Here is the export:\n```json\n[\n  {"slug":"alpha-bot","name":"Alpha Bot","summary":"Auto trading bot"},\n  {"action":"append_entry","project":"alpha-bot","title":"Init","content":"v1 done"},\n  {"action":"add_exclusion","text":"No dark patterns"}\n]\n```'
);
assertEq(
  "Batch JSON parser strips markdown code fences and infers project, entry & constraint counts",
  [fencedBatch.ok, fencedBatch.projectCount, fencedBatch.entryCount, fencedBatch.constraintCount, fencedBatch.unknownCount],
  [true, 1, 1, 1, 0]
);

const badBatch = parseBatchMemoryInput("{not valid json");
assertEq(
  "Batch JSON parser rejects malformed JSON cleanly without throwing",
  [badBatch.ok, Boolean(badBatch.error)],
  [false, true]
);

if (failed > 0) {
  console.error(`\nFAILED: ${failed} assertions failed.`);
  process.exit(1);
}
console.log("\nALL 68 VERIFICATION ASSERTIONS PASSED!");
