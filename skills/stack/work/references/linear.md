# Keep a project in Linear

## Workspace conventions

Take the team and product from the repository's instructions or existing
Linear projects.

| Record | Labels |
| --- | --- |
| Issue | Exactly one label of the Type group: Task, Bug, Research, Prototype, or Interview, or Need triage for captured work not yet sorted |
| Project | Exactly one Product label, from the project-label group, resolved from the repository and existing projects |

A project's name states its outcome without its Product label, which Linear
already shows beside it: "UI runtime chain of Core", not "Studio: UI runtime
chain of Core".

Use labels that exist and are active; propose a missing label or group to the
user rather than create it. Write in the language of the team's existing
issues, reusing the section headings its records already use.

## Issue content

Write a Task or Bug from [task-or-bug](../templates/task-or-bug.md), and a
Research, Prototype, or Interview issue from [question](../templates/question.md),
dropping the sections that do not apply.

- Above Agent notes, describe behavior and name the types, interfaces, and
  contracts, so the person who agrees to the issue can judge it. A prototype
  snippet may stay when it states a decision more precisely than prose (a
  schema, a state machine); say where it came from.
- Agent notes hold starting points a conversation would otherwise spend time
  finding (a module, a symbol, a path, a test, a command). Paths move while the
  issue waits, so they are hints to check: no line numbers, and no criterion or
  decision depends on them.

## Statuses and relations

| Moment | Status |
| --- | --- |
| Issue created, other than a capture | Todo, in the current milestone |
| Work starts on it | In Progress, assigned to the user |
| Pull request opened | In Review |
| Merged, or the question answered | Done |
| Postponed by the user | Backlog, with a comment giving the reason and where its work stands |
| No longer needed | Canceled, with a comment giving the reason |
| Covered by another issue | Duplicate of it |

A prerequisite is a native blocking relation. A blocked issue keeps its status,
and a comment says what it waits on and who must act.

## Results

A Research, Prototype, or Interview issue closes with a result comment, then
Done:

- **Answer:** the decision or finding, in one or two sentences.
- **Evidence:** what supports it, readable by anyone with access to Linear and
  the repository: a summary of a local research dossier rather than its path;
  a prototype's pushed branch and exact commit, how to run it, and what was
  observed, or why the branch stayed local.
- **Remaining uncertainty:** what is still unknown or untested.
- **Consequences:** the issues created, changed, or unblocked by the answer.

A negative result is a valid answer: record what was tried and why it failed,
so no later conversation repeats it.

## Captured work

Capture work noticed outside the agreed scope, including defects already there,
without asking, unless an open issue already covers it: an issue of the
project in Backlog, in no milestone, typed Need triage, stating what was
observed, where in the product, and why it may matter. The next take-stock
sorts it. When Linear is unreachable, the final report lists it instead.

## Writes

An issue's text is never rewritten, so it keeps what was agreed: an update only
adds to it, such as a result or a decision taken during the work, and any other
change goes into a new issue, of which the original becomes a Duplicate. Keep
other people's content, and never delete an issue or a project: cancel it with
a reason.
