---
name: review
description: Use when the user explicitly selects the review skill for independent multi-model scoring or when the goal skill requires a scored review of a change or milestone.
disable-model-invocation: true
---

# Review a change or an integrated milestone

The main thread runs the review. Each judge independently assesses the full
comparison until it meets the target. A high average can hide a regression
found by one model.
Run only when explicitly selected or called by the [goal skill](../goal/SKILL.md).
For a standalone review return findings only unless corrections are requested.
For authorized fixes, dispatch [implementation missions](../goal/references/missions.md)
within scope. Never stage, switch, commit,
publish or change permissions to review.
Use the conversation language for replies and reports. If a required sibling
skill or reference is missing, name it and keep the affected review pending.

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
  positive target out of 10. Resolve [global routing](../setup-models/references/routing.md).
  Pin the primary panel, efforts, fallback and evaluation rules across rounds.
  Never rotate a judge because of its score.
- Give the comparison a stable ID. Keep it through corrections to the agreed
  result. Reconcile current settings with the pinned choices before resuming.
  A change in scope, base, rubric, target, panel, effort, configured fallback
  or measurement protocol needs a new comparison and full first pass. So do
  a new milestone, unrelated edits to the result or lost provenance. Keep
  unresolved defects and archive past decisions. Start each new comparison
  with no approvals, prior minima or stalls. Its first complete round sets
  its own baseline.

## 2. Dispatch one blind round

On entry and resume reconcile the comparison, frozen inputs, run IDs and
history before dispatch. Reserve distinct canonical models for all seats,
including retained approvals, **before** assigning work.
Use the [panel calculator](references/panel.md) for reservation and decisions.
A fallback already on the panel never receives a second assignment. Preserve
vacancies as pending, even with two other high scores. Check the actual model
of each completed run. Reject self-reported identities, unexpected substitutions
and duplicate models. Never count the same model twice or silently shrink the panel.

On the first pass send each available judge one [filled brief](references/brief.md).
After an in-scope correction call only judges still below target. Each call
uses the entire updated comparison in a fresh isolated context directly
from the main thread, in parallel within limits.
Omit inherited discussion, target, previous scores, other findings and proposed
corrections. Use read-only access where available. If isolation or safe access
cannot be established, leave the affected review pending.

Verify the snapshot, independence, coverage and score of each return. Keep
partial findings separate. Resume missing work on the same frozen comparison
without relaunching participants. Reconcile interrupted runs before dispatch.
Only availability failures qualify for the fallback. For another interruption
recover the result or confirm the run stopped without a usable report before
retrying that seat. Preserve other verified reports on the same snapshot.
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

| Observation | Action |
| --- | --- |
| Incomplete panel or missing required evidence | Pending. Identify the gap. No minimum from a reduced panel |
| Every seat at target or above, current checks pass, no unresolved blocking finding | Pass for this comparison only |
| Blocker, failed check or score below target | Test the objection, correct confirmed gaps and rerun affected checks. Seek discriminating evidence for disputed claims |
| Two consecutive complete rounds fail to raise the best minimum and the current round does not pass | Escalate before another correction, even if scores reached the target. Reopen research, challenge the premise with an independent model or compare an alternative on the same workload |

Use the first complete minimum as baseline. Preserve the best minimum on
escalation and repeat escalation after each further pair without improvement.
For each complete non-pass, keep every verified score at or above target
with its seat, executed model, run and original snapshot. A retained approval
does not attest to a later revision. Preserve all findings, even from a
passing judge. Have the implementer reproduce and correct confirmed gaps.
Reset check and blocker decisions for the new snapshot. Verify the integrated
correction and affected dependencies. If all scores already qualify, resolve
those gates without launching judges. Otherwise repeat step 2 for the
remaining judges. Compute the minimum over retained and fresh scores together.
Never lower a criterion, weaken a test or rescore unchanged evidence for luck.
Without a new hypothesis or useful check, record the demonstrated blocker.
Respect user stops and budgets. Findings-only requests stop after one pass
without corrections, escalation or new rounds.

## 4. Return

Return pass, pending or findings only, the scope, snapshot, checks, confirmed
findings with locations and remedies, decisions on disputed findings, fixes
and remaining evidence. Distinguish retained scores from fresh reviews with
their source snapshots, identities, missing seats, lowest score versus target
and next action. Give the caller the full
comparison state for [resumption](../goal/templates/checkpoint.md).
Changes after a pass reopen affected work with a new comparison.
