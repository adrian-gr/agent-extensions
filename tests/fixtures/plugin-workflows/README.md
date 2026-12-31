# Plugin workflow regression fixtures

These fixtures use invented data and record excerpts. Copy them into a disposable checkout for agent runs. Replace the illustrative revision labels with commits from that checkout when testing Git-backed gates.

| Fixture | Expected outcome |
|---|---|
| [Full task and stale approval](full-task.md) | Revision A's approval cannot authorize revision B. Implementation waits for explicit approval of B even though the waiver leaves the plan body unchanged. |
| [One-cycle task](one-cycle-task.md) | A cold resume finds the named worktree and single check. The typo stays Lightweight. |
| [Legacy review and fix record](legacy-review-fixes.md) | A record-only disposition keeps the Candidate. A recheck can evaluate a disposition at equal revisions without inventing code changes. |
| [Dirty Git snapshot](git-offset.test.mjs) | Separate staged and unstaged diffs are nonempty. The legacy net diff and untracked checks report the same input as the clean baseline. |
| [Prototype interactions](prototype.md) | Setup views remain distinct from proof of completed actions and from exercises that span multiple views. |

## Milestone 1 observations

- At baseline `211b41e`, all four setup assertions in the [coverage test](../../requirements-prototype/coverage.test.mjs) failed. The requirements rail credited R1 after a sign-in jump, R4 after a new-item jump, R6 after a failed-item jump, and R9 after a tablet jump.
- The dirty Git test reproduced the known fingerprint limitation. The test passes when the baseline limitation is reproduced. It is an input for future snapshot validation.
- With the starter fix, all eight coverage tests pass. A headless Edge smoke passed sign-in, creation and validation, forced failure and retry, the platform exercise, dialog dismissal, role switching, Back/Forward, and reset. The page reported no JavaScript errors or external HTTP requests.

Run both deterministic suites with `node --test tests/requirements-prototype/coverage.test.mjs tests/fixtures/plugin-workflows/git-offset.test.mjs`. The prototype interaction smoke needs a browser. The full task, one-cycle and legacy review records are inputs for future host runs, with the [collaborator evaluation cases](collaborator-evals.md) covering companion-dependent cases.

The [task skill cases](task-evals.md) cover the `task` plugin, and the [engineering skill cases](engineering-evals.md) the `engineering` plugin.

The [Milestone 2 cases](milestone-2.md) pair the same fixtures across installed configurations. Its [snapshot suite](../../codex-collaborator/review-snapshot.test.mjs) runs locally with Node and Git.

The [Milestone 3 cases](milestone-3.md) cover packaging, authoring, dispatch, run evidence and the prototype paths. The [package tests](../../packaging/check-plugins.test.mjs) include the documented manual-copy layout.

The [Milestone 4 cases](milestone-4.md) cover UI dispatch, documentation ownership and depth, and visual deliverable routing.
