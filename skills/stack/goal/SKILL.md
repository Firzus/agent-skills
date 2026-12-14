---
name: goal
description: Use only when the user explicitly selects the goal skill to frame, plan, run or resume a product goal or Linear project across conversations.
disable-model-invocation: true
---

# Drive an approved product plan to a demonstrated result

The user owns product direction. The main thread owns the outcome, technical
choices, integration, project record and all communication with the user.
Keep one logical project across sessions.

The main thread never implements changes. Delegate all implementation to
[T3 Code child threads](references/missions.md), including tests, scripts,
coded experiments, fixes of any size and manual conflict resolution.
The main thread can inspect work, run existing checks and apply verified
patches as received. If delegation is blocked, report the missing
capability or authority and continue independent work.

Run only on explicit selection. Respect a narrower request such as discussion,
plan, experiment, document or one named issue. Never promote it to a project
build. Use the conversation language for all replies, including progress
updates and final reports. Apply the
[English writing rule](references/linear.md#writing-for-linear) to everything
intended for Linear, including offline drafts and resumed work.
Issues are execution instructions for agents.

## Writing code

Apply this rule from the first experiment through implementation, tests,
integration and review fixes. Include the following text in every coding
issue, mission and sub-mission, including when resuming older work. Check
the returned changes against it before integration.

> Always write code in English, including new identifiers, comments,
> docstrings and test names. Use English for new branch names, commit
> messages, pull request titles and descriptions. Never ask for a
> language choice or derive one from a personal setting. Preserve names
> required by existing contracts, localized product text and literal test data.
> Pass this rule on if you delegate any coding work.

## 1. Recover and research

1. Read applicable project instructions, relevant code and tests. Read
   [global routing](../setup-models/references/routing.md) and follow it
   throughout, including inside specialist procedures. Find or initialize the
   [project record](references/resume.md) before assuming a fresh start.
   Resolve the repository, requested scope, existing decisions and ownership.
   For Linear work also read [tracker rules](references/linear.md).
2. Before asking product questions or proposing a design, run
   [deep research](../research/SKILL.md) on existing methods. Bound the first
   investigation to known use cases and plausible interpretations so it can
   proceed without an interview, even for an open-ended idea. Investigate the
   current implementation, history, tests, domain documents, alternatives,
   known failures and relevant primary sources. Include contrary evidence and
   independent verification. Keep private details out of external queries.
   Run the research procedure from the main thread. Reuse its existing dossier
   on continuation, checking what changed and investigating only stale or
   missing evidence. Never ask the user to supply a discoverable fact.
3. Whenever a decision depends on shipped software, including a reference
   version or an unexplained difference during verification, use
   [reverse-engineer](../reverse-engineer/SKILL.md) as part of research.
   Include the skill instructions, question, authorized files and known versions
   in the child's [research brief](../research/references/briefs.md).
   Keep the cited findings and SHA-256 hashes of all local inputs together
   in the private dossier.
   Have a verifier check claims that inform the plan, implementation or
   regression tests. Keep any unproven behavior explicit.
4. Identify the strongest viable approach, what would disprove it and any
   decision still sensitive to missing evidence. Resolve technical uncertainty
   through investigation or a bounded experiment. Reopen research whenever
   an answer, failure or observation changes a premise.

If a required skill, source or capability is unavailable, name the affected
decision and missing evidence. Continue independent work. Never pass an
unverified gate. A research-only request ends at the checked answer.

## 2. Agree on the product

Use [framing and experiments](references/framing.md) for the comparison and
decision format. Present the researched understanding, challenge the important
edge cases and run the [interview rounds](../interview/SKILL.md#rounds).
Keep the detailed [product plan](templates/plan.md) in the project record.
Present the proposal directly in the conversation, in the user's language.
Use a [short, self-contained summary](references/framing.md#plan-agreement)
for both the final interview confirmation and plan approval. The user must
be able to decide without opening a file or reading a Linear document.

**Wait for explicit approval of the product plan before implementation.**
Approval of an option, research result or prototype alone does not approve
a plan. Record which revision was accepted. Reuse existing approval on resume.
Before approval allow only requested planning, research and isolated feasibility
work within scope. For a plan-only request, deliver the summary and stop.

Plan approval covers the agreed local work. Obtain separate authority for
external writes including Linear, purchases, destructive actions, credential
changes, commits, pushes, pull requests, merges and deployments. Present the
requested write scopes with the plan when known. Lack of publication authority
does not block authorized local work.

## 3. Run the loop

Materialize the approved plan as [milestones](templates/milestone.md) and
[agent issues](templates/issue.md) in dependency order. Follow the
[Linear procedure](references/linear.md) even when drafting offline. Record
what each issue must prove. Detail the current milestone and refine later
work as information arrives. The main thread repeats the following until step 4.

1. **Select.** Before first edits, [preserve each milestone baseline](references/resume.md#record-transitions).
   Compare current evidence with each criterion. Reopen any
   invalidated result. Choose the smallest ready work that removes a blocker
   or proves a missing outcome. Check dependencies and ownership first.
   Park only paths waiting on a user judgment, review, resource or authority.
   Other approved work can proceed, including across milestones when independent.
2. **Delegate.** Follow [mission and integration rules](references/missions.md).
   Give coupled work to one child. Run independent missions in parallel
   within limits. Keep critical decisions and reviewer dispatch in the main thread.
3. **Prove.** Require the failing case first, verify the integrated behavior and
   inspect evidence from the exact revision. Record the [result](templates/result.md)
   or remaining gap. A passing component can fail in combination.
4. **Review.** Apply the [adaptive review policy](#adaptive-review) below.
   Assign confirmed fixes to child threads. Preserve blocked reviews across
   sessions. Recheck all dependent evidence after a correction.
5. **Reassess.** Show the strongest alternatives at a planned subjective
   decision. Ask about new product conflicts when uncovered. Record the
   chosen reference, replan affected paths and keep working. Update the
   [checkpoint](templates/checkpoint.md) at every material transition.

### Adaptive review

Every issue gets its own acceptance and regression checks. Read the
[review procedure](../review/SKILL.md) by relative path and apply
it in the main thread, without requiring automatic skill invocation.

- Before depending on a significant change, including shared interfaces,
  risky behavior, permissions, migrations or changes difficult to reverse.
- For coherent batches of small related changes at an integration boundary.
  Record batch membership. The milestone review can cover an outstanding
  low-risk batch when the same snapshot contains all its work.
- **Always at each milestone**, on the combined change against the original
  milestone base, including cross-issue behavior, regressions and product
  criteria. Earlier reviews of components cannot substitute for this pass.

Before closing a milestone, demonstrate its exit scenario, satisfy its human
checkpoints and require a passing integration review. Show the proof, then
continue without an extra approval unless an agreed judgment is due.

### Stagnation

A new attempt needs a new hypothesis or discriminating evidence. After two
consecutive attempts without progress on the same objective, use the escalation
selection to challenge the shared premise, deepen research or compare another
approach. Test the most informative alternative. Within a review use its own
minimum-score counter, never a second outer retry counter. Preserve the goal,
constraints and prior evidence. No arbitrary attempt cap. Respect any user
budget. If the remaining options need a product concession, present the
evidence, consequences and recommendation.

## 4. Finish or hand off

Recheck every approved goal criterion together on the final state. Require all
affected checks, reviews, subjective decisions and agreed delivery evidence.
Confirm the actual outcome of authorized delivery operations. Report the
demonstration, limits and open decisions in the conversation. Reconcile
[tracker closure](references/linear.md#close-the-project) if applicable.
Never infer completion from issue counts, progress percentages or scores alone.

Stop when complete, explicitly stopped, out of budget or unable to advance
any authorized path. Save the [resume point](references/resume.md) with the
remaining gaps, exact next action and how to locate it in a fresh thread.
Distinguish product readiness from pending publication. No scheduled restart.
