# Baseline and change evidence

Load before delegating write-capable work, when verifying its result, and for any
review (including review-only requests).

## Baseline (before dispatch or review)

Always record the checkout explicitly:

```text
git rev-parse --show-toplevel
git status --short --branch      # branch, or "HEAD (no branch)" when detached
git rev-parse HEAD
```

Then scale the capture to attribution risk:

| Working tree | Also capture |
|---|---|
| Clean | — |
| Pre-existing changes in unrelated files | `git status --short -uall` |
| Pre-existing changes in planned files | Above, plus `git diff` and `git diff --cached` saved to files in a scratch directory outside the repository, and copies of relevant untracked files |

- A filename list alone cannot separate developer edits from task edits in the same
  file; save the diff content in that case.
- Keep saved diffs local, minimal and outside shared logs and task files; they may
  contain secrets. Follow repository rules on what code the other vendor may see.
- If existing edits cannot be safely separated, stop and propose isolation (for
  example a separate worktree) and get approval for the Git command. Do not stash,
  reset or switch branches without authorization.
- For a review with no trustworthy before-state, ask the developer for the intended
  scope or record the limit in the review.

## Verification (after the job)

Recheck the checkout (root, branch, HEAD) as above, then compare the Codex report
against:

- `git status --short -uall` — current state;
- `git diff` and `git diff --cached` — unstaged and staged changes;
- `git diff <baseline-HEAD> HEAD` — commits made since the baseline;
- `git ls-files --others --exclude-standard` — new untracked files; read the relevant
  ones, since ordinary diffs omit them.

Compare with the saved baseline diff where one exists. These commands are evidence,
not an attribution mechanism: report uncertainty instead of claiming ownership of
changes that cannot be attributed.
