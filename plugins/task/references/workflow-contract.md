# Workflow contract

The task plugin ships the canonical policy. Regenerate the collaborator excerpt with `node tests/packaging/check-plugins.mjs --sync-contract` after an edit. Load only the sections the current phase links or needs.

## Project docs

Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## States

Report the task or job state by name. Keep step completion, check results and
review evidence in their own fields. Read existing template statuses as step
evidence and preserve them when the template depends on them.

| State | Evidence |
|---|---|
| In progress | Definition, investigation or implementation is underway. |
| Candidate | Implemented, relevant checks passed, diff self-reviewed, Base and Candidate evidence recorded. |
| Ready for human | Required AI review and recheck are complete, dispositions resolved and the required PR record is complete and has passed any required completeness check. CI may still be running. |
| Mergeable | Required CI passes for the exact candidate as merged into the current base, manual checks passed or have an authorized exception, and required approvals are recorded. |
| Decision needed | Work is paused on a developer decision. Record the question and what it blocks. |
| Blocked | Name the missing prerequisite or failure and the next action. |

When Base or Candidate changes, reassess affected checks and review evidence
before reporting readiness. A phase result alone cannot advance the task state.

## Plan

Record this core in the task before implementation. Use the plugin's template mapping.

- Change: files or symbols and intent.
- Reuse: the existing pattern or helper.
- AC → check: each criterion and the test, command or manual probe that proves it.
- First probe: the first check and its expected result.
- Assumptions: reversible choices, or `none`.

| Task type | First probe |
|---|---|
| Bug fix | Reproducer red on Base and green on Candidate. Record the command and failing line. |
| Refactor | Characterization tests green on Base and Candidate. |
| Access rule | Allow and deny cases for the affected roles and resources. |
| Complex business logic | Write acceptance tests first. |
| Straightforward feature | Test each automatable acceptance criterion. |
| Visual change | Drive the affected flow, check behavior and capture the result. |
| Docs or prose | `n/a: <reason>` |
| Other | Start with the check that proves the riskiest criterion. |

Controlled and unfamiliar Standard work add the plugin's full investigation fields.

## Lane and approval

Classify by consequence. A typo, local rename or mechanical update with a small blast radius is Lightweight and uses one cycle. A bounded feature, ordinary bug or refactor is Standard. Auth, money, migration or data integrity, public contracts, CI, hooks, approval gates, agent workflows, hardware control and high-impact architectural changes are Controlled. A repository-designated risk path is Controlled. A CODEOWNERS match identifies owners unless repository instructions explicitly designate the match as a risk gate. Record the designation and consequence when escalating.

Keep the lane in the template's lane field or at the start of Execution Approach. Mark proposals as such. Any phase that discovers higher consequence stops and records or proposes `Reclassify: <lane> · <reason>` with evidence, according to its write permissions. Resume only after the developer confirms the new lane and supplies its required definition and approvals. Only the developer can lower a lane, with the reason recorded.

A decision changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. Architecture, payment, database access and provider choices are decisions. Record them with an approval reference or mark them pending and block their dependent steps. Record reversible in-scope choices as assumptions.

For unfamiliar Standard work, require a read-only plan audit by the other vendor. Use `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`. Fold or obtain a developer waiver for every outstanding audit item. Controlled work also needs failure scenarios, negative tests and rollback evidence in the plan. Each negative test must be written by a non-implementing vendor or approved by the developer. Before any Controlled source edit, require explicit developer approval of the task-file commit recording the independent audit and every fold or waiver. Compare the approved steps with the current steps, excluding statuses and the Files and Tests fields. A missing or mismatched approval leaves work Blocked.

### Review triggers

Lightweight work self-reviews. Standard work needs an independent final review when any trigger fires on the full task delta: a recorded developer flag, an internal contract or dependency-manifest change, a weakened, skipped or deleted test, demonstrably untested changed behavior, more than about 400 changed lines excluding generated or mechanical changes, or an exhausted retry budget. Record evidence or the unavailable evidence as a trigger. Coverage that the repository cannot measure is `not measurable` and alone does not trigger review. Controlled work always requires independent final review at high effort. A higher consequence follows the reclassification gate first. Required review findings need an independent recheck after corrections before closure. Controlled merge also needs developer and domain-owner approval.

## Write preflight and resume

Confirm scoped authorization, recorded worktree and current branch, applicable lane gate and prerequisite status. Capture full HEAD, `git status --short -uall` and the index and worktree changes on planned paths separately. Preserve unrelated staged, unstaged and untracked work. Do not edit or commit a path where existing changes cannot be attributed safely.

| Start state | Action |
|---|---|
| Fresh authorized change | Start from current HEAD. Require clean planned code paths or isolate the authorized work. The task record may already contain the plan. |
| Blocked before code commit | Resume only in the recorded worktree and with the recorded baseline code and an exact match to the prior run's saved staged, unstaged and untracked evidence for its changes. A record-only commit since the block is compatible if its code is identical. Stop on missing evidence or mixed ownership. |
| Committed verification-only block | Resolve the existing Candidate and run the due checks against that subject in a matching worktree. Record the result without a code commit. |
| Record-only correction | Preserve the Candidate. Write and commit only authorized task record fields. |

When blocking before a code commit, record Base, worktree, owned paths and separate hashes or local evidence for the staged diff, unstaged diff and owned untracked content. Keep sensitive diff content outside the task record. Retain the prior attempt history. For code changes, commit only owned paths under the repository's branch and authorization rules. Standard and Controlled keep the code and task-record commits separate. A check used as Candidate evidence must run against the intended subject without uncommitted inputs that can affect it.

## Committed review

Resolve Base and Candidate to full commit IDs once. Use the recorded pair for a step, even when later steps exist. Final covers the first step's Base through the latest task Candidate. If further changes affect its code, spec or verification inputs, identify the newly reviewed revision and mark earlier evidence stale as applicable. A recheck uses the fix entry's Reviewed and Candidate pair for the original review. A record-only fix keeps the same code revision; recheck dispositions and changed record evidence even with an empty code diff. Use an explicitly identified task-record snapshot for record and authorization fields. An explicitly requested work-in-progress review has its own identity and cannot satisfy a committed review gate.

Read source, callers, tests and applicable checked-in rules at the pinned revision (`git show <candidate>:<path>` or an equivalent matching checkout). Record starting and ending checkout state. Optional checks require a matching workspace, predictable side effects compatible with its permissions and evidence attributable to the reviewed revision. Required review and recheck must use enforced read-only access, a fresh context and the vendor other than the author of the reviewed code. Recheck also uses the original reviewer's vendor and model. Controlled review and recheck run at high effort. If these conditions cannot be established, the required review remains outstanding.

Record the task and mode, pinned subject and task-record snapshot, reviewer
vendor/model/effort, fresh context and enforced access, coverage, findings,
checks and gaps. Give each finding a stable `F-x` ID, severity, path and line,
criterion or rule, concrete failure and smallest fix. Review in the order used
by the task review skill: behavior and criteria, security and integrity, test
strength, then project rules and complexity. Ignore formatting and report only credible failures. End with `Coverage:` and use
`Review gate: satisfied | outstanding` with reasons, where the gate applies.
It is outstanding when evidence, required coverage or dispositions are missing.
Final and final recheck assess every required criterion and Definition of Done
check. Pending merge CI remains a merge gate. Missing evidence of behavior
keeps any affected criterion open. Legacy verdicts still require the same gate evidence.

### Codex dispatch from Claude Code

When Codex is the executor, the main Claude session calls the installed Codex
companion's `task` command directly via `Bash`. Use a prompt file
(`--prompt-file`) and Bash's `run_in_background: true` for long jobs. A fresh
Codex context comes from `--fresh`, with `--write` omitted for read-only review
and diagnosis. Apply the same route to an explicitly requested review of
uncommitted work, with its separate snapshot identity.

Read the installed codex-collaborator integration instructions if available.
Do not use `Agent`, `codex:codex-rescue`, or `/codex:rescue` to launch a task
workflow job. A Claude subagent doing its own review or checks is a separate
route and returns any Codex dispatch request to the main Claude session. If the
direct route cannot satisfy the required permissions or model, leave the review
outstanding and report the blocker.

## Finding dispositions

Keep each ID. Record **Fixed** with verification, **Disputed** with evidence
(including proof it was already fixed at the reviewed revision), or **Deferred**
with an owner. For an unresolved item, record its evidence or next action and
report `Decision needed` or `Blocked` when it stops the task. Legacy
`Already fixed`, `Unclear` and `Blocked` entries remain readable and require
the same evidence or next action on recheck.

- A confirmed critical defect or mandatory security, legal or contractual breach
  blocks merge. A confirmed Blocker cannot be deferred.
- Fix an unmet criterion or obtain a developer-approved revision on record.
- Resolve disputes with evidence. The developer decides consequential disputes
  that remain open after recheck.
- Record an accepted trade-off as Deferred with the developer's approval in the
  Packet. Defer other non-blocking improvements with an owner or drop them with
  the reason recorded against the ID.

## Task phases

The task lifecycle owns task records. Use the repository template and established
task phase entrypoint if available. Otherwise use this contract and the same
field boundaries. **Lightweight** uses a one-line spec and a one-line result
with the check and outcome. Record authorization, checkout identity and any
blocker only as needed for a safe handoff. Skip the full template, Handoff,
Runs, Packet and separate record commit by default; use one scoped commit
when authorized. Follow explicit repository requirements.

For Standard and Controlled, definition writes only developer-authored definition fields
from confirmed input. Investigation traces each criterion to code and checks,
then records the plan, open decisions and Handoff. Implementation works only on
the authorized step, remaining steps or one cycle. Record Base and Candidate,
actual checks, step status and Remaining Work. Review returns a read-only
document. Review fixes records Reviewed and Candidate and all finding
dispositions in Step Results, and invalidates affected evidence. The launcher
saves authorized review artifacts, refreshes Handoff and Packet and owns any Runs fallback.
A delegated invocation never appends its own Runs entry. One invocation owns a
phase; an adapter must not start a parallel workflow over the same record.

Without a project task record, keep a transient handoff with objective, scope,
checkout, planned checks, approval and outcome. Do not invent a task record or
grant approval. Apply the same review identities and relevant gates. If a
required gate needs durable approval or evidence and the project has no place
to keep it, ask where to record it before proceeding.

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
Keep Candidate verification and hosting-policy merge checks separate. Record the
actual CI revision even when it differs from Candidate. Reuse an earlier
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

## Context economy

Every model request re-reads the whole conversation, so each round trip and
each large read is paid again by every later request in the run.

- Batch independent reads and searches into one message. Chain sequential
  commands that need no judgment between them into one command, for example
  format, the fast form of Verify and `git add`.
- Read the task file once per run. After that, find a section by its heading
  and read only that range. Read long code and test files by the ranges the step
  or finding points to.
- Update the task record with targeted edits to the sections that change. Never
  generate a script that rewrites the task file.
- Keep command output and logs out of the task file: link the evidence and
  state the result in one line.

## Handoff block

Read this block first for definition resume, investigation, implementation,
correction and recovery. Follow its `Read first` links, then confirm checkout and
authorization from the record. For review, plan audit and recheck:
Take Base, Candidate and Worktree from the record. Read Handoff and Packet last,
after the spec, diff and evidence, as author claims to verify.
If Handoff disagrees with the record, the record wins; report the stale block.
Keep it under the task title or in the template's Handoff field.

```markdown
## Handoff
Lane: <lane>   Base: <sha | none>   Candidate: <sha | none>   Worktree: <path>
Done: <criteria with linked evidence>
Next: <one next action and its verification command>
Open: <pending decisions or blockers | none>
Read first: <instruction sections and canonical example paths>
```

Summarize and link Remaining Work from `Next` and `Open` when it exists. Keep
the details there.

## Packet

Use one screen for the PR description. Link evidence. Candidate is the verified
change commit. Identify the PR head too if it differs.

```markdown
## Packet: <task> — <lane>
Candidate: <sha>
CI: none | pending | stale (<sha>) | <status>

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| <criterion> | <test or probe> | <result or n/a> | <result and evidence link> |

Risk paths and test integrity: <links to CI-owned results and reported SHAs>
Files outside plan: none | <path — reason>
Review triggers: <trigger · evidence> | none
Review: pending | self | <vendor, model/effort, verdict and evidence link>
- <finding> → <the plugin's recorded disposition>
Usage: <vendor model/effort × runs>, … · First pass: verify <yes | no | pending | unavailable>, review <yes | no | n/a> · Human minutes: spec <n> / review <n> / rework <n> | not recorded

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <checks and owners>
```

CI owns verify, risk-path and test-integrity results as PR checks or comments.
Link them at their reported SHA and flag stale results. Label any local
fallback as agent-reported and unverified by CI. The repository's Packet check
should reject missing AC checks, unexplained integrity items or out-of-plan
paths, and a Packet that claims current CI evidence for a different PR head. If the check is
unavailable, record the gap and keep machine readiness outstanding. Lightweight
uses its result line as the PR record and follows any required CI gates.

Get usage and first-pass results from tool, review and CI history where
available. Use the first attributable required verify result for the first proposed
Candidate subject and the initial review (full coverage with zero Blockers or Majors).
Report pending or unavailable evidence as such. Take human minutes from the
developer when supplied.

## Runs

Use tool usage reports first. Where they lack run counts, the launcher records
one line per completed, failed, cancelled or separately resumed invocation,
including reviews and diagnosis. Workers leave the record to the launcher.

```markdown
Runs:
- <stage> · <vendor> <effective model>/<effort> · <outcome> [· <identifiers>[; <job ID or evidence link>]]
```

Identifiers let local telemetry link a run to its token usage. Start field 4
with them, separated by `; `, and write them once, when the line is first
recorded:

- `codex thread <uuid>`: from the companion's `Thread ready (<uuid>)`.
- `claude session <uuid>`: from the `telemetry: claude session <uuid>` prompt
  context, present only while collection is on. A subagent run adds
  `agent <agent-id>` from its Agent tool record.

Leave out an identifier you were not given; never guess one, and never write
`unknown` in its place. One malformed identifier drops the line's whole field 4
from telemetry. The importer reads identifiers from the task file, before it
reduces field 4 to its link.

Record each actual invocation once. Leave ambiguous jobs pending, reuse the
existing entry for replayed notifications and preserve legacy entries. Use
`unknown` for unavailable settings. If history cannot retain the first required
verify result, link or record the check, SHA and outcome before retrying.

## Learning

Use the repository's findings log for material findings, escaped bugs and
repeated corrections. One line records the issue, lane, check that should have
caught it and fix. If no log exists, flag the gap to the developer. Review
recurring classes weekly. Prefer a failing test or type, then lint or CI,
then a canonical example. Add a line to `AGENTS.md` only if those cannot
prevent the recurrence. Remove rules that no longer serve a purpose.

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
