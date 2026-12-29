#!/usr/bin/env node
// Production-safe API, Security Gate, and Core Business Contract Regression Suite
// Usage:
//   node scripts/verify-api-regression.mjs
//   BASE_URL=http://127.0.0.1 node scripts/verify-api-regression.mjs

const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");

let passed = 0;
let failed = 0;

function pass(name, detail = "") {
  passed += 1;
  console.log(`[PASS] ${name}${detail ? ` => ${detail}` : ""}`);
}

function fail(name, detail = "") {
  failed += 1;
  console.error(`[FAIL] ${name}${detail ? ` => ${detail}` : ""}`);
}

async function check(name, fn) {
  try {
    const info = await fn();
    pass(name, typeof info === "string" ? info : "");
  } catch (err) {
    fail(name, err?.message || String(err));
  }
}

async function fetchStatus(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    redirect: "manual",
    ...opts,
  });
  return res;
}

async function main() {
  console.log(`=== Running API & Security Regression Suite against ${BASE_URL} ===\n`);

  // 1. Core Pages SSR HTTP 200
  const pages = [
    "/",
    "/practice",
    "/ielts",
    "/etymology",
    "/guides",
    "/reader",
    "/search",
    "/typing-game",
    "/vocab-test",
    "/vocab-compare",
    "/synonym-match",
    "/collocations",
    "/polysemy",
    "/minimal-pairs",
    "/answer-prediction",
    "/flashcards",
    "/statistics",
    "/login",
    "/admin",
    "/vocabulary/ielts-high",
  ];

  for (const p of pages) {
    await check(`SSR HTTP 200 ${p}`, async () => {
      const res = await fetchStatus(p);
      if (res.status !== 200) throw new Error(`expected 200, got ${res.status}`);
      return "200 OK";
    });
  }

  // 2. Custom 404 Error Page
  await check("Custom 404 page returns HTTP 404 with Chinese fallback", async () => {
    const res = await fetchStatus("/non-existent-regression-check-404");
    const html = await res.text();
    if (res.status !== 404) throw new Error(`expected 404, got ${res.status}`);
    if (!html.includes("找不到这个页面")) throw new Error("missing custom 404 Chinese UI text");
    return "404 custom UI";
  });

  // 3. Unauthenticated Auth & IDOR Security Gates (read-only / rejected before mutation)
  const authGates = [
    ["DELETE", "/api/personal-vocabularies/words/pw_demo_1"],
    ["PUT", "/api/personal-vocabularies/words/pw_demo_1"],
    ["DELETE", "/api/personal-vocabularies/pv_demo_1"],
    ["DELETE", "/api/personal-vocabularies/collections/pv_demo_1/1"],
    ["GET", "/api/admin/statistics/overview"],
    ["GET", "/api/admin/errors"],
    ["POST", "/api/ai/ielts-writing"],
    ["POST", "/api/ai/translate-sentences"],
    ["GET", "/api/study-tools/wrong-sentences"],
    ["POST", "/api/study-tools/wrong-sentences/sync-vocab"],
    ["POST", "/api/personal-vocabularies/resolve-batch"],
    ["POST", "/api/personal-vocabularies/parse-file"],
    ["GET", "/api/personal-vocabularies/pv_demo_1/export?format=apkg"],
    ["GET", "/api/statistics/stubborn-words"],
    ["GET", "/api/agent-memory"],
    ["POST", "/api/agent-memory"],
    ["POST", "/api/agent-memory/mcp"],
  ];

  for (const [method, endpoint] of authGates) {
    await check(`Auth gate ${method} ${endpoint} -> 401`, async () => {
      const res = await fetchStatus(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "POST" || method === "PUT" ? JSON.stringify({}) : undefined,
      });
      if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
      return "401 blocked";
    });
  }

  // 4. Client-Errors Oversized Payload Protection (413)
  await check("POST /api/client-errors rejects >4KB payload with 413", async () => {
    const res = await fetchStatus("/api/client-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "x".repeat(5000),
    });
    if (res.status !== 413) throw new Error(`expected 413, got ${res.status}`);
    return "413 payload rejected";
  });

  // 5. 12-Topic Sentence Pool API
  await check("GET /api/practice/sentences?meta=topics returns 12 topics & 12k+ unique sentences", async () => {
    const res = await fetchStatus("/api/practice/sentences?meta=topics");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const total = json?.data?.total_unique_sentences || 0;
    const topics = json?.data?.topics || [];
    if (total < 12000) throw new Error(`total_unique_sentences too small: ${total}`);
    if (topics.length !== 12) throw new Error(`expected 12 topics, got ${topics.length}`);
    return `${total} sentences / ${topics.length} topics`;
  });

  await check("GET /api/practice/sentences?topic=ielts_num returns bilingual items", async () => {
    const res = await fetchStatus("/api/practice/sentences?topic=ielts_num&mode=random&limit=5");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const items = json?.data?.items || [];
    if (items.length < 5) throw new Error(`expected >=5 items, got ${items.length}`);
    if (!items[0].example || !items[0].example_cn) throw new Error("missing bilingual fields");
    return `${items.length} items`;
  });

  // 6. Confusable Words Trainer API
  await check("GET /api/practice/confusables returns >=60 curated groups", async () => {
    const res = await fetchStatus("/api/practice/confusables");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const count = json?.data?.curated_count || 0;
    if (count < 60) throw new Error(`expected >=60 curated groups, got ${count}`);
    return `${count} groups`;
  });

  await check("GET /api/practice/confusables?q=desert finds dessert", async () => {
    const res = await fetchStatus("/api/practice/confusables?q=desert");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const neighbors = json?.data?.neighbors || [];
    if (!neighbors.some((n) => String(n.word).toLowerCase() === "dessert")) {
      throw new Error(`dessert not found in neighbors: ${neighbors.map((n) => n.word).join(",")}`);
    }
    return `matched ${neighbors.length} confusables`;
  });

  // 7. Dynamic 6-Band Vocab Test Pool
  await check("GET /api/vocab-test/generate?count=24 returns 24 tiered words across 6 bands", async () => {
    const res = await fetchStatus("/api/vocab-test/generate?count=24");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const items = json?.data?.items || [];
    const pool = json?.data?.total_pool || 0;
    if (items.length !== 24) throw new Error(`expected 24 items, got ${items.length}`);
    if (pool < 15000) throw new Error(`pool too small: ${pool}`);
    return `24 items from ${pool} unique pool`;
  });

  // 7b. Vocabulary Compare & Incremental Delta Engine
  await check("GET /api/vocabularies/compare computes exact overlap + pure delta", async () => {
    const res = await fetchStatus(
      "/api/vocabularies/compare?bases=cet4-core,cet6-core&target=ielts-high&filter=delta&limit=20"
    );
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const m = json?.data?.metrics;
    const words = json?.data?.words || [];
    if (!m || m.overlap_count + m.delta_count !== m.target_total) {
      throw new Error(`metrics invariant failed: ${JSON.stringify(m)}`);
    }
    if (m.overlap_count < 1000 || m.delta_count < 1000) {
      throw new Error(`unexpected overlap/delta counts: ${m.overlap_count}/${m.delta_count}`);
    }
    if (!words.length || words.some((w) => w.in_base !== false)) {
      throw new Error("delta filter returned non-delta words");
    }
    return `overlap=${m.overlap_count} (${m.overlap_pct}%), delta=${m.delta_count} (${m.delta_pct}%), saves ${m.days_saved}d`;
  });

  // 7c. Article Reader Exam-Tier Highlighting & Sentence Splitting
  await check("POST /api/words/extract returns exam_tier tags, tier_counts & sentences", async () => {
    const sample =
      "In an era of relentless algorithmic acceleration, institutional resilience depends on adaptive curiosity. Analysts diagnose stagnation as cognitive inertia and bureaucratic complacency.";
    const res = await fetchStatus("/api/words/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: sample, min_coca_rank: 1000 }),
    });
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json?.data;
    if (!d?.tier_counts || !Array.isArray(d.sentences) || d.sentences.length < 2) {
      throw new Error(`missing tier_counts or sentences: ${JSON.stringify(d?.tier_counts)}`);
    }
    if (!d.extracted_words?.length || !d.extracted_words[0].exam_tier) {
      throw new Error("extracted words missing exam_tier");
    }
    return `${d.extracted_count} words across ${d.sentences.length} sentences (${JSON.stringify(d.tier_counts)})`;
  });

  // 8. Neural TTS Synthesis + Disk Cache HIT Verification
  await check("GET /api/tts returns real audio/mpeg MP3 & 2nd call hits disk cache", async () => {
    const url = "/api/tts?text=The%20government%20has%20announced%20a%20new%20policy.&accent=en-GB";
    const r1 = await fetchStatus(url);
    if (r1.status !== 200) throw new Error(`first call HTTP ${r1.status}`);
    const ct1 = r1.headers.get("content-type") || "";
    const buf1 = Buffer.from(await r1.arrayBuffer());
    if (!ct1.includes("audio/mpeg") || buf1.length < 5000) {
      throw new Error(`unexpected audio response: ${ct1}, ${buf1.length} bytes`);
    }

    const r2 = await fetchStatus(url);
    if (r2.status !== 200) throw new Error(`second call HTTP ${r2.status}`);
    const cacheHdr = r2.headers.get("x-tts-cache") || "";
    await r2.arrayBuffer();
    if (cacheHdr !== "HIT") throw new Error(`expected X-TTS-Cache: HIT on 2nd call, got "${cacheHdr}"`);
    return `${buf1.length}B MP3, 2nd call HIT`;
  });

  // 9. Chinese Neural TTS (zh-CN-XiaoxiaoNeural) for Ear-Training Walkman
  await check("GET /api/tts?accent=zh-CN returns real Chinese MP3 & caches HIT", async () => {
    const url = "/api/tts?text=%E6%9C%89%E9%9F%A7%E6%80%A7%E7%9A%84&accent=zh-CN";
    const r1 = await fetchStatus(url);
    if (r1.status !== 200) throw new Error(`first call HTTP ${r1.status}`);
    const ct1 = r1.headers.get("content-type") || "";
    const buf1 = Buffer.from(await r1.arrayBuffer());
    if (!ct1.includes("audio/mpeg") || buf1.length < 3000) {
      throw new Error(`unexpected zh-CN audio response: ${ct1}, ${buf1.length} bytes`);
    }
    const r2 = await fetchStatus(url);
    const cacheHdr = r2.headers.get("x-tts-cache") || "";
    await r2.arrayBuffer();
    if (cacheHdr !== "HIT") throw new Error(`expected zh-CN HIT, got "${cacheHdr}"`);
    return `${buf1.length}B zh-CN MP3, 2nd call HIT`;
  });

  // 10. PWA Manifest, Icons & Service Worker Shell
  await check("PWA manifest.json, icon-192.png & sw.js serve cleanly", async () => {
    const mRes = await fetchStatus("/manifest.json");
    if (mRes.status !== 200) throw new Error(`manifest HTTP ${mRes.status}`);
    const manifest = await mRes.json();
    if (!Array.isArray(manifest.icons) || manifest.icons.length < 3) {
      throw new Error("manifest missing PNG icons");
    }
    if (!Array.isArray(manifest.shortcuts) || manifest.shortcuts.length < 4) {
      throw new Error("manifest missing 4 shortcuts");
    }
    const iRes = await fetchStatus("/icons/icon-192.png");
    if (iRes.status !== 200 || !(iRes.headers.get("content-type") || "").includes("image/png")) {
      throw new Error(`icon-192.png invalid: ${iRes.status}`);
    }
    const swRes = await fetchStatus("/sw.js");
    const swText = await swRes.text();
    if (
      swRes.status !== 200 ||
      !swText.includes("haohao-tts-v1") ||
      !swText.includes("haohao-vocab-data-v1")
    ) {
      throw new Error(`sw.js missing TTS or offline vocab-data cache shell`);
    }
    return `${manifest.icons.length} icons, ${manifest.shortcuts.length} shortcuts, sw.js v4`;
  });

  // 11. SQLite WAL Storage Engine Health & Collection Verification
  await check("GET /api/app-build reports active sqlite-wal storage engine", async () => {
    const res = await fetchStatus("/api/app-build");
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const st = json?.data?.storage;
    if (!st || st.engine !== "sqlite-wal" || st.walMode !== true) {
      throw new Error(`expected sqlite-wal active, got ${JSON.stringify(st)}`);
    }
    if ((st.collectionCount || 0) < 10) {
      throw new Error(`expected >=10 persisted collections, got ${st.collectionCount}`);
    }
    return `engine=${st.engine}, wal=${st.walMode}, collections=${st.collectionCount}`;
  });

  // 12. Interactive Root Family Knowledge Graph Catalog & Enriched Morpheme Branches
  await check("GET /api/etymology/root-family?catalog=1 & ?part=spect return 36 roots + morpheme formulas", async () => {
    const cRes = await fetchStatus("/api/etymology/root-family?catalog=1");
    if (cRes.status !== 200) throw new Error(`catalog HTTP ${cRes.status}`);
    const cJson = await cRes.json();
    const featured = cJson?.data?.featured || [];
    if (featured.length < 36) {
      throw new Error(`expected >=36 curated roots, got ${featured.length}`);
    }
    const fRes = await fetchStatus("/api/etymology/root-family?part=spect");
    if (fRes.status !== 200) throw new Error(`part=spect HTTP ${fRes.status}`);
    const fJson = await fRes.json();
    const words = fJson?.data?.words || [];
    if (words.length < 8) {
      throw new Error(`expected >=8 spect family words, got ${words.length}`);
    }
    const sample = words[0];
    if (!sample?.morpheme_formula || !sample?.branch_color) {
      throw new Error(`missing enriched graph fields: ${JSON.stringify(sample)}`);
    }
    return `${featured.length} featured roots, spect=${words.length} words (e.g. ${sample.word}: ${sample.morpheme_formula})`;
  });

  // 13. Unified Cross-Domain Omni-Search (Ctrl+K Command Palette Backend)
  await check("GET /api/omni-search aggregates hits across words, collocations, polysemy & minimal pairs", async () => {
    const r1 = await fetchStatus("/api/omni-search?q=mitigate");
    if (r1.status !== 200) throw new Error(`mitigate HTTP ${r1.status}`);
    const j1 = await r1.json();
    const g1 = (j1?.data?.groups || []).map((g) => g.id);
    if (!g1.includes("words") || !g1.includes("collocations")) {
      throw new Error(`mitigate missing expected groups: ${g1.join(",")}`);
    }

    const r2 = await fetchStatus("/api/omni-search?q=address");
    const j2 = await r2.json();
    const g2 = (j2?.data?.groups || []).map((g) => g.id);
    if (!g2.includes("polysemy")) {
      throw new Error(`address missing polysemy group: ${g2.join(",")}`);
    }

    const r3 = await fetchStatus("/api/omni-search?q=sheep");
    const j3 = await r3.json();
    const g3 = (j3?.data?.groups || []).map((g) => g.id);
    if (!g3.includes("minimal_pairs")) {
      throw new Error(`sheep missing minimal_pairs group: ${g3.join(",")}`);
    }
    return `mitigate=[${g1.join(",")}], address->polysemy, sheep->minimal_pairs`;
  });

  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal regression runner error:", err);
  process.exit(1);
});
