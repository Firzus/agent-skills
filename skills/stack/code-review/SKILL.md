---
name: code-review
description: Use for a read-only review of a branch, pull request or uncommitted work. Exclude requests to open or update a pull request. Use the review skill for independent multi-model scoring and security-review for dedicated security audits.
---

# Review a change independently

Return verified findings, not edits; publish nothing.

## 1. Fix what is reviewed

Identify the requirements (the user's request or its Linear issue, and the
accepted decisions, including the project's) and the exact comparison: base
commit, head, and any uncommitted or untracked files that belong to the
change. Ask when the base or the change's ownership is ambiguous
rather than assume `main`. Do not stage, commit, stash, or switch branches to
obtain a diff, and pause edits until the review returns.

## 2. Dispatch reviewers by axis

| Axis | Compares the change with | Looks for |
| --- | --- | --- |
| Requirements | The requirements and the accepted decisions | Missing, partial, wrong, or out-of-scope behavior |
| Standards | The project's instructions and documented conventions | Concrete violations with real impact |
| Correctness | The code, its callers, tests, and contracts | Bugs, regressions, failure handling, security and privacy risks |

Give each reviewer a fresh context and [the reviewer brief](references/reviewer-brief.md),
with the comparison and sources but not the author's reasoning or other reviewers'
findings. Without requirements, report that axis as unavailable instead of
inferring intent from the code. When a change is too large for one reviewer to
read whole, keep the Requirements axis with one reviewer, who traces each
requirement to the code and tests that deliver it, and split Standards and
Correctness between reviewers by area: each brief names the paths the reviewer
owns and the contracts between areas it checks, so every boundary has one
owner, and the reviewer follows callers beyond its paths. Without delegation,
review the axes one at a time yourself and say that independence was lost.

## 3. Verify and report

Treat each finding as a hypothesis: open the location, check the cited rule or
the failure scenario, and classify it confirmed, needs evidence, or rejected with
a reason. Set priority from impact (P0 urgent to P3 low). Keep optional
suggestions apart; unfamiliar style is not a defect, and linters own formatting.

Report one section per axis, each confirmed finding with its location, the rule
or failure scenario, its impact, and a bounded fix. End each axis with its most
serious finding, or "none found" with what was not covered.

## 4. Re-review corrections

Check that each previous finding is resolved and that the correction broke
nothing it touches, without a fresh audit of unrelated code.

**Done:** every dispatched axis returned or is reported unavailable, and every
finding is verified.
