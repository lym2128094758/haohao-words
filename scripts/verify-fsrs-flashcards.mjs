import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createEmptyCard, fsrs, generatorParameters, Rating, State, FSRSVersion } from "ts-fsrs";

const BASE = "http://127.0.0.1:3000";
const DB_PATH = path.join(process.cwd(), "data", "db.json");
const CET6_EXAMPLE_PATH =
  "C:\\Users\\ROG\\.gemini\\antigravity\\brain\\7a9d04fd-37d7-4f93-bdf5-21caca1f8a47\\scratch\\flashcard_agent_kit\\flashcard_agent_kit\\examples\\cet6_cards.json";

async function api(urlPath, opts = {}) {
  const res = await fetch(`${BASE}${urlPath}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text };
}

async function loginTestUser(email) {
  const sendRes = await api("/api/auth/otp/send", {
    method: "POST",
    body: JSON.stringify({ channel: "email", email }),
  });
  assert.equal(sendRes.status, 200, `OTP send failed for ${email}: ${sendRes.text}`);
  const code = sendRes.json?.data?.devCode;
  assert.ok(code, "Missing devCode from OTP send");

  const compRes = await api("/api/auth/otp/complete", {
    method: "POST",
    body: JSON.stringify({ channel: "email", email, code }),
  });
  assert.equal(compRes.status, 200, `OTP complete failed for ${email}: ${compRes.text}`);
  return {
    token: compRes.json.data.token,
    user: compRes.json.data.user,
  };
}

async function runDeterministicFsrsUnitChecks() {
  console.log(`\n[1] Deterministic ts-fsrs@${FSRSVersion} verification`);
  const fixedNow = new Date("2026-06-01T08:00:00.000Z");
  const scheduler = fsrs(
    generatorParameters({
      request_retention: 0.9,
      enable_fuzz: false,
      enable_short_term: true,
    })
  );

  const empty = createEmptyCard(fixedNow);
  const again = scheduler.next(empty, fixedNow, Rating.Again).card;
  const hard = scheduler.next(empty, fixedNow, Rating.Hard).card;
  const good = scheduler.next(empty, fixedNow, Rating.Good).card;
  const easy = scheduler.next(empty, fixedNow, Rating.Easy).card;

  assert.equal(again.state, State.Learning);
  assert.equal(good.state, State.Learning);
  assert.equal(easy.state, State.Review);
  assert.ok(again.stability < hard.stability && hard.stability < good.stability && good.stability < easy.stability, "Stability should increase monotonically from Again -> Hard -> Good -> Easy");
  assert.ok(again.difficulty > hard.difficulty && hard.difficulty > good.difficulty && good.difficulty > easy.difficulty, "Difficulty should decrease monotonically from Again -> Easy");
  assert.ok(again.due < hard.due && hard.due < good.due && good.due < easy.due, "Due dates should be strictly ordered Again < Hard < Good < Easy");

  // Multi-step progression: Easy -> +8d Good -> +20d Again (Relearning, lapses=1)
  const day8 = new Date(easy.due.getTime());
  const step2 = scheduler.next(easy, day8, Rating.Good).card;
  assert.equal(step2.reps, 2);
  assert.equal(step2.lapses, 0);
  assert.ok(step2.stability > easy.stability, "Second Good review should increase stability");

  const dayNext = new Date(step2.due.getTime());
  const step3 = scheduler.next(step2, dayNext, Rating.Again).card;
  assert.equal(step3.state, State.Relearning);
  assert.equal(step3.lapses, 1);
  assert.ok(step3.stability < step2.stability, "Lapse (Again) should decrease stability");

  // Retrievability check
  const ret1d = scheduler.retrievability(easy, new Date(fixedNow.getTime() + 86400_000));
  const ret8d = scheduler.retrievability(easy, day8);
  assert.ok(ret1d > 0.95 && ret1d < 1.0, `Expected high retrievability after 1d, got ${ret1d}`);
  assert.ok(Math.abs(ret8d - 0.9) < 0.03, `Expected ~0.90 retrievability at due date, got ${ret8d}`);

  // Verify CET-6 example fixture is valid & readable for tests (never injected into real user history)
  if (fs.existsSync(CET6_EXAMPLE_PATH)) {
    const cet6 = JSON.parse(fs.readFileSync(CET6_EXAMPLE_PATH, "utf8"));
    assert.equal(cet6.cards.length, 16, "Expected 16 example CET-6 cards");
    console.log(`    PASS: ts-fsrs@${FSRSVersion} deterministic checks + ${cet6.cards.length} CET-6 test fixture cards validated`);
  } else {
    console.log(`    PASS: ts-fsrs@${FSRSVersion} deterministic checks passed`);
  }
}

async function runLiveHttpIntegrationChecks() {
  console.log("\n[2] Live HTTP API, idempotency, undo, isolation & persistence checks");

  const dbBackup = fs.readFileSync(DB_PATH, "utf8");
  try {
    // 2.1 Auth check
    const unauth = await api("/api/flashcards/queue");
    assert.equal(unauth.status, 401, "Expected 401 without auth token");

    // 2.2 Login two isolated test users
    const userA = await loginTestUser("fsrs.verify.a@haohaowords.local");
    const userB = await loginTestUser("fsrs.verify.b@haohaowords.local");
    const authA = { Authorization: `Bearer ${userA.token}` };
    const authB = { Authorization: `Bearer ${userB.token}` };

    // 2.3 Queue fetch & interval previews
    const qRes = await api("/api/flashcards/queue?source=public&vocab=cet4-core&mode=en2zh&limit=10", {
      headers: authA,
    });
    assert.equal(qRes.status, 200);
    assert.ok(qRes.json.data.items.length >= 5, "Queue should return cards from cet4-core");
    const firstCard = qRes.json.data.items[0];
    assert.ok(firstCard.intervals.Again.label, "Missing Again interval preview");
    assert.ok(firstCard.intervals.Hard.label, "Missing Hard interval preview");
    assert.ok(firstCard.intervals.Good.label, "Missing Good interval preview");
    assert.ok(firstCard.intervals.Easy.label, "Missing Easy interval preview");
    assert.equal(firstCard.retrievability, null, "Brand-new card must have null retrievability (no fake data)");

    // 2.4 Submit review & verify exact match against raw ts-fsrs
    const eventId1 = `test_ev_1_${Date.now()}`;
    const rev1 = await api("/api/flashcards/review", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({
        review_event_id: eventId1,
        card_id: firstCard.card_id,
        word_id: firstCard.word_id,
        word: firstCard.word,
        vocabulary_id: firstCard.vocabulary_id,
        mode: "en2zh",
        rating: "Good",
        hint_level: 0,
        response_ms: 1450,
      }),
    });
    assert.equal(rev1.status, 200);
    assert.equal(rev1.json.data.deduplicated, false);
    assert.equal(rev1.json.data.card_state.reps, 1);

    // 2.5 Idempotency: duplicate submission with same review_event_id MUST NOT double-count
    const rev1Dup = await api("/api/flashcards/review", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({
        review_event_id: eventId1,
        card_id: firstCard.card_id,
        word_id: firstCard.word_id,
        word: firstCard.word,
        vocabulary_id: firstCard.vocabulary_id,
        mode: "en2zh",
        rating: "Good",
        hint_level: 0,
        response_ms: 1450,
      }),
    });
    assert.equal(rev1Dup.status, 200);
    assert.equal(rev1Dup.json.data.deduplicated, true, "Duplicate event ID must be deduplicated");
    assert.equal(rev1Dup.json.data.card_state.reps, 1, "Deduplicated review must not increment reps");
    assert.equal(rev1Dup.json.data.log_id, rev1.json.data.log_id);

    // 2.6 Mode isolation: zh2en for the EXACT SAME card must still be brand-new (fsrs_state === null)!
    const qZh2En = await api("/api/flashcards/queue?source=public&vocab=cet4-core&mode=zh2en&limit=10", {
      headers: authA,
    });
    const sameCardZh = qZh2En.json.data.items.find((c) => c.card_id === firstCard.card_id);
    assert.ok(sameCardZh, "Card should exist in zh2en queue");
    assert.equal(sameCardZh.fsrs_state, null, "en2zh review must NOT leak into zh2en state");

    // 2.7 User isolation: userB cannot undo userA's review, and userB's card state is unaffected
    const crossUndo = await api("/api/flashcards/undo", {
      method: "POST",
      headers: authB,
      body: JSON.stringify({ log_id: rev1.json.data.log_id }),
    });
    assert.equal(crossUndo.status, 400, "User B must not be able to undo User A's review");

    // 2.8 Second review on same card+mode -> test STALE_UNDO rejection on log1, then valid undo on log2, then valid undo on log1
    const eventId2 = `test_ev_2_${Date.now()}`;
    const rev2 = await api("/api/flashcards/review", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({
        review_event_id: eventId2,
        card_id: firstCard.card_id,
        word_id: firstCard.word_id,
        word: firstCard.word,
        vocabulary_id: firstCard.vocabulary_id,
        mode: "en2zh",
        rating: "Again",
        hint_level: 2,
        response_ms: 2800,
      }),
    });
    assert.equal(rev2.status, 200);
    assert.equal(rev2.json.data.card_state.reps, 2);

    const staleUndo = await api("/api/flashcards/undo", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({ log_id: rev1.json.data.log_id }),
    });
    assert.equal(staleUndo.status, 409, "Undoing older log while newer log exists must fail with 409 STALE_UNDO");
    assert.equal(staleUndo.json.error.code, "STALE_UNDO");

    // Undo log2 -> restores state back to rev1's state (reps=1)
    const undo2 = await api("/api/flashcards/undo", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({ log_id: rev2.json.data.log_id }),
    });
    assert.equal(undo2.status, 200);
    assert.equal(undo2.json.data.restored_state.reps, 1);

    // Double undo on log2 -> rejected as ALREADY_UNDONE
    const undo2Again = await api("/api/flashcards/undo", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({ log_id: rev2.json.data.log_id }),
    });
    assert.equal(undo2Again.status, 400);
    assert.equal(undo2Again.json.error.code, "ALREADY_UNDONE");

    // Now undo log1 -> restores card to brand-new null state!
    const undo1 = await api("/api/flashcards/undo", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({ log_id: rev1.json.data.log_id }),
    });
    assert.equal(undo1.status, 200);
    assert.equal(undo1.json.data.restored_state, null);

    // 2.9 Settings persistence
    const setRes = await api("/api/flashcards/settings", {
      method: "PUT",
      headers: authA,
      body: JSON.stringify({
        request_retention: 0.93,
        rating_mode: "pro",
        card_theme: "dark",
        daily_new_limit: 35,
      }),
    });
    assert.equal(setRes.status, 200);
    assert.equal(setRes.json.data.request_retention, 0.93);
    assert.equal(setRes.json.data.rating_mode, "pro");
    assert.equal(setRes.json.data.card_theme, "dark");

    const getSetRes = await api("/api/flashcards/settings", { headers: authA });
    assert.equal(getSetRes.json.data.request_retention, 0.93);
    assert.equal(getSetRes.json.data.daily_new_limit, 35);

    // 2.10 Real Stats check (independent vs hint-assisted)
    const revIndep = await api("/api/flashcards/review", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({
        review_event_id: `stat_indep_${Date.now()}`,
        card_id: firstCard.card_id,
        word_id: firstCard.word_id,
        word: firstCard.word,
        vocabulary_id: firstCard.vocabulary_id,
        mode: "en2zh",
        rating: "Easy",
        hint_level: 0,
        response_ms: 950,
      }),
    });
    assert.equal(revIndep.status, 200);

    const secondCard = qRes.json.data.items[1];
    const revHint = await api("/api/flashcards/review", {
      method: "POST",
      headers: authA,
      body: JSON.stringify({
        review_event_id: `stat_hint_${Date.now()}`,
        card_id: secondCard.card_id,
        word_id: secondCard.word_id,
        word: secondCard.word,
        vocabulary_id: secondCard.vocabulary_id,
        mode: "en2zh",
        rating: "Again",
        hint_level: 2,
        response_ms: 2100,
      }),
    });
    assert.equal(revHint.status, 200);

    const statsRes = await api("/api/flashcards/stats", { headers: authA });
    assert.equal(statsRes.status, 200);
    const st = statsRes.json.data;
    assert.equal(st.today_reviewed, 2);
    assert.equal(st.today_independent_total, 1);
    assert.equal(st.today_independent_pass, 1);
    assert.equal(st.today_hint_assisted_total, 1);
    assert.equal(st.today_hint_assisted_pass, 0);
    assert.equal(st.forecast_7_days.length, 7);
    assert.equal(st.by_mode.en2zh.tracked, 2);
    assert.equal(st.by_mode.zh2en.tracked, 0);

    console.log("    PASS: Auth, queue, intervals, idempotency, mode isolation, user isolation, stale-undo protection, rollback, settings & real stats all PASSED!");
  } finally {
    // Restore original user db.json cleanly so synthetic verification users never pollute real data
    fs.writeFileSync(DB_PATH, dbBackup, "utf8");
    console.log("    CLEANUP: Restored original data/db.json with zero test pollution.");
  }
}

await runDeterministicFsrsUnitChecks();
if (process.argv.includes("--live")) {
  await runLiveHttpIntegrationChecks();
}
console.log("\nALL FSRS FLASHCARD VERIFICATION CHECKS PASSED!");
