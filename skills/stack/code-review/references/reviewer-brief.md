# Reviewer brief

Fill one brief per reviewer.

```text
Axis: <Requirements / Standards / Correctness>.
Repository and paths: <locations; in a review split by area, the paths owned and the contracts with other areas to check>.
Comparison: <base commit, head, uncommitted and untracked files in scope>.
Sources: <requirements, decisions, project instructions, related code and tests>.
Missing sources: <gaps>.
Mode: <initial / re-review of findings ... after correction ...>.

Review directly and read-only: do not delegate, edit files, change Git state,
post comments, or run commands with lasting effects. Do not start the application
or send it requests: a running app writes to the project's real data; propose
such checks instead. Report it if the files no longer match the comparison.

Requirements: check for missing, partial, incorrect or out-of-scope behavior
against accepted decisions and requirements. Cite the broken requirement.
Standards: cite the project instruction or documented convention and its impact.
Treat undocumented preferences as optional suggestions.
Correctness: check callers, tests and contracts for bugs, failure handling,
security and privacy risks. Give triggers and affected callers or data.
Distinguish regressions from pre-existing defects.

For each finding: location, rule or failure scenario, impact, evidence, priority,
whether it blocks, and a bounded fix. Separate hypotheses that need a check from
established evidence. There is no quota of findings.
Finish with what you covered, what you could not, and which checks you only
inspected versus ran.
```
