# Baseline and change evidence

What to capture before a job, and how to check what it did.

## Baseline (before dispatch or review)

Always record the checkout:

```text
git rev-parse --show-toplevel
git status --short --branch      # branch, or "HEAD (no branch)" when detached
git rev-parse HEAD
```

| Working tree | Also capture |
|---|---|
| Clean | — |
| Existing changes in unrelated files | `git status --short -uall` |
| Existing changes in planned files | The above, plus `git diff` and `git diff --cached` saved to files outside the repository, and copies of relevant untracked files. A list of filenames can't separate two people's edits in one file |

- Keep saved diffs local, minimal and out of shared logs and task files: they may contain secrets. Follow repository rules on what code the other vendor may see.
- If existing edits can't be separated safely, stop, propose isolation such as a worktree, and get approval for the Git command. Don't stash, reset or switch branches without authorization.
- For a review with no trustworthy before-state, ask for the intended scope or record the limit in the review.

## Verification (after the job)

Recheck root, branch and HEAD, then compare the report with:

- `git status --short -uall`: current state;
- `git diff` and `git diff --cached`: unstaged and staged changes;
- `git diff <baseline-HEAD> HEAD`: commits since the baseline;
- `git ls-files --others --exclude-standard`: new files. Read the relevant ones, since diffs omit them.

Compare with the saved baseline diff where one exists. Report uncertainty instead of claiming who made a change you can't attribute.

### Review jobs

A review job changes nothing, so don't inspect the reviewed diff again. Confirm that the checkout and `git status --short -uall` match the baseline, and that the report names the pinned subject, the reviewer and its coverage. For a recorded task, follow the phase's launcher rules. For a standalone review, read only the code each finding cites and reproduce that finding.

## Review snapshot

A committed review uses the Base and Candidate the launcher pinned. For explicitly requested work in progress, run this before and after the read-only review, and again before relying on the result:

```text
node "<skill directory>/scripts/review-snapshot.mjs" "<recorded worktree>" [<approved review-output path>...]
```

It hashes the index, staged patch, unstaged patch and non-ignored untracked content separately, and binds them to the worktree and HEAD.

- Exclude only exact, approved review-output paths that can't affect the reviewed changes, and use the same ones every time.
- Record `Reviewed snapshot: <worktree> · <HEAD> · <fingerprint>` and the reviewed scope. The helper measures the whole checkout, so say which changes belong to the request.
- Keep one writer. If capture fails, the scope is uncertain, an excluded input changed or the fingerprints differ, the review is unverified or stale.
- A work-in-progress result never satisfies a committed review gate.
