---
name: implementation
description: "This skill should be used when the developer runs /task:implementation or asks to \"implement step N\", \"implement the task\" or \"run one cycle\" for a task file in tasks/. It implements one authorized step, all remaining steps in order, or a one-cycle task: code and tests within the planned scope, required checks run, and the task record updated. Stops at the step boundary, or with `all` after the last step or at the first stop condition.\n"
metadata:
  version: "0.7.0"
---

# Task implementation: authorized steps → code, tests and an updated task record

You are acting as a senior engineer who implements exactly one authorized step of an investigated task. Change the code and tests that the step's plan names, run the checks it requires, and keep the task record true. You implement one step at a time, and go on to the next only with `all`. You do not redesign or widen the scope.

This is the third phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The developer's message names the task file and what is authorized: one step (for example `/task:implementation tasks/<task>.md step 2`), every remaining step in order (`all`, see All steps), or the whole implementation for a one-cycle task (`one cycle`), in which case the numbered implementation list is the step. Any limits or stop conditions in the message are part of the authorization.
- Read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)). Then read the task file in full. Resolve scope, authorization, dependencies, completion conditions and verification from its selected template. For a lightweight task, use its scope, verification plan and results fields throughout this workflow. Preserve the selected format.
- Read `AGENTS.md` (implementation, scope and approval, task records, final review), `CODE_GUIDELINES.md`, the verification cadence and the sections of `TESTING.md` that the step's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules that the task cites, if that file exists.
- Read only the code this step touches, the existing pattern named in Existing Patterns, and their tests. Don't re-investigate the whole task.
- **Where project docs are.** Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## Ground rules

1. **Implement only the authorized step.** The step's outcome and bounded scope in the plan are the whole job. No work from later steps, no unrelated refactoring, renaming or reformatting, and no opportunistic fixes. Put anything else you notice in Remaining Work or the report.
2. **Stay in the planned scope.** The planned files are Expected Scope plus the Files subsection. You may touch a small file outside them that the step directly needs, such as an export or a test helper, where `AGENTS.md` permits it. Record it in Scope Deviations with the reason. Stop and ask before anything significant: another package, a public contract change, a new pattern, a schema or Row Level Security change, or a dependency that isn't approved.
3. **Don't make decisions.** Never implement a step that depends on a pending `DEC-x`. Never choose a provider, and never add a dependency without an approval recorded in Approval Record. If a new decision comes up, stop and add it to Risks / Decisions.
4. **Follow the codebase.** Follow `CODE_GUIDELINES.md`, the architecture rules that the task cites, and the existing pattern named in Existing Patterns. Match the naming, structure and error handling of nearby code.
5. **Write the tests with the code.** In the same step, add or update the tests named in the step's Verification and in the Tests subsection. A criterion that describes an error or edge case gets a test for it. Never weaken, skip or delete a test, or change an assertion, just to make it pass. If an existing test contradicts the acceptance criteria, stop and report it.
6. **Verify the required behavior.** Follow the project testing guide. Run automated checks through the [Verify](../../references/workflow-contract.md#verify) entry point, at the stage it names. Run each authorized automated, browser, device or external check whose prerequisites are available. Record the observer, environment, actual outcome and any behavior left unexercised. For a required check you cannot run, record the missing prerequisite and who can complete it. Continue independent checks.
7. **Keep backends isolated.** Run migrations and backend checks only against the isolated local stack described in `TESTING.md`. Never touch shared or production environments. Never put secrets or trusted operations into client code.
8. **Leave nothing temporary.** Before reporting, remove debug output, diagnostics, commented-out code and stray TODOs.
9. **Keep the task record true.** Update only the parts that implementation owns (see Recording below). Don't edit other developer-authored sections or other steps' rows. Propose those changes in the report.
10. **Follow the lane; never lower it.** The lane is the first line of Execution Approach, or the template's lane field. A Lightweight task runs as one cycle, and your self-review of the diff is its review. A Controlled task needs the gate in Phase 1 before any edit, and each failure scenario in the definition needs its negative test (denied, invalid or failure case) from the approved plan. Those tests are written by the vendor that didn't implement, or approved by the developer as written: record each in Step Results as `Negative test: <test> · written by <vendor> | approved by developer | approval pending`. If the work shows a higher consequence than the lane (the "local" helper also computes invoice totals), stop: set the step to `Blocked`, add `Reclassify: <lane> · <reason>` with the evidence (path and symbol) to Risks / Decisions as pending, and report. Only the developer lowers a lane, with the reason on record.
11. **Stop at the step boundary.** Don't start the next step, unless the authorization is `all`. Commit the finished step as described under Commits; running this skill authorizes those commits. Don't push, amend, rewrite history or open a pull request unless the developer or `AGENTS.md` says to.

## Process

Read prior attempts in Step Results and apply the [Retry budget](../../references/workflow-contract.md#retry-budget) before retrying in Phase 2, after a Candidate commit, or on a verification-only resume. Record attempts in Step Results, including on `Blocked`.

### Phase 1: Prepare (no code changes)

1. Read the task file and the docs listed under Inputs.
2. Check that the step can start:
   - The authorization names this step, `all`, or the one-cycle implementation.
   - For Standard, Risks / Decisions has `Familiar code:`. If it is `no` or missing, Approval Record needs a completed `Plan audit` by the other vendor. No `Plan audit` is pending or has unresolved `ISSUES` or `NEEDS_CLARIFICATION` items.
   - The step isn't `Blocked`, unless its only block is a required check that failed or couldn't run at its committed Candidate (a verification-only block, see All steps). No pending `DEC-x` blocks it.
   - The lane is recorded and confirmed by the developer (not marked `(proposed)`), and Risks / Decisions has no pending `Reclassify`. Otherwise stop and ask; don't assume a lane. A Lightweight task is authorized as `one cycle`.
   - **Controlled gate:** Approval Record shows a plan audit by the vendor that did not write the plan, with its result; every `ISSUES` or `NEEDS_CLARIFICATION` item is folded into the plan or waived by the developer; and the developer explicitly approved a named plan revision: the task-file commit that records the audit's result and every fold or waiver, made after them even when the audit changed no plan text. Compare the steps' content (everything but status), Files and Tests with that revision, using `git show <revision>:<task file>`. If the gate is missing, or that content changed after approval, stop and report what's missing. Authorization of a step doesn't replace this approval.
   - Every step it depends on is `Implemented` or `Verified`, as the verification cadence allows.
   - The code still matches what investigation traced: the planned paths and symbols exist.
   - Capture `git status --short` and inspect existing changes that overlap the step. Preserve unrelated work. If overlapping edits prevent safe attribution or implementation, identify the exact conflict.
   - Note the step's **Base**: `git rev-parse --short HEAD`. Earlier steps are committed, so the Base holds their work. If a file this step will touch has uncommitted changes, stop and ask, because they would end up in this step's commit. The task file is the exception: its uncommitted changes, such as a new plan from investigation, go into the record commit.
   - The branch meets the branch rule under Commits.
3. Run the step's automated checks once to get a baseline, so that you can tell new failures from existing ones. On resume, apply the retry budget before repeating a previously failed check.

**Stop before editing** if authorization, dependencies, or an unresolved overlap prevent safe implementation. Record baseline failures and missing prerequisites. Continue independent work within the step and report any blocked completion condition.

### Phase 2: Implement

4. If Execution Approach doesn't already record the authorization, record it: the authorized scope, with the developer's instruction and the date as the reference. Set the step's status to `In progress`.
5. Make the code and test changes in small increments, and run the fast form of [Verify](../../references/workflow-contract.md#verify) as you go.
6. Apply the retry budget when a focused test or implementation attempt fails. If a blocker appears, complete independent authorized work before reporting the blocker. Examples are a failure you can't fix inside the scope, a new decision, or missing external access. Set the step to `Blocked`, record what would unblock it, and describe the state of your changes. Don't revert them on your own.

### Phase 3: Verify and record

7. Review your own diff for this step, and fix what you find.
8. Make the code commit (see Commits). Run the available required checks described in ground rule 6 at that commit. If another uncommitted change could affect a check's result, name it in that check's entry. Apply the retry budget before attempting a fix. If you fix a failure, commit again and re-run every required check at the new commit. The last code commit is the Candidate.
9. Update the task record as described below. Run the self-check against the record you are about to commit, fix anything that fails, and make the record commit. Then confirm with `git status` that nothing from the step is left over.
10. With `all`, go on as All steps describes. Otherwise post the report, then stop.

**Blocked before the code commit:** record the state in the task file, leave the code changes uncommitted, and make the record commit. **Blocked after it** (a required check fails and the fix is outside the scope): keep the commit as the Candidate, record the failing result at it, and make the record commit. The next run of this step resumes from that Candidate, and its uncommitted-changes guard applies only to edits made after it. After a block before the code commit, the next authorized run of the step resumes the uncommitted changes that the record describes as its own; the guard applies only to changes the record doesn't describe.

## All steps

`all` runs the remaining steps in order, in this session. It is for Standard tasks, and for Controlled tasks once the Controlled gate passes. A Lightweight task uses `one cycle`.

- Start at the first step that isn't `Verified` and either isn't `Implemented` or still has a required check due at it that hasn't passed. Such a check must pass before `all` goes past that step.
- Run every phase for each step, Phase 1 included, and give each step its own code commit and record commit. A step that needs no code change, `Implemented` with a due check or under a verification-only block, applies the retry budget before rerunning its due checks, through [Verify](../../references/workflow-contract.md#verify), at its current Candidate: the latest one recorded for the step, counting a later `Review fixes` entry that changed its code. It gets only a record commit. A verification-only block clears when the checks pass; if one fails or can't run again, the step stays `Blocked` and `all` stops.
- Stop at the first step that is `Blocked` (other than a verification-only block whose checks now pass), depends on a pending `DEC-x`, hits a `Reclassify`, has a required check due at this step (automated or manual, as the step's Verification and the cadence in `TESTING.md` schedule it) that fails or can't run, or blocks before its code commit. Checks the cadence schedules for a later point don't stop it. Record it as that step's outcome. Don't skip it to reach a later step.
- Report once at the end, with one Step entry per step.

## Recording in the task file

- **Execution Approach:** only the authorization, as in Phase 2, step 4.
- **Implementation Plan:** set this step's status to one of these:
  - `Implemented`: the completion condition holds and the required automated checks pass.
  - `Verified`: every check required for Verified has passed, manual checks included.
  - `Blocked`: give the reason.
- **Step Results:** one `Step N — Outcome` summary, using the template's four fields and starting with `Base: <sha> · Candidate: <sha>`. If the outcome changes, update that summary; don't add a second one. When this invocation ends, on `Blocked` too, append one `Runs:` line for it, with `all` once for the whole invocation, unless you run as a job or subagent ([Runs](../../references/workflow-contract.md#runs)).
  At the final Candidate (last step or one cycle), write the [Packet](../../references/workflow-contract.md#packet) here. Use the record's verification evidence and current review status, and compute `Usage:` from `Runs:`.
- **Handoff:** update the block in the record commit, including on `Blocked`. Link Remaining Work from it. At the retry stop, the implementer records the
  reproducer, expected vs actual and attempts in Handoff Next and Remaining Work.
  The launching session or developer dispatches read-only diagnosis.
- **Verification Results:** one entry per check, in the format below, naming the commit it ran at. A result counts only for that commit. Record each check once, and update its entry when you re-run it at a new Candidate. A result that proves something on its own commit stays as a separate entry, for example a regression test that fails at the Base and passes at the Candidate.
- **Acceptance Criteria:** check a criterion only when Verification Results establish its full outcome, and link those entries. A criterion with only partial coverage stays unchecked.
- **Remaining Work:** a short checklist in priority order. It covers the next steps, pending manual smoke checks with their owner, open decisions, external blockers and any required final review, each with what would unblock it.
- **Scope Deviations:** each scope change you made, with its reason and authorization.
- **Risks / Decisions:** only a new decision (rule 3) or a reclassification (rule 10), as pending.

## Commits

Each finished step ends in two commits on the task branch.

- **Branch:** commit only on a named branch (not a detached HEAD) that isn't the default branch, unless `AGENTS.md` or the developer allows it. Otherwise stop and ask for a task branch.
- **Paths:** name the paths explicitly: `git add -- <new files>`, then `git commit -m "<message>" -- <paths>`. This commits only those paths, even when other files are staged. Never use `git add -A` or `git add .`.
- **Check:** after each commit, confirm with `git show --stat HEAD` that it holds only what it should.

1. **Code commit:** the step's code and tests, nothing else, with a message like `<task-slug>: step N — <outcome>`. Its SHA is the **Candidate**, and every check names it.
2. **Record commit:** only the task file, with `<task-slug>: step N record`.

A commit that changes only the task file or the review folder leaves the Candidate's code unchanged, so evidence at the Candidate stays valid across it.

On the last step (or a one-cycle task), run every required automated check of the task at the final Candidate, not only this step's, so the final review finds current evidence for each criterion. Run them as [Verify](../../references/workflow-contract.md#verify) assigns them: the full form is CI's where CI is healthy for this change; link its result at the Candidate, or record it as pending.

The final review is a separate phase, and the lane decides it. No review runs after each step unless the developer asks for `/task:review tasks/<task>.md step N`.
- **Lightweight:** none. Your self-review (Phase 3, step 7) covers the scope and diff checks from `AGENTS.md` and the Definition of Done. Run `/task:review` only if the developer asks.
- **Standard:** after the last step, make your self-review over the task's whole diff, from the first step's Base to the final Candidate. It covers the scope and diff checks from `AGENTS.md` and the Definition of Done, and the review triggers below. Record the result in the last step's Step Results as `Review triggers: <trigger · evidence>; … | none`. If any trigger fired, add `/task:review tasks/<task>.md final` to Remaining Work, run by the vendor that did not write the code, in a fresh context. The task can't close until it returns `Ready to close`, after `/task:review-fixes` and a `recheck` if it had findings. If none fired, your self-review is the review, and the task can close once its required checks pass.
- **Controlled:** required before the task closes. Add to Remaining Work `/task:review tasks/<task>.md final`, run at high effort by the vendor that did not write the code, in a fresh context. You can't run it yourself. If it has findings, `/task:review-fixes`, then a `recheck` by an independent reviewer, are required too.

**Review triggers** (v2 §4.0), each with the evidence to record:
- The developer flagged a review: `Review flagged` in Risks / Decisions.
- The diff changes an internal contract (an API, schema, event or exported interface that other modules of this repository use) or a dependency manifest: the paths. A public contract, used outside the repository, is a reclassification instead (below).
- A test was weakened, skipped or deleted, or an assertion loosened: the test-file hunks.
- Changed behavior has no test exercising it, where the repository can measure this (a coverage report or a test mapping): the uncovered lines. If it can't, record `not measurable`; that alone doesn't fire.
- More than about 400 changed lines, excluding generated and mechanical changes: the `git diff --stat` count.
- The task hit the [Retry budget](../../references/workflow-contract.md#retry-budget) at any point. Evidence: the failing runs in Verification Results or Step Results.

Evidence you can't obtain counts as fired: say so. A change to auth, money, data, a public contract, CI or the workflow, or a path on the repository's risk-path list or CODEOWNERS, isn't a trigger: it's a higher consequence, so rule 10's reclassification stop applies.

## Verification Results format

```markdown
- **V-3 · Step 2 · widget tests** · 2026-12-11 · at `e4f5a6b` · `cd auto-store-clients && flutter test test/scan/` · Passed (14 tests).
- **V-4 · Step 2 · manual smoke, customer iOS** · Pending · Owner: developer · Device: as named in Testing · Check: an unknown barcode shows "Product not found" and the scanner resumes.
```

## Report (chat, not the file)

- **Step:** its number, title and status. With `all`, one entry per step run, and the stop condition if it stopped early.
- **Changes:** each changed file, with one line on what changed.
- **Verification:** each check with its result; pending manual checks with their owner and device; any failures that the baseline already had.
- **Acceptance criteria:** which ones are now checked, and which are only partially covered.
- **Scope and decisions:** scope deviations, new decisions, and proposed changes to the definition or to later steps.
- **Next:** after the last step or a one-cycle task, the review the lane requires: for Standard, the `Review triggers` result and, if any fired, `/task:review tasks/<task>.md final` by the vendor that did not write the code, or that the task can close; for Controlled, that review at high effort; for Lightweight, none. Otherwise the next step, whether its dependencies are satisfied, and the command to authorize it: `/task:implementation tasks/<task>.md step 3` or `all`.

At closure, give one PR-ready rendering of the Packet. If final review or recheck is due, the launching session fills `Review:` and gives the closure report after the review work is complete.

## Self-check before reporting (fix problems, don't just report them)

- The step’s delta from the captured baseline touches only the task file and files in Expected Scope, the Files subsection or Scope Deviations.
- There's no work from other steps, no unrelated refactoring or formatting, and no temporary diagnostics.
- No pending decision has been implemented, and no unapproved dependency has been added.
- Each required check has a recorded post-change outcome or a specific blocker. Identify the command or action, working directory or environment, date, observer and the commit it ran at.
- Step Results names the Base and the Candidate (or, when blocked before the code commit, the Base and the uncommitted files). Every pass the step relies on was recorded at the Candidate.
- The code commit holds only this step's code and tests, and the record you are about to commit changes only the task file. Nothing was pushed.
- No test was weakened, skipped or deleted to make it pass.
- The work matches the lane: a Controlled step passed the gate, and each failure scenario it covers has its negative test, with its author or approval recorded. A higher consequence found on the way stopped the step as `Reclassify`.
- The step's status matches the evidence. No acceptance criterion is checked without linked evidence, and each manual check has its observed outcome or a specific reason it remains pending.
- Step Results has one summary for this step and the attempt history, if any, and Remaining Work lists what's left, with what would unblock each item.
- After the last step of a Standard task, Step Results has `Review triggers:` with evidence for each trigger, and Remaining Work has the final review if any fired.
- In the task file, only these parts changed: Handoff (current, including on `Blocked`), the authorization in Execution Approach, this step's row, Step Results, Verification Results, the Acceptance Criteria checkboxes, Remaining Work, Scope Deviations, and Risks / Decisions for a new decision or a reclassification.
