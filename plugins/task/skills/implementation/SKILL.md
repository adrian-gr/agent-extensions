---
name: implementation
description: "This skill should be used when the developer runs /task:implementation or asks to \"implement step N\", \"implement the task\" or \"run one cycle\" for a task file in tasks/. It implements one authorized step, all remaining steps in order, or a one-cycle task: code and tests within the planned scope, required checks run, and the task record updated. Stops at the step boundary, or with `all` after the last step or at the first stop condition.\n"
metadata:
  version: "0.9.1"
---

# Task implementation: authorized steps → code, tests and an updated task record

Implement exactly one authorized step of an investigated task, as a senior engineer would: change the code and tests its plan names, run the checks it requires, and keep the task record true. Go on to the next step only with `all`. Don't redesign or widen the scope.

## Inputs

- **The message** names the task file and what is authorized: one step (`step 2`), every remaining step in order (`all`, see All steps), or the whole implementation of a one-cycle task (`one cycle`), where the numbered implementation list is the step. Any limits or stop conditions in it are part of the authorization.
- **The task file:** read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)). Then read by section, not in full: Goal, Acceptance Criteria, Expected Scope, Execution Approach, the current step and its Files and Tests, Risks / Decisions, Approval Record and Remaining Work. Read earlier Step Results and Verification Results only for entries the step depends on or retries. Read a lightweight task in full, and use its scope, verification plan and results fields throughout. Preserve the selected format.
- **Project docs** ([where they are](../../references/workflow-contract.md#project-docs)): `AGENTS.md`, `CODE_GUIDELINES.md`, the verification cadence and the `TESTING.md` sections the step's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules the task cites.
- **Code:** only what this step touches, the pattern named in Existing Patterns, and their tests. Don't re-investigate the whole task.

## Lightweight one cycle

Follow [Task phases](../../references/workflow-contract.md#task-phases) for the one-line spec and result. Confirm one-cycle authorization, lane and scoped ownership using [Write preflight](../../references/execution.md#write-preflight-and-resume). Make the scoped change, run the relevant quick checks and self-review the diff. Check the changed paths against the repository's risk gates and stop to reclassify if consequence rises. Use one commit under [Scoped commits](../../references/execution.md#scoped-commits). Name the checked revision in the report if the result lives in that commit. Follow required CI gates and use [States](../../references/workflow-contract.md#states) for the outcome. The Process, All steps, Recording and Commits sections apply to Standard and Controlled.

## Ground rules

1. **Implement only the authorized step.** No work from later steps, unrelated refactoring, renaming or reformatting, or opportunistic fixes. Put anything else you notice in Remaining Work or the report.
2. **Stay in the planned scope:** Expected Scope plus the Files subsection. You may touch a small file outside it that the step directly needs, such as an export or a test helper, where `AGENTS.md` permits it; record it in Scope Deviations with the reason. Stop and ask before anything significant: another package, a public contract change, a new pattern, a schema or Row Level Security change, or an unapproved dependency.
3. **Don't make decisions.** Never implement a step that depends on a pending `DEC-x`, choose a provider, or add a dependency without an approval in Approval Record. Add a new decision to Risks / Decisions as pending and stop the work that depends on it.
4. **Follow the codebase:** `CODE_GUIDELINES.md`, the cited architecture rules, the pattern named in Existing Patterns, and the naming, structure and error handling of nearby code. Make the smallest change that meets the step. Reuse an existing helper, the standard library or an installed dependency before writing new code; no speculative abstraction.
5. **Write the tests with the code:** those named in the step's Verification and the Tests subsection, and one for each error or edge case a criterion describes. Never weaken, skip or delete a test, or change an assertion, just to make it pass. If an existing test contradicts the acceptance criteria, stop and report it.
6. **Verify the required behavior.** Run automated checks through the [Verify](../../references/execution.md#verify) entry point, at the stage it names. Run each authorized automated, browser, device or external check whose prerequisites are available, and record the observer, environment, actual outcome and any behavior left unexercised. For a required check you cannot run, record the missing prerequisite and who can complete it, and continue independent checks.
7. **Keep backends isolated.** Run migrations and backend checks only against the isolated local stack described in `TESTING.md`, never shared or production environments. Never put secrets or trusted operations into client code.
8. **Leave nothing temporary.** Before the code commit, remove debug output, diagnostics, commented-out code and stray TODOs.
9. **Keep the task record true.** Update only the fields under Recording. Propose changes to other developer-authored sections or other steps' rows in the report.
10. **Follow the lane; never lower it.** The lane is the first line of Execution Approach, or the template's lane field. If the work shows a higher consequence (the "local" helper also computes invoice totals), stop all source edits at once: set the step to `Blocked`, add `Reclassify: <lane> · <reason>` with the evidence (path and symbol) to Risks / Decisions as pending, and report. In a Controlled task, each failure scenario needs its negative test: run the planned job as [Negative tests](../../references/workflow-contract.md#negative-tests) says, and record each test in Step Results as `Negative test: <test> · written by <vendor> | approved by developer · <why the other vendor was unavailable> | approval pending · <same reason>`.
11. **Spend context deliberately.** Follow [Context economy](../../references/workflow-contract.md#context-economy) and [Record size](../../references/workflow-contract.md#record-size).

## Process

Before every retry, including on resume, read prior attempts in Step Results and apply the [Retry budget](../../references/execution.md#retry-budget). Record attempts there, including on `Blocked`. Only a fix followed by a rerun is an attempt; a rerun with no fix is verification evidence.

### Phase 1: Prepare (no code changes)

1. Read the Inputs.
2. Check that the step can start. **Stop before editing** if a condition fails, and record what would unblock it.
   - The authorization covers this step, and the developer confirmed the lane. No pending `Reclassify` or `DEC-x` blocks it.
   - The [lane gate](../../references/workflow-contract.md#lane-and-approval) passes: for Standard with `Familiar code:` no or missing, the plan audit with no unresolved items; for Controlled, the approval comparison.
   - The step isn't `Blocked`, unless its only block is a required check that failed or couldn't run at its committed Candidate (a verification-only block, see All steps).
   - Every step it depends on is `Implemented` or `Verified`, as the verification cadence allows.
   - The planned paths and symbols still exist as investigation traced them.
   - [Write preflight and resume](../../references/execution.md#write-preflight-and-resume) allows this start state. Record the step's Base from it, or keep the prior Base when resuming its attributable uncommitted work.
   - The branch meets the rule in [Scoped commits](../../references/execution.md#scoped-commits).
3. Run a targeted Base check only when it adds evidence under [Verify](../../references/execution.md#verify).

### Phase 2: Implement

4. Record the authorization and set the step's status to `In progress`.
5. In a Controlled step with a failure scenario, dispatch the negative-test job at its planned point, and don't edit the checkout while it writes. Make the code and test changes in small increments, and run the fast form of Verify as you go.
6. If a blocker appears (a failure you can't fix inside the scope, a new decision, or missing external access), complete independent authorized work in the step first, except on a `Reclassify` (rule 10). Set the step to `Blocked`, keep your edits, and record what would unblock it with the state and ownership evidence [Write preflight and resume](../../references/execution.md#write-preflight-and-resume) requires. Commit the task record only when authorized. Preserve a committed Candidate and record its failing or unavailable checks separately.

### Phase 3: Verify and record

7. Review your own diff against rules 1, 2 and 8, and fix what you find.
8. Make the code commit and verify its Candidate (see Commits).
9. Update the task record. Before the record commit, confirm and fix:
   - each required check has a recorded outcome or a specific blocker, and each pass ran at the Candidate or has evidence that its inputs are unchanged;
   - statuses and checked criteria match linked evidence, and only the fields under Recording changed;
   - a Controlled step passed its gate and has every negative test it needs.
10. Make the record commit and confirm with `git status` that nothing from the step is left over. Continue only with `all`; otherwise report and stop.

## All steps

`all` runs the remaining steps in order, in this session. It is for Standard tasks, and for Controlled tasks once the Controlled gate passes.

- Start at the first step that isn't `Verified` and either isn't `Implemented` or still has a required check due at it that hasn't passed.
- Run every phase for each step, Phase 1 included, with its own code commit and record commit.
- A step that needs no code change (`Implemented` with a due check, or under a verification-only block) reruns its due checks through Verify and gets only a record commit. Run them at its current Candidate: the latest one recorded for the step, counting a later `Review fixes` entry that changed its code. A verification-only block clears when the checks pass; otherwise the step stays `Blocked` and `all` stops.
- Stop at the first step that stays or becomes `Blocked`, depends on a pending `DEC-x`, hits a `Reclassify`, or has a required check due at it, automated or manual, that fails or can't run. The step's Verification and the cadence in `TESTING.md` say when a check is due; one scheduled for later doesn't stop it. Record that as the step's outcome, and don't skip it to reach a later step.
- Report once at the end.

## Recording in the task file

- **Execution Approach:** only the authorized scope, if not already recorded, with the developer's instruction and date as the reference.
- **Implementation Plan:** this step's status: `Implemented` (the completion condition holds and the required automated checks pass), `Verified` (every check required for Verified has passed, manual checks included) or `Blocked` with the reason.
- **Step Results:** one `Step N — Outcome` summary, using the template's four fields and starting with `Base: <sha> · Candidate: <sha>`; when blocked before the code commit, the Base and the uncommitted files. If the outcome changes, update that summary; don't add a second one. At the final Candidate, write the [Packet](../../references/execution.md#packet) here.
- **Handoff:** update it as the [Handoff block](../../references/workflow-contract.md#handoff-block) says.
- **Verification Results:** one entry per check, in the format below, naming the commit it ran at. A result counts only for that commit. Update the entry when you re-run the check at a new Candidate. A result that proves something on its own commit stays as a separate entry, for example a regression test that fails at the Base.
- **Acceptance Criteria:** check a criterion only when linked Verification Results establish its full outcome.
- **Remaining Work:** a short checklist in priority order: next steps, pending manual checks with their owner, open decisions, external blockers and any required final review, each with what would unblock it.
- **Scope Deviations:** each scope change you made, with its reason and authorization.
- **Risks / Decisions:** only a new decision (rule 3) or a reclassification (rule 10), as pending.

```markdown
- **V-3 · Step 2 · widget tests** · 2026-12-11 · at `e4f5a6b` · `cd auto-store-clients && flutter test test/scan/` · Passed (14 tests).
- **V-4 · Step 2 · manual smoke, customer iOS** · Pending · Owner: developer · Device: as named in Testing · Check: an unknown barcode shows "Product not found" and the scanner resumes.
```

## Commits

Each finished step ends in two commits on the task branch, made under [Scoped commits](../../references/execution.md#scoped-commits).

1. **Code commit:** the step's code and tests, nothing else, with a message like `<task-slug>: step N — <outcome>`. The last code commit is the **Candidate**. Run the required checks (rule 6) at that commit; a result an uncommitted change could affect is diagnostic only. Rerun affected checks after a correction, and keep first-pass evidence as [Packet](../../references/execution.md#packet) describes.
2. **Record commit:** only the task file, with `<task-slug>: step N record`. It includes any developer approval given since the last one, and doesn't move the Candidate.

At the final Candidate, confirm current evidence for every criterion and Definition of Done check under [Verify](../../references/execution.md#verify), and rerun affected or stale checks. Hosted CI stays on the PR.

The final review is a separate phase, governed by [Review triggers](../../references/workflow-contract.md#review-triggers). Run a step review only on request.
- **Standard:** after the last step, self-review the whole task diff, from the first step's Base to the final Candidate, against the `AGENTS.md` scope and diff checks, the Definition of Done and the triggers. Record `Review triggers: <trigger · evidence>; … | none` in the last step's Step Results. If any fired, add `/task:review tasks/<task>.md final` to Remaining Work for the other vendor in a fresh context. If none fired, your self-review is the review.
- **Controlled:** always add `/task:review tasks/<task>.md final` to Remaining Work, for the other vendor at high effort in a fresh context. You can't run it yourself.

## Report (chat, not the file)

- **State:** the task state from [States](../../references/workflow-contract.md#states).
- **Step:** its number, title and status. With `all`, one entry per step run, and the stop condition if it stopped early.
- **Changes:** each changed file, with one line on what changed.
- **Verification:** each check with its result; pending manual checks with their owner and device; failures the baseline already had.
- **Acceptance criteria:** which are now checked, and which are only partially covered.
- **Scope and decisions:** scope deviations, new decisions, and proposed changes to the definition or later steps.
- **Next:** after the last step or a one-cycle task, the final review the lane requires, with the `Review triggers` result for Standard, or that the task can close. Otherwise the next step, whether its dependencies are satisfied, and the command to authorize it: `/task:implementation tasks/<task>.md step 3` or `all`.

At closure, give one PR-ready rendering of the Packet. If final review or recheck is due, the launching session fills `Review:` and gives the closure report after the review work is complete.
