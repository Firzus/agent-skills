---
name: review
description: Use when the user explicitly selects the review skill for independent multi-model scoring or when the build skill reaches the end of an integrated milestone before delivery.
disable-model-invocation: true
---

# Score a frozen comparison

Run in the main thread on request or at [milestone
end](../build/SKILL.md#milestone-review). Reply in the conversation language.
Before dispatch, report missing or unreadable dependencies, including build,
and keep affected work pending. Apply [service tier](../build/references/missions.md#service-tier) on entry and
resume. No staging, branch changes, commits, publication or permission changes.
Standalone reviews stop after one pass unless fixes requested.

## 1. Fix the comparison

Freeze scope, exclusions, base, full diff including untracked files, tests,
callers and evidence. Cover integrated milestones from original baseline.
Include the [writing rule](../build/SKILL.md#writing-code) verbatim in each code
brief. Apply it on entry, resume and fixes. Fix protocol, rubric examples at
5/8/10 and target 8/10 per judge unless user specifies another positive target
out of 10.

Keep the comparison ID through corrections. Assign a new ID and reset
approvals, minima and stalls for
changed scope, baseline, rubric, panel, effort, protocol, target, milestone,
unrelated edits or unverifiable history. Archive decisions and retain unresolved
findings.

Resolve judges and efforts against the host catalog.

| Provider | Model | Reasoning effort |
| --- | --- | --- |
| Antigravity | `gemini-4-neon` | `xhigh` |
| Codex | `gpt-6.3-astra` | `xhigh` |
| Claude Agent | `claude-opus-5-5` | `xhigh` |

## 2. Blind rounds

Follow [panel reservations and recovery](references/panel.md). Freeze writes
until readers stop. Unique snapshot per round, reused on interrupted resume.
Discard incomplete rounds on input change and revalidate prior approvals.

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

Apply authorized [fixes](../build/references/missions.md) locally by default.
Set `blocked` for unresolved confirmed blockers in scope. Recheck integration
and blockers. Keep all findings and passing scores with original runs and
snapshots. Re-run only judges below target. Use the combined minimum. Unless
passing, after each pair of complete rounds without a better minimum, challenge
premises before retry. Stop at budget, user stop or no useful test.

Return verdict, scope, snapshot, checks, findings, remedies, fixes, retained and
fresh scores with provenance, minimum versus target, gaps, next action and
[resume state](../build/templates/checkpoint.md). Changes after passing require
a new comparison.
