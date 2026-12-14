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

## Dispatch T3 Code children

Check the host's delegation rules and discover the available child providers
and options (`orchestrator_capabilities`). Follow
[global selection](../../setup-models/references/routing.md) on every launch,
retry and resumption. Use the standard tier unless the user explicitly
requests acceleration. Use the designated fallback only for a mission whose
selected model is unavailable and where substitution is permitted.

Use T3 Code child delegation (`delegate_task`) only where permitted. Never
create top-level threads or bypass a host restriction. If delegation is
unavailable, leave the affected mission pending and report the constraint.

Record the original base and pre-existing local changes. Preserve prepared
branches. A shared checkout includes local edits. A new T3 Code worktree
starts from the parent commit. Confirm that every prerequisite is present
in the assigned checkout. Send a self-contained [mission](../templates/mission.md)
with the necessary inputs and no secrets. Children receive no parent history.
Use the specialist briefs for research and independent review.

A worker may subdivide a mission only with explicit delegation authority
from its parent and host support. Pass down a narrower objective, disjoint
ownership, a finite completion test, a share of its own budget and an
explicit further-delegation allowance. Whenever a worker can delegate,
include the resolved models, efforts, fallback and the full
[service tier rule](../../setup-models/references/routing.md#service-tier)
in its mission. Refresh these on resume and pass them down at every level.
Require one direct owner to reconcile child evidence and return it up the
chain. If nested delegation is unavailable, the worker returns the proposed
split and the main thread dispatches the independent parts. Research and
review briefs that forbid delegation always remain leaves.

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
