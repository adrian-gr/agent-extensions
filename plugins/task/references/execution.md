# Execution contract

Write preflight, verification, retries and the Packet. Part of the [workflow contract](workflow-contract.md); load only the sections the current phase links or needs.

## Write preflight and resume

Confirm scoped authorization, recorded worktree and current branch, applicable lane gate and prerequisite status. Capture full HEAD, `git status --short -uall` and the index and worktree changes on planned paths separately. Preserve unrelated staged, unstaged and untracked work. Do not edit or commit a path where existing changes cannot be attributed safely.

| Start state | Action |
|---|---|
| Fresh authorized change | Start from current HEAD. Require clean planned code paths or isolate the authorized work. The task record may already contain the plan. |
| Blocked before code commit | Resume only in the recorded worktree and with the recorded baseline code and an exact match to the prior run's saved staged, unstaged and untracked evidence for its changes. A record-only commit since the block is compatible if its code is identical. Stop on missing evidence or mixed ownership. |
| Committed verification-only block | Resolve the existing Candidate and run the due checks against that subject in a matching worktree. Record the result without a code commit. |
| Record-only correction | Preserve the Candidate. Write and commit only authorized task record fields. |

When blocking before a code commit, record Base, worktree, owned paths and separate hashes or local evidence for the staged diff, unstaged diff and owned untracked content. Keep sensitive diff content outside the task record. Retain the prior attempt history. For code changes, commit only owned paths under the repository's branch and authorization rules. Standard and Controlled keep the code and task-record commits separate. A check used as Candidate evidence must run against the intended subject without uncommitted inputs that can affect it. A result with such an input is diagnostic only: rerun it on a clean matching subject when authorized, or record it as pending; never mark a step complete on it.

## Scoped commits

Running a writing phase authorizes its local commits. Don't push, amend, rewrite history or open a pull request unless the developer or `AGENTS.md` says to.

- **Branch:** commit only on a named branch (not a detached HEAD) that isn't the default branch, unless `AGENTS.md` or the developer allows it. Otherwise stop and ask for a task branch.
- **Paths:** name the paths explicitly: `git add -- <new files>`, then `git commit -m "<message>" -- <paths>`. This commits only those paths, even when other files are staged. Never use `git add -A` or `git add .`.
- **Check:** after each commit, confirm with `git show --stat HEAD` that it holds only what it should.

## Verify

`AGENTS.md` names the repository's verify entry point in two forms: full (for
example `verify`) and fast (`verify --fast`: format, types, lint, affected tests).
Agents, people and CI run the same entry point. CI's full run is the
authoritative one.

| Stage | Run |
|---|---|
| While implementing or fixing | The fast form when inputs changed |
| Before Candidate | The checks relevant to the change, plus a final diff inspection. The full form only when CI is slow, flaky or unavailable for this change |
| After corrections | The affected checks |
| Before merge | Required CI green on the actual revision selected by the hosting policy |

Record the check identity, actual tested SHA or tree, result and evidence link.
Keep Candidate verification and hosting-policy merge checks separate. The PR
checks are the only record of hosted CI: don't copy its results or pending
status into the task file, because each such commit makes a new head that needs
CI again. A criterion that only hosted CI can prove names its PR check as the
evidence. Read the results on the PR when reporting readiness. Reuse an earlier
Candidate result across a record-only update only after comparing the reviewed
subject and its approval and verification inputs. A task or review file change
that changes any of those inputs needs fresh evidence. CI for another revision
cannot meet the hosted merge gate. Pending, stale, unavailable and unknown
results never count as passes.

Run a Base check only when its result adds evidence, such as reproducing a bug,
characterizing a refactor or distinguishing an existing failure. After fixes,
rerun affected checks and justify reuse of unaffected results by comparing
their inputs. If applicability is uncertain, rerun the check. Required CI
still runs on the final merge subject. For Lightweight, use the relevant quick
checks. A repository-owned completion hook can run fast verification when
HEAD, staged or unstaged changes, untracked inputs or the verify toolchain
change. Respect Decision needed and Blocked stops; the hook never replaces CI.
Without a fast form, use the affected tests `TESTING.md` names. Without any entry
point, use the commands `TESTING.md` names and record `Verify: none named` in
Remaining Work as a gap for the developer. Never invent a command.

## Packet

Use one screen for the PR description. Link evidence. Candidate is the verified
change commit. Identify the PR head too if it differs.

```markdown
## Packet: <task> — <lane>
Candidate: <sha>
CI: see PR checks

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| <criterion> | <test or probe> | <result or n/a> | <result and evidence link> |

Risk paths and test integrity: see PR checks | <local fallback result>
Files outside plan: none | <path — reason>
Review triggers: <trigger · evidence> | none
Review: pending | self | <vendor, model/effort, verdict and evidence link>
- <finding> → <the plugin's recorded disposition>
First pass: verify <yes | no | pending | unavailable>, review <yes | no | n/a> · Human minutes: spec <n> / review <n> / rework <n> | not recorded

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <checks and owners>
```

CI owns verify, risk-path and test-integrity results as PR checks or comments.
The `CI:` line is fixed; write `CI: none` only when the repository has no hosted
CI. Label any local fallback as agent-reported and unverified by CI. The
repository's Packet check should reject missing AC checks and unexplained
integrity items or out-of-plan paths. It reads CI from the PR, not from the Packet. If the check is
unavailable, record the gap and keep machine readiness outstanding. Lightweight
uses its result line as the PR record and follows any required CI gates.

Get first-pass results from review and CI history where
available. Use the first attributable required verify result for the first proposed
Candidate subject and the initial review (full coverage with zero Blockers or Majors).
Report pending or unavailable evidence as such. If history cannot retain the
first required verify result, link or record the check, SHA and outcome before
retrying. Ask the developer for human minutes before the last record commit, and
write `not recorded` without an answer. Don't make a commit only to fill in
either value later: leave a pending first pass as `pending`. The telemetry import also
reads an uncommitted edit.

## Retry budget

An attempt is a change made to fix an unexpected failure, then a rerun. The
expected red of the First probe or a new test, a missing prerequisite, and rechecking availability without a fix do not count. Count attempts at
the same failure across retry loops and resumes. Read the
prior attempts before retrying. Record the command or reproducer, expected
and actual results, what changed and why the attempt failed.

After two attempts without new information, change strategy. Count the third failure only after the
strategy change, then stop as `Blocked`. Keep the retry-budget evidence for `Review triggers`.
Hand the reproducer, expected vs actual and prior attempts with their outcomes
to the other vendor for read-only diagnosis. Any fresh write job after diagnosis
needs the existing authorization. Keep the attempt history.
