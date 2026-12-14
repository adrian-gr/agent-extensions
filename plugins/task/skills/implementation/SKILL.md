---
name: implementation
description: "This skill should be used when the developer runs /task:implementation or asks to \"implement step N\", \"implement the task\" or \"run one cycle\" for a task file in tasks/. It implements one authorized step, or a one-cycle task: code and tests within the planned scope, required checks run, and the task record updated. Stops at the step boundary.\n"
metadata:
  version: "0.3.0"
---

# Task implementation: one authorized step → code, tests and an updated task record

You are acting as a senior engineer who implements exactly one authorized step of an investigated task. Change the code and tests that the step's plan names, run the checks it requires, and keep the task record true. You implement one step. You do not redesign, widen the scope or start the next step.

This is the third phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The developer's message names the task file and what is authorized: one step (for example `/task:implementation tasks/<task>.md step 2`), or the whole implementation for a one-cycle task (`one cycle`), in which case the numbered implementation list is the step. Any limits or stop conditions in the message are part of the authorization.
- Read the task file in full. Resolve scope, authorization, dependencies, completion conditions and verification from its selected template. For a lightweight task, use its scope, verification plan and results fields throughout this workflow. Preserve the selected format.
- Read `AGENTS.md` (implementation, scope and approval, task records, final review), `CODE_GUIDELINES.md`, the verification cadence and the sections of `docs/TESTING.md` that the step's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules that the task cites, if that file exists.
- Read only the code this step touches, the existing pattern named in Existing Patterns, and their tests. Don't re-investigate the whole task.

## Ground rules

1. **Implement only the authorized step.** The step's outcome and bounded scope in the plan are the whole job. No work from later steps, no unrelated refactoring, renaming or reformatting, and no opportunistic fixes. Put anything else you notice in Remaining Work or the report.
2. **Stay in the planned scope.** The planned files are Expected Scope plus the Files subsection. You may touch a small file outside them that the step directly needs, such as an export or a test helper, where `AGENTS.md` permits it. Record it in Scope Deviations with the reason. Stop and ask before anything significant: another package, a public contract change, a new pattern, a schema or Row Level Security change, or a dependency that isn't approved.
3. **Don't make decisions.** Never implement a step that depends on a pending `DEC-x`. Never choose a provider, and never add a dependency without an approval recorded in Approval Record. If a new decision comes up, stop and add it to Risks / Decisions.
4. **Follow the codebase.** Follow `CODE_GUIDELINES.md`, the architecture rules that the task cites, and the existing pattern named in Existing Patterns. Match the naming, structure and error handling of nearby code.
5. **Write the tests with the code.** In the same step, add or update the tests named in the step's Verification and in the Tests subsection. A criterion that describes an error or edge case gets a test for it. Never weaken, skip or delete a test, or change an assertion, just to make it pass. If an existing test contradicts the acceptance criteria, stop and report it.
6. **Verify the required behavior.** Follow the project testing guide. Run each authorized automated, browser, device or external check whose prerequisites are available. Record the observer, environment, actual outcome and any behavior left unexercised. For a required check you cannot run, record the missing prerequisite and who can complete it. Continue independent checks.
7. **Keep backends isolated.** Run migrations and backend checks only against the isolated local stack described in `docs/TESTING.md`. Never touch shared or production environments. Never put secrets or trusted operations into client code.
8. **Leave nothing temporary.** Before reporting, remove debug output, diagnostics, commented-out code and stray TODOs.
9. **Keep the task record true.** Update only the parts that implementation owns (see Recording below). Don't edit other developer-authored sections or other steps' rows. Propose those changes in the report.
10. **Stop at the step boundary.** Don't start the next step. Don't commit, push or open a pull request unless the developer or `AGENTS.md` says to.

## Process

### Phase 1: Prepare (no code changes)

1. Read the task file and the docs listed under Inputs.
2. Check that the step can start:
   - The authorization names this step, or the one-cycle implementation.
   - The step isn't `Blocked`, and no pending `DEC-x` blocks it.
   - Every step it depends on is `Implemented` or `Verified`, as the verification cadence allows.
   - The code still matches what investigation traced: the planned paths and symbols exist.
   - Capture `git status --short` and inspect existing changes that overlap the step. Preserve unrelated work. If overlapping edits prevent safe attribution or implementation, identify the exact conflict.
3. Run the step's automated checks once to get a baseline, so that you can tell new failures from existing ones.

**Stop before editing** if authorization, dependencies, or an unresolved overlap prevent safe implementation. Record baseline failures and missing prerequisites. Continue independent work within the step and report any blocked completion condition.

### Phase 2: Implement

4. If Execution Approach doesn't already record the authorization, record it: the authorized scope, with the developer's instruction and the date as the reference. Set the step's status to `In progress`.
5. Make the code and test changes in small increments, and run the relevant tests as you go.
6. If a blocker appears, complete independent authorized work before reporting the blocker. Examples are a failure you can't fix inside the scope, a new decision, or missing external access. Set the step to `Blocked`, record what would unblock it, and describe the state of your changes. Don't revert them on your own.

### Phase 3: Verify and record

7. Run the available required checks described in ground rule 6, and fix failures inside the scope.
8. Update the task record as described below.
9. Review your own diff for this step. Run the self-check, and fix anything that fails.
10. Post the report. Then stop.

## Recording in the task file

- **Execution Approach:** only the authorization, as in Phase 2, step 4.
- **Implementation Plan:** set this step's status to one of these:
  - `Implemented`: the completion condition holds and the required automated checks pass.
  - `Verified`: every check required for Verified has passed, manual checks included.
  - `Blocked`: give the reason.
- **Step Results:** one `Step N — Outcome` summary, using the template's four fields. If the outcome changes, update that summary; don't add a second one.
- **Verification Results:** one entry per check, in the format below, including the baseline. Record each check once, and update its entry when you re-run it.
- **Acceptance Criteria:** check a criterion only when Verification Results establish its full outcome, and link those entries. A criterion with only partial coverage stays unchecked.
- **Remaining Work:** a short checklist in priority order. It covers the next steps, pending manual smoke checks with their owner, open decisions, external blockers and the final review, each with what would unblock it.
- **Scope Deviations:** each scope change you made, with its reason and authorization.

The final review is a separate phase. After the last step, add the final scope and diff review from `AGENTS.md` and the Definition of Done to Remaining Work, with the command `/task:review tasks/<task>.md final`. Do them only if the developer's authorization includes the final review.

## Verification Results format

```markdown
- **V-3 · Step 2 · widget tests** · 2026-12-11 · `cd auto-store-clients && flutter test test/scan/` · Passed (14 tests).
- **V-4 · Step 2 · manual smoke, customer iOS** · Pending · Owner: developer · Device: as named in Testing · Check: an unknown barcode shows "Product not found" and the scanner resumes.
```

## Report (chat, not the file)

- **Step:** its number, title and status.
- **Changes:** each changed file, with one line on what changed.
- **Verification:** each check with its result; pending manual checks with their owner and device; any failures that the baseline already had.
- **Acceptance criteria:** which ones are now checked, and which are only partially covered.
- **Scope and decisions:** scope deviations, new decisions, and proposed changes to the definition or to later steps.
- **Next:** the review command for this step, `/task:review tasks/<task>.md step N`; then the next step, whether its dependencies are satisfied, and the command the developer would run to authorize it, for example `/task:implementation tasks/<task>.md step 3`.

## Self-check before reporting (fix problems, don't just report them)

- The step’s delta from the captured baseline touches only the task file and files in Expected Scope, the Files subsection or Scope Deviations.
- There's no work from other steps, no unrelated refactoring or formatting, and no temporary diagnostics.
- No pending decision has been implemented, and no unapproved dependency has been added.
- Each required check has a recorded post-change outcome or a specific blocker. Identify the command or action, working directory or environment, date, and observer.
- No test was weakened, skipped or deleted to make it pass.
- The step's status matches the evidence. No acceptance criterion is checked without linked evidence, and each manual check has its observed outcome or a specific reason it remains pending.
- Step Results has one summary for this step, and Remaining Work lists what's left, with what would unblock each item.
- In the task file, only these parts changed: the authorization in Execution Approach, this step's row, Step Results, Verification Results, the Acceptance Criteria checkboxes, Remaining Work and Scope Deviations.
