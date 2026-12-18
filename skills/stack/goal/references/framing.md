# From product intent to acceptance

## Research before interviewing

State who is affected, what they are trying to do and how the current result
falls short. Separate verified observations, assumptions and unresolved choices.
Test the normal case and challenge boundaries that change a user's experience:
first use, missing data, interrupted or repeated action, concurrent changes,
existing data, accessibility, denied access, slow devices and recovery.
Use only relevant cases. Surface a concrete example and its consequence.

Resolve architecture, decomposition and measurement techniques through
evidence. Ask about behavior, cost, scope or a consequence only the product
owner can accept. If the answer creates a technical unknown, investigate it
before the next question. For an existing approved plan, revisit only affected
criteria. Preserve earlier decisions, record what supersedes them and seek
approval for a changed product commitment before building that part.

When comparing options during the interview, explain the decision and
why it matters. Give each option a letter and describe its benefits,
costs, uncertainty and reversibility. Recommend one with a reason and name
the priority that would change the recommendation.

## Compare alternatives

For a technical uncertainty, define a falsifiable question, baseline,
representative workload, measurement method, noise tolerance and stopping
evidence before experimenting. Limit pre-approval experiments to disposable
local fixtures within scope. No production changes, persistent settings,
publishing, purchases or live data. Isolate each variant from ongoing work.
Inspect outcomes under the same conditions and choose the best supported
technical approach. Record limitations and a reason to reopen the decision.

For subjective criteria such as motion or visual quality, give independent
workers different viable approaches and the same scenario. Use neutral variant
IDs. Have fresh evaluators compare the actual artifacts against agreed criteria
without author identities, proposed winners or other verdicts. Reject broken
variants. Bring the strongest viable examples to the user in the main thread
with a reproducible demonstration, trade-offs and recommendation. If only one
survives, explain the evidence and limits. Missing evaluators or artifacts
leave comparison pending. Never manufacture a preference on the user's behalf.

Record the user's selection, artifact revision, viewing conditions and accepted
compromises as a reference for regression checks. A later change that affects
that judgment reopens it. Schedule these checkpoints where a user can actually
see the difference, with the work each decision blocks.

## Plan agreement

Fill the [product plan](../templates/plan.md) for tracking and resumption.
For each quantitative target freeze the workload, metric, sampling and
acceptable variation. Include negative cases and preservation constraints.
Distinguish product approval from authority to publish. A review score is a
quality threshold, never the product objective.

Summarize the plan in the conversation language so the user can decide
without opening a file or a Linear document. Make clear what
each milestone delivers and how the user can verify it, the decisions made
or still needed, exclusions, material costs or limits and where delivery
stops. Keep technical decomposition in the record. Include the full document
in chat only on request.

When implementation is in scope, ask for approval or changes in that reply.
Record the summary and decision against the exact plan revision. Approval
covers only commitments presented to the user. For a revision, summarize
the changes and their impact before seeking renewed approval. Silence, a
tracker edit or an agent's recommendation cannot change the approved plan.
