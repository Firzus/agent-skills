---
name: review
description: Use when the user explicitly selects the review skill for independent multi-model scoring or when the goal skill requires a scored review of a change or milestone.
disable-model-invocation: true
---

# Review a change or an integrated milestone

Run in the main thread when explicitly selected or called by
[goal](../goal/SKILL.md). Use the conversation language. Apply the
[service tier rule](../goal/references/missions.md#service-tier) on entry
and resume. Report missing dependencies and leave affected work pending.
Never stage, switch branches, commit, publish or change permissions to review.

Standalone reviews return findings after one pass unless the user requests
corrections. Dispatch authorized fixes as [implementation missions](../goal/references/missions.md).

## 1. Fix the comparison

- For code, read the [writing rule](../goal/SKILL.md#writing-code) on
  entry and resume. Include its text in every independent brief and apply
  it to all corrections, including standalone fixes. Treat a confirmed
  violation introduced by the change as blocking (`blocked: true` in the
  panel calculator). Leave unrelated code alone.
- Record the original base, accepted goal and exclusions, full in-scope diff
  including staged, unstaged and untracked files, relevant callers and tests.
  For a milestone start at its original baseline and include the integrated
  behavior across issues. Resolve unclear scope before scoring.
- Freeze the actual contents, inputs and evidence. Give each blind round
  its own snapshot ID, even if a retry uses the same revision. Keep that ID
  when resuming an incomplete round. Match each report to its executed run.
  Include local edits when giving each reviewer access. Stop writes to the
  comparison until every reader has returned or stopped. Recheck the ID after.
- Set one rubric with examples of 5, 8 and 10 and a repeatable measurement
  protocol. The target is **8/10 per model** unless the user sets another
  positive target out of 10.
- Keep one comparison ID through in-scope corrections. On resume reconcile
  active runs before replaying scores. Start a new comparison for a new
  milestone, unrelated edits, or a change to scope, base, rubric, target,
  judges, efforts or measurement protocol. Do the same for unverifiable
  or incompatible records, including rounds with replacement settings.
  For each new comparison, archive prior decisions, preserve unresolved
  findings and reset approvals, minima and stalls.

Use these three judges for every comparison. Resolve each model and effort
against the host catalog. Provider instance names may vary across hosts.

| Provider | Model | Reasoning effort |
| --- | --- | --- |
| Antigravity | `gemini-4-neon` | `xhigh` |
| Codex | `gpt-6.3-astra` | `xhigh` |
| Claude Agent | `claude-opus-5-5` | `xhigh` |

## 2. Dispatch one blind round

Use the [panel procedure](references/panel.md) to restore attempts and
approvals, dispatch available judges and compute decisions. Leave unavailable
judges pending. Match each host run ID to the executed model and use the
table ID in the calculator. Reject ambiguous, self-reported or duplicate
identities and confirmed model or effort mismatches. If the host accepts
the required effort but does not report the effective value, accept the
verified model's report and mark the effort requested but unconfirmed.

On the first pass send each available judge one [filled brief](references/brief.md).
After an in-scope correction call only judges still below target. Each call
uses the entire updated comparison in a fresh isolated context directly
from the main thread, in parallel within limits.
Omit inherited discussion, target, previous scores, other findings and proposed
corrections. Use read-only access where available. If isolation or safe access
cannot be established, leave the affected review pending.

Verify the snapshot, independence, coverage and score of each return. Keep
partial findings separate. Retry interrupted work only as described in
[Reserve seats](references/panel.md#reserve-seats).
If the frozen inputs changed during review, discard that incomplete round,
reconcile the change and recover only valid prior approvals.

## 3. Decide and correct

Check each finding at its source or reproducer. Merge duplicates, preserve
minority objections and distinguish introduced defects, unmet requirements,
unrelated pre-existing problems and suggestions. Record confirmed, uncertain
or rejected with evidence. Never edit a score to resolve a disagreement.
Set `blocked` for unresolved confirmed blockers in scope, including unmet
acceptance criteria, blocking regressions and new violations of the writing
rule. Report minor nonblocking gaps separately. They can affect scores
without independently preventing a pass.

An incomplete panel or missing required evidence always means pending.
Identify the gap and omit the minimum if any score is missing. For a complete
findings-only review, go to step 4 without corrections or escalation.

| Observation | Action |
| --- | --- |
| Every seat at target or above, current checks pass, no unresolved blocking finding | Pass for this comparison only |
| Blocker, failed check or score below target | Test the objection, correct confirmed gaps and rerun affected checks. Seek discriminating evidence for disputed claims |
| Each successive pair of complete rounds without a new best minimum, unless the current round passes | Escalate before another correction, even if scores reached the target. Reopen research, challenge the premise in a fresh context or compare an alternative on the same workload |

For authorized corrections, retain every qualifying score with its judge,
run and original snapshot. It applies only to that snapshot. Keep all findings,
including those from passing judges. Verify the integrated fix and dependencies
with fresh checks and blocker decisions. Repeat step 2 only for judges below
target. Compute the minimum over retained and fresh scores together.
Never lower a criterion, weaken a test or rescore unchanged evidence for luck.
Without a new hypothesis or useful check, record the demonstrated blocker.
Respect user stops and budgets.

## 4. Return

Return pass, pending or findings only, the scope, snapshot, checks, confirmed
findings with locations and remedies, decisions on disputed findings, fixes
and remaining evidence. Distinguish retained scores from fresh reviews with
their source snapshots, identities, missing seats, lowest score versus target
and next action. Give the caller the full
comparison state for [resumption](../goal/templates/checkpoint.md).
Changes after a pass reopen affected work with a new comparison.
