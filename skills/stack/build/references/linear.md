# Maintain the Linear project

The main thread alone assembles and synchronizes records. Keep product
discussion in the main conversation. Never request, draft or publish a
Linear Project Update or use comments as substitute broadcasts. Do not
change subscriptions, team settings or workspace templates.

## Writing for Linear

Include this rule in every mission contributing tracker text, including
on resume. Verify the assembled content before sending.

> Write all Linear content in English, including drafts, diagrams, template
> headings and handoffs. Preserve decision meaning, thresholds, approval
> status, proper names, identifiers, native values and evidence literals.
> Pass this rule to every contributor.

Translate unsent drafts offline. For uncertain writes, preserve the original
payload and key. Translate for retry only once the effect is proven absent.

## Read and reconcile

Resolve workspace, team, permissions, workflow and native IDs. Reuse matching
records. Read all pages, including archived duplicate candidates. Fetch
relations, milestone membership, discussions and replies explicitly.
Verify claims against live runs and artifacts before taking ownership.

Check authority per operation, team and audience. Without it or access,
keep keyed local drafts in the [checkpoint](resume.md). Never claim shared
work or report remote changes offline.

## Project labels

On project creation and reconciliation, including resume, resolve **project**
labels from the destination team's catalog, including inherited and workspace
labels. Read all pages. Match the user-selected ID or a unique active label
by product, repository and group. Use the existing Product group when present.
Never infer identity from a similar title, apply a group, or substitute issue
labels. If missing, ambiguous or conflicting, report the gap and leave the
label pending. Create a shared label only with authority to do so.

Include the resolved ID on creation. On existing projects, re-read labels
immediately before writing. Preserve unrelated IDs and never silently replace
a single-select sibling. If the ID is present, skip the write. Otherwise
[apply one change](#apply-one-change) with the union of IDs. Verify the
project, team and complete label set by ID after writing. Reconcile unexpected
differences before retrying. Keep only the intended change offline.

## Materialize the approved plan

Inspect templates before use. Prevent untranslated publication and re-read
generated children before adding missing records. Leave incomplete required
forms pending. Use native fields and omit placeholders, private paths, raw
logs and secrets.

Use only records the approved work needs. A standalone issue needs no new
project or milestone. Create in dependency order:

- [Project](../templates/project.md) with [project labels](#project-labels), then [milestones](../templates/milestone.md)
  with verified membership and agreed dates only.
- [Plan](../templates/plan.md), [architecture](../templates/architecture.md)
  and [decisions](../templates/decision.md). Update in place, linking superseded
  decisions. Explain diagrams in text, source each arrow or mark it proposed.
  Verify saved Mermaid and claim rendering only when observed.
- [Issues](../templates/issue.md) with one verifiable result each and
  [history](../templates/result.md) keyed by run and operation. Check native
  parentage and cycles. Only required results block work. Record release
  conditions. Resolve human checkpoints in chat and update decisions and
  dependent issues. Never assign interview tickets to the user.

## Apply one change

1. Re-read the destination and reconcile concurrent edits. Capture the
   intended change, workspace, parent, stable operation key and known ID in
   the private checkpoint. Use the same key across retries and sessions.
   Record the intent as uncertain before sending it.
2. Patch only intended fields. Preserve others' work and unrelated labels.
   After any response, including timeout, inspect the destination for the
   exact effect. Match by ID, scoped key or unique intended content and links.
   Treat a partial response as incomplete. Record the observed IDs and state.
3. If already applied, confirm locally without repeating. For a proven missing
   effect, reconcile the base and authority before retrying only the missing
   part. If matching records conflict, delivery is still possible or reads
   are incomplete, keep it uncertain. Never resolve ambiguity by duplicating,
   deleting or overwriting records.

## Track execution

Map these states to each team's existing workflow IDs. Once authorized,
[apply and verify](#apply-one-change) each transition as it happens without
asking again. If access, authority or a clear mapping is missing, record the
intended state locally and report the gap. On resume or reconnect, reconcile
live state and evidence before syncing only the current transition.

| State | When to set it |
| --- | --- |
| Todo | Create a new issue awaiting work. Never reset existing work on resume. |
| In Progress | Work actually starts in the main thread or a delegated assignment. |
| In Review | Integration, acceptance and regression checks pass. Await applicable review and delivery gates. |
| Done | Acceptance and agreed delivery are verified. For milestone work require a valid review pass and successful demonstration. Honor explicit standalone review requests too. |

Move only defective issues back to In Progress. Return them to In Review
after fixes pass checks. Keep unaffected issues in In Review until all Done
criteria are met. Pausing or releasing ownership alone never changes state.
Reopen invalidated results within authority.

Claim ready work by run ID and recheck ownership before starting. Record
unmet dependencies and release only after all writers stop. A negative
research result can satisfy an issue. Preserve criteria and reasons when
splitting or replacing issues. Track merges and deployments separately.

## Check a transition

For started work, optionally cross-check the evidence with Node.js 18+.
Pass one JSON object on stdin to `node <build-directory>/scripts/state.mjs`.
Use the current integrated revision including local changes. Supply only
verified successes. Omit missing evidence. For an existing active issue pass
its mapped `currentState` (In Progress or In Review). Set `needsCorrection`
to true only for a confirmed defect affecting that issue. Stale checks alone
preserve the active state and block Done until revalidated. Without a known
state, a complete set of checks from one prior revision suggests In Review.
Never use this estimate to reset a live issue.

```json
{"revision":"r2","milestone":true,"reviewRequested":false,
 "integrated":"r2","accepted":"r2","regressions":"r2",
 "reviewed":"r1","preserves":"r1","localCheck":"r2",
 "demonstrated":"r2","delivered":"r2"}
```

Here `reviewed` identifies the passing snapshot. Supply `preserves` and
`localCheck` only after confirming a [minor correction](../../review/SKILL.md#3-decide-and-correct)
preserves that pass. For unchanged work use the current passing snapshot
alone. The helper checks revision consistency only. It cannot grant authority,
verify claims or write to Linear. Resolve discrepancies before syncing.
Missing evidence on resume calls for reconciliation, never an automatic reset.

## Close the project

For each agreed milestone require [review and demonstration](../SKILL.md#milestone-review)
before closure or delivery. Update evidence and next demonstration in place.
Reconcile outstanding issues. Milestone progress can lag behind issue state.
Re-read before closure. If inconsistent, keep synchronization pending without
replaying confirmed writes. Only after demonstrated success and agreed
delivery set and verify the authorized final state. Preserve restart
conditions on pause or cancellation. Report pending synchronization.
