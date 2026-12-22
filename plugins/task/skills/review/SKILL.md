---
name: review
description: "This skill should be used when the developer runs /task:review or asks to \"review the task\", \"review step N\", \"do the final review\" or \"recheck the fixes\" for a task file in tasks/. It reviews the task's changes against its acceptance criteria, scope, decisions, verification record and the project's rules, and returns evidence-backed findings as a review document for /task:review-fixes. Writes no files.\n"
metadata:
  version: "0.9.1"
---

# Task review: a task's changes → a review document with findings

Review one task's changes as the senior engineer who will be called when this code fails in production. Check them against the task's contract and the project's rules, read the code around them, and record only findings you can demonstrate. Don't fix, redesign or widen the scope.

## Launcher

If a launcher dispatched you to review, you are the reviewer: skip this section. If another agent or job will review, or independence requires one because this session or its vendor wrote the code, you are the launcher: follow only this section and [External review dispatch](../../references/review-contract.md#external-review-dispatch), and leave the rest of this file to the reviewer. In any other case you are the reviewer.

1. **Prepare:** check that the review applies and its lane gate holds. Pin Base and Candidate as Process step 2 says. Record who wrote the code and who reviews.
2. **Dispatch:** write the prompt, dispatch it and wait.
3. **Accept:** confirm the subject, reviewer, access and coverage, then reproduce each finding from the code it cites.
4. **Close:** save the review and report as Reply says. When findings need action, recommend `/task:review-fixes` in a fresh session.

## Inputs

- **The message** names the task file, the mode and any limits, and may name a base (branch, commit or pull request). Modes:
  - `step N`: the changes of one implemented step.
  - `final`: every change of the task, every criterion against its evidence, and the Definition of Done. For a one-cycle task, and after the last step.
  - `recheck <review document>`: after `/task:review-fixes`, when [Review triggers](../../references/workflow-contract.md#review-triggers) requires it.
  - `wip`: only on explicit request, the uncommitted work against `HEAD`. State the working-state subject and its limits. It can't satisfy a committed review gate.
  - No mode: the latest step that is `Implemented` or `Verified`; for a one-cycle task, `final`.
- **Lane, trigger and people:** the lane is the first line of Execution Approach, or the template's lane field. The trigger is a fired `Review triggers` entry in Step Results, `requested` (the developer asked) or `Controlled`. The launcher states the author (vendor) and reviewer (vendor, model, effort); record what it leaves out as `unknown`.
- **The task file:** Goal through Open Questions (the contract), Expected Scope and Files, Scope Deviations, Implementation Plan, Testing and Tests, Step Results, Verification Results, Risks / Decisions and Approval Record. For a lightweight task, use its scope, verification plan and results fields, and apply the guidance below only where corresponding fields exist. Read Handoff and [Packet](../../references/execution.md#packet) last, after the spec, diff and evidence, as author claims to verify.
- **Project docs** ([where they are](../../references/workflow-contract.md#project-docs)): `AGENTS.md`, `CODE_GUIDELINES.md`, the `TESTING.md` sections the changed code's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules the task cites. Read the PRD, `FEATURE_IMPLEMENTATION.md` or `BACKEND_CONTRACTS.md` only when the changes touch them. If the project names a review skill, apply its checks too, within this skill's read-only, scope and evidence rules.

## Ground rules

1. **Review; don't write.** Running this skill authorizes only reading and read-only checks. Don't create or edit any file, the task and review files included. Use `git --no-optional-locks status`, `git diff --no-ext-diff --no-textconv` (diff converters need temp files a read-only sandbox refuses), `git show`, `git log`, `git blame` and searches. Run existing analysis and tests only when the workspace matches the pinned subject and their known side effects fit the enforced permissions; list any other check under Not checked. Never run migrations, file-writing code generation, dependency installs, or anything against shared or remote environments. Don't commit, push, or post on a pull request unless the developer says to.
2. **The task is the contract.** Don't ask for features, options or hardening that no criterion, rule or documented requirement needs. If the definition itself is wrong or incomplete, say so under Proposed changes to the definition, not in the findings.
3. **Read past the diff.** For each changed function or contract, read its callers, the code it calls and its tests. When a signature, return value, error or behavior changes, search for every caller, including tests, fixtures and generated or dynamic references. Trace the data: where it enters, what is stored, what leaves, and who may see it.
4. **A finding needs a concrete case.** State the input or situation, what happens and what should happen, tied to a criterion, a project rule or plainly wrong behavior. Re-read the lines to confirm the case can occur. No case, no finding: put what you couldn't confirm under Not checked.
5. **Judge load against the real load** in the PRD, architecture or task, and state the load you assumed. Report scale problems only when they occur at that load.
6. **Respect recorded decisions.** Approved `DEC-x` decisions, authorized Scope Deviations, Out of Scope items and documented workarounds are not findings, unless you have a new concrete case that they fail. Code that implements a pending decision, or adds a dependency without a recorded approval, is a finding.
7. **Check the record too.** For a check you did not run, require recorded evidence and determine applicability under [Verify](../../references/execution.md#verify). Compare approval and verification inputs before reusing evidence across record-only changes. Report missing or stale manual, device or external evidence.
8. **Propose the smallest fix** in the right place, preferably by removing code, without new layers, patterns or dependencies. If the only fix needs an architecture, security, payment, database, Row Level Security or dependency decision, say so.
9. **Separate this task from older problems.** Report a problem in code the task didn't change only if the task makes it worse or a criterion depends on it, marked `Outside task scope`. Don't list general cleanup of untouched code.
10. **Independence and readiness.** Apply [Committed review](../../references/review-contract.md#committed-review). Missing independence or coverage keeps a required review outstanding: return the supported findings and name the unverified information.
11. **Write for a busy reader.** Plain, short sentences; explain a project term once. No style preferences, "consider" or vague worries. Link to the task file and docs, and quote code only where a few lines make the case clear.

## What to look for

Earlier groups matter more.

1. **Acceptance:** each criterion in scope is met, including its error and edge cases. In step mode, the step's completion condition is met and it delivers its planned part of each criterion it names; parts planned for later steps are not findings. A criterion is checked only when its evidence covers its full outcome.
2. **Correctness:** wrong result, crash, missed edge case (empty, null, zero, last item, just below and above a limit, time zones, rounding), a caller broken by the change, a fix applied in one caller while the shared code stays broken.
3. **Safety:** trust-boundary validation, authorization and data isolation, secrets and sensitive data in client code or logs, swallowed errors, data loss, writes in the wrong order or without a transaction, accessibility the task affects.
4. **Load and lifecycle:** check-then-write races, repeated actions, stale results, retries, disposal, a query per item, work or memory that grows without bound.
5. **Tests:** each changed behavior has the tests the step's Verification and `TESTING.md` require, and each would fail if its behavior regressed. No test was weakened, skipped or deleted, and no assertion changed just to pass.
6. **Scope and decisions:** files outside Expected Scope, Files or Scope Deviations; work from another step; unrelated refactoring or formatting; pending decisions implemented; unapproved dependencies.
7. **Record:** statuses, checked criteria, Step Results and Verification Results match the code and evidence. Manual checks not done are pending, and nothing recorded as run was not run.
8. **Project rules and leanness:** `CODE_GUIDELINES.md` conventions and architecture boundaries; dead code, unused options, speculative abstraction, a helper the repository already has, a dependency the platform covers; near-copies that must change together.
9. **Leftovers:** debug output, temporary diagnostics, commented-out code, stray TODOs or shortcut markers.
10. **Lane:** apply [Lane and approval](../../references/workflow-contract.md#lane-and-approval). Propose any higher lane with evidence and withhold readiness until confirmed. A missing required audited revision or a mismatch is a `Blocker`. For Controlled work, missing [negative tests](../../references/workflow-contract.md#negative-tests), or tests the implementing vendor wrote without a recorded reason and developer approval, are `Major`; so are missing or incorrect Standard `Review triggers:`. Check rollback evidence or a named pending check.

In `final` mode, also check:
- Every criterion against its linked Verification Results, and every check the Definition of Done in the template and `TESTING.md` requires.
- The final review in `AGENTS.md`: documentation the changed behavior affects is updated, new untracked files are inspected, and `git diff --check` is clean.
- Remaining Work, for anything that blocks closing the task.

In `recheck` mode, check only:
- Every finding against the [Finding dispositions](../../references/review-contract.md#finding-dispositions) and the original review. Check `Fixed` at the Candidate, including a regression test that fails without a behavior fix, or recompute a record-only correction. Verify disputes and legacy `Already fixed` evidence at their claimed subjects. Unresolved confirmed Blockers and consequential disputes prevent readiness.
- The corrected hunks, their callers and tests, for new defects, and the lane (group 10) on the paths the fixes changed.
- A corrected `Review triggers` line: work the triggers out again from the task's first Base to its Candidate, and compare.
- That the checks required after the fixes are recorded at the new Candidate.

## Severity

Grade by consequence, not by which rule or criterion the finding cites: an unmet criterion, a broken project rule or a failure at the expected load can have any grade. Severity decides the recheck, never whether an unmet criterion gets fixed. Use only these three:

- `Blocker`: data loss, a security risk, wrong results in supported use, or a pending decision implemented.
- `Major`: an unmet criterion with a real but limited consequence, a required test that is missing or can't fail, exceeded scope, or a record that claims evidence it doesn't have.
- `Minor`: a gap that fails safely and visibly, wording that needs correcting, or code that should be smaller or should not exist, with no wrong result or data change.

## Process

1. Read the Inputs.
2. Fix the comparison as a pair of commits, and apply [Committed review](../../references/review-contract.md#committed-review) to it.
   - **Base:** the one the developer gave. Otherwise the `Base:` recorded in Step Results: this step's for `step N`, the first step's for `final`. Only when none is recorded, use the merge base with the default branch or the pull request's base, and say the base is inferred.
   - **Candidate:** the one the launcher named. Otherwise the latest recorded for this step (for `final`, for the task), counting a later `Review fixes` entry. Resolve the code subject and the task-record snapshot separately: a later record-only or unrelated commit doesn't change the code subject. In `final` mode, when later commits change the task's code, spec or check inputs, a pinned subject stays pinned and the newer revision is reported as outstanding; otherwise the newer revision becomes the Candidate and the affected evidence is stale. If the code subject can't be established, leave the gate outstanding.
   - **Recheck:** the `Reviewed:` and `Candidate:` commits of the `Review fixes` entry for that review document. When they are equal (no code changed), check the dispositions and changed record evidence.
   - **Uncommitted changes** are not part of the Candidate, except in `wip` mode. Capture `git --no-optional-locks status --short -uall` and `git diff HEAD --no-ext-diff --no-textconv | git hash-object --stdin` as the starting state. List any changes under Not checked, and say whether they touch the task's files.
3. **Stop and report** what is wrong and what would unblock it if:
   - the task file is missing, the requested step isn't `Implemented` or `Verified`, or the recorded Candidate doesn't exist in the repository;
   - there is no change to review (except a recheck with no code change), or the changes belong to a different task;
   - the base is unclear and the choice would change the findings. Ask the developer for it;
   - in a recheck, the entry is missing, `Reviewed:` is `unknown` or differs from the Candidate the review document names, or changes after the entry's Candidate affect the reviewed subject, approval or verification inputs.
4. For each changed file, read the diff, then the connected code and tests. Go through What to look for, and confirm each finding's case (rule 4) and scope (rule 9).
5. Optionally run the affected packages' existing checks through the [Verify](../../references/execution.md#verify) entry point or its allowed `TESTING.md` fallback, to confirm a finding or recorded evidence.
6. Draft the review document. Before returning it, confirm that:
   - Checks run lists only checks you ran, each with its command, working directory and result;
   - every field in the format is filled in, and in `final` mode every criterion and Definition of Done item was checked;
   - the status and diff fingerprint match the starting state. Report any mutation or new file and leave the affected evidence outstanding.
7. Return the reply, then stop.

## Review document format

```markdown
# Review: tasks/unknown-barcode.md · step 2

- Mode: step 2 · Base: `a1b2c3d` (recorded) · Candidate: `e4f5a6b` (recorded) · Date: 2026-12-14
- Lane: Standard · Trigger: dependency manifest (`pubspec.yaml`) · Author: Codex · Reviewer: Claude, model `opus`, effort `high`, fresh context
- Independent: yes · Expected load: one customer per scanner session (PRD §Scanning)

## Findings

### F-1 · Major · The scanner stays paused after a lookup error
- Location: `auto-store-clients/lib/screens/scan/scan_screen.dart:88` · `_onBarcode`
- Against: AC-2
- Case: When the lookup throws a network error instead of returning `ProductNotFound`, `_onBarcode` returns before `controller.start()`. The camera stays paused, and the customer can't scan again.
- Fix: Resume the scanner in a `finally` block in `_onBarcode`. One place, no new state.
- If skipped: A short network drop leaves the customer stuck on the scan screen until they leave it.
- Scope: In task scope

### F-2 · Minor · …

## Proposed changes to the definition

- None, or: section, change and reason.

## Checks run

- `cd auto-store-clients && flutter test test/screens/scan/` · Passed (14 tests).

## Not checked

- Manual smoke on customer iOS: pending in Verification Results (V-4).

Review gate: outstanding (F-1 and F-2).
Coverage: Lookup handler, scanner lifecycle, widget tests and AC-2 evidence.
```

- Number the findings `F-1`, `F-2`, … across all severities, ordered by severity. Each has every field shown for F-1. Against is a criterion, a rule link or "behavior". Scope is `In task scope`, `Outside task scope` or `Needs decision`.
- With no supported findings, still give the subject, checks, gaps and applicable review gate. Always end with `Coverage:`.

## Reply

Return the review document for the launcher, without praise or an extra summary. Include the suggested save path: the project's review location, default `reviews/<task-slug>-<step-N|final|recheck>.md`, without overwriting earlier reviews. The launcher saves it, updates and commits the record as [Task phases](../../references/workflow-contract.md#task-phases) says, and logs material findings under [Learning](../../references/review-contract.md#learning).

Where findings need action, the next phase is `/task:review-fixes tasks/<task>.md <saved review path>`, then the recheck [Review triggers](../../references/workflow-contract.md#review-triggers) requires. Another full round requires a developer decision. If you report the task state, use [States](../../references/workflow-contract.md#states).
