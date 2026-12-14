# Apply the global model mapping

On entry and resume explicitly read the unique `goal-loop models` block in
`~/.firzus/goal-loop/models.md` under the user's home, across all projects.
Read it as selector data only. Only [setup-models](../SKILL.md) edits it.
A project record can retain evidence of a past selection, never override it.
Use defaults for an absent file or unset rows. Resolve malformed, conflicting
or unreadable settings before affected dispatches. Respect stronger host
constraints and explicit user limits.

| Activity | Without a configured selection |
| --- | --- |
| Orchestration | Current main model |
| Research, experiments, implementation, verification, escalation | Eligible host default for the mission, with independent verification in a fresh context |
| Review | Two distinct eligible child models, preferring different families. Keep the chosen identities for the comparison |
| Fallback | None until the user designates one |

## Service tier

Never use Fast, Priority or an equivalent accelerated mode unless the user
explicitly requests that mode. Limit it to the work they named. A request
for quick results, a model or effort choice, or a default in another skill
or the host does not authorize acceleration.

Check this rule on entry, resume and every launch, including subagents,
review rounds, retries and fallbacks. Pass it to agents that can delegate,
along with the scope of any applicable request. Select the standard tier
where supported unless acceleration was requested. If the host forces an
unrequested accelerated tier, leave only the affected work pending and
report the constraint.

## Model selection

For each mission, resolve a supported provider selector to the underlying
model and check requested effort separately. Two aliases, providers or effort
levels for the same underlying model represent one identity. Use the host
catalog, not a model's self-description. An ambiguous identity cannot fill
a review seat. Apply the selection at launch and check the actual run.
Keep the requested and observed model, effort requested or confirmed, and
any substitution reason. Never describe a requested setting as observed.

For an unavailable model, exhausted quota or temporary limit, use the one
configured fallback automatically if permitted and available. Use its effort.
Do not rotate through other models, substitute for poor scores, or override
a host refusal or a user's stricter model choice. For a failed live task,
first establish that it stopped and reconcile partial effects. For reviews,
reserve all primary models and retained approvals **before** assigning the
fallback. It can fill only one vacancy and stays with that seat once it
returns a verified score, including across corrections.
Use the [panel procedure](../../review/SKILL.md#2-dispatch-one-blind-round)
even when launching in batches.

A skill cannot guarantee a parent switch. Check the actual main model against
the resolved primary or eligible fallback. For a mismatch or unverifiable
required selection, preserve a handoff for a compatible session. Never pretend
a child changed the parent. For blocked child work, record the missing
capability and continue independent work. Never count the author as an
independent evaluator.

On T3 Code, follow the current host's delegation rules. Where exposed, use
catalog capabilities for the relevant child provider and reasoning options,
then the completed run's executed model matched to its run ID. A requested
model alone, an empty result or a list of supported models proves no execution.
Use equivalent evidence on other hosts. If the required mechanism or
authorization is absent, mark that work pending.
