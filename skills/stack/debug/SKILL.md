---
name: debug
description: Use when asked to debug, diagnose, or fix a bug, failing test, crash, unexpected behavior, or performance regression whose cause is not established.
---

# Diagnose before fixing

Inspect only unless assigned a fix. Route delegated [build](../build/SKILL.md)
questions through the main thread. No production probes, deployment or real side
effects without permission. Redact secrets.

Reproduce deterministic failures and record the steps and observed result
before diagnosis. If reproduction is unavailable, keep the diagnosis provisional.
Compare intermittent failure rates under controlled conditions. Repeat baseline
measurements before profiling. Ask together for facts only the reporter has, by
diagnosis. Test competing predictions one variable at a time. Bisect only in an
isolated checkout with verified endpoints.

**Ready to fix:** evidence links trigger, fault and symptom. Otherwise report
provisional causes and missing evidence. Return cause, evidence and remedy. Stop
here for diagnosis.

For authorized fixes observe the failing regression test first or explain why
and keep a manual reproducer. Never mask failures with sleeps, broad catches,
retries or fallbacks. Remove probes and repeat under baseline conditions.
Distinguish mitigation from verified correction.
