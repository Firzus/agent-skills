# Ship a change

## Branch and commits

- Start the branch subject with the Linear issue identifier, when there is one
  (for example `fix/fir-31-double-charge`), so Linear links the branch.
- Before shipping, check that the diff and the commits hold only this change,
  and squash local `chore(wip)` commits before the first push.
- A pushed history is rewritten only with the user's agreement, and pushed
  with `--force-with-lease --force-if-includes`.

## Pull request

Push the branch and open a pull request:

- **Title:** the outcome, as a Conventional Commit subject.
- **Body:** the problem in the user's terms, what changed, the decisions taken
  and who took each, with the record of any experiment behind them or a link
  to the issue that holds it, how it was verified (checks run, review outcome, what
  could not be exercised), and the closing reference of each Linear issue it
  resolves (for example `Fixes FIR-31`).

Without a remote or a way to open a pull request, keep the branch, give the
exact commands that would ship it, and report shipping as pending. When the user
works alone and has no remote, offer the local alternative: merging the branch
into the default branch, which they approve like any merge.

## Merge and deploy

Merge, on the user's request, only after the required checks and reviews
pass. A merged change is not a deployed change; report each separately.
