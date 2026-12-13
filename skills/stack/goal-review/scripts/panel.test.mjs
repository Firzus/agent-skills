import assert from "node:assert/strict";
import { test } from "node:test";
import { assess } from "./panel.mjs";

const panel = ["a", "b", "c"];
const round = {
  panel, attempted: panel, snapshot: "r3", checksPassed: true, blocked: false,
  reports: panel.map((model, i) => ({ model, snapshot: "r3", score: [9, 7, 9][i] })),
};

test("reserve all primaries before considering the fallback", () => {
  const request = { panel, unavailable: ["a"], fallback: "c", snapshot: "r1" };
  const partial = assess(request);
  assert.deepEqual(partial.launch, ["b", "c"]);
  assert.deepEqual(partial.missing, ["a"]);
  assert.equal(partial.decision, "pending");
  assert.deepEqual(assess({ ...request, attempted: ["b", "c"] }).launch, []);
});

test("one fallback covers at most one seat, even with multiple outages", () => {
  const request = { panel, unavailable: ["a", "b"], fallback: "d", snapshot: "r1" };
  assert.deepEqual(assess(request).launch, ["d", "c"]);
  assert.deepEqual(assess(request).missing, ["b"]);
  assert.deepEqual(assess({ ...request, unavailable: ["a", "b", "d"] }).launch, ["c"]);
});

test("pin the replacement to its original seat across outages and recovery", () => {
  const first = { panel, unavailable: ["b"], fallback: "d", snapshot: "r3" };
  const { fallbackFor } = assess(first);
  assert.equal(fallbackFor, "b");
  const resumed = { ...first, fallbackFor, attempted: ["d", "c"],
    reports: [round.reports[2]], unavailable: ["a", "c"] };
  assert.deepEqual(assess(resumed).missing, ["a"]);
  assert.deepEqual(assess(resumed).launch, []);
  assert.deepEqual(assess({ ...resumed, unavailable: [] }).launch, ["a"]);
  assert.throws(() => assess({ ...resumed, fallbackFor: undefined }));
  assert.throws(() => assess({ ...resumed, fallbackFor: "x" }));
});

test("release an unlaunched fallback when its primary recovers", () => {
  const first = { panel, unavailable: ["b"], fallback: "d", snapshot: "r3" };
  const { fallbackFor } = assess(first);
  const resumed = { ...first, fallbackFor, attempted: ["a", "c"],
    reports: [round.reports[0], round.reports[2]], unavailable: ["d"] };
  const recovered = assess(resumed);
  assert.deepEqual(recovered.launch, ["b"]);
  assert.equal(recovered.fallbackFor, undefined);
  const started = assess({ ...resumed, attempted: ["a", "c", "d"] });
  assert.deepEqual(started.launch, []);
  assert.equal(started.fallbackFor, "b");
  assert.deepEqual(started.missing, ["b"]);
});

test("reserve the recovered primary before assigning a new vacancy", () => {
  const resumed = assess({ panel, fallback: "d", fallbackFor: "b", unavailable: ["a"],
    attempted: ["c"], snapshot: "r3", reports: [round.reports[2]] });
  assert.equal(resumed.fallbackFor, "a");
  assert.deepEqual(resumed.launch, ["d", "b"]);
  assert.deepEqual(resumed.missing, []);
});

test("reject reports without a corresponding attempt and invalid attempts", () => {
  assert.throws(() => assess({ ...round, attempted: ["a", "c"] }));
  assert.throws(() => assess({ ...round, attempted: [...panel, "a"] }));
  assert.throws(() => assess({ ...round, attempted: [...panel, "x"] }));
  const replacement = { ...round, attempted: ["a", "c"], fallback: "d", fallbackFor: "b",
    reports: [round.reports[0], round.reports[2], { model: "d", snapshot: "r3", score: 9 }] };
  assert.throws(() => assess(replacement));
});

test("keep verified reports when a judge goes offline after returning", () => {
  const resumed = { ...round, fallback: "d", attempted: panel, unavailable: ["b"] };
  assert.deepEqual(assess(resumed).launch, []);
  assert.equal(assess(resumed).minimum, 7);
});

test("accept a complete replacement panel, reject missing reports", () => {
  const request = { ...round, fallback: "d", unavailable: ["b"], attempted: ["a", "c"],
    reports: [round.reports[0], round.reports[2]] };
  assert.deepEqual(assess(request).launch, ["d"]);
  assert.equal(assess(request).decision, "pending");
  const valid = { ...request, fallbackFor: "b", attempted: ["a", "c", "d"],
    reports: [...request.reports, { model: "d", snapshot: "r3", score: 8 }] };
  assert.equal(assess(valid).decision, "pass");
  assert.deepEqual(assess(valid).launch, []);
});

test("use the minimum and escalate on two consecutive non-improvements", () => {
  assert.equal(assess(round).minimum, 7);
  assert.equal(assess(round).decision, "correct");
  assert.equal(assess({ ...round, target: 7 }).decision, "pass");
  assert.equal(assess({ ...round, history: [7, 7] }).decision, "escalate");
  assert.equal(assess({ ...round, history: [7, 7, 7] }).decision, "correct");
  assert.equal(assess({ ...round, history: [7, 7, 7, 6] }).decision, "escalate");
  assert.equal(assess({ ...round, history: [6, 6] }).stalls, 0);
  assert.equal(assess({ ...round, target: 7, checksPassed: false, history: [7, 7] }).decision, "escalate");
});

test("reject malformed or misplaced check flags even while waiting for reports", () => {
  for (const change of [{ checksPassed: "true" }, { blocked: null }, { blocked: 0 }]) {
    assert.throws(() => assess({ ...round, ...change }));
    assert.throws(() => assess({ ...round, ...change, reports: [] }));
  }
  for (const flag of [{ blocked: false }, { checksPassed: true }]) {
    assert.throws(() => assess({ ...round, reports: [{ ...round.reports[0], ...flag }] }));
  }
});

test("reject misspelled fields before dispatching or scoring", () => {
  assert.throws(() => assess({ panel, snapshot: "r3", attempts: panel }), /attempts/);
  const reports = [{ ...round.reports[0], scores: 10 }];
  assert.throws(() => assess({ ...round, reports }), /scores/);
});

test("retain a failed attempt across recovery before or after reservation", () => {
  const request = { ...round, fallback: "d", unavailable: ["b"],
    reports: [round.reports[0], round.reports[2]] };
  const outage = assess({ ...request, unavailable: ["b", "d"] });
  assert.deepEqual(outage.missing, ["b"]);
  assert.equal(outage.fallbackFor, undefined);
  const recovered = assess(request);
  assert.deepEqual(recovered.launch, ["d"]);
  assert.equal(recovered.fallbackFor, "b");
  assert.deepEqual(assess({ ...request, fallbackFor: "b" }), recovered);
  const dispatched = assess({ ...request, fallbackFor: "b", attempted: [...panel, "d"] });
  assert.deepEqual(dispatched.waiting, ["d"]);
  assert.deepEqual(dispatched.launch, []);
});

test("never pass on scores alone, missing checks, or an incomplete batch", () => {
  const high = { ...round, target: 7 };
  for (const change of [{ checksPassed: false }, { blocked: true },
    { checksPassed: undefined }, { blocked: undefined }, { reports: [round.reports[0]] }]) {
    assert.notEqual(assess({ ...high, ...change }).decision, "pass");
  }
});

test("reject ambiguous, stale, unrequested and malformed evidence", () => {
  for (const change of [
    { panel: ["a"] }, { panel: ["a", "a"] }, { panel: ["a", " "] },
    { target: 0 }, { target: 11 }, { history: [-1] }, { snapshot: "r4" }, { snapshot: "" },
    { unavailable: ["b"], attempted: [] }, { reports: [...round.reports, round.reports[0]] },
    { reports: [{ ...round.reports[0], score: "9" }] },
    { reports: [{ ...round.reports[0], score: 12 }] },
    { reports: [{ ...round.reports[0], model: "d" }] },
  ]) assert.throws(() => assess({ ...round, ...change }));
});
