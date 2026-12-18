# Coordinate by result

## Select and split

Use one verified dependency graph. Each edge names the prerequisite result
and the revision on which it is available. Model human judgments, reviews
and permissions as explicit conditions. Check for cycles, missing prerequisites,
unverified cancellations and conflicting ownership. A closed issue without
its required artifact cannot unblock dependent work. Resolve duplicates
against the original. Prefer work that unlocks other outcomes, then team
priority and stable issue ID.

Keep changes that must evolve together in one mission. Parallelize ready
results only with disjoint write scopes and compatible resource needs.
Serialize overlapping files, resources and unsettled contracts. Allocate
each mission a share of the remaining budget within host and user limits.
Reuse a child while its context helps unless a fresh judgment is required.

## Service tier

Use the standard service tier for every launch, including judges and retries,
unless the user explicitly requests Fast, Priority or equivalent acceleration
for that work. Speed preferences, model or effort choices and
host or skill defaults do not authorize acceleration. If the host forces
unrequested acceleration, report the constraint and pause only affected work.
Pass this entire rule and the authorized scope to every worker allowed
to delegate, including on resume.

## Dispatch T3 Code children

Use T3 Code child delegation (`delegate_task`) only where permitted. Never
create top-level threads or bypass a host restriction. If delegation is
unavailable, leave the affected mission pending and report the constraint.

Record the original base and pre-existing local changes. Preserve prepared
branches. A shared checkout includes local edits. A new T3 Code worktree
starts from the parent commit. Confirm that every prerequisite is present
in the assigned checkout. Send a self-contained [mission](../templates/mission.md)
with the necessary inputs and no secrets. Children receive no parent history.
Use the specialist briefs for research and independent review.

Only workers with explicit authority and host support may delegate.
Give each child a narrower result, disjoint ownership, a completion test,
a share of the budget and its delegation limits.
The worker reconciles its children's evidence. If it cannot delegate, it
returns the proposed split to the main thread. Researchers and judges
never delegate.

## Track the assignment

Save the returned `taskId`, child thread and run IDs when known. Follow
the host's `next` instruction. If directed to yield, save the
[checkpoint](resume.md#record-transitions) and end the turn. Otherwise
continue independent work while children run. Never poll `task_status`
before the completion notification. A wait timeout leaves the child running.
Handle pending questions and approvals only within existing authority.

On return or resume, match the result to the recorded task and actual run.
An ended turn with live descendants is still pending. At
`workState: result_available`, inspect the outcome and partial effects.
Before reassigning or retrying, confirm that the previous owner and its
descendants have stopped. Reconcile local changes, budget and ownership.

## Execute and integrate

- For an unexplained failure have the child follow [debug](../../debug/SKILL.md)
  through **Ready to fix**. Route missing facts only the user knows through
  the main thread. Reproduce the failing case before correcting it.
  For new behavior watch the test fail for the intended reason first. Without
  a test boundary record why and exercise the real scenario or measurement.
- Require the child to run applicable checks and exercise affected interactions.
  Use fixtures or copies for writes. Keep servers local and avoid live
  external effects unless authorized. Obtain exact scope, observed results
  and limitations.
- The main thread checks the source, diff, tests and proof behind each return.
  Settle disagreements with a discriminating check. Integrate verified work
  in dependency order without rewriting it. Delegate any necessary edit,
  including conflict resolution. Run required project checks on the combined
  result, retest shared boundaries and invalidate affected downstream evidence.
  Use a fresh independent verification mission for disputed or consequential
  observations. An author cannot verify their own result independently.
- Return corrections and current evidence to the review that requested them.
  For project issues record the [result](../templates/result.md) and follow
  the [review policy](../SKILL.md#adaptive-review). Keep low-risk changes
  awaiting their batch review discoverable. A batch or milestone failure
  reopens the responsible work, even if its own checks passed.
