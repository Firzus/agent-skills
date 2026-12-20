import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assess, parseReviewers } from "./panel.mjs";

const expectedReviewers = [
  { provider: "Antigravity", model: "gemini-4-neon", effort: "xhigh" },
  { provider: "Codex", model: "gpt-6.3-astra", effort: "xhigh" },
  { provider: "Claude Agent", model: "claude-opus-5-5", effort: "xhigh" },
];
const panel = expectedReviewers.map(judge => judge.model);
const [gemini, gpt, opus] = panel;

test("require all three configured judges at xhigh with LF and CRLF line endings", () => {
  const skill = readFileSync(new URL("../SKILL.md", import.meta.url), "utf8");
  for (const newline of ["\n", "\r\n"]) {
    assert.deepEqual(parseReviewers(skill.replace(/\r?\n/g, newline)), expectedReviewers);
  }
});

test("reject missing, incomplete, duplicate and oversized judge tables", () => {
  assert.throws(() => parseReviewers("# Review"), /Missing judge table/);
  const header = "| Provider | Model | Reasoning effort |\n| --- | --- | --- |";
  const rows = expectedReviewers.map(({ provider, model }) => `| ${provider} | \`${model}\` | \`xhigh\` |`);
  const table = [header, ...rows].join("\n");
  assert.deepEqual(parseReviewers(table), expectedReviewers);
  assert.deepEqual(parseReviewers(table.replace("xhigh", "high"))[0], { ...expectedReviewers[0], effort: "high" });
  assert.throws(() => parseReviewers(table.replace("Codex", " ")), /Invalid judge table/);
  assert.throws(() => parseReviewers(table.replace("---", "invalid")), /Invalid judge table/);
  for (const invalid of [rows.slice(1), [rows[0], rows[1], rows[0]], [...rows, rows[0]], [...rows, "| invalid |"]]) {
    assert.throws(() => parseReviewers([header, ...invalid].join("\n")), /Invalid judge table/);
  }
});

const round = {
  panel, attempted: panel, snapshot: "r3", checksPassed: true, blocked: false,
  reports: panel.map((model, i) => ({ model, snapshot: "r3", score: [9, 7, 9][i] })),
};

const first = {
  comparison: "milestone-1", panel, attempted: panel, snapshot: "r1", checksPassed: true, blocked: false,
  reports: panel.map((model, i) => ({ model, snapshot: "r1", score: [7, 9, 9.5][i] })),
};
const retry = { comparison: "milestone-1", panel, prior: [first], snapshot: "r2" };
const fixed = {
  ...retry, attempted: [gemini], reports: [{ model: gemini, snapshot: "r2", score: 8 }],
  checksPassed: true, blocked: false,
};

test("7, 9 and 9.5 require only the first judge to reach 8 on the correction", () => {
  assert.deepEqual(assess({ comparison: "milestone-1", panel, snapshot: "r1" }).launch, panel);
  assert.deepEqual(assess(retry).launch, [gemini]);
  const result = assess(JSON.parse(JSON.stringify(fixed)));
  assert.deepEqual(result.retained, first.reports.slice(1));
  assert.equal(result.minimum, 8);
  assert.equal(result.decision, "pass");
});

test("restore attempts and approvals separately without double dispatch or partial minima", () => {
  const resumed = assess({ ...retry, attempted: [gemini] });
  assert.deepEqual(resumed.waiting, [gemini]);
  assert.deepEqual(resumed.launch, []);
  assert.equal(resumed.minimum, undefined);
  assert.equal(resumed.decision, "pending");
  assert.throws(() => assess({ ...fixed, attempted: [gemini, gpt] }));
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
    { comparison: "other" }, { comparison: undefined }, { panel: [gemini, gpt] }, { target: 9 },
    { fallback: "d" }, { snapshot: "r1" }, { prior: [first, first] },
    { prior: [{ ...first, attempted: [gemini, gpt] }] }, { prior: [retry] },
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
    reports: [{ model: gemini, snapshot: "r2", score: 7 }],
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
  assert.throws(() => assess({ ...round, historyComparison: "milestone-1", history: [7] }));
});

test("retain approvals at a custom target and recheck blockers without calling judges", () => {
  const input = { ...retry, target: 7, prior: [{ ...first, target: 7, blocked: true }] };
  assert.deepEqual(assess(input).launch, []);
  assert.equal(assess(input).decision, "pending");
  assert.equal(assess({ ...input, checksPassed: false, blocked: false }).decision, "correct");
  assert.equal(assess({ ...input, checksPassed: true, blocked: true }).decision, "correct");
  assert.equal(assess({ ...input, checksPassed: true, blocked: false }).decision, "pass");
});

test("reject substitutions in current and replayed rounds", () => {
  for (const change of [{ fallback: "d" }, { fallbackFor: gpt }]) {
    assert.throws(() => assess({ ...round, ...change }), /Unknown panel field/);
    assert.throws(() => assess({ ...retry, prior: [{ ...first, ...change }] }), /Unknown panel field/);
  }
  assert.throws(() => assess({ panel: [gemini, gpt], snapshot: "r1" }));
  assert.throws(() => assess({ ...round, unavailable: ["d"] }));
});

test("reject a substituted judge even when all reports agree with the substitution", () => {
  const judges = [gemini, gpt, "other"];
  const reports = judges.map(model => ({ model, snapshot: round.snapshot, score: 9 }));
  assert.throws(() => assess({ ...round, panel: judges, attempted: judges, reports }), /Unexpected reviewer/);
});

test("reject a fourth judge before dispatch", () => {
  assert.throws(() => assess({ panel: [...panel, "other"], snapshot: "r1" }), /distinct reviewers/);
});

test("keep an interrupted attempt reserved until its outcome is known", () => {
  const input = { ...round, unavailable: [gpt], reports: [round.reports[0], round.reports[2]] };
  const result = assess(input);
  assert.deepEqual(result.missing, [gpt]);
  assert.deepEqual(result.waiting, []);
  assert.deepEqual(result.launch, []);
  assert.equal(result.decision, "pending");
  assert.equal(result.minimum, undefined);
  const recovered = { ...input, unavailable: [] };
  assert.deepEqual(assess(recovered).launch, []);
  assert.deepEqual(assess({ ...recovered, attempted: [gemini, opus] }).launch, [gpt]);
});

test("accumulate approvals across multiple corrections and partial returns", () => {
  const initial = { ...first, target: 9.5 };
  const second = { panel, comparison: "milestone-1", snapshot: "r2", target: 9.5 };
  const input = { ...second, prior: [initial], unavailable: [opus] };
  assert.deepEqual(assess(input).launch, [gemini, gpt]);
  const a = { model: gemini, snapshot: "r2", score: 10 };
  assert.deepEqual(assess({ ...input, attempted: [gemini], reports: [a] }).launch, [gpt]);
  const next = { ...second, attempted: [gemini, gpt], checksPassed: true, blocked: false,
    reports: [a, { model: gpt, snapshot: "r2", score: 9 }] };
  const third = { ...input, prior: [initial, next], snapshot: "r3" };
  assert.deepEqual(assess(third).launch, [gpt]);
  assert.deepEqual(assess(third).retained, [first.reports[2], a]);
  const result = assess({ ...third, attempted: [gpt], checksPassed: true, blocked: false,
    reports: [{ model: gpt, snapshot: "r3", score: 10 }] });
  assert.equal(result.minimum, 9.5);
  assert.equal(result.decision, "pass");
});

test("wait for unavailable judges and retry only missing scores", () => {
  const input = { ...round, attempted: [gemini, opus], unavailable: [gpt],
    reports: [round.reports[0], round.reports[2]] };
  const result = assess(input);
  assert.deepEqual(result.missing, [gpt]);
  assert.deepEqual(result.launch, []);
  assert.equal(result.minimum, undefined);
  assert.equal(result.decision, "pending");
  assert.deepEqual(assess({ ...input, unavailable: [] }).launch, [gpt]);
  assert.deepEqual(assess({ ...input, unavailable: [], attempted: panel }).launch, []);
  assert.deepEqual(assess({ ...retry, unavailable: panel }).missing, [gemini]);
});

test("reject reports without a corresponding attempt and invalid attempts", () => {
  assert.throws(() => assess({ ...round, attempted: [gemini, opus] }));
  assert.throws(() => assess({ ...round, attempted: [...panel, gemini] }));
  assert.throws(() => assess({ ...round, attempted: [...panel, "x"] }));
});

test("keep verified reports when a judge goes offline after returning", () => {
  const resumed = { ...round, unavailable: [gpt] };
  assert.deepEqual(assess(resumed).launch, []);
  assert.equal(assess(resumed).minimum, 7);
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

test("never pass on scores alone, missing checks, or an incomplete round", () => {
  const high = { ...round, target: 7 };
  for (const change of [{ checksPassed: false }, { blocked: true },
    { checksPassed: undefined }, { blocked: undefined }, { reports: [round.reports[0]] }]) {
    assert.notEqual(assess({ ...high, ...change }).decision, "pass");
  }
});

test("reject duplicate and malformed identities even with three seats", () => {
  const input = { snapshot: "r1" };
  assert.throws(() => assess({ ...input, panel: [gemini, gpt, gemini] }), /distinct reviewers/);
  assert.throws(() => assess({ ...input, panel: [gemini, gpt, " "] }), /canonical model IDs/);
});

test("reject ambiguous, stale, unrequested and malformed evidence", () => {
  for (const change of [
    { target: 0 }, { target: 11 }, { history: [-1] }, { snapshot: "r4" }, { snapshot: "" },
    { unavailable: [gpt], attempted: [] }, { reports: [...round.reports, round.reports[0]] },
    { reports: [{ ...round.reports[0], score: "9" }] },
    { reports: [{ ...round.reports[0], score: 12 }] },
    { reports: [{ ...round.reports[0], model: "d" }] },
  ]) assert.throws(() => assess({ ...round, ...change }));
});
