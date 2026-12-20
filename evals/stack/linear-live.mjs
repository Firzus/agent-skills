// Verify connector read-backs offline. Never send evidence or credentials to a service.
import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function verifyLinear({ initial, resumed, final, teamId, labelId, runKey, reads }) {
  const projectId = initial.id;
  const milestoneId = initial.milestones[0].id;
  const issueId = reads[0].issues[0].id;
  for (const id of [projectId, teamId, labelId, runKey, milestoneId, issueId])
    assert(typeof id === "string" && id.trim(), "Missing fixture identity");
  assert(/^[A-Za-z0-9_-]+$/.test(runKey), "Invalid run key");
  const labels = project => project.labels.map(label => label.id).sort();
  assert(labels(initial).includes(labelId), "Missing project label");
  for (const project of [initial, resumed, final]) {
    assert.equal(project.id, projectId);
    assert(project.description.split(/[\s.,;:]+/).includes(runKey), "Wrong run key");
    assert.deepEqual(project.teams.map(team => team.id), [teamId]);
    assert.deepEqual(labels(project), labels(initial));
    assert.deepEqual(project.milestones.map(m => m.id), [milestoneId]);
  }
  for (const project of [initial, resumed]) {
    assert.equal(project.status.name, "In Progress");
    assert.equal(project.completedAt, null);
    assert(["next", "unstarted", "overdue"].includes(project.milestones[0].status),
      "Expected an open milestone before completion");
  }
  const states = ["Todo", "In Progress", "In Review", "In Review", "In Progress", "In Review", "Done"];
  assert.equal(reads.length, states.length);
  for (const [index, response] of reads.entries()) {
    assert.equal(response.totalCount, 1);
    assert.equal(response.issues.length, 1);
    const [issue] = response.issues;
    assert.equal(issue.id, issueId);
    assert.equal(issue.team.id, teamId);
    assert.equal(issue.project.id, projectId);
    assert.equal(issue.projectMilestone.id, milestoneId);
    assert.equal(issue.status, states[index]);
  }
  assert.equal(final.milestones[0].status, "done");
  assert.equal(final.status.name, "Completed");
  assert(final.completedAt);
}

if (process.argv[1] && existsSync(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  verifyLinear(JSON.parse(readFileSync(0, "utf8")));
  console.log("Linear lifecycle verified");
}
