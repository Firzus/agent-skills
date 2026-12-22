# Reserve and evaluate the panel

With Node.js 18 or later, pass one JSON object on standard input to
`node <skill-directory>/scripts/panel.mjs`. The [calculator](../scripts/panel.mjs)
reads stdin and prints JSON. It cannot launch agents, identify aliases or verify
the truth of evidence. Use the same rules manually if Node is unavailable.

```json
{
  "comparison": "milestone-1",
  "panel": ["claude-opus-5-6", "gemini-4-neon", "gpt-6.3-astra"],
  "snapshot": "r2",
  "target": 8,
  "prior": [{
    "comparison": "milestone-1",
    "panel": ["claude-opus-5-6", "gemini-4-neon", "gpt-6.3-astra"],
    "snapshot": "r1",
    "attempted": ["claude-opus-5-6", "gemini-4-neon", "gpt-6.3-astra"],
    "reports": [
      {"model": "claude-opus-5-6", "snapshot": "r1", "score": 7},
      {"model": "gemini-4-neon", "snapshot": "r1", "score": 9},
      {"model": "gpt-6.3-astra", "snapshot": "r1", "score": 9.5}
    ],
    "checksPassed": true,
    "blocked": false
  }]
}
```

Use the exact IDs in the [judge table](../SKILL.md#1-fix-the-comparison).
Here `launch` contains only `claude-opus-5-6`. The two reports in `retained` still refer
to r1. Add that ID to `attempted`, then supply its verified report in `reports`
for r2. A score of 8 passes with `checksPassed: true` and `blocked: false`.

## Reserve seats

Start with a stable `comparison` ID, the full agreed panel and no `prior`,
`history` or `historyComparison`. Start fresh for each new milestone.
Give each new round a unique `snapshot` bound to the frozen inputs. Keep
both IDs when resuming the same round.
List judges that cannot run at their required settings in `unavailable`.
Keep all three in `panel`. A verified score still counts if its judge goes
offline. Leave missing scores pending until the same judge can return.

Launch only models in `launch`. Before each dispatch record the model once
in `attempted`. Keep active, completed and uncertain attempts there. On resume,
reconcile with host run IDs. Remove a reservation if the host confirms
the run never started. Never dispatch again while its status is unknown.

Recover interrupted results first. If a run provably stopped without a usable
report, archive the attempt and cause in the checkpoint. Once resolved,
clear that attempt and outage for a fresh isolated retry on the same inputs.
Keep other attempts and verified scores intact.

## Record a decision

Match each verified report to a run in this round and its model in `attempted`. Supply
`{"model":"claude-opus-5-6","snapshot":"r2","score":8}` in `reports`. At the top level
set `checksPassed` and `blocked` to booleans for required checks and unresolved
confirmed blockers in scope. Omit unknown values. Keep other fields such as
run IDs in the checkpoint. The calculator rejects unrecognized keys.
Reconcile any nonzero exit before proceeding.

Never append a passed round to `prior`. Track local verification after a pass
separately under the [decision rules](../SKILL.md#3-decide-and-correct).
For an authorized correction within the comparison append the complete failed round once
to `prior`, oldest first. Exclude the top-level `prior`, `history` and
`historyComparison` from that entry.
Keep the comparison, panel and target fixed. Start the new snapshot
with empty attempts and reports, refreshed availability and unknown checks
and blockers. The calculator replays the prior inputs to derive approvals
and minima. Never submit retained scores as fresh reports.
Only `launch` authorizes calls. An empty list can also mean pending work.

Prefer replaying `prior`. For older complete rounds of the same comparison
outside `prior`, supply their minima once in chronological order as `history`
and their original ID as `historyComparison`. Verify the ID and run evidence
before restoring older records. Never relabel another comparison's history.
With a `comparison` ID the calculator ignores minima with missing or different
provenance. Legacy single rounds without either ID still accept `history`.
Minima alone never prove approval. Ignore incomplete rounds for stagnation.

The first complete minimum sets the baseline. Preserve the best minimum
across escalations. Apply the [decision rules](../SKILL.md#3-decide-and-correct),
regardless of the computed action. Respect the [standalone review limit](../SKILL.md#score-a-frozen-comparison).

Run the offline checks with `node --test <skill-directory>/scripts/panel.test.mjs`.
