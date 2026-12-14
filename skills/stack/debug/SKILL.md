---
name: debug
description: Use when asked to debug, diagnose, or fix a bug, failing test, crash, unexpected behavior, or performance regression whose cause is not established.
---

# Debug with evidence

For a diagnosis, inspect only. A direct request to fix also allows a local fix
and its verification.

In a [goal](../goal/SKILL.md) mission, route user questions through
the main thread. Stop at **Ready to fix** and return the cause, evidence and
proposed fix. Only a child assigned the fix may proceed to step 3.

Never deploy, experiment on production, or replay requests with real side
effects without permission, and keep credentials out of logs and shared output.

## 1. Reproduce

Ask the reporter in one message, at the latest with your diagnosis, for the
facts only they hold that change the next check or the remedy, such as what
they saw, who was affected, and what they already did about it. Build the
smallest check that reaches the real failure: a test, a command, a request, or
a browser interaction that asserts the reported outcome. Record its output before
changing anything.

- **Intermittent:** count failures over attempts under controlled conditions
  (seed, time, ordering) instead of retrying until it passes.
- **Performance:** fix the metric and workload, and measure repeated baseline
  runs before profiling.
- **No reproduction:** reason from traces, logs, and code with explicitly
  provisional hypotheses, and ask for the smallest missing capture or access.

## 2. Find the cause

For each plausible cause, state what it predicts and
run the cheapest check that could rule it out, changing one thing at a time.
Recent changes are leads, not proof; bisect only with a trustworthy good and bad
state, in a separate checkout. When checks stop teaching you anything, report what is
ruled out and the evidence still needed instead of stacking speculative patches.

**Ready to fix:** evidence connects the trigger, the faulty behavior, and the
symptom. A diagnosis-only request stops here with the cause and a proposed fix.

## 3. Fix and verify

1. Capture the failure in a regression test before the fix and watch it fail for
   the right reason. If no automated check is feasible, keep the reproducer and
   say so.
2. Do not mask the failure with sleeps, broad catches, retries, or fallbacks.
3. Rerun the original scenario; compare failure counts or measurements under the
   baseline's conditions for intermittent and performance problems.
4. Remove your temporary probes.

Report the result as diagnosed, mitigated, or fixed-and-verified.
