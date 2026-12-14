import assert from "node:assert/strict";
import { test } from "node:test";
import { assess } from "./panel.mjs";

const panel = ["a", "b", "c"];
const round = {
  panel, attempted: panel, snapshot: "r3", checksPassed: true, blocked: false,
  reports: panel.map((model, i) => ({ model, snapshot: "r3", score: [9, 7, 9][i] })),
};

const first = {
  comparison: "batch", panel, attempted: panel, snapshot: "r1", checksPassed: true, blocked: false,
  reports: panel.map((model, i) => ({ model, snapshot: "r1", score: [7, 9, 9.5][i] })),
};
const retry = { comparison: "batch", panel, prior: [first], snapshot: "r2" };
const fixed = {
  ...retry, attempted: ["a"], reports: [{ model: "a", snapshot: "r2", score: 8 }],
  checksPassed: true, blocked: false,
};

test("7, 9 and 9.5 require only the first judge to reach 8 on the correction", () => {
  assert.deepEqual(assess({ comparison: "batch", panel, snapshot: "r1" }).launch, panel);
  assert.deepEqual(assess(retry).launch, ["a"]);
  const result = assess(JSON.parse(JSON.stringify(fixed)));
  assert.deepEqual(result.retained, first.reports.slice(1));
  assert.equal(result.minimum, 8);
  assert.equal(result.decision, "pass");
});

test("restore attempts and approvals separately without double dispatch or partial minima", () => {
  const resumed = assess({ ...retry, attempted: ["a"] });
  assert.deepEqual(resumed.waiting, ["a"]);
  assert.deepEqual(resumed.launch, []);
  assert.equal(resumed.minimum, undefined);
  assert.equal(resumed.decision, "pending");
  assert.throws(() => assess({ ...fixed, attempted: ["a", "b"] }));
  assert.throws(() => assess({ ...fixed, reports: [first.reports[0]] }));
  assert.throws(() => assess({ ...fixed, prior: [{ ...first, reports: first.reports.slice(1) }] }));
});

test("replay only complete matching rounds and count each minimum once", () => {
  const { prior, ...second } = fixed;
  second.reports = [{ ...second.reports[0], score: 7 }];
  const third = { ...second, snapshot: "r3", reports: [{ ...second.reports[0], snapshot: "r3" }],
    prior: [...prior, second] };
  assert.equal(assess(third).decision, "escalate");
  for (const change of [
    { comparison: "other" }, { comparison: undefined }, { panel: ["a", "b"] }, { target: 9 },
    { fallback: "d" }, { snapshot: "r1" }, { prior: [first, first] },
    { prior: [{ ...first, attempted: ["a", "b"] }] }, { prior: [retry] },
  ]) assert.throws(() => assess({ ...retry, ...change }));
});

test("start a new milestone without inheriting the last milestone's stalls", () => {
  const next = { ...round, comparison: "milestone-2", history: [9, 9] };
  for (const input of [next, { ...next, historyComparison: "milestone-1" }]) {
    const result = assess(input);
    assert.equal(result.decision, "correct");
    assert.equal(result.best, 7);
    assert.equal(result.stalls, 0);
    assert.deepEqual(result.retained, []);
  }
});

test("resume only matching minima and count each prior round once", () => {
  const input = {
    ...fixed, history: [7], historyComparison: first.comparison,
    reports: [{ model: "a", snapshot: "r2", score: 7 }],
  };
  const resumed = assess(JSON.parse(JSON.stringify(input)));
  assert.equal(resumed.stalls, 2);
  assert.equal(resumed.decision, "escalate");
  assert.deepEqual(resumed.retained, first.reports.slice(1));
  const isolated = assess({ ...input, historyComparison: "other" });
  assert.equal(isolated.stalls, 1);
  assert.equal(isolated.decision, "correct");
  assert.deepEqual(isolated.retained, resumed.retained);
  assert.throws(() => assess({ ...input, historyComparison: " " }));
  assert.throws(() => assess({ ...round, historyComparison: "batch", history: [7] }));
});

test("retain approvals at a custom target and recheck blockers without calling judges", () => {
  const input = { ...retry, target: 7, prior: [{ ...first, target: 7, blocked: true }] };
  assert.deepEqual(assess(input).launch, []);
  assert.equal(assess(input).decision, "pending");
  assert.equal(assess({ ...input, checksPassed: false, blocked: false }).decision, "correct");
  assert.equal(assess({ ...input, checksPassed: true, blocked: true }).decision, "correct");
  assert.equal(assess({ ...input, checksPassed: true, blocked: false }).decision, "pass");
});

test("reserve a passing fallback across corrections even when the primary recovers", () => {
  const replaced = { ...first, fallback: "d", fallbackFor: "b", unavailable: ["b"],
    attempted: ["a", "d", "c"], reports: first.reports.map(r => r.model === "b" ? { ...r, model: "d" } : r) };
  const input = { ...retry, fallback: "d", prior: [replaced], unavailable: ["a", "c", "d"] };
  assert.deepEqual(assess(input).missing, ["a"]);
  assert.deepEqual(assess(input).launch, []);
  assert.throws(() => assess({ ...input, fallbackFor: "a" }));
  assert.equal(assess({ ...fixed, prior: [replaced], fallback: "d" }).decision, "pass");
});

test("never replace a running or uncertain attempt, including during replay", () => {
  const pending = { comparison: "batch", panel, snapshot: "r1", fallback: "d",
    fallbackFor: "a", attempted: panel };
  assert.throws(() => assess(pending), /availability failure/);
  const invalid = { ...pending, attempted: [...panel, "d"], checksPassed: true, blocked: true,
    reports: [...first.reports.slice(1), { model: "d", snapshot: "r1", score: 8 }] };
  assert.throws(() => assess({ ...retry, fallback: "d", prior: [invalid] }), /availability failure/);
  assert.deepEqual(assess({ ...pending, unavailable: ["a"] }).launch, ["d"]);
});

test("accumulate approvals across multiple corrections and partial returns", () => {
  const initial = { ...first, target: 9.5 };
  const second = { panel, comparison: "batch", snapshot: "r2", target: 9.5 };
  const input = { ...second, prior: [initial], unavailable: ["c"] };
  assert.deepEqual(assess(input).launch, ["a", "b"]);
  const a = { model: "a", snapshot: "r2", score: 10 };
  assert.deepEqual(assess({ ...input, attempted: ["a"], reports: [a] }).launch, ["b"]);
  const next = { ...second, attempted: ["a", "b"], checksPassed: true, blocked: false,
    reports: [a, { model: "b", snapshot: "r2", score: 9 }] };
  const third = { ...input, prior: [initial, next], snapshot: "r3" };
  assert.deepEqual(assess(third).launch, ["b"]);
  assert.deepEqual(assess(third).retained, [first.reports[2], a]);
  const result = assess({ ...third, attempted: ["b"], checksPassed: true, blocked: false,
    reports: [{ model: "b", snapshot: "r3", score: 10 }] });
  assert.equal(result.minimum, 9.5);
  assert.equal(result.decision, "pass");
});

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
