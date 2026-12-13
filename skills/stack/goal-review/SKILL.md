---
name: goal-review
description: Use for an explicit /goal-review request or the scored change and milestone reviews in /goal-loop. Keep ordinary read-only code review and single-quality score requests in their own workflows.
disable-model-invocation: true
---

# Review a change or an integrated milestone

The main thread runs this procedure itself. Every judge evaluates the whole
same result. A high average can hide a regression found by one model.
Run only for the explicit request or the [goal loop](../goal-loop/SKILL.md).
For a standalone review return findings only unless corrections are requested.
For an approved build, fix within its scope. Never stage, switch, commit,
publish or change permissions to review.
Use the conversation language for replies and reports. If a required sibling
skill or reference is missing, name it and keep the affected review pending.

## 1. Fix the comparison

- For code, read the [writing rule](../goal-loop/SKILL.md#writing-code) on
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
  positive target out of 10. Resolve [global routing](../setup-models/references/routing.md).
  Pin the primary panel, efforts, fallback and evaluation rules across rounds.
  Never rotate a judge because of its score.
- On resume restore the comparison and history. Reconcile changed settings
  before dispatch. A newly agreed rubric or primary panel starts a separately
  identified comparison. Carry unresolved defects and escalation history forward.

## 2. Dispatch one blind round

Have the main thread reserve distinct canonical models **before** dispatch.
Use the [panel calculator](references/panel.md) for reservation and decisions.
A fallback already on the panel never receives a second assignment. Preserve
vacancies as pending, even with two other high scores. Check the actual model
of each completed run. Reject self-reported identities, unexpected substitutions
and duplicate models. Never count the same model twice or silently shrink the panel.

Send each available model one [filled brief](references/brief.md) in a fresh
isolated context directly from the main thread, in parallel within limits.
Omit inherited discussion, target, previous scores, other findings and proposed
corrections. Use read-only access where available. If isolation or safe access
cannot be established, leave the affected review pending.

Verify the snapshot, independence, coverage and score of each return. Keep
partial findings separate. Resume missing work on the same frozen comparison
without relaunching participants. Reconcile interrupted runs before dispatch.
Only availability failures qualify for the fallback. If retrying a participant
is necessary, close the incomplete round and start a fresh blind round after
resolving the failure. Never combine scores from different rounds. An altered
snapshot invalidates the round.

## 3. Decide and correct

Check each finding at its source or reproducer. Merge duplicates, preserve
minority objections and distinguish introduced defects, unmet requirements,
unrelated pre-existing problems and suggestions. Record confirmed, uncertain
or rejected with evidence. Never edit a score to resolve a disagreement.
Set `blocked` for unresolved confirmed blockers in scope, including unmet
acceptance criteria, blocking regressions and new violations of the writing
rule. Report minor nonblocking gaps separately. They can affect scores
without independently preventing a pass.

| Observation | Action |
| --- | --- |
| Incomplete panel or missing required evidence | Pending. Identify the gap. No minimum from a reduced panel |
| All judges at target or above, required checks pass, no unresolved blocking finding | Pass for this comparison only |
| Blocker, failed check or score below target | Test the objection, correct confirmed gaps and rerun affected checks. Seek discriminating evidence for disputed claims |
| Two consecutive complete rounds fail to raise the best minimum and the current round does not pass | Escalate before another correction, even if scores reached the target. Reopen research, challenge the premise with an independent model or compare an alternative on the same workload |

Use the first complete minimum as baseline. Preserve the best minimum on
escalation and repeat escalation after each further pair without improvement.
For an authorized correction capture the failing case first, change only
what the evidence supports, then repeat the full panel on the new snapshot.
Never lower a criterion, weaken a test or rescore unchanged evidence for luck.
Without a new hypothesis or useful check, record the demonstrated blocker.
Respect user stops and budgets. Findings-only requests stop after one pass
without corrections, escalation or new rounds.

## 4. Return

Return pass, pending or findings only, the scope, snapshot, checks, confirmed
findings with locations and remedies, decisions on disputed findings, fixes
and remaining evidence. Include model identities, missing seats, scores by
round, lowest score versus target and next action. Give the caller the full
comparison state for [resumption](../goal-loop/templates/checkpoint.md).
A change to reviewed behavior or evidence reopens the affected comparison.
