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

### Review jobs

A review job changes nothing, so don't inspect the reviewed diff again. Confirm that
the checkout and `git status --short -uall` match the baseline, and that the report
names the pinned subject, the reviewer and its coverage. For a recorded task, then
follow the phase's launcher rules. For a standalone review, read only the code each
finding cites and reproduce that finding.

## Review snapshot

For a committed review, use the resolved Base and Candidate supplied by the
launcher. For recorded tasks, follow the selected phase's rules for choosing
that pair and identify live task-record inputs separately.

For explicitly requested work-in-progress review, run
`node "<skill directory>/scripts/review-snapshot.mjs" "<recorded worktree>"`
before and after the read-only review. The helper hashes the index, staged patch,
unstaged patch and non-ignored untracked content independently. It binds them to
the worktree and HEAD. Keep raw diffs local. Pass exact, approved review-output
paths as optional arguments only when they cannot affect the reviewed subject or
its inputs. Keep the same exclusions for every comparison.

Disclose the reviewed scope and record `Reviewed snapshot: <worktree> · <HEAD> · <fingerprint>`.
The helper measures the checkout, so separately identify which changes belong to
the request. Coordinate one writer and require matching captures before crediting
the result. Capture again before relying on it. If capture fails, the scope is
uncertain, excluded inputs changed, or the fingerprints differ, treat the review
as unverified or stale. A work-in-progress result cannot satisfy a committed
Candidate gate.
