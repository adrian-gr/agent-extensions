# Changing code

Rules for every phase that writes code: implementation and review fixes.

## Rules for every change

1. **Stay in scope:** Expected Scope plus the Files subsection. A small file outside it that the change directly needs, such as an export or a test helper, is fine where `AGENTS.md` permits it; record it in Scope Deviations. Stop and ask before anything significant: another package, a public contract change, a new pattern, a schema or Row Level Security change, or an unapproved dependency.
2. **No extras.** No unrelated refactoring, renaming, reformatting or opportunistic fixes. Report any other problem you notice instead, with its location and consequence.
3. **Don't make [decisions](lanes.md#decisions).** Record a new one as a pending `DEC-x` with options and a recommendation, and stop only the work that depends on it.
4. **Follow the codebase:** `CODE_GUIDELINES.md`, the cited architecture rules, and the naming, structure and error handling of nearby code. Make the smallest correct change. Reuse an existing helper, the standard library or an installed dependency before writing new code; no speculative abstraction.
5. **Use only what exists.** Confirm each unfamiliar function, option, endpoint, config key, environment variable and package in the installed version, from its source, types or official documentation, never from memory. No invented values or stubs presented as finished work.
6. **Build for failure.** Handle slow, missing, empty and invalid input where it enters. Don't swallow errors or leave work half finished, and make the likeliest failure show up through the logging or error reporting the project already has. Avoid a query, request or full scan per item when a simple alternative exists.
7. **Keep checks honest.** Never weaken, skip or delete a test, lint rule, type check, coverage limit or CI step, or change an assertion, just to make it pass. If a test contradicts the acceptance criteria, stop and report it.
8. **Keep backends isolated.** Run migrations and backend checks only against the isolated local stack `TESTING.md` describes, never shared or production environments. Never put secrets or trusted operations into client code.
9. **Leave the diff clean.** No debug output, diagnostics, commented-out code or stray TODOs in a commit, and nothing you can't explain simply. Update the docs, types and examples in scope that the change made wrong.
10. **Never lower the lane.** On a higher consequence, stop all source edits at once and [reclassify](lanes.md#lane-and-approval).

## Compare old and new

When you replaced or rewrote existing code, run the old and the new version on the same odd inputs before you call it done. The new tests prove what should change; this shows what shouldn't have.

- **Inputs:** every value that reaches the changed code, from files, configuration and callers: empty, missing, badly formed, of another type (a number or `null` where text is expected), repeated, and with an extra or missing ending.
- **Old version:** the step's Base, or `Reviewed:` for a review fix, loaded in memory (`git show <sha>:<path>`) or in a system temporary folder, never inside the repository. Remove what you created.
- **Result:** every difference must be one the criteria ask for. Otherwise keep the old behavior, with a test, or treat it as a [decision](lanes.md#decisions). Record one line in Verification Results with the inputs compared.

## Write preflight and resume

Confirm the authorization, worktree, branch, lane gate and prerequisite status. Capture full HEAD, `git status --short -uall`, and the staged and unstaged changes on planned paths separately. Preserve unrelated work. Don't edit or commit a path whose existing changes you can't attribute safely.

| Start state | Action |
|---|---|
| Fresh authorized change | Start from current HEAD. Planned code paths must be clean, or isolate the authorized work. The task record may already hold the plan |
| Blocked before the code commit | Resume only in the recorded worktree, on the recorded baseline code, with staged, unstaged and untracked content that exactly matches the saved evidence. A record-only commit since then is fine if the code is identical. Stop on missing evidence or mixed ownership |
| Committed, only verification blocked | Run the due checks against the existing Candidate in a matching worktree. Record the result without a code commit |
| Record-only correction | Keep the Candidate. Write and commit only authorized record fields |

**When you block before a code commit,** keep your edits and record Base, worktree, owned paths, and separate hashes or local evidence for the staged diff, unstaged diff and owned untracked content. Keep sensitive diff content out of the task file. Commit the record only when authorized.

## Scoped commits

Running a writing phase authorizes its local commits. Don't push, amend, rewrite history or open a pull request unless the developer or `AGENTS.md` says to. If `AGENTS.md` reserves commits for the developer, ask once, before the first edit, for the commits of the whole task and record the answer in Execution Approach.

- **Branch:** a named branch (not a detached HEAD) that isn't the default one, unless `AGENTS.md` or the developer allows it. Otherwise stop and ask for a task branch.
- **Paths:** `git add -- <new files>`, then `git commit -m "<message>" -- <paths>`, which commits only those paths even when other files are staged. Never `git add -A` or `git add .`.
- **Check** each commit with `git show --stat HEAD`.

| Lane | Commits |
|---|---|
| Lightweight | One scoped commit |
| Standard, Controlled | A **code commit** with code and tests only (`<task-slug>: step N — <outcome>`). The last one is the **Candidate**. Then a **record commit** with only the task file (`<task-slug>: step N record`) and any saved review file. It doesn't move the Candidate |

A developer approval goes into the next record commit, not its own.

## Verify

`AGENTS.md` names the repository's verify entry point in two forms: full (`verify`) and fast (`verify --fast`: format, types, lint, affected tests). Agents, people and CI run the same one. CI's full run is the authoritative one.

| Stage | Run |
|---|---|
| While implementing or fixing | The fast form when inputs changed |
| Before Candidate | The checks relevant to the change, plus a final diff inspection. The full form only when CI is slow, flaky or unavailable for this change |
| After corrections | The affected checks |
| Before merge | Required CI green on the revision the hosting policy selects |

- **Evidence** needs the check, the exact SHA or tree it ran at, the result and a link. Run it at the Candidate with no uncommitted input that could affect it; otherwise it is diagnostic only. Pending, stale, unavailable and unknown never count as passes.
- **Reuse** an earlier result only after comparing the subject and its approval and verification inputs, task and review files included. If any changed or you're unsure, rerun.
- **Can't run it?** Run every authorized check whose prerequisites exist, manual, browser and device ones included, and record the observer, environment, outcome and anything left unexercised. For the rest, record the missing prerequisite and who can complete it, and continue with independent checks.
- **Hosted CI** stays on the PR, its only record. Copying its results into the task file makes a new head that needs CI again. A criterion only CI can prove names its PR check as evidence.
- **Base check:** only when it adds evidence, such as reproducing a bug, characterizing a refactor or separating an existing failure.
- **Fallback:** without a fast form, run the affected tests `TESTING.md` names. Without any entry point, use the commands `TESTING.md` names and record `Verify: none named` in Remaining Work. Never invent a command.
- **Completion hook:** a repository-owned hook may run the fast form when code, staged, untracked or toolchain inputs change. It respects Decision needed and Blocked stops and never replaces CI.

## Retry budget

An attempt is a change made to fix an unexpected failure, then a rerun. A first probe's or new test's expected red, a missing prerequisite and a rerun without a fix don't count. Attempts at the same failure add up across retries, resumes and sessions.

1. Before each retry, read the prior attempts in Step Results. Record the command, expected and actual result, what changed and why it failed.
2. After two attempts with no new information, change strategy.
3. If the third fails, stop as `Blocked: retry budget`, with no `DEC-x`. Put the reproducer, expected vs actual and attempts in Handoff `Next` and Remaining Work, for read-only diagnosis by the other vendor. The launching session or the developer dispatches it.

A write after the diagnosis needs the existing authorization. The exhausted budget remains a [review trigger](lanes.md#review-triggers).
