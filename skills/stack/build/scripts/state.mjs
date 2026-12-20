import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Evidence values identify the exact revision verified, including local edits.
export function issueState(input) {
  const { revision, milestone, reviewRequested, integrated, accepted, regressions,
    delivered, reviewed, demonstrated, localCheck, preserves, ...unknown } = input;
  assert.equal(Object.keys(unknown).length, 0, "Unexpected evidence field");
  const valid = id => typeof id === "string" && id.trim().length && id === id.trim();
  assert(valid(revision), "Missing current revision");
  assert(typeof milestone === "boolean" && typeof reviewRequested === "boolean",
    "Declare milestone and reviewRequested");
  for (const id of [integrated, accepted, regressions, delivered, reviewed, demonstrated, localCheck])
    assert(id === undefined || valid(id), "Invalid evidence revision");
  if (preserves !== undefined) {
    assert(reviewed && preserves === reviewed && localCheck === revision && reviewed !== revision,
      "Local verification must link a prior pass to the current revision");
  }
  if (![integrated, accepted, regressions].every(id => id === revision)) return "In Progress";
  if ((milestone || reviewRequested) && reviewed !== revision && !preserves) return "In Review";
  if (milestone && demonstrated !== revision) return "In Review";
  return delivered === revision ? "Done" : "In Review";
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    console.log(issueState(JSON.parse(readFileSync(0, "utf8"))));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
