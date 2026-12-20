---
name: prototype
description: Use when a design or feasibility decision needs observed behavior, such as comparing interface variants, exercising domain rules, or measuring a technical limit. Not for building the settled feature or for a question that sources can answer.
---

# Test one decision

## Experiment

Define one question and stopping evidence. Use a dedicated branch
`prototype/<subject>` with the Linear ID first in the subject when available.
Use copied data or fixtures. Simulate every external
service and label each simulation. Use real product components and target
devices where rendering, interaction or performance depends on them.
Compare distinct interfaces with identical representative
content and empty, error and narrow states. For rules test normal, adversarial
and rejected transitions with a reset. For performance set the threshold before
measuring. Vary only one factor and report the spread across repeated runs
against baseline.

## Decision

Demonstrate outcomes, including failures. For subjective decisions, keep the
prototype running and ask the user to choose. Await their explicit choice.

Record every outcome, including negative results, even without a PR. Include
the question, run/reset steps, observations, limits, decision and whether the
branch stayed local. Preserve the exact commit plus an isolated patch and
copies of untracked inputs needed to reproduce any uncommitted work.
Include the record or a link to it in each implementation PR that relies on it.

Keep the branch. Never merge it whole or open a prototype PR.
Require separate commit and push authorization. Approval covers only the
experiment.
