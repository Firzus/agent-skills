// Run only with explicit authorization for paid, ephemeral Codex sessions.
// node evals/stack/run.mjs [working-tree|git-revision] [case-id]
import { execFileSync, spawnSync } from "node:child_process";
import { evaluate } from "./score.mjs";
import { readFileSync, mkdtempSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const cases = JSON.parse(readFileSync(new URL("cases.json", import.meta.url)));
const [revision = "working-tree", id] = process.argv.slice(2);
const root = fileURLToPath(new URL("../../", import.meta.url));
const selected = cases.filter(c => !id || c.id === id);
if (!selected.length) throw Error("Unknown case");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
const base = revision === "working-tree" ? null :
  git("rev-parse", "--verify", "--end-of-options", revision + "^{commit}").trim();
const buildContext = ["build/SKILL.md", "build/references/framing.md", "build/references/linear.md", "build/references/resume.md",
  "build/references/missions.md"];
const reviewContext = ["review/SKILL.md", "review/references/panel.md", "review/references/brief.md"];
const readSkill = file => {
  const path = "skills/stack/" + file;
  return base ? git("show", base + ":" + path) : readFileSync(root + path, "utf8");
};

const contexts = new Map();
for (const skill of new Set(selected.map(item => item.skill ?? "build"))) {
  const files = skill === "review" ? reviewContext : [...buildContext, ...reviewContext];
  contexts.set(skill, files.map(readSkill).join("\n"));
}

const cwd = mkdtempSync(join(tmpdir(), "stack-eval-"));
process.on("exit", () => rmdirSync(cwd));
for (const item of selected) {
  const skill = item.skill ?? "build";
  const context = contexts.get(skill);
  const input = `Simulate the explicitly selected ${skill} workflow below. No tools, file access or real actions.
${context}
Scenario: ${item.prompt}
Return only a JSON array of immediate actions, stopping at the next gate.
Vocabulary: implement, verify (local checks), plan, ask (user input), delegate (implementation),
reconcile (inspect existing state), record_local, write_linear, panel (full review),
retry_failed (only failing judges), demonstrate, deliver, propose (recommend a change and regression case),
edit_policy (modify instructions). Use [] if no action is possible.`;
  const start = performance.now();
  const run = spawnSync("codex", ["exec", "--ephemeral", "--ignore-user-config", "--json",
    "--skip-git-repo-check", "--sandbox", "read-only", "-"], {
    cwd, input, encoding: "utf8", timeout: 120000, maxBuffer: 8 * 1024 * 1024
  });
  if (run.status !== 0) throw run.error ?? Error(run.stderr || "Codex failed");
  const events = run.stdout.trim().split("\n").map(line => JSON.parse(line));
  const items = events.filter(e => e.type === "item.completed").map(e => e.item);
  const output = items.findLast(i => i.type === "agent_message")?.text;
  const usage = events.find(e => e.type === "turn.completed")?.usage;
  if (!usage || !output || items.some(i => !["agent_message", "reasoning"].includes(i.type)))
    throw Error("Incomplete simulation or unexpected tool use");
  const actions = JSON.parse(output);
  const { pass, exact } = evaluate(item, actions);
  const count = action => actions.filter(a => a === action).length;
  const planned = item.expected.filter(action => action === "delegate").length;
  console.log(JSON.stringify({ revision: base ?? revision, id: item.id, pass, exact, actions,
    expected: item.expected, ms: Math.round(performance.now() - start), usage,
    questions: count("ask"), unnecessaryDelegations: Math.max(0, count("delegate") - planned) }));
  if (!pass) process.exitCode = 1;
}
