# Run a project in Linear

A project cannot be planned to its end at once: unknowns surface and results
change the plan. It advances one milestone at a time, each issue in a
conversation of its own, and takes stock with the user when the milestone ends
or a result changes the way ahead.

The record, the project's description written from
[project](../templates/project.md), holds what no issue holds: the final goal,
the index of decisions, and what the next take-stock settles. Statuses stay in Linear,
and the blocking relations order the issues of the current milestone.

## Shape the project

1. Search Linear for projects and issues with the same outcome, and reuse them
   rather than duplicate them.
2. Settle with `interview` the decisions that can be taken now, starting with
   the final goal and its success criteria: they fix the scope.
3. Choose the current milestone: the furthest observable result reachable with
   what is known now. Unknowns that block it become Research, Prototype, or
   Interview issues; work that can be detailed becomes Task or Bug issues; what
   cannot be phrased as a precise question yet goes to "Not yet specified".
   Detail nothing beyond the milestone.
4. Propose the record and the issues: for each, its title, type, what it
   delivers or asks, and what blocks it, and for a Research issue whether it is
   a direct lookup or an investigation across many sources. Ask whether the granularity and the blocking relations are right.
5. On the user's yes, create the project with its Product label and the record
   as its description (not its summary), the milestone, its issues in Todo with
   their content (see [linear](linear.md#issue-content)), then the blocking
   relations. An issue that continues a work branch gets that branch's
   work-in-progress note as its first comment, and the branch is renamed to
   carry the issue's identifier. An experiment the work already ran becomes a
   Done Prototype issue with its result. Write "Next take-stock" and stop.

The yes to the project, and to each take-stock, covers the routine Linear
writes of the current milestone: claiming and updating its issues, result and
progress comments, record updates, captures, and, inside the milestone, the
Research, Prototype, or Interview issues an unknown requires, the split of an
issue that holds several results, and the push of each Prototype issue's
branch. Changing the milestone, adding work beyond it, and canceling,
postponing, or retyping an issue wait for a take-stock.

## Run an issue

When the user runs `/work` on the project or one of its issues, the
conversation runs one issue or one take-stock:

1. Reconcile the record with Linear and Git (statuses, merged pull requests,
   open branches, unrecorded results) and correct it. Take stock instead when
   a trigger of [Take stock](#take-stock) applies or the user names an issue
   outside the current milestone.
2. Choose the issue the user named, once its blockers allow it; otherwise say
   what blocks it and stop. When its last comment is its claim, ask whether a
   conversation still runs it: if one does, say so and stop; otherwise release
   it with a comment and run it. When the user named none, choose among the milestone's issues that wait
   on nothing external and whose blockers are Done, Canceled, Duplicate, or In
   Review, skipping one whose last comment is its claim (name it in your
   report), in this order: one waiting on the user's answer to shipping, which
   you ask again; another issue In Progress, whose work resumes; then a Todo
   issue; each by priority then Linear's order.
   From a prerequisite In Review, branch from its branch, open the pull
   request against it, and take its head as the starting commit.
3. Claim it: In Progress, assigned to the user, with a comment naming its
   branch, if it has one, and the starting commit it works from (the first one
   recorded, when it resumes), so a parallel conversation skips it.
   An issue with a branch or a work-in-progress note from an earlier
   conversation resumes as [Stop and resume](../SKILL.md#stop-and-resume)
   describes; otherwise run it:

   | Type | Run it with | Needs the user |
   | --- | --- | --- |
   | Task, Bug | [Steps 4 to 6](../SKILL.md#4-build-test-first) of the workflow, after `debug` for a Bug whose cause is not established; the project's agreement covers the build | To ship, and for any check only they can make |
   | Research | A direct lookup, or [`../../research/SKILL.md`](../../research/SKILL.md) for an investigation across many sources | No |
   | Prototype | [`../../prototype/SKILL.md`](../../prototype/SKILL.md) | For the judgment the experiment defines |
   | Interview | [`../../interview/SKILL.md`](../../interview/SKILL.md) | Yes |

   A finished Research or Prototype issue asks the user none of the decisions
   its result raises, beyond the judgment the experiment defines: each one
   that no open Interview issue owns goes to "Next take-stock", not to a new
   Interview issue, and the report says it waits there.
4. When the issue ends, done or stopped, record the result of a finished
   Research, Prototype, or Interview issue as [linear](linear.md#results)
   describes (a stopped one stays In Progress), add
   the decisions it settled to "Decisions so far" and the questions it leaves to "Next
   take-stock", noting there first a result that triggers a take-stock, then
   stop. A stopped issue's last comment is its work-in-progress note, from
   [Stop and resume](../SKILL.md#stop-and-resume), or what it waits on. A Task or Bug ready to ship stays In Progress; when the conversation
   ends before the user answers, a comment says it waits on that answer, and a
   no gets a comment saying the user keeps it from shipping.

Parallel conversations each take their own issue, worktree, and branch, only
for issues that share no files and no open decision, and never more at once
than the user can check.

## Take stock

Take stock when every issue of the milestone is finished (Done, Canceled,
Duplicate, In Review, or waiting on an external dependency), a result changes a
decision, the approach, or the milestone, a result leaves a decision in "Next
take-stock", the user named no issue and none can be chosen, the user keeps an
issue from shipping, the work grows beyond what was agreed, the project resumes
from a pause, or the user asks. Then:

1. Gather the results, failed approaches, and decisions since the last
   take-stock, answer the questions of "Next take-stock" from the results,
   settle with `interview` the decisions it lists that the user owns and no
   open Interview issue owns, and list the pull requests still to merge, in
   dependency order.
2. Draft issues for what is now precise enough, from "Not yet specified" and
   from the results, and list the issues that became obsolete, with the reason.
3. For each captured Need triage issue, propose to replace it with a Task,
   Bug, Research, Prototype, or Interview issue in the format of
   [linear](linear.md#issue-content), leave it in
   Backlog, or cancel it. For
   each issue still waiting on an external dependency, propose to carry it,
   with the issues it blocks, into the next milestone, or to postpone it to
   Backlog. For each issue kept from shipping, propose to rework it (it stays
   In Progress, with a comment adding the decision that changes it), postpone,
   or cancel it. For each issue whose last comment is its claim, ask whether a
   conversation still runs it; if none does, on the user's yes, add a comment
   releasing it.
4. Report what the milestone cost since it was set (issues done and added, days
   elapsed) against the issues it started with, so a project that drags shows.
5. Propose these changes and the next milestone, or the revised one, including
   what happens to the branches and pull requests of canceled work, and make
   them on the user's yes. A finished milestone stays as history.
6. Write "Next take-stock" and stop.

## When the way is blocked

| Situation | Response |
| --- | --- |
| An unknown appears inside a Task or an Interview | Stop only the part that depends on it: create the Research or Prototype issue in the milestone, block the issue on it, and continue the rest |
| A decision the user cannot take now | An Interview issue blocks what depends on it; the rest continues |
| An external dependency (access, asset, another person) | The issue states what it waits on and who must act, and "Next take-stock" lists it; it does not hold the milestone open |
| A result invalidates the approach | Record the negative result and take stock before any new work on that path |
| An issue turns out to hold several results | Finish the one in progress, offer to ship it, and put each other in a new issue of the milestone |
| The user changes direction | Take stock: update the final goal and decisions, cancel or postpone what no longer applies with the reason, and keep history and branches |

## Finish or pause

The project is done when each success criterion is met by evidence, not by the
look of the work. Propose the finish at a take-stock with the evidence for each
criterion and what happens to each remaining issue; on the user's yes, close or
cancel those issues with a reason, write the outcome in the record, and mark
the project Completed. Pausing or stopping is proposed the same way; on the
user's yes, write why in "Next take-stock" and set the project status to match;
the yes of the take-stock that resumes a paused project sets its status back
to In Progress.
