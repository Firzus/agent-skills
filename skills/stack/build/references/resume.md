# Preserve one project across sessions

Use a private directory outside Git at `~/.firzus/goal-loop/projects/<local-id>/`.
Match repository, worktree and goal or exact Linear workspace and project
IDs. Resolve ambiguity before writes. Generate IDs once, never from titles
or recency. Recover missing records from verified artifacts and Linear
history. Without home access use an authorized durable location or return
a portable checkpoint with persistence limits. Exclude secrets and keep
private state off shared trackers.

## Record transitions

Before edits, capture each milestone's own baseline from a commit plus
authorized private copies or patches covering local and untracked inputs.
Verify reconstruction. Hashes alone cannot restore contents.

Keep each active or paused milestone's checkout, changes, evidence and frozen
snapshots separate from other work, even before review. Use authorized isolated
workspaces or verified restorable copies. Serialize work if isolation is
uncertain. Freeze review inputs until readers stop and defer dependent work
until the milestone passes and its demonstration succeeds.

Keep [plan.md](../templates/plan.md) and [checkpoint.md](../templates/checkpoint.md)
with stable IDs for drafts, evidence and operations. Preserve approval and
decision history. Link large records. Use one writer with a unique run ID.
Re-read before replacement, preserve concurrent edits, replace atomically
where possible and verify. A checkpoint cannot enforce ownership.

Save before dispatch, external writes and yielding, and after material
decisions, results, failures, reviews or integrations. Keep unconfirmed
operations pending until read back. On pause settle workers or record
live owners and scopes. Include the checkpoint location in the handoff.

## Reconcile on entry

1. Confirm current scope and permissions independently of saved notes.
   Recover approvals, decisions, demonstrations, failed hypotheses, best
   verified result and remaining budget. Report missing prerequisites and
   block only dependent work.
2. Reconcile [Linear](linear.md), branch, base, revision, local changes,
   dependencies and actual delivery against snapshots. Preserve unknown
   edits. Verify isolation for each open milestone before edits. Recheck
   invalidated evidence, including downstream integration.
3. Match T3 task, thread and run IDs to outcomes, descendants and partial
   writes. Keep uncertain scopes and attempts reserved. Preserve legacy
   issue or batch findings without relaunching or counting them as approval.
   [Validate milestone comparisons](../../review/SKILL.md#1-fix-the-comparison)
   before [restoring panel inputs](../../review/references/panel.md).
4. Rehash every shipped software input with SHA-256, including external
   files. Missing, changed or unverifiable hashes require [fresh investigation](../SKILL.md#1-recover-and-research)
   with new caches and revalidation of dependent decisions and tests.
5. Present the [plan summary](framing.md#plan-agreement) when requested,
   pending or materially changed. Resume unchanged approved work without
   replaying confirmed writes.
