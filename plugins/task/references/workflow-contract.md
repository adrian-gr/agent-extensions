# Workflow contract

The task plugin owns task lifecycle policy. Load only the sections the current phase links or needs.

Execution rules are in [execution.md](execution.md) and review rules in [review-contract.md](review-contract.md).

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
| Mergeable | The PR checks, read directly on the PR, show required CI passing for the exact candidate as merged into the current base. Manual checks passed or have an authorized exception, and required approvals are recorded. Reaching this state needs no commit. |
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

Classify by consequence. A typo, local rename or mechanical update with a small blast radius is Lightweight and uses one cycle. A bounded feature, ordinary bug or refactor is Standard. Auth, money, migration or data integrity, public contracts, CI, hooks, approval gates, hardware control and high-impact architectural changes are Controlled. An agent workflow change is Controlled only when it changes an approval gate, a permission or what runs unattended; other internal tooling, telemetry and documentation are Standard. A repository-designated risk path is Controlled. A CODEOWNERS match identifies owners unless repository instructions explicitly designate the match as a risk gate. Record the designation and consequence when escalating.

Keep the lane in the template's lane field or at the start of Execution Approach. Mark proposals as such. Any phase that discovers higher consequence stops and records or proposes `Reclassify: <lane> · <reason>` with evidence, according to its write permissions. Resume only after the developer confirms the new lane and supplies its required definition and approvals. Only the developer can lower a lane, with the reason recorded.

A decision changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. Architecture, payment, database access and provider choices are decisions. Record them with an approval reference or mark them pending and block their dependent steps. Record reversible in-scope choices as assumptions.

For unfamiliar Standard work, require a read-only plan audit by the other vendor. Use `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`. Fold or obtain a developer waiver for every outstanding audit item. Run at most two audit rounds per task: the audit, then one re-audit limited to the folded items. Put every item still open after the re-audit to the developer in one list, to fold without another audit or to waive. Only a changed definition starts a new audit. Controlled work also needs failure scenarios, [negative tests](#negative-tests) and rollback evidence in the plan. Before any Controlled source edit, require explicit developer approval of the task-file commit recording the independent audit and every fold or waiver. Compare the approved steps with the current steps, excluding statuses and the Files and Tests fields. A missing or mismatched approval leaves work Blocked.

### Negative tests

In every Controlled step that covers a failure scenario, the vendor that doesn't implement the step writes its negative tests (denied, invalid or failure case). The approved plan authorizes that job, so it needs no decision of its own.

- **Fallback:** the developer approves the tests as written, only when that vendor is unavailable, for example not installed, out of usage or turned off by the developer. Record the reason.
- **Cases:** the planned ones, plus further failure cases the author derives from the acceptance criteria. A case that needs behavior nobody has decided becomes a pending `DEC-x`, not a test.
- **Timing:** with an existing interface, the job runs before or after the code. For a new module, it runs once the exported signatures are settled, or after the code commit, from the spec. Tests that arrive after the code commit get their own code commit, which becomes the Candidate.
- **Limits:** keep one writer per checkout. The implementer fixes the code, not the assertions, and takes a test that seems wrong to the developer.

### Review triggers

Lightweight work self-reviews. Standard work needs an independent final review when any trigger fires on the full task delta: a recorded developer flag, an internal contract or dependency-manifest change, a weakened, skipped or deleted test, demonstrably untested changed behavior, more than about 400 changed lines excluding generated or mechanical changes, or an exhausted retry budget. Record evidence or the unavailable evidence as a trigger. Coverage that the repository cannot measure is `not measurable` and alone does not trigger review. Controlled work always requires independent final review at high effort. A higher consequence follows the reclassification gate first. After corrections to a required review, an independent recheck is required before closure when any finding was `Blocker` or `Major`, or any was `Disputed`. When every finding was `Minor` or its correction is record-only, the author checks the corrected hunks and each disposition instead and records `Recheck: self · <reason>`; the task can then close. Controlled merge also needs developer and domain-owner approval.

## Task phases

The task lifecycle owns task records. Use the repository template and established
task phase entrypoint if available. Otherwise use this contract and the same
field boundaries. **Lightweight** uses a one-line spec and a one-line result
with the check and outcome. Record authorization, checkout identity and any
blocker only as needed for a safe handoff. Skip the full template, Handoff,
Packet and separate record commit by default; use one scoped commit
when authorized. Follow explicit repository requirements.

For Standard and Controlled, definition writes only developer-authored definition fields
from confirmed input. Investigation traces each criterion to code and checks,
then records the plan, open decisions and Handoff. Implementation works only on
the authorized step, remaining steps or one cycle. Record Base and Candidate,
actual checks, step status and Remaining Work. Review returns a read-only
document. Review fixes records Reviewed and Candidate and all finding
dispositions in Step Results, and invalidates affected evidence. The launcher
saves authorized review artifacts. When findings need action, it saves only the
review file, uncommitted: review fixes commits that file with the record of its
fixes and refreshes Handoff and Packet. Otherwise, including after a clean
recheck, the launcher refreshes Handoff and Packet and commits them with the
review file in one record commit.
One invocation owns a
phase; an adapter must not start a parallel workflow over the same record.

Without a project task record, keep a transient handoff with objective, scope,
checkout, planned checks, approval and outcome. Do not invent a task record or
grant approval. Apply the same review identities and relevant gates. If a
required gate needs durable approval or evidence and the project has no place
to keep it, ask where to record it before proceeding.

## Context economy

Every model request re-reads the whole conversation, so each round trip and
each large read is paid again by every later request in the run.

- Batch independent reads and searches into one message. Chain sequential
  commands that need no judgment between them into one command, for example
  format, the fast form of Verify and `git add`.
- Read only the task-file sections the phase needs, found by heading. Read a
  short task file whole, and read each range once per run. Read long code and test files by the ranges the step
  or finding points to.
- Update the task record with targeted edits to the sections that change. Never
  generate a script that rewrites the task file.
- Keep the task file small, as [Record size](#record-size) says.

### Record size

State each fact once and link to it from anywhere else that needs it.

- **Execution:** Step Results holds the outcome, Verification Results one line
  per check, and the Packet links to them. Leave out command output, logs and
  diagnostic mutation runs, unless a run changed a test.
- **Plan:** a folded audit item keeps one line with its verdict and subject. A
  decided `DEC-x` keeps the chosen option and its reason, without the other
  options. Trim the plan before asking for approval, never after: the
  Controlled gate compares approved steps with current ones.
- **Always keep:** Base and Candidate, the approved plan revision, approval
  evidence, finding dispositions, retry attempts and a regression test's
  failing run.
- **Commits:** keep code and record commits separate. A developer approval goes
  in the next record commit, not its own. A saved review is committed as
  [Task phases](#task-phases) says.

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
Open: <pending decisions or blockers, not pending merge CI | none>
Read first: <instruction sections and canonical example paths>
```

Summarize and link Remaining Work from `Next` and `Open` when it exists. Keep
the details there.

A phase that writes the record updates this block in its record commit,
including on `Blocked`. At the retry stop, the writer records the reproducer,
expected vs actual and attempts in `Next` and Remaining Work; the launching
session or developer dispatches read-only diagnosis.

