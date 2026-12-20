# Independent review

Send the same completed request to each reviewer, in a fresh context.

```text
Assess the entire comparison independently. No edits, publishing, commands
with side effects, nested agents or consultation of other reviewers.
Snapshot: <ID, base, current artifact and local files, access instructions>
Agreement: <goal, milestone or standalone change, acceptance criteria, exclusions>
Sources: <rules, contracts, relevant callers, tests and measurements>
Code: <for code comparisons, insert the full writing rule from the review skill>
Protocol: <workload, tolerances, examples of 5, 8 and 10 for this change>

Examine every axis.
- Requirements: trace each promised outcome to behavior and proof. Include
  integration between issues and omitted or unrequested behavior.
- Standards: check the changed code against the supplied writing rule and
  project requirements. Cite the rule, location and impact. Flag new
  violations of the code language requirement as blocking.
- Correctness: follow affected callers, regressions, boundary cases, data
  integrity, permissions and failure recovery. Compare to the original base.

Return the snapshot and one score out of 10. Start at 10 and deduct once per
distinct evidenced gap, down to 0. Explain each deduction. A core scenario
failing merits at most 5. At 8, required behavior is demonstrated with only
limited gaps. At 10, relevant edge cases and failure paths are also covered.
Keep optional preferences and unrelated existing problems out of the score.

For each axis return coverage and findings or none found. Include location,
trigger, evidence, impact, severity (blocker, minor defect or suggestion) and
a bounded remedy. Distinguish checks observed from those you ran.
If the comparison is stale, inaccessible
or incomplete, return incomplete with what is missing and no score.
```
