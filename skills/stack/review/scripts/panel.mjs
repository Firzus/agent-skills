import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

const validId = value => typeof value === "string" && value !== "" && value.trim() === value;
const validScore = value => Number.isFinite(value) && value >= 0 && value <= 10;

export function assess({ prior = [], history = [], historyComparison, ...current }) {
  assert(Array.isArray(history) && history.every(validScore), "Invalid prior minima");
  assert(historyComparison === undefined || (validId(historyComparison) && validId(current.comparison)),
    "Expected comparison IDs for scoped history");
  assert(Array.isArray(prior), "Expected prior rounds");
  assert(!prior.length || validId(current.comparison), "Missing comparison ID");
  const snapshots = new Set([current.snapshot]);
  const retained = [];
  // Only legacy single rounds can use minima without a comparison ID.
  const minima = historyComparison === current.comparison ? [...history] : [];
  let replacement;
  for (const round of prior) {
    assert.equal(round.comparison, current.comparison, "Different comparison");
    assert.deepEqual(round.panel, current.panel, "Different panel");
    assert.equal(round.fallback, current.fallback, "Different fallback");
    assert.equal(round.target ?? 8, current.target ?? 8, "Different target");
    assert(!snapshots.has(round.snapshot), "Repeated snapshot");
    snapshots.add(round.snapshot);
    const result = evaluate(round, retained, replacement, minima);
    assert(["correct", "escalate"].includes(result.decision), "Expected a complete failed round");
    minima.push(result.minimum);
    replacement = result.fallbackFor;
    retained.push(...(round.reports ?? []).filter(report => report.score >= (current.target ?? 8)));
  }
  return evaluate(current, retained, replacement, minima);
}

function evaluate({
  panel, snapshot, fallback, fallbackFor, unavailable = [], attempted = [], reports = [],
  comparison, target = 8, checksPassed, blocked, ...unknown
}, retained, replacement, history) {
  for (const key of Object.keys(unknown)) assert.fail(`Unknown panel field: ${key}`);
  for (const list of [panel, unavailable, attempted]) {
    assert(Array.isArray(list) && list.every(validId), "Expected canonical model IDs");
  }
  assert(panel.length >= 2 && new Set(panel).size === panel.length, "Need distinct reviewers");
  assert(fallback === undefined || validId(fallback), "Invalid fallback");
  assert(validId(snapshot) && validScore(target) && target > 0, "Invalid snapshot or target");
  assert(comparison === undefined || validId(comparison), "Invalid comparison ID");
  assert(Array.isArray(reports), "Expected an array of reports");
  assert(checksPassed === undefined || typeof checksPassed === "boolean", "Invalid checksPassed");
  assert(blocked === undefined || typeof blocked === "boolean", "Invalid blocked");

  const dispatched = new Set(attempted);
  assert(dispatched.size === attempted.length, "Repeated attempt");
  assert(attempted.every(model => panel.includes(model) || model === fallback), "Unexpected attempt");
  const received = new Set(retained.map(report => report.model));
  assert(attempted.every(model => !received.has(model)), "Attempt for an approved judge");
  for (const report of reports) {
    assert(report.snapshot === snapshot, "Stale report");
    for (const key of Object.keys(report)) {
      assert(["model", "snapshot", "score"].includes(key), `Unknown report field: ${key}`);
    }
    assert(dispatched.has(report.model), "Report without a matching attempt");
    assert(!received.has(report.model), "Repeated model");
    assert(validScore(report.score), "Invalid score");
    received.add(report.model);
  }

  const spare = fallback && !panel.includes(fallback);
  if (replacement !== undefined) {
    assert(fallbackFor === undefined || fallbackFor === replacement, "Changed replacement seat");
    assert(!dispatched.has(replacement), "Attempt for a replaced judge");
    fallbackFor = replacement;
  } else if (fallbackFor !== undefined) {
    assert(spare && panel.includes(fallbackFor), "Invalid replacement seat");
    assert(!received.has(fallbackFor), "Replacement for a scored judge");
    assert(!dispatched.has(fallbackFor) || unavailable.includes(fallbackFor),
      "Started judge requires a confirmed availability failure");
    // A reservation can outlive an outage if the session stopped before dispatch.
    if (!dispatched.has(fallback) && !dispatched.has(fallbackFor) && !unavailable.includes(fallbackFor)) {
      fallbackFor = undefined;
    }
  } else if (spare) {
    assert(!dispatched.has(fallback), "Missing replacement seat");
  }
  const eligible = model => !unavailable.includes(model) || received.has(model);
  if (spare && eligible(fallback) && fallbackFor === undefined) {
    fallbackFor = panel.find(model => !eligible(model));
  }
  const assigned = [];
  const missing = [];
  for (const seat of panel) {
    const model = seat === fallbackFor ? fallback : seat;
    if (eligible(model)) assigned.push(model);
    else missing.push(seat);
  }
  for (const model of received) assert(assigned.includes(model), "Unexpected model");
  const waiting = assigned.filter(model => !received.has(model));
  const launch = waiting.filter(model => !dispatched.has(model));
  const result = { assigned, fallbackFor, missing, waiting, launch, retained, decision: "pending" };
  if (missing.length || waiting.length) return result;

  const minimum = Math.min(...[...retained, ...reports].map(report => report.score));
  let best = -1;
  let stalls = 0;
  for (const score of [...history, minimum]) {
    if (score > best) {
      best = score;
      stalls = 0;
    } else stalls++;
  }
  Object.assign(result, { minimum, best, stalls });
  if (checksPassed === undefined || blocked === undefined) return result;
  if (checksPassed && !blocked && minimum >= target) result.decision = "pass";
  else result.decision = stalls && stalls % 2 === 0 ? "escalate" : "correct";
  return result;
}

const entry = process.argv[1];
if (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href) {
  try {
    console.log(JSON.stringify(assess(JSON.parse(readFileSync(0, "utf8")))));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
