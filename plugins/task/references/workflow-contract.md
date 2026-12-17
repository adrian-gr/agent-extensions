# Workflow contract

The task plugin ships the canonical policy. Regenerate the collaborator excerpt with `node tests/packaging/check-plugins.mjs --sync-contract` after an edit.

## Project docs

Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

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
| Docs or prose | `n/a: <reason>` |
| Other | Start with the check that proves the riskiest criterion. |

Controlled and unfamiliar Standard work add the plugin's full investigation fields.

## Lane and approval

Classify by consequence. A typo, local rename or mechanical update with a small blast radius is Lightweight and uses one cycle. A bounded feature, ordinary bug or refactor is Standard. Auth, money, migration or data integrity, public contracts, CI, hooks, approval gates, agent workflows, hardware control and high-impact architectural changes are Controlled. A repository-designated risk path is Controlled. A CODEOWNERS match identifies owners unless repository instructions explicitly designate the match as a risk gate. Record the designation and consequence when escalating.

Keep the lane in the template's lane field or at the start of Execution Approach. Mark proposals as such. Any phase that discovers higher consequence stops and records or proposes `Reclassify: <lane> · <reason>` with evidence, according to its write permissions. Resume only after the developer confirms the new lane and supplies its required definition and approvals. Only the developer can lower a lane, with the reason recorded.

A decision changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. Architecture, payment, database access and provider choices are decisions. Record them with an approval reference or mark them pending and block their dependent steps. Record reversible in-scope choices as assumptions.

For unfamiliar Standard work, require a read-only plan audit by the other vendor. Use `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`. Fold or obtain a developer waiver for every outstanding audit item. Controlled work also needs failure scenarios, negative tests and rollback evidence in the plan. Each negative test must be written by a non-implementing vendor or approved by the developer. Before any Controlled source edit, require explicit developer approval of the task-file commit recording the independent audit and every fold or waiver. That is the approved revision even when the text of the plan did not change. Resolve it and compare the current steps excluding statuses, Files and Tests with that revision using `git show <revision>:<task file>`. Earlier approval and implementation authorization cannot satisfy this gate. A missing or ambiguous revision keeps work blocked.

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

When blocking before a code commit, record Base, worktree, owned paths and separate hashes or local evidence for the staged diff, unstaged diff and owned untracked content. Keep sensitive diff content outside the task record. Retain the prior attempt history. For code changes, commit only the reviewed owned paths and commit the task record separately under the repository's existing branch and authorization rules. A check used as Candidate evidence must run against the intended subject without uncommitted inputs that can affect it.

## Committed review

Resolve Base and Candidate to full commit IDs once. Use the recorded pair for a step, even when later steps exist. Final covers the first step's Base through the latest task Candidate. If further changes affect its code, spec or verification inputs, identify the newly reviewed revision and mark earlier evidence stale as applicable. A recheck uses the fix entry's Reviewed and Candidate pair for the original review. A record-only fix keeps the same code revision; recheck dispositions and changed record evidence even with an empty code diff. Use an explicitly identified task-record snapshot for record and authorization fields. An explicitly requested work-in-progress review has its own identity and cannot satisfy a committed review gate.

Read source, callers, tests and applicable checked-in rules at the pinned revision (`git show <candidate>:<path>` or an equivalent matching checkout). Record starting and ending checkout state. Optional checks require a matching workspace, predictable side effects compatible with its permissions and evidence attributable to the reviewed revision. Required review and recheck must use enforced read-only access, a fresh context and the vendor other than the author of the reviewed code. Recheck also uses the original reviewer's vendor and model. Controlled review and recheck run at high effort. If these conditions cannot be established, the required review remains outstanding.

Record reviewer vendor, model, effort, context and enforced access separately from reviewed identity, coverage, findings and verdict. Required review cannot return `Ready` or `Ready to close` when any of its requirements or coverage is missing or unknown. A step or step recheck uses `Ready`, `Fix F-x … first` or `Not ready: <outstanding condition>`. A final or final recheck uses `Ready to close` or `Not ready: <reason>`, with current evidence for every required criterion and Definition of Done check. Keep legacy reviews readable. Establish missing gate evidence before counting a legacy result.

A compatible review document includes the task and mode, Base and Candidate, review date and provenance, independence and coverage, stable `F-x` IDs with severity, location, criterion or rule, concrete case, impact and proposed fix, plus checks run, gaps and verdict. A work-in-progress review names its snapshot instead of asserting a committed Candidate.

## Finding dispositions

Preserve each finding ID and give it exactly one disposition with evidence or a next action.

| Disposition | Meaning |
|---|---|
| \`Fixed\` | Valid finding resolved at the Candidate, with the required verification. |
| \`Already fixed\` | Evidence shows the finding was absent at the reviewed revision. If it disappeared only after review, identify and verify the correcting Candidate. |
| \`Disputed\` | Specific repository or check evidence rebuts the finding. A consequential unresolved dispute blocks readiness. |
| \`Deferred\` | Valid finding outside scope, with an owner. A confirmed Blocker cannot be deferred. |
| \`Blocked\` | Scope, a decision, approval, or a retry stop prevents a fix. Map a valid out-of-scope Blocker here and name its owner and unblock action. |
| \`Unclear\` | Information is insufficient to verify or act on the finding. Identify what is needed. |

A confirmed Blocker stays open until fixed. The developer may also resolve an unmet-criterion Blocker by recording an explicit revision of that criterion. A sign-off, unsupported dispute, or disposition alone cannot establish closure.

## Task phases

The task lifecycle owns task records. Use the repository template and established
task phase entrypoint if available. Otherwise use this contract and the same
field boundaries. Definition writes only developer-authored definition fields
from confirmed input. Investigation traces each criterion to code and checks,
then records the plan, open decisions and Handoff. Implementation works only on
the authorized step, remaining steps or one cycle. Record Base and Candidate,
actual checks, step status and Remaining Work. Review returns a read-only
document. Review fixes records Reviewed and Candidate and all finding
dispositions in Step Results, and invalidates affected evidence. The launcher
saves authorized review artifacts, refreshes Handoff and Packet and owns Runs.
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
| While implementing or fixing | The fast form |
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

Targeted probes, such as a baseline or a reproducer red on Base, stay targeted.
Without a fast form, use the affected tests `TESTING.md` names. Without any entry
point, use the commands `TESTING.md` names and record `Verify: none named` in
Remaining Work as a gap for the developer. Never invent a command.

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
code commit. Add PR head only in the PR-ready rendering at closure, if it differs.

```markdown
## Packet: <task> — <lane>
Candidate: <sha>
CI: none | pending | stale (<sha>) | <status>

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| <criterion> | <test or probe> | <result or n/a> | <result and evidence link> |

Risk paths touched: <CI output | local evidence link | none>
Test integrity: <CI output | local evidence link | none>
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

Where CI exists, use its verify result, risk paths and test integrity output for
the machine lines. Link to it and report stale CI against its actual SHA.
After a new Candidate, link evidence that applies to it and mark the rest stale.

Derive `Usage:` from eligible [Runs](#runs) events in their recorded order. Group vendor, effective model and effort and count each event once. Render the closure Packet once from the latest Candidate and applicable evidence. A refresh updates the saved Packet. Preserve existing fields and legacy values.

First-pass verify uses the first required observation attached to the first Candidate, before any rerun. Map pass to `yes`, fail to `no`, pending to `pending`, and missing or unknown to `unavailable`. Resolve a pending event only from its recorded check and SHA. First-pass review uses the first review event, including a step review. Use `yes` only for a verdict with full coverage and zero Blockers and Majors, `no` for other recorded review outcomes, or `n/a` without a review. A recheck cannot replace the first review observation. Human minutes come from the developer, or `not recorded`.

## Runs

The `Runs:` list at the end of Step Results counts agent runs: investigation,
plan audit, implementation, review fixes, review (step reviews included),
recheck and diagnosis. Failed, cancelled and resumed runs count.

```markdown
Runs:
- <stage> · <vendor> <model>/<effort> · <outcome>[ · first verify <pass | fail | pending CI | unknown> at <sha>]
```

Only the launcher writes Runs. Append one terminal event for each invocation it runs (`all` counts once) and each separately dispatched job or subagent. Failed, cancelled and separately resumed runs count. A worker returns evidence and leaves Runs untouched.

When dispatch returns a stable job identifier, keep it with the phase and checkout in the durable handoff before processing terminal output. Append ` · run <route>:<id>` at the end of the event. Before appending, check that key in Runs. Replayed status, result or notification handling reuses the event. An ambiguous dispatch stays pending until reconciled and is not a terminal event. Without a stable job ID, use a launcher-assigned ID recorded once in Handoff or Step Results when the invocation starts. Retain a true second invocation or dispatch as a separate event. Read legacy lines as recorded. Do not invent IDs for old runs, merge identical-looking entries, rewrite or drop lines.

Model and effort are the effective settings at dispatch: the flags passed, else
the configured default, else `unknown`. Never guess them.

When a run first reaches a Candidate, save the first required verify observation
with its check identity and actual tested revision before changing code or
retrying. Preserve it in the authorized task evidence or, if that cannot be
written during dispatch, in the launcher-owned job evidence. Keep this
observation separately from the mutable latest result. Return it to the
launcher, including on Blocked. For CI capture pending at its named revision
and use the earliest attributable required run for that check. If only a later
rerun is visible or the CI identity is unknown, record unknown. First-pass verify reads the first
such line, so a later fix or refresh can't change it. At each Packet refresh, a
`pending CI` line reads the first attributable CI result for its recorded check and SHA. When the launcher can't recover
the first result, it records `first verify unknown`, which counts as `unavailable`,
never `yes`. A review or recheck run's
outcome is its verdict and its count of Blocker and Major findings; a review that
returned no verdict, or covered only part of the delta, is `partial`.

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
