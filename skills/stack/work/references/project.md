# Run a project in Linear

A project cannot be planned to its end at once: unknowns surface and results
change the plan. It advances in units toward one current goal at a time, and
takes stock whenever what it learned changes the way ahead.

The current goal is the Linear milestone that the record's "Current goal"
names, and its issues are the units that reach it. Each stays in Todo or a
later status until it is finished, and their blocking relations alone order
them, so the record never names the next unit: it names what the next
take-stock settles.

## Shape the project

1. Search Linear for projects and issues with the same outcome, and reuse them
   rather than duplicate them.
2. Settle with `interview` the decisions that can be taken now. Name the final
   goal and its success criteria first: they fix the scope.
3. Choose the current goal: the furthest observable result reachable with what
   is known now. Unknowns that block it become Research, Prototype, or Interview
   issues; work that can be detailed becomes Task or Bug issues; what cannot be
   phrased as a precise question yet stays in "Not yet specified". Do not detail
   work beyond the current goal.
4. Propose the project record, written from [project](../templates/project.md),
   and the list of issues: for each, its title, type, what it delivers or asks,
   and what blocks it; for a Research issue, whether it is a direct lookup or a
   delegated investigation. Ask whether the granularity and the blocking
   relations are right.
5. On the user's yes, create the project with its Product label and the record
   as its description (not its summary), the milestone of the current goal, the
   issues in Todo in that milestone with their content (see
   [linear](linear.md#issue-content)), then the blocking relations.
6. Write "Next take-stock" with what the first take-stock must settle, and
   stop: each unit runs in a session of its own, as
   [Drive the project](#drive-the-project) describes.

The yes to the project, and to each later take-stock, also covers the routine
Linear writes of its current goal: claiming and updating its issues and
statuses, result and progress comments, updates to the record, and, inside the
current goal and its milestone, the Research, Prototype, or Interview issues
and blocking relations an unknown requires, the split of a unit that turns out
too large, and the push of each Prototype issue's branch.
Changing the current goal, adding work beyond it, and canceling or retyping an
issue wait for the next take-stock.

A decision lives in one place, its issue or source; "Decisions so far" is an
index that links to it.

## Units

Every issue is one unit; split one that would exceed a unit before it starts.

| Type | Run it with | Needs the user |
| --- | --- | --- |
| Task, Bug | [Steps 4 to 6](../SKILL.md#4-build-test-first) of the workflow, after `debug` for a Bug whose cause is not established. The project's agreement covers its build | For review, shipping, and any human check |
| Research | A direct lookup, or [`../../research/SKILL.md`](../../research/SKILL.md) for a delegated investigation | No |
| Prototype | [`../../prototype/SKILL.md`](../../prototype/SKILL.md) | For the judgment the experiment defines |
| Interview | [`../../interview/SKILL.md`](../../interview/SKILL.md) | Yes |

Claim a unit before working on it: In Progress, assigned, with a comment naming
its branch, so a parallel session skips it. When a Research or Prototype result
leads to a decision and the user is present, take that decision in the same
session rather than wait for an Interview issue; an Interview issue exists only
for a decision deferred to later or to someone else. Record each result as
[linear](linear.md#results) describes and add each decision to "Decisions so
far". A finished Task or Bug asks to ship in its own session; until the user
answers, it stays In Progress, with a comment saying it waits on that answer.
A no to shipping leads to a take-stock, as keeping work from shipping does.

## Drive the project

When the user runs `/work` on the project or one of its issues, the session
runs one unit or one take-stock:

1. Reconcile the record with Linear and Git (statuses, merged pull requests,
   open branches, results not yet recorded, Linear updates listed in
   `chore(wip)` commits) and correct it. When a trigger below applies, the
   session takes stock instead of running a unit.
2. Choose the unit: the issue the user named, when it belongs to the current
   milestone; otherwise an issue of the milestone whose session stopped before
   it was done, its last comment being the stop note of step 4 (an issue whose
   last comment is its claim belongs to a session still running); otherwise the
   first issue of the frontier, the milestone's Todo issues whose blockers are
   all Done, Canceled, or Duplicate, or In Review when you branch from the
   prerequisite as the table below describes. Uncommitted changes in a unit's
   branch or worktree are its unverified work: inspect and verify them rather
   than discard them. Captured issues and issues outside the current milestone
   wait for a take-stock; naming one makes this session take stock.
3. Claim the unit and run it as [Units](#units) describes. Parallel work means
   several sessions, each on its own unit, worktree, and branch, only for units
   that share no files and no open decision, and never more at once than the
   user can review.
4. When the unit ends, done or stopped, update its issue and "Decisions so
   far", add to "Next take-stock" any question its result leaves for the
   take-stock, then stop. A stopped unit's last comment is its stop note: the
   work-in-progress note of [step 4](../SKILL.md#4-build-test-first) of the
   workflow, or what it waits on.

## Take stock

Take stock when:

- every issue of the current goal is finished: Done, Canceled, Duplicate, or In
  Review, or waiting, directly or through its blockers, on an external
  dependency;
- a result changes a decision, the approach, or the current goal;
- every remaining unit is blocked;
- the work grows beyond what was agreed;
- the user asks.

Then:

1. Gather the results, failed approaches, and decisions since the last
   take-stock, answer the questions of "Next take-stock", and list the pull
   requests still to merge, in dependency order.
2. Draft the issues for what is now precise enough, from "Not yet specified" and
   from the results, and list the issues that became obsolete, with the reason.
3. For each captured Need triage issue of the project, propose to replace it
   with a typed issue in the format of [linear](linear.md#issue-content), leave it in
   Backlog for later, or cancel it as a duplicate or no longer needed. For each
   issue of the current goal still waiting on an external dependency, propose to
   carry it, with the issues it blocks, into the next milestone, or to postpone
   it to Backlog, out of any milestone.
4. Report what the current goal cost since it was set (units done and added,
   days elapsed) against the issues it started with, so a project that drags is
   visible.
5. Propose these changes and the next current goal, or the revised one,
   including what happens to the branches and pull requests of canceled work
   (rebase onto the new approach, or close), and make them only after the user's
   yes. A new current goal gets its milestone, with its issues in Todo and their
   blocking relations; the finished milestone stays as history.
6. Write "Next take-stock" with what the take-stock that ends the new current
   goal must settle, and stop: the next session starts from the frontier.

## When the way is blocked

| Situation | Response |
| --- | --- |
| An unknown appears inside a Task | Stop only the part that depends on it; create the Research or Prototype issue in the current goal, block the Task on it, and continue the rest |
| A decision the user cannot take now | An Interview issue blocks what depends on it; other units continue |
| An external dependency (access, asset, tool version, another person) | The issue states what it waits on and who must act, and "Next take-stock" lists the wait; it does not hold the current goal open |
| A result invalidates the approach | Record the negative result, pause every unit that depends on that approach, including those branched from its pull requests, and take stock with the user before any new work on that path |
| A unit fails twice without new evidence | Stop it and record what was tried; the user decides as [step 5](../SKILL.md#5-verify-and-review) of the workflow describes, and keeping the work from shipping leads to a take-stock |
| A unit turns out larger than one unit | Stop at a coherent point, offer to ship what stands alone, and put the rest in a new issue of the current goal |
| A unit depends on an unmerged pull request | Branch from the prerequisite and say so in the pull request, or wait; ask for merges in dependency order |
| Parallel units collide | Rebase the later one and rerun its checks; stop running those areas in parallel |
| A result needs the user's eyes (feel, visuals, an editor) | Keep the unit small, mark the check as the user's, and gather such checks for them |
| The user changes direction | Take stock: update the final goal and decisions, cancel what no longer applies and move what is postponed to Backlog, each with the reason, and keep history and branches |

## Finish or pause

The project is done when each success criterion is met by evidence, not by the
look of the work. Propose the finish at a take-stock: the evidence for each
criterion and what happens to each remaining issue. On the user's yes, close or
cancel those issues with a reason, write the outcome in the record, and mark the
project Completed. Pausing or stopping is proposed the same way; on the user's
yes, write why in "Next take-stock" and set the project status to match. A
paused project resumes with a take-stock.
