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
2. **Only the approved destinations change.** Configuration, overrides, other
   rules, and built-in system prompts stay as they are: report a conflict there
   instead of fixing it.
3. **No backups.** Create no copy of a previous version, and say so before
   approval: undoing a change takes a new reviewed edit.
4. **A session should load the policy once.** Some harnesses also read another
   harness's file. Two copies cost context, and they contradict each other once
   only one is updated.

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
is the destination: name it, with the other profiles or harnesses that read it.

Unless the request gives them, ask for the language of conversation and reports,
and the language of code, comments, and Git text. Offer those of an installed
policy as the default; the language of this chat is not an answer.

**Done:** each destination has a known path, current content, and language
choice, or is pending with its reason.

## 2. Propose and get approval

Fill the template's two language placeholders, then prepare each destination:

- **No policy yet:** add the policy and keep the existing instructions.
- **Policy already installed:** replace its text with the template's and keep
  everything outside it. An installed line that differs may be an older template
  or the user's own edit, and the file does not say which: list each line the
  update would change or drop, so the user can keep it.

Point out any instruction kept in the file that contradicts the policy, and let
the user choose.

Then check which copies of the policy each harness would load once everything is
written, for the selected harnesses and those that also read a destination:

- **No copy of its own, and every session gets the policy from another file:**
  recommend adding none.
- **Two copies in the same session:** recommend removing one, unless some sessions
  load only that one.

Every copy these harnesses still load must match the approved text: when one is
outside the selection, propose adding it.

Show the complete text of a new file, or the diff of an existing one, in a code
block, with its destination, every other harness or device the change reaches,
and any source that will override it.

**Done:** the user approved the text for each destination to write. A declined or
unanswered destination stays unchanged, and the approved ones can proceed.

## 3. Write and verify

Re-read each destination just before writing; if it changed since the proposal,
propose again. Write the approved text, then compare the result with it. Remove a
copy only once the one that replaces it is in place; if that one was declined or
failed, propose again for the harness that relied on it.

When you cannot write to a destination, give the user the approved text and where
to put it, and report it as pending until they confirm. After a failed write,
check what the destination now contains before retrying, and leave the
destinations that succeeded in place.

Only a fresh session shows that the instructions load. Ask the user to start one
and run the check from the harness's section, or run it yourself with their
permission, in the environment and with the profile that were configured. A
written file, or an agent saying it sees the policy, does not prove loading.

**Done:** the report gives, per destination, whether it was created, updated,
removed, unchanged, or pending, whether loading was verified, and any conflict
left in place.
