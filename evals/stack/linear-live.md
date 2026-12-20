# Live Linear integration test

Requires explicit permission for live writes and a connected Linear workspace.
The scenario tests the connector with fixture data. It simulates review and
delivery gates and never dispatches judges. Keep all IDs and responses outside Git.

1. Choose an authorized team and a unique run key. Resolve the team's Todo,
   In Progress, In Review and Done IDs, project statuses and an applicable
   active project label with [build](../../skills/stack/build/references/linear.md#project-labels).
   Stop if missing or ambiguous. Never create shared labels without authority.
2. Check for the run key including archived projects. Create one dedicated
   test project in In Progress with the label and one open milestone. Put the
   run key (letters, digits, hyphens and underscores) on its own line in the
   description. Select status, completedAt and milestone status on every read.
   Re-read it by ID. Require the expected team, label and milestone. Never
   adopt an unrelated project. Record the project ID before continuing.
3. Create one test issue in Todo under that milestone. Re-read all project
   issues after each change. Require one issue with unchanged IDs and the
   expected state. Advance to In Progress, then In Review.
4. Resume with only the project ID, run key and expected team and label.
   Reload project and issues from Linear. Verify the key and membership.
   Treat the last write as uncertain. Reconcile without repeating it.
   Reapply label selection without writing when already present.
5. Simulate a failed check followed by a fix. Move the issue back to In
   Progress, then In Review. With simulated passing gates move it to Done.
   Re-read until the milestone is done. If still stale after a bounded wait,
   leave closure pending. Close only this fixture as Completed.
6. Read back the project and issue. Check the original label set, completion
   and absence of duplicates. Keep the fixture for inspection. Report its URL.
   On interruption follow [reconciliation](../../skills/stack/build/references/linear.md#apply-one-change).
   Never reset an existing issue to replay the test.

Save the read-backs as one JSON object. Use the project entity from creation
read-back as `initial`, the recovered entity as `resumed` and the final one as
`final`. Include `teamId`, `labelId`, `runKey` and `reads` (seven complete
ListIssues responses in order, including the resumed read). Select the fields
checked by [the verifier](linear-live.mjs). Run
`node evals/stack/linear-live.mjs < private-evidence.json` locally.
