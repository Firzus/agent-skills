# Reserve and evaluate the panel

With Node.js 18 or later, pass one JSON object on standard input to
`node <skill-directory>/scripts/panel.mjs`. The [calculator](../scripts/panel.mjs)
reads stdin and prints JSON. It cannot launch agents, identify aliases or verify
the truth of evidence. Use the same rules manually if Node is unavailable.

```json
{
  "panel": ["a", "b", "c"],
  "fallback": "c",
  "unavailable": ["b"],
  "snapshot": "r3",
  "attempted": [],
  "reports": [],
  "history": [7, 7],
  "target": 8
}
```

Use canonical model IDs and the agreed panel. Give each new round a unique
`snapshot` bound to the frozen inputs. Keep it across batches and resumes.
Omit an unset fallback. List actual outages, exhausted quotas and temporary
limits in `unavailable`, including the fallback when affected. Reserve all
available primaries first, then fill the first vacancy with a distinct
available fallback. In this example launch a and c. The seat for b stays open.

Launch only models in `launch`. Before each dispatch save the returned
`fallbackFor` (the primary replaced, if any) and record the model once in
`attempted`. Keep active, completed and uncertain attempts there. On resume,
reconcile with host run IDs. Remove a recorded attempt only if the host
confirms it never started. Never dispatch again while its status is unknown.

Supply the saved `fallbackFor` on subsequent calls. If the primary recovers
before either candidate was launched, remove it from `unavailable`. The
calculator releases that reservation and can assign the fallback elsewhere.
Once launched, a replacement stays with its seat. Save the new result,
clearing the old reservation when `fallbackFor` is absent.

Only replace a started judge after its run has stopped for an availability
failure. Keep that judge in both `attempted` and `unavailable` for the
rest of this round, even if service returns before a fallback is reserved.
For other interruptions, recover the original result or close the incomplete
round. Resolve the cause and start a fresh round with empty attempts,
reservations and reports if a retry is necessary.

Keep complete, verified reports even if a judge later goes offline. Match
each report to a run in this round and its model in `attempted`. Supply
`{"model":"a","snapshot":"r3","score":9}` in `reports`. At the top level
set `checksPassed` and `blocked` to booleans for required checks and unresolved
confirmed blockers in scope. Omit unknown values. Keep other fields such as
run IDs in the checkpoint. The calculator rejects unrecognized keys.
Reconcile any nonzero exit before proceeding.

Use `history` for prior complete minima only, in order, excluding this round.
On completion save its minimum once. Ignore incomplete rounds for stagnation.
The minimum across all seats must reach the target. Missing seats, reports or
check decisions stay pending. On a non-pass escalate at each second consecutive
non-improvement since the last best minimum. Apply the [decision rules](../SKILL.md#3-decide-and-correct),
including findings-only and budget limits, regardless of the computed action.

Run the offline checks with `node --test <skill-directory>/scripts/panel.test.mjs`.
