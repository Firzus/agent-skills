---
name: code-review
description: Use for a read-only review of a branch, pull request or uncommitted work. Exclude requests to open or update a pull request. Use the review skill for independent multi-model scoring and security-review for dedicated security audits.
---

# Read-only review

Pause edits. Freeze base, head and relevant local and untracked changes. Clarify
ambiguity. Never edit, change Git state, publish, start or contact the
application, or run commands with lasting effects.

Before every subagent launch, retry or resume, verify standard service.
Never use Fast, Priority or accelerated model variants. Override inherited
settings and provider defaults explicitly where supported (T3 Code
`target.options`: `serviceTier: "default"`, `fastMode: false` where offered).
If standard service cannot be confirmed, treat that agent as unavailable.

Apply the [brief](references/reviewer-brief.md) to each axis in both modes.
Use separate fresh reviewers for Requirements, Standards and Correctness
without author rationale or peer findings. If agents are unavailable or
unauthorized, review those axes sequentially and disclose lost independence.

Keep Requirements together. For oversized changes only, split the other axes
by area with one owner per boundary. Mark Requirements unavailable if intent
is missing. Mark any axis without a usable result unavailable and explain why.

Report verified defects per axis with priority P0–P3, location, rule or trigger,
impact and remedy. Separate hypotheses and preferences. End each completed axis with worst
finding or none and gaps. Recheck only fixes and affected behavior.
