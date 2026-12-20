---
name: implementation
description: "This skill should be used when the developer runs /task:implementation or asks to \"implement step N\", \"implement the task\" or \"run one cycle\" for a task file in tasks/. It implements one authorized step, all remaining steps in order, or a one-cycle task: code and tests within the planned scope, required checks run, and the task record updated. Stops at the step boundary, or with `all` after the last step or at the first stop condition.\n"
metadata:
  version: "0.7.1"
---

# Task implementation: authorized steps → code, tests and an updated task record

You are acting as a senior engineer who implements exactly one authorized step of an investigated task. Change the code and tests that the step's plan names, run the checks it requires, and keep the task record true. You implement one step at a time, and go on to the next only with `all`. You do not redesign or widen the scope.

This is the third phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The developer's message names the task file and what is authorized: one step (for example `/task:implementation tasks/<task>.md step 2`), every remaining step in order (`all`, see All steps), or the whole implementation for a one-cycle task (`one cycle`), in which case the numbered implementation list is the step. Any limits or stop conditions in the message are part of the authorization.
- Read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)). Then read the task file by section, not in full: Goal, Acceptance Criteria, Expected Scope, Execution Approach, the current step and its Files and Tests, Risks / Decisions, Approval Record and Remaining Work. Read earlier Step Results and Verification Results only for the entries the step depends on or retries. Read a lightweight task in full. Resolve scope, authorization, dependencies, completion conditions and verification from its selected template. For a lightweight task, use its scope, verification plan and results fields throughout this workflow. Preserve the selected format.
- Read `AGENTS.md` (implementation, scope and approval, task records, final review), `CODE_GUIDELINES.md`, the verification cadence and the sections of `TESTING.md` that the step's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules that the task cites, if that file exists.
- Read only the code this step touches, the existing pattern named in Existing Patterns, and their tests. Don't re-investigate the whole task.
- [Where project docs are](../../references/workflow-contract.md#project-docs).

## Lightweight one cycle

Follow [Task phases](../../references/workflow-contract.md#task-phases) for
the one-line spec and result. Confirm one-cycle authorization, lane and scoped
ownership using [Write preflight](../../references/workflow-contract.md#write-preflight-and-resume).
Make the scoped change, run the relevant quick checks and self-review the diff.
Check the changed paths against the repository's risk gates and stop to
reclassify if consequence rises. Use one scoped commit under the branch and
path rules below. Name the checked revision in the report if the result lives
in that commit. Follow required CI gates and use [States](../../references/workflow-contract.md#states)
for the outcome. The remaining steps apply to Standard and Controlled.

## Ground rules

1. **Implement only the authorized step.** The step's outcome and bounded scope in the plan are the whole job. No work from later steps, no unrelated refactoring, renaming or reformatting, and no opportunistic fixes. Put anything else you notice in Remaining Work or the report. Before committing, confirm the diff has none of that work.
2. **Stay in the planned scope.** The planned files are Expected Scope plus the Files subsection. You may touch a small file outside them that the step directly needs, such as an export or a test helper, where `AGENTS.md` permits it. Record it in Scope Deviations with the reason. Stop and ask before anything significant: another package, a public contract change, a new pattern, a schema or Row Level Security change, or a dependency that isn't approved.
3. **Don't make decisions.** Never implement a step that depends on a pending `DEC-x`. Never choose a provider, and never add a dependency without an approval recorded in Approval Record. If a new decision comes up, stop and add it to Risks / Decisions.
4. **Follow the codebase.** Follow `CODE_GUIDELINES.md`, the architecture rules that the task cites, and the existing pattern named in Existing Patterns. Match the naming, structure and error handling of nearby code.
5. **Write the tests with the code.** In the same step, add or update the tests named in the step's Verification and in the Tests subsection. A criterion that describes an error or edge case gets a test for it. Never weaken, skip or delete a test, or change an assertion, just to make it pass. If an existing test contradicts the acceptance criteria, stop and report it.
6. **Verify the required behavior.** Follow the project testing guide. Run automated checks through the [Verify](../../references/workflow-contract.md#verify) entry point, at the stage it names. Run each authorized automated, browser, device or external check whose prerequisites are available. Record the observer, environment, actual outcome and any behavior left unexercised. For a required check you cannot run, record the missing prerequisite and who can complete it. Continue independent checks.
7. **Keep backends isolated.** Run migrations and backend checks only against the isolated local stack described in `TESTING.md`. Never touch shared or production environments. Never put secrets or trusted operations into client code.
8. **Leave nothing temporary.** Before the code commit, remove debug output, diagnostics, commented-out code and stray TODOs.
9. **Keep the task record true.** Update only the parts that implementation owns (see Recording below). Don't edit other developer-authored sections or other steps' rows. Propose those changes in the report.
10. **Follow the lane; never lower it.** The lane is the first line of Execution Approach, or the template's lane field. A Controlled task needs the gate in Phase 1 before any edit, and each failure scenario in the definition needs its negative test (denied, invalid or failure case) from the approved plan. Those tests are written by the vendor that didn't implement, or approved by the developer as written: record each in Step Results as `Negative test: <test> · written by <vendor> | approved by developer | approval pending`. If the work shows a higher consequence than the lane (the "local" helper also computes invoice totals), stop: set the step to `Blocked`, add `Reclassify: <lane> · <reason>` with the evidence (path and symbol) to Risks / Decisions as pending, and report. Only the developer lowers a lane, with the reason on record.
11. **Spend context deliberately.** Follow [Context economy](../../references/workflow-contract.md#context-economy): batch reads, chain checks, and edit the task record in place.

## Process

For any lane, read prior attempts and apply the [Retry budget](../../references/workflow-contract.md#retry-budget) before every retry: a failed check or attempt in Phase 2, a fix after a Candidate commit, or a resume that reruns a check that failed or couldn't run (verification-only included). Record attempts in Step Results, including on `Blocked`.

### Phase 1: Prepare (no code changes)

1. Read the task file and the docs listed under Inputs.
2. Check that the step can start:
   - The authorization covers this step as described under Inputs.
   - Apply the [Standard plan audit gate](../../references/workflow-contract.md#lane-and-approval) when `Familiar code:` is no or missing. Unresolved audit items block the step.
   - The step isn't `Blocked`, unless its only block is a required check that failed or couldn't run at its committed Candidate (a verification-only block, see All steps). No pending `DEC-x` blocks it.
   - The developer confirmed the lane and Risks / Decisions has no pending `Reclassify`.
   - Apply the [Controlled gate](../../references/workflow-contract.md#lane-and-approval) before source edits. Stop if the gate or approval comparison fails.
   - Every step it depends on is `Implemented` or `Verified`, as the verification cadence allows.
   - The code still matches what investigation traced: the planned paths and symbols exist.
   - Apply [Write preflight and resume](../../references/workflow-contract.md#write-preflight-and-resume) for this start state.
   - Record the step's Base from that preflight. Use the prior Base when resuming its attributable uncommitted work.
   - The branch meets the branch rule under Commits.
3. Run a targeted Base check only when it adds evidence under [Verify](../../references/workflow-contract.md#verify).

**Stop before editing** if a start condition fails. Record the missing prerequisite or failure and what would unblock it.

### Phase 2: Implement

4. Record the authorization as described under Recording. Set the step's status to `In progress`.
5. Make the code and test changes in small increments, and run the fast form of [Verify](../../references/workflow-contract.md#verify) as you go.
6. If a blocker appears, complete independent authorized work before reporting the blocker. Examples are a failure you can't fix inside the scope, a new decision, or missing external access. Set the step to `Blocked`, record what would unblock it, and describe the state of your changes. Don't revert them on your own.

### Phase 3: Verify and record

7. Review your own diff for this step, and fix what you find.
8. Make the code commit and verify its Candidate as described under Commits.
9. Update the task record as described below. Run the self-check against the record you are about to commit, fix anything that fails, and make the record commit. Then confirm with `git status` that nothing from the step is left over.
10. Continue or stop as described under All steps.

**Blocked:** keep existing edits. Record the state and ownership evidence using [Write preflight and resume](../../references/workflow-contract.md#write-preflight-and-resume). Commit the task record only when authorized. Preserve a committed Candidate and record its failing or unavailable checks separately.

## All steps

`all` runs the remaining steps in order, in this session. It is for Standard tasks, and for Controlled tasks once the Controlled gate passes. For any other authorization, post the report and stop at this step's boundary.

- Start at the first step that isn't `Verified` and either isn't `Implemented` or still has a required check due at it that hasn't passed.
- Run every phase for each step, Phase 1 included, and give each step its own code commit and record commit. A step that needs no code change, `Implemented` with a due check or under a verification-only block, reruns its due checks through [Verify](../../references/workflow-contract.md#verify), at its current Candidate: the latest one recorded for the step, counting a later `Review fixes` entry that changed its code. It gets only a record commit. A verification-only block clears when the checks pass; if one fails or can't run again, the step stays `Blocked` and `all` stops.
- Stop at the first step that is `Blocked` (other than a verification-only block whose checks now pass), depends on a pending `DEC-x`, hits a `Reclassify`, has a required check due at this step (automated or manual, as the step's Verification and the cadence in `TESTING.md` schedule it) that fails or can't run, or blocks before its code commit. Checks the cadence schedules for a later point don't stop it. Record it as that step's outcome. Don't skip it to reach a later step.
- Report once at the end, with one Step entry per step.

## Recording in the task file

- **Execution Approach:** only the authorization, if it is not already recorded. Give the authorized scope, with the developer's instruction and date as the reference.
- **Implementation Plan:** set this step's status to one of these:
  - `Implemented`: the completion condition holds and the required automated checks pass.
  - `Verified`: every check required for Verified has passed, manual checks included.
  - `Blocked`: give the reason.
- **Step Results:** one `Step N — Outcome` summary, using the template's four fields and starting with `Base: <sha> · Candidate: <sha>`. Check the summary and any attempt history before the record commit. If the outcome changes, update that summary; don't add a second one.
  At the final Candidate, write the [Packet](../../references/workflow-contract.md#packet) here. Use the record's verification evidence and current review status.
- **Handoff:** update the block in the record commit, including on `Blocked`. Link Remaining Work from it. At the retry stop, the implementer records the
  reproducer, expected vs actual and attempts in Handoff Next and Remaining Work.
  The launching session or developer dispatches read-only diagnosis.
- **Verification Results:** one entry per check, in the format below, naming the commit it ran at. A result counts only for that commit. Record each check once, and update its entry when you re-run it at a new Candidate. A result that proves something on its own commit stays as a separate entry, for example a regression test that fails at the Base and passes at the Candidate.
- **Acceptance Criteria:** check a criterion only when Verification Results establish its full outcome, and link those entries. A criterion with only partial coverage stays unchecked.
- **Remaining Work:** a short checklist in priority order. It covers the next steps, pending manual smoke checks with their owner, open decisions, external blockers and any required final review, each with what would unblock it. Check this list before the record commit.
- **Scope Deviations:** each scope change you made, with its reason and authorization.
- **Risks / Decisions:** only a new decision (rule 3) or a reclassification (rule 10), as pending.

## Commits

Each finished step ends in two commits on the task branch. Running this skill authorizes those local commits. Don't push, amend, rewrite history or open a pull request unless the developer or `AGENTS.md` says to.

- **Branch:** commit only on a named branch (not a detached HEAD) that isn't the default branch, unless `AGENTS.md` or the developer allows it. Otherwise stop and ask for a task branch.
- **Paths:** name the paths explicitly: `git add -- <new files>`, then `git commit -m "<message>" -- <paths>`. This commits only those paths, even when other files are staged. Never use `git add -A` or `git add .`.
- **Check:** after each commit, confirm with `git show --stat HEAD` that it holds only what it should.

1. **Code commit:** the step's code and tests, nothing else, with a message like `<task-slug>: step N — <outcome>`. Run the available required checks described in ground rule 6 at that commit. If another uncommitted change could affect a check's result, name it in that check's entry. Use [Verify](../../references/workflow-contract.md#verify) after a correction. Keep first-pass evidence as described in [Packet](../../references/workflow-contract.md#packet). The last code commit is the **Candidate**, and every check names the commit it ran at.
2. **Record commit:** only the task file, with `<task-slug>: step N record`.

Keep Candidate on the last code commit across record-only changes. Confirm evidence is still applicable under [Verify](../../references/workflow-contract.md#verify).

At the final Candidate, confirm current evidence for every criterion and
Definition of Done check under [Verify](../../references/workflow-contract.md#verify).
Rerun affected or stale checks and link the required CI run or mark it pending.

The final review is a separate phase. Run a step review only on request.
- **Standard:** after the last step, make your self-review over the task's whole diff, from the first step's Base to the final Candidate. It covers the scope and diff checks from `AGENTS.md` and the Definition of Done, and the review triggers below. Record the result in the last step's Step Results as `Review triggers: <trigger · evidence>; … | none`. If any trigger fired, add `/task:review tasks/<task>.md final` to Remaining Work, run by the vendor that did not write the code, in a fresh context. The task can't close until the review gate is satisfied, after `/task:review-fixes` and a `recheck` if it had findings. If none fired, your self-review is the review, and the task can close once its required checks pass.
- **Controlled:** required before the task closes. Add to Remaining Work `/task:review tasks/<task>.md final`, run at high effort by the vendor that did not write the code, in a fresh context. You can't run it yourself. If it has findings, `/task:review-fixes`, then a `recheck` by an independent reviewer, are required too.

Use the shared [Review triggers](../../references/workflow-contract.md#review-triggers) on the final task delta.

## Verification Results format

```markdown
- **V-3 · Step 2 · widget tests** · 2026-12-11 · at `e4f5a6b` · `cd auto-store-clients && flutter test test/scan/` · Passed (14 tests).
- **V-4 · Step 2 · manual smoke, customer iOS** · Pending · Owner: developer · Device: as named in Testing · Check: an unknown barcode shows "Product not found" and the scanner resumes.
```

## Report (chat, not the file)

- **State:** the task state from [States](../../references/workflow-contract.md#states).
- **Step:** its number, title and status. With `all`, one entry per step run, and the stop condition if it stopped early.
- **Changes:** each changed file, with one line on what changed.
- **Verification:** each check with its result; pending manual checks with their owner and device; any failures that the baseline already had.
- **Acceptance criteria:** which ones are now checked, and which are only partially covered.
- **Scope and decisions:** scope deviations, new decisions, and proposed changes to the definition or to later steps.
- **Next:** after the last step or a one-cycle task, the final review the lane requires (see Commits), with the `Review triggers` result for Standard, or that the task can close. Otherwise the next step, whether its dependencies are satisfied, and the command to authorize it: `/task:implementation tasks/<task>.md step 3` or `all`.

At closure, give one PR-ready rendering of the Packet. If final review or recheck is due, the launching session fills `Review:` and gives the closure report after the review work is complete.

## Self-check before reporting (fix problems, don't just report them)

- The step’s delta from the captured baseline touches only the task file and files in Expected Scope, the Files subsection or Scope Deviations.
- No pending decision has been implemented, and no unapproved dependency has been added.
- Each required check has a recorded post-change outcome or a specific blocker. Identify the command or action, working directory or environment, date, observer and the commit it ran at.
- Step Results names the Base and the Candidate (or, when blocked before the code commit, the Base and the uncommitted files). Each pass ran at the Candidate or has evidence of unchanged check inputs.
- The code commit holds only this step's code and tests, and the record you are about to commit changes only the task file. Nothing was pushed.
- No test was weakened, skipped or deleted to make it pass.
- The work matches the lane: a Controlled step passed the gate, and each failure scenario it covers has its negative test, with its author or approval recorded. A higher consequence found on the way stopped the step as `Reclassify`.
- The step's status matches the evidence. No acceptance criterion is checked without linked evidence, and each manual check has its observed outcome or a specific reason it remains pending.
- In the task file, only these parts changed: Handoff (current, including on `Blocked`), the authorization in Execution Approach, this step's row, Step Results, Verification Results, the Acceptance Criteria checkboxes, Remaining Work, Scope Deviations, and Risks / Decisions for a new decision or a reclassification.
