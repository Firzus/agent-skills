# Reserve and evaluate the panel

With Node.js 18 or later, pass one JSON object on standard input to
`node <skill-directory>/scripts/panel.mjs`. The [calculator](../scripts/panel.mjs)
reads stdin and prints JSON. It cannot launch agents, identify aliases or verify
the truth of evidence. Use the same rules manually if Node is unavailable.

```json
{
  "comparison": "batch-1",
  "panel": ["opus", "gemini", "gpt"],
  "snapshot": "r2",
  "target": 8,
  "prior": [{
    "comparison": "batch-1",
    "panel": ["opus", "gemini", "gpt"],
    "snapshot": "r1",
    "attempted": ["opus", "gemini", "gpt"],
    "reports": [
      {"model": "opus", "snapshot": "r1", "score": 7},
      {"model": "gemini", "snapshot": "r1", "score": 9},
      {"model": "gpt", "snapshot": "r1", "score": 9.5}
    ],
    "checksPassed": true,
    "blocked": false
  }]
}
```

The model names above are illustrative. Use verified canonical IDs.
Here `launch` contains only opus. The two reports in `retained` still refer
to r1. Add opus to `attempted`, then supply its verified report in `reports`
for r2. A score of 8 passes with `checksPassed: true` and `blocked: false`.

## Reserve seats

Start with a stable `comparison` ID, the full agreed panel and no `prior`,
`history` or `historyComparison`. Start fresh for each new milestone.
Give each new round a unique `snapshot` bound to the frozen inputs. Keep
both IDs across batches and resumes.
Omit an unset fallback. List actual outages, exhausted quotas and temporary
limits in `unavailable`, including the fallback when affected. Reserve all
available primaries first, then fill the first vacancy with a distinct
available fallback. A judge with an approval still occupies its seat, even
offline. A fallback on the panel cannot also fill a vacancy.

Launch only models in `launch`. Before each dispatch save the returned
`fallbackFor` (the primary replaced, if any) and record the model once in
`attempted`. Keep active, completed and uncertain attempts there. On resume,
reconcile with host run IDs. Remove a reservation if the host confirms
the run never started. Never dispatch again while its status is unknown.

Supply the saved `fallbackFor` on subsequent calls. If the primary recovers
before either candidate was launched, remove it from `unavailable`. The
calculator releases that reservation and can assign the fallback elsewhere.
Keep an active or uncertain replacement reserved. Its verified score pins
that assignment across corrections, even below target. Save the new result,
clearing the old reservation when `fallbackFor` is absent.

Only replace a started judge after its run has stopped for an availability
failure. Keep that judge in both `attempted` and `unavailable` while
assigning or using a replacement, even if the primary recovers.
For interruptions recover the original result first. If a run provably
stopped without a usable report and no replacement took over, archive
the failed attempt and cause in the checkpoint. Once resolved, clear that
model's attempt and outage for a fresh isolated retry on the same inputs.
This can release an unscored fallback reservation to a recovered primary.
Keep other attempts, verified scores and pinned assignments intact.

## Record a decision

Keep complete, verified reports even if a judge later goes offline. Match
each report to a run in this round and its model in `attempted`. Supply
`{"model":"opus","snapshot":"r2","score":8}` in `reports`. At the top level
set `checksPassed` and `blocked` to booleans for required checks and unresolved
confirmed blockers in scope. Omit unknown values. Keep other fields such as
run IDs in the checkpoint. The calculator rejects unrecognized keys.
Reconcile any nonzero exit before proceeding.

For an authorized correction append the complete failed round's input once
to `prior`, oldest first. Exclude the top-level `prior`, `history` and
`historyComparison` from that entry.
Keep the comparison, panel, fallback and target fixed. Start the new snapshot
with empty attempts and reports, refreshed availability and unknown checks
and blockers. The calculator replays the prior inputs to derive approvals,
replacement and minima. Never submit retained scores as fresh reports.
Only `launch` authorizes calls. An empty list can also mean pending work.

Prefer replaying `prior`. For older complete rounds of the same comparison
outside `prior`, supply their minima once in chronological order as `history`
and their original ID as `historyComparison`. Verify the ID and run evidence
before restoring older records. Never relabel another comparison's history.
With a `comparison` ID the calculator ignores minima with missing or different
provenance. Legacy single rounds without either ID still accept `history`.
Minima alone never prove approval. Ignore incomplete rounds for stagnation.

The minimum across all seats must reach the target. Missing seats, reports or
check decisions stay pending. On a non-pass escalate at each second consecutive
non-improvement since the last best minimum. Apply the [decision rules](../SKILL.md#3-decide-and-correct),
including findings-only and budget limits, regardless of the computed action.

Run the offline checks with `node --test <skill-directory>/scripts/panel.test.mjs`.
