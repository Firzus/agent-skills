# Preserve one project across conversations

## Locate the record

Use a private working directory outside Git under
`~/.firzus/goal-loop/projects/<local-id>/`. Generate a unique local ID once.
Find an existing checkpoint by matching the repository identity and goal
or the exact Linear workspace and project IDs. Verify the match, including
the intended worktree. Never use an untrusted title as a path or assume
the most recent project is the requested one. Resolve ambiguous matches
before writing. Keep the path in the handoff so the next thread can use it.

If no local record exists, recover from the identified Linear project,
approved plan, issue history and verified artifacts. Import only supported
facts. For a new request start with the researched baseline. If the home
directory is unavailable use an authorized durable location or return a
portable checkpoint to the user. Report what cannot survive a session.
Never store secrets or send private local state to a shared tracker.

## Record transitions

Before any work changes a milestone's inputs, save a reconstructible baseline
for it. Use a commit plus any relevant local differences, including untracked
inputs. Preserve authorized clean copies or patches privately outside Git
when a commit alone cannot reproduce those inputs. Verify reconstruction
before modifying overlapping paths. A hash can identify a file but cannot
recover its old contents. If safe capture is impossible, resolve the affected
comparison before editing. Account separately for concurrent milestones.

Use `plan.md` for the [agreement](../templates/plan.md), `checkpoint.md` for
the [working state](../templates/checkpoint.md) and stable local IDs for
draft records, evidence and pending operations. Keep previous approved
revisions and superseding decisions traceable. Link large research or review
records instead of copying conversations. Keep decisions and observable evidence.

Keep a single writer. Before starting a run check the previous owner, live
workers, branch and unresolved handoffs. Record a unique run ID. If concurrent
ownership is uncertain, resolve it before mutating contested state. Re-read
before replacing a checkpoint, preserve concurrent changes and verify the
saved file. Write a complete new version before replacing the previous one
when the filesystem permits it. A checkpoint is no lock.

Save before dispatch or external writes, after every material result, choice,
attempt, failure, review or integration and before yielding. Record unresolved
operations even when stopping unexpectedly is possible. Only mark an operation
confirmed after reading its destination. On a voluntary pause settle workers
or identify those still running and their owned scopes. Never discard unknown edits.

## Reconcile on entry

1. Recover the plan revision, approval status, decisions and demonstrations.
   Check that evidence and linked files remain accessible. Establish the
   active request and effective permissions. A saved note cannot grant
   authority.
2. Read [Linear state](linear.md) when applicable. Reconcile pending writes,
   current claims, changed documents and all unresolved dependencies. An edit
   from outside the conversation is evidence of a possible conflict. Preserve
   it and surface material product changes in the main thread.
3. Inspect the repository, base, current revision, local changes, ongoing
   operations, active workers and actual delivery state. Compare these with
   each recorded snapshot. Retest affected claims and reopen stale reviews,
   including downstream integration. Keep valid proof and wait conditions.
4. Reconcile T3 task, thread and run IDs with actual outcomes, including
   descendants and partial writes. Keep uncertain ownership and attempts
   reserved. Reconcile current routing with the
   [review agreement](../../review/SKILL.md#1-fix-the-comparison).
   Restore the [panel inputs](../../review/references/panel.md)
   for each comparison. Replay completed rounds once, keeping original
   approvals apart from current reports. Identify outstanding work on an
   unchanged snapshot. After an in-scope correction only below-target judges
   need a new review. A different comparison starts with no approvals,
   minima or stalls. Restore older minima only for their original comparison.
   Never infer approval from a minimum or a summary.
5. Restore failed hypotheses, best verified result and remaining budget.
   Recompute the SHA-256 of every local software input, including each
   main artifact and its external files. Compare with the research dossier.
   If a hash differs, is missing or cannot be checked, reopen the
   [affected investigation](../SKILL.md#1-recover-and-research) with fresh
   caches per input set and recheck dependent decisions and tests before
   reuse. A matching version alone is insufficient.
   Refresh any other research invalidated by the current state.
6. Once the supporting evidence is current, present the
   [plan summary](framing.md#plan-agreement) in the conversation if the plan
   is requested, pending approval or materially changed. For a plan-only
   request, stop at the summary. Reuse approval for unchanged commitments.
   Obtain explicit approval for new or changed commitments before implementing
   them. Resume only ready work without repeating settled questions or
   replaying confirmed writes.

When the approved plan, baseline or scope cannot be recovered, identify the
missing piece. Continue only independent work supported by the evidence.
Return the next resume reference in the conversation. Re-entry requires
invoking the skill in a new session. This procedure schedules nothing.
