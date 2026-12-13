---
name: setup-harness
description: Use when installing or updating your personal operating policy in the global instructions of Codex, Grok Build (formerly Cursor), Claude Code, OpenCode, Antigravity, or another coding agent. Not for a project's AGENTS.md or rules.
disable-model-invocation: true
---

# Set up personal harness instructions

Install the [policy template](references/operating-policy.md) in each harness the
user selects, through that harness's own personal instruction file or setting.

## Principles

1. **The user approves the exact text.** These instructions steer every later
   session, so nothing is written before the user has seen the resulting text or
   diff and its destination.
2. **Only the policy text changes.** With approval, it can be added, updated, or
   removed in any personal instruction file. Configuration, other instructions,
   and built-in system prompts stay as they are: report a conflict there and leave
   it to the user.
3. **No backups.** Create no copy of a previous version, and say so before
   approval: undoing a change takes a new reviewed edit.
4. **Every session loads the current policy, once when possible.** Some harnesses
   also read another harness's file. Two copies cost context, and they contradict
   each other once only one is updated.

## 1. Select the destinations

Ask which harnesses to configure, unless the request says so; the one running
this skill is not selected by default. Read the section of each selected harness
in [native destinations](references/harnesses.md) to find its destination, what
else loads beside it, and how to verify it. For an unlisted harness, find the
destination in its official documentation, or leave it pending.

A harness can have several profiles, each with its own configuration folder, and
a machine several environments such as WSL. The current session shows only one:
look for sibling folders and launch aliases, then ask which to configure. Each is
a separate destination.

Read every destination and the sources its section says to inspect. A file you
cannot read is unknown, not absent: ask for access or for its text. When a
destination is a link, or imports the file that holds the policy, that real file
is the destination.

The only language choice is the conversation language. Unless the request
specifies it, ask for it and offer the installed conversation language as the
default when available. Do not infer the choice from the current chat.

**Done:** each destination has a known path, current content, and conversation
language, or is pending with its reason.

## 2. Propose and get approval

Fill `{{COMMUNICATION_LANGUAGE}}` with the chosen conversation language.
Propose adding the policy where absent or updating it where installed.
An installed line that differs may be an older template or the user's own edit.
Point out that the user can keep any line the diff changes or drops. If a
retained line conflicts with the new policy, flag the conflict and leave
that part of the update pending.

Then work out which files holding the policy each harness will load, for the
selected harnesses and for those that also read a file you change. Propose the
smallest set of changes that satisfies principle 4 for all of them. Depending on
the case, it:

- includes a file outside the selection that holds an older copy;
- adds no copy to a harness that always gets the policy from another file. An
  import counts only for a harness that expands it: Claude Code and Antigravity
  do;
- removes a second copy that no session needs: only the policy text, or the whole
  file when nothing else is in it.

Show each change in a code block, as the complete text of a new file or the diff of
an existing one, with its path and:

- every other harness, profile, or device it reaches;
- any source that will skip, override, or contradict the policy;
- any instructions a harness will stop loading.

**Done:** the user approved each change to make. A declined or unanswered one is
not made, and the others can proceed. When a declined or failed change leaves a
selected harness without the current policy, propose another way to give it.

## 3. Write and verify

Re-read each file just before writing; if it changed since the proposal, propose
again. Write the approved text, then compare the result with it. Remove a copy
last, once the one that replaces it is in place.

When you cannot write to a file or setting, give the user the approved text and
where to put it, and report it as pending until they confirm. After a failed write,
check what the file now contains before retrying, and leave the changes that
succeeded in place.

A written file, or an agent saying it sees the policy, does not prove that it
loads. Ask the user to run the check from the harness's section, or run it
yourself with their permission, after the write and in the environment and
profile that were configured.

**Done:** the report gives, per file or setting, whether it was created, updated,
removed, unchanged, or pending, whether loading was verified, and any conflict
left in place.
