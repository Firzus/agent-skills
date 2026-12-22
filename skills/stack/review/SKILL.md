---
name: review
description: Use when the user explicitly selects the review skill for independent multi-model scoring or when the build skill reaches the end of an integrated milestone before delivery.
disable-model-invocation: true
---

# Score a frozen comparison

Run in the main thread on request or at [milestone end](../build/SKILL.md#milestone-review).
Reply in the conversation language. Report missing dependencies and keep
affected work pending. No staging, branch changes, commits,
publication or permission changes. Standalone reviews stop after one pass unless
fixes requested. They need no project, tracker or build installation.

## 1. Fix the comparison

Freeze scope, exclusions, base, full diff including untracked files, tests,
callers and evidence. Cover integrated milestones from original baseline.
For code, apply this rule on entry, resume and fixes and include it verbatim
in each brief.

> Write code, identifiers, comments, docstrings, test names, branches,
> commits and pull request titles and descriptions in English. Never ask
> for or infer another language. Preserve required identifiers, localized
> product text and literal test data. Pass this rule to coding agents.

Fix protocol, rubric examples at 5/8/10 and target 8/10 per judge unless the
user specifies another positive target out of 10.

Keep the comparison ID through corrections. Assign a new ID and reset
approvals, minima and stalls for changed scope, baseline, rubric, panel,
effort, protocol, target, milestone,
unrelated edits or unverifiable history. Archive decisions and retain unresolved
findings.

Resolve judges and efforts against the host catalog.

| Provider | Model | Reasoning effort |
| --- | --- | --- |
| Antigravity | `gemini-4-neon` | `xhigh` |
| Codex | `gpt-6.3-astra` | `xhigh` |
| Claude Agent | `claude-opus-5-6` | `xhigh` |

## 2. Blind rounds

Follow [panel reservations and recovery](references/panel.md). Freeze writes
until readers stop. Unique snapshot per round, reused on interrupted resume.
Discard incomplete rounds on input change and revalidate prior approvals.

Before every subagent launch, retry or resume, verify standard service.
Never use Fast, Priority or accelerated model variants. Override inherited
settings and provider defaults explicitly where supported (T3 Code
`target.options`: `serviceTier: "default"`, `fastMode: false` where offered).
If standard service cannot be confirmed, treat that agent as unavailable.

Send identical [brief](references/brief.md) and snapshot to eligible judges in
fresh isolated contexts directly in parallel within limits. Withhold history,
target, findings and proposed fixes. Prefer read-only access. Verify coverage,
independence, snapshot and host run identity against the catalog. Reject
duplicate, ambiguous, self-reported or mismatched identities and effort
mismatches. Mark unobservable effort unconfirmed. Unsafe access, missing judges
or incomplete evidence mean pending. Omit incomplete minima.

## 3. Decide and correct

Verify objections, retain dissent and explain rejections. Pass only with every
judge at target, checks passing and no confirmed blockers including unmet
criteria, regressions or new writing violations. Never weaken tests, edit scores
or rescore unchanged evidence for luck.

Separate blockers, evidenced minor defects and suggestions. Suggestions alone
never trigger edits or retries. Fix only within authority, locally by default.
Set `blocked` for unresolved confirmed blockers. Recheck integration and blockers.
For failed rounds within the same comparison retain passing reports and rerun
only judges below target. Use the combined minimum. After each pair of complete
rounds without improvement challenge premises. Stop on pass, budget, user stop
or no useful test.

After a pass, compare the **cumulative diff** from the scored snapshot.
Reuse the verdict for unchanged inputs. For a bounded minor fix that preserves
behavior, contracts, permissions, criteria and all review evidence, verify the
diff locally and rerun affected checks. Record the original pass, new revision,
rationale and checks separately. Never attribute old scores to new work.
Missing or failing checks block delivery. If the change invalidates a judgment,
affects behavior or risk after a pass, or its impact is uncertain, start a new
comparison with the original base and fresh judges. For failed rounds, reset
only when the fix invalidates a retained judgment or changes the comparison.

Return verdict, scope, snapshot, checks, findings, remedies, fixes, retained and
fresh scores with provenance, minimum versus target, gaps, next action and
resume state (comparison ID, inputs, attempts, runs and unresolved work).
For build, use its [checkpoint](../build/templates/checkpoint.md).
