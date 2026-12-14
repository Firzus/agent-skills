---
name: setup-models
description: Use on an explicit request to inspect, set or reset the global models, reasoning effort, review panel or fallback for the goal and review skills.
disable-model-invocation: true
---

# Configure models for `goal` and `review`

Run only on explicit request. One personal mapping applies across projects.
Assign models to activities, independently of how many agents a project
needs. Change only that mapping, never a project, provider, credential,
policy or live run. Use the conversation language for replies and reports.

## 1. Resolve the request

Read [routing](references/routing.md) for the single user file, runtime
semantics and defaults. Resolve the real home directory. If the destination
cannot be verified, return a proposal. All hosts using that home share the
mapping. Report where selectors cannot be used. Never create project
overrides or edit a host's own instructions or settings.

Apply the [service tier rule](references/routing.md#service-tier) separately
from model selection and reasoning effort. Flag selectors that force Fast
or Priority mode. Never save a one-off request as a global default.

Read the current block. Translate natural language into changes to named
activities, preserving all other choices. Discover parent and child catalogs
separately, including provider, canonical model, effort options, constraints
and omissions. Search beyond a truncated list. Reject ambiguous aliases,
duplicate review identities, fewer than two reviewers, unsupported efforts
and fallback chains. Resolve only material gaps with the user. An unavailable
model already configured is a runtime condition, not a reason to erase it.

For inspection, report effective choices, conflicts and unverified capabilities
without writing. For a reset show which defaults take effect.

## 2. Propose the exact edit

Use the following bounded block. Replace placeholders with supported selectors
and efforts. Omit unset rows and unsupported options. List reviewers in a
stable order, each with its own selector and effort if needed.

```markdown
<!-- goal-loop models begin -->
## Global models for the goal and review skills

Apply these choices across projects.

| Activity | Model selector | Reasoning effort |
| --- | --- | --- |
| Orchestration | <main model> | <effort> |
| Research | <model> | <effort> |
| Experiments | <model> | <effort> |
| Implementation | <model> | <effort> |
| Verification | <model> | <effort> |
| Review | <first model> | <effort> |
| Review | <second model> | <effort> |
| Escalation | <model> | <effort> |
| Fallback | <one model for any unavailable selection> | <effort> |
<!-- goal-loop models end -->
```

Show the complete diff, personal destination, reach across projects, expected
calls for the full initial panel and only below-target judges after a
correction, fallback collisions and any parent switch needed.
During initial setup, if no fallback has been selected, propose a broadly
available model and explain the effect of leaving it unset. A reset does
not add new selections. Never infer consent to extra usage.
Create the user file if absent or replace the unique block in place.
For full reset remove only that block.
Resolve malformed or competing blocks before editing. An identical result
is a no-op. Obtain approval for the exact change before saving.

## 3. Save and verify

Re-read the destination. If it changed, recompute the proposal and obtain
approval for any new diff. Preserve surrounding content and encoding.
Read back the saved block and compare the effective mapping. Reapplying
the request should produce no diff. If writing fails, inspect the actual
state before retrying. Report partial changes and any pending manual step.

Distinguish saved, loaded and observed at runtime. Use available host evidence
for each. Never start a paid probe or change the current model to test loading.
Return the mapping and the next invocation it affects. A running review keeps
its agreed panel until reconciled by [review](../review/SKILL.md).
