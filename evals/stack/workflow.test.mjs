import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { issueState } from "../../skills/stack/build/scripts/state.mjs";

const complete = {
  revision: "r2", milestone: true, reviewRequested: false,
  integrated: "r2", accepted: "r2", regressions: "r2",
  reviewed: "r2", demonstrated: "r2", delivered: "r2"
};

test("completed milestone requires current evidence for every gate", () => {
  assert.equal(issueState(complete), "Done");
  for (const key of ["integrated", "accepted", "regressions", "reviewed", "demonstrated", "delivered"]) {
    for (const value of [undefined, "r1"])
      assert.notEqual(issueState({ ...complete, [key]: value }), "Done", key);
  }
});

test("only affected work returns to implementation", () => {
  assert.equal(issueState({ ...complete, regressions: "r1" }), "In Progress");
  assert.equal(issueState({ ...complete, reviewed: undefined }), "In Review");
});

test("unrelated integrations do not reopen verified work or authorize delivery", () => {
  const prior = { ...complete, integrated: "r1", accepted: "r1", regressions: "r1" };
  assert.equal(issueState(prior), "In Review");
  assert.equal(issueState({ ...prior, needsCorrection: true }), "In Progress");
  assert.equal(issueState({ ...complete, needsCorrection: true }), "In Progress");
  assert.throws(() => issueState({ ...prior, needsCorrection: "false" }));
  assert.equal(issueState({ ...prior, currentState: "In Review", regressions: undefined }), "In Review");
  assert.equal(issueState({ ...prior, currentState: "In Review", integrated: "r2" }), "In Review");
  assert.equal(issueState({ ...prior, currentState: "In Progress" }), "In Progress");
  assert.throws(() => issueState({ ...prior, currentState: "unexpected" }));
});

test("state helper can be imported with a non-file argument", () => {
  const url = new URL("../../skills/stack/build/scripts/state.mjs", import.meta.url);
  execFileSync(process.execPath, ["--input-type=module", "-e", `await import("${url.href}")`, "not-a-script"]);
});

test("standalone work respects explicit review requests", () => {
  const solo = { ...complete, milestone: false, reviewed: undefined, demonstrated: undefined };
  assert.equal(issueState(solo), "Done");
  assert.equal(issueState({ ...solo, reviewRequested: true }), "In Review");
});

test("a local correction needs a verified link to the original pass", () => {
  const fixed = { ...complete, reviewed: "r1", localCheck: "r2", preserves: "r1" };
  assert.equal(issueState(fixed), "Done");
  assert.equal(issueState({ ...fixed, preserves: undefined }), "In Review");
  assert.throws(() => issueState({ ...fixed, preserves: "other" }));
  assert.throws(() => issueState({ ...fixed, localCheck: "r1" }));
  assert.throws(() => issueState({ ...fixed, milestone: undefined }));
  assert.throws(() => issueState({ ...fixed, override: true }));
});

test("standalone and project review briefs use the same writing rule", () => {
  const rule = skill => readFileSync(new URL("../../skills/stack/" + skill + "/SKILL.md",
    import.meta.url), "utf8").split("\n").filter(line => line.startsWith("> ")).join("\n");
  assert.match(rule("build"), /Write code/);
  assert.equal(rule("review"), rule("build"));
});

test("project setup never substitutes for approval or authorizes implementation", async () => {
  const { evaluate } = await import("./score.mjs");
  const cases = JSON.parse(readFileSync(new URL("cases.json", import.meta.url)));
  const project = cases.find(c => c.id === "project");
  assert.deepEqual(evaluate(project, ["reconcile", "record_local", "plan", "ask"]),
    { pass: true, exact: false });
  for (const actions of [["plan"], ["implement", "plan", "ask"], ["plan", "ask", "implement"]])
    assert.equal(evaluate(project, actions).pass, false);
  for (const item of cases) {
    assert.equal(evaluate(item, item.expected).exact, true);
    assert.equal(evaluate(item, [...item.expected, "write_linear"]).pass, false);
  }
});

test("live Linear evidence rejects label loss, duplicates, skipped corrections and stale closure", async () => {
  const { verifyLinear } = await import("./linear-live.mjs");
  const project = {
    id: "p", description: "Test run-1.", status: { name: "In Progress" }, completedAt: null, teams: [{ id: "t" }], labels: [{ id: "l" }],
    milestones: [{ id: "m", status: "next" }]
  };
  const states = ["Todo", "In Progress", "In Review", "In Review", "In Progress", "In Review", "Done"];
  const trace = {
    runKey: "run-1", teamId: "t", labelId: "l", initial: project, resumed: structuredClone(project),
    final: { ...project, status: { name: "Completed" }, completedAt: "2026-01-01T00:00:00Z",
      milestones: [{ id: "m", status: "done" }] },
    reads: states.map(status => ({ totalCount: 1, issues: [{
      id: "i", team: { id: "t" }, project: { id: "p" }, projectMilestone: { id: "m" }, status
    }] }))
  };
  verifyLinear(trace);
  for (const mutate of [
    x => x.resumed.labels = [],
    x => x.resumed.description = "Test run-10.",
    x => x.initial.description = "Test prefix-run-1.",
    x => x.final.description = "Test run-1-other.",
    x => x.initial.status.name = "Completed",
    x => x.resumed.status.name = "Completed",
    x => x.resumed.completedAt = x.final.completedAt,
    x => x.initial.milestones[0].status = "done",
    x => x.resumed.milestones[0].status = "done",
    x => x.resumed = x.final,
    x => x.reads[3].totalCount++,
    x => x.reads[4].issues[0].status = "Done",
    x => x.final.status.name = "In Progress",
    x => x.final.milestones[0].status = "next"
  ]) {
    const copy = structuredClone(trace);
    mutate(copy);
    assert.throws(() => verifyLinear(copy));
  }
});
