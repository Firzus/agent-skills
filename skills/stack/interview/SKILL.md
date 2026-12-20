---
name: interview
description: Use when the user asks to be interviewed or to have a plan challenged, or when another skill hands over decisions the user owns. Not for choices the agent can take itself or that research or an experiment can settle.
---

# Interview for product decisions

## Rounds

Before asking, check existing solutions and relevant edge cases such as empty
inputs, partial failure, retries, concurrent actions, existing data and permissions.
Return technical unknowns to the caller for investigation. Ask independent
product questions together in plain chat, highest impact first. Defer dependent
questions. Use the caller's format or number questions and letter options on
separate lines. Explain what each option changes, its benefits, costs and
reversibility. Recommend one and explain why.

“You choose” delegates judgment. Confirm decisions, ownership, consequences,
exclusions and dependencies once, combined with the caller's agreement when
possible. Wait for confirmation or return partial results on user stop.
