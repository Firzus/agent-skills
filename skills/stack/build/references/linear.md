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

## Materialize the approved plan

Inspect templates before use. Prevent untranslated publication and re-read
generated children before adding missing records. Leave incomplete required
forms pending. Use native fields and omit placeholders, private paths, raw
logs and secrets.

Create in dependency order using the team's conventions:

- [Project](../templates/project.md), then [milestones](../templates/milestone.md)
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
| In Review | The result is integrated and its acceptance and regression checks pass. Await the milestone review without launching an issue review. |
| Done | The milestone review and demonstration both pass and the issue meets its acceptance and agreed delivery criteria. |

If integration, review or demonstration reveals defects, move only issues needing
correction back to In Progress. Return them to In Review after fixes pass
checks. Keep unaffected issues in In Review until all Done criteria are met.
Pausing or releasing ownership alone never changes issue state. Reopen invalidated results within authority.

Claim ready work by run ID and recheck ownership before starting. Record
unmet dependencies and release only after all writers stop. A negative
research result can satisfy an issue. Preserve criteria and reasons when
splitting or replacing issues. Track merges and deployments separately.

## Close the project

Update milestone evidence and next demonstration in place. Require the
[milestone review and demonstration](../SKILL.md#milestone-review) before closure or delivery.
Account for outstanding issues. Only after demonstrated success and agreed
delivery set and verify the authorized final state. Preserve restart
conditions on pause or cancellation. Report pending synchronization.
