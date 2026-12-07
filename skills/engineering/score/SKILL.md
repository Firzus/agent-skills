---
name: score
description: >-
  Use when asked to raise a quality of existing work to a target score out of
  10, as in "/score 8/10 the performance of the locomotion system". Not for a
  single review without corrections (code-review).
disable-model-invocation: true
---

# Reach a target score

Judges score the objective, the main thread corrects the gaps, and new judges
score again, until the lowest score reaches the target: 8/10 unless the user
gives another. Ask only if the objective is unclear.

## 1. Prepare

- **Rubric:** a few criteria, with what 5, 8, and 10 mean for this project. Keep
  it, and any measurement protocol, unchanged so that rounds compare.
- **Judges:** whichever of Claude Opus, GPT Sol, Gemini Neon, and Grok the host
  offers, unless the user names others. Always use the highest version of each.
  Skip the ones the host lacks, without substituting another model. With no
  judge, stop.

## 2. Score

Measure what can be measured, then start the judges in parallel, in fresh
contexts and at high reasoning effort. Give them the objective, paths, rubric,
and measurements, but not the target, earlier scores, or corrections, which
would bias them. They work read-only, run nothing that writes, and do not
delegate. Each returns a score out of 10 and its gaps, with evidence, a fix, and
the points each gap costs.

Edit nothing until all have returned. Retry a failed judge once, then report it
missing; with no score at all, stop.

## 3. Correct

Give the user the scores in one line. Below the target, verify each gap, correct
the real ones in the main thread, run the project's checks, and return to step 2.
Never gain points by weakening tests, removing features, or narrowing the scope.
Set aside any correction that needs the user's decision.

Stop short of the target only after two consecutive rounds that do not raise the
best lowest score, or when nothing is left to correct without the user.

## 4. Report

Give the scores by round and judge, the measurements before and after, and the
remaining gaps. Leave the changes uncommitted unless the user authorized commits.
