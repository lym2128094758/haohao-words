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

const {
  gradeDictationAnswer,
  advanceErrorPracticeDraft,
  resolveDraftResumeIndex,
  prepareChapterResumeOrder,
} = mod.exports;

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

if (failed > 0) {
  console.error(`\nFAILED: ${failed} assertions failed.`);
  process.exit(1);
}
console.log("\nALL 33 VERIFICATION ASSERTIONS PASSED!");
