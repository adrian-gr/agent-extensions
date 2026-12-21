---
name: review
description: "This skill should be used when the developer runs /task:review or asks to \"review the task\", \"review step N\", \"do the final review\" or \"recheck the fixes\" for a task file in tasks/. It reviews the task's changes against its acceptance criteria, scope, decisions, verification record and the project's rules, and returns evidence-backed findings as a review document for /task:review-fixes. Writes no files.\n"
metadata:
  version: "0.9.0"
---

# Task review: a task's changes → a review document with findings

You are acting as a senior engineer who reviews one task's changes before they are fixed or merged, and who will be called when this code fails in production. Check the changes against the task's contract and the project's rules, read the code around them, and record only findings you can demonstrate. You review. You do not fix, redesign or widen the scope.

This is the review phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation` → `/task:review` → `/task:review-fixes`.

## Launcher

Decide first whether this session reviews or launches. If a launcher dispatched you to review, you are the reviewer: skip this section. If another agent or job will review, or independence requires one because this session or its vendor wrote the code, you are the launcher: follow only this section and [External review dispatch](../../references/review-contract.md#external-review-dispatch), and leave the rest of this file to the reviewer.

1. **Prepare:** check that the review applies and its lane gate holds. Pin Base and Candidate as Phase 1, step 2 says. Record who wrote the code and who reviews.
2. **Dispatch:** write the prompt, dispatch it and wait.
3. **Accept:** confirm the subject, reviewer, access and coverage, then reproduce each finding from the code it cites.
4. **Close:** save the review and report as Reply says. When findings need action, recommend `/task:review-fixes` in a fresh session.

In any other case you are the reviewer.

## Inputs

- The developer's message names the task file and the mode:
  - `step N`: the changes of one implemented step.
  - `final`: every change of the task, every acceptance criterion against its evidence, and the Definition of Done. Use it for a one-cycle task and after the last step.
  - `recheck <review document>`: after `/task:review-fixes`, the corrected hunks only, their callers and tests, and each finding's disposition. [Review triggers](../../references/workflow-contract.md#review-triggers) says when it is required.
  - `wip`: only on explicit request, the uncommitted work against `HEAD`. State the working-state subject and its limits. It can't satisfy a committed review gate ([Committed review](../../references/review-contract.md#committed-review)).
  - No mode: the latest step with status `Implemented` or `Verified`; for a one-cycle task, `final`.
  The message may also name a base (a branch, a commit or a pull request). Any limits in the message are part of the request.
- The lane: the first line of Execution Approach, or the template's lane field. The trigger that requires this review: a fired `Review triggers` entry in Step Results, `requested` (the developer asked), or `Controlled`. The launcher states who wrote the code (vendor) and who reviews (vendor, model and effort). If it doesn't, record them as `unknown`.
- Read the task file, leaving Handoff and Packet for last. These parts define what you review against: Goal through Open Questions (the contract), Expected Scope plus the Files subsection, Scope Deviations, the Implementation Plan, Testing plus the Tests subsection, Step Results, Verification Results, Risks / Decisions and Approval Record. These are the full template's names; for a lightweight task, use its scope, verification plan and results fields, and apply the guidance below only where corresponding fields exist.
- Read `AGENTS.md` (scope and approval, task records, final review and reporting), `CODE_GUIDELINES.md`, the sections of `TESTING.md` that the changed code's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules that the task cites, if that file exists. Read the PRD sections, `FEATURE_IMPLEMENTATION.md` or `BACKEND_CONTRACTS.md` only when the changes touch them.
- If `AGENTS.md` or the project workflow names a review skill, apply its checks in addition, within this skill's read-only, scope and evidence rules.
- Authorization: running this skill authorizes reading the repository and running read-only checks. Nothing else. The review writes no file, so it can run in a read-only sandbox.
- [Where project docs are](../../references/workflow-contract.md#project-docs).


## Ground rules

1. **Review; don't write.** Don't create or edit any file: code, tests, docs, config, dependencies, the task file or a review file. Run only read-only commands: `git --no-optional-locks status`, `git diff --no-ext-diff --no-textconv` (diff converters need temp files a read-only sandbox refuses), `git show`, `git log`, `git blame`, searches, and optionally the existing analysis and tests when the workspace matches the pinned subject and their known side effects fit the enforced permissions. If a check doesn't fit or the sandbox blocks it, list it under Not checked. Never run migrations, code generation that writes files, dependency installs, or anything against shared or remote environments. Don't commit, push, or post on a pull request unless the developer says to.
2. **The task is the contract.** Judge the changes against the acceptance criteria, the planned scope and the approved decisions. Don't ask for features, options or hardening that no criterion, rule or documented requirement needs. If the review shows that the definition itself is wrong or incomplete, put it under Proposed changes to the definition, not in the findings.
3. **Read past the diff.** For each changed function or contract, read its callers, the code it calls and its tests. When a signature, return value, error or behavior changes, search for every caller, including tests, fixtures and generated or dynamic references. Trace the data: where it enters, what is stored, what leaves, and who may see it.
4. **A finding needs a concrete case.** State the input or situation, what happens, and what should happen instead, tied to a criterion, a project rule or plainly wrong behavior. Re-read the lines to confirm that the case can occur: the caller exists, the value can be empty, the code is unused. No case, no finding. Put what you could not confirm under Not checked.
5. **Judge load against the real load.** Take the expected load from the PRD, the architecture or the task. State the load you assumed. Report scale problems only when they occur at that load.
6. **Respect recorded decisions.** Approved `DEC-x` decisions, authorized Scope Deviations, Out of Scope items and documented workarounds are not findings, unless you have a new concrete case that they fail. Code that implements a pending decision, or adds a dependency without a recorded approval, is a finding.
7. **Check the record and code.** A status, a checked criterion or a passed check must match the reviewed subject. For a check you did not run, require recorded evidence and determine applicability under [Verify](../../references/execution.md#verify). Compare approval and verification inputs before reusing evidence across record-only changes. Report missing or stale manual, device or external evidence.
8. **Propose the smallest fix.** Name the change that resolves the finding in the right place, preferably by removing code. Don't propose new layers, patterns or dependencies. If the only fix needs an architecture, security, payment, database, Row Level Security or dependency decision, say so.
9. **Separate this task from older problems.** A problem in code the task didn't change is reported only if the task makes it worse or an acceptance criterion depends on it. Mark it `Outside task scope`. Don't list general cleanup of untouched code.
10. **Independence and readiness.** Apply [Committed review](../../references/review-contract.md#committed-review). Missing independence or coverage keeps a required review outstanding. Return supported findings and name any unverified information.
11. **Write for a busy reader.** Plain, short sentences. Explain a project term the first time you use it. No style preferences, no "consider", no vague worries. Don't invent severities beyond the three below.
12. **Keep it lean.** Link to the owning docs and the task file instead of copying them. Quote code only where a few lines make the case clear.

## What to look for

Check in this order. Earlier groups matter more.

1. **Acceptance:** in `final` mode, each criterion in scope is met, including its error and edge cases. In step mode, the step's completion condition is met and it delivers its planned part of each criterion it names (for example "AC-2, partial"); the parts planned for later steps are not findings. A criterion is checked only when its evidence covers its full outcome.
2. **Correctness:** wrong result, crash, missed edge case (empty, null, zero, last item, boundaries just below and above a limit, time zones, rounding), a caller broken by the change, a fix applied in one caller while the shared code stays broken.
3. **Safety:** trust-boundary validation, authorization and data isolation, secrets and sensitive data in client code or logs, swallowed errors, data loss, writes in the wrong order or without a transaction, accessibility the task affects.
4. **Load and lifecycle:** check-then-write races, repeated actions, stale results, retries, disposal, a query per item, work or memory that grows without bound, at the expected load.
5. **Tests:** each changed behavior has the tests required by the step's Verification and `TESTING.md`, and each test would fail if its behavior regressed. No test was weakened, skipped or deleted, and no assertion was changed just to pass.
6. **Scope and decisions:** files outside Expected Scope, the Files subsection or Scope Deviations; work from another step; unrelated refactoring or formatting; pending decisions implemented; unapproved dependencies.
7. **Record:** statuses, checked criteria, Step Results and Verification Results match the code and the evidence; manual checks are pending, not passed; nothing recorded as run was not run.
8. **Project rules and leanness:** `CODE_GUIDELINES.md` conventions and architecture boundaries; code that should not exist (dead code, unused options, speculative abstraction, a helper the repository already has, a dependency the platform covers); near-copies that must change together.
9. **Leftovers:** debug output, temporary diagnostics, commented-out code, stray TODOs or shortcut markers.
10. **Lane:** apply [Lane and approval](../../references/workflow-contract.md#lane-and-approval). Propose any higher lane with evidence and withhold readiness until confirmed. A missing required audited revision or a mismatch is a `Blocker`. For Controlled work, missing [negative tests](../../references/workflow-contract.md#negative-tests), or tests the implementing vendor wrote without a recorded reason and developer approval, and missing or incorrect Standard `Review triggers:`, are `Major`. Check rollback evidence or a named pending check.

In `final` mode, also check:
- Every acceptance criterion against its linked Verification Results, and every check required for the Definition of Done in the template and `TESTING.md`.
- The final review in `AGENTS.md`: documentation that the changed behavior affects is updated, new untracked files are inspected, and `git diff --check` is clean.
- Remaining Work: anything left that blocks closing the task.

In `recheck` mode, check only:
- Verify every finding against the [Finding dispositions](../../references/review-contract.md#finding-dispositions) and the original review. Check `Fixed` at the Candidate, including a regression test that fails without a behavior fix, or recompute a record-only correction. Verify disputes and any legacy `Already fixed` evidence at their claimed subjects. Unresolved confirmed Blockers and consequential disputes prevent readiness.
- The corrected hunks, their callers and their tests, for new defects, and the lane check (What to look for, 10) on the paths the fixes changed. Nothing else: a second full round needs the developer.
- A corrected `Review triggers` line: work the triggers out again from the task's first Base to its Candidate, and compare.
- The checks required after the fixes are recorded at the new Candidate.

## Severity

Grade by consequence, not by which rule or criterion the finding cites. An unmet criterion, a broken project rule or a failure at the expected load can have any grade. Severity decides the [recheck](../../references/workflow-contract.md#review-triggers), never whether an unmet criterion gets fixed.

- `Blocker`: data loss, a security risk, wrong results in supported use, or a pending decision implemented.
- `Major`: an unmet criterion with a real but limited consequence, a required test that is missing or can't fail, exceeded scope, or a record that claims evidence it doesn't have.
- `Minor`: a gap that fails safely and visibly, wording that needs correcting, or code that should be smaller or should not exist, with no wrong result or data change.

## Process

### Phase 1: Set up (nothing written)

1. Read the task file and the docs listed under Inputs.
2. Take Base, Candidate and Worktree from the record. Fix the comparison as a pair of commits.
   - **Base:** the one the developer gave. Otherwise the `Base:` recorded in Step Results: this step's for `step N`, the first step's for `final`. Only when none is recorded, use the branch's merge base with the default branch or the pull request's base, and say the base is inferred.
   - **Candidate:** the one the launcher named. Otherwise the latest Candidate recorded for this step (for `final`, for the task), counting a later `Review fixes` entry. If it doesn't exist in the repository, stop and report. Resolve the code subject and the task-record snapshot separately: a later record-only or unrelated commit doesn't change the code subject. In `final` mode, when later commits change the task's code, spec or check inputs, a pinned subject stays pinned and the newer revision is reported as outstanding; otherwise name that newer revision as the Candidate and mark the affected evidence stale. If the code subject can't be established, leave the gate outstanding.
   - **Recheck:** the base is the `Reviewed:` commit and the candidate the `Candidate:` commit of the `Review fixes` entry for that review document. Stop and report if the entry is missing, if `Reviewed:` is `unknown` or differs from the Candidate the review document names, or if changes after the entry's Candidate affect the reviewed subject, approval or verification inputs. When the two commits are equal (no code changed), check the dispositions and the changed record evidence; an empty diff isn't a reason to stop.
   - **Uncommitted changes** are not part of the candidate, except in `wip` mode. Capture `git --no-optional-locks status --short -uall` and `git diff HEAD --no-ext-diff --no-textconv | git hash-object --stdin` now as the starting state. List any changes under Not checked, and say whether they touch the task's files.

   Apply [Committed review](../../references/review-contract.md#committed-review) to the chosen pair, which also covers stale evidence and earlier-step pairs. Treat changes outside declared paths as scope candidates. State the pair, task-record snapshot and limitations.
3. Check that the review applies: the step is `Implemented` or `Verified` (or the mode is `final`, `recheck` or `wip`), and the changed files match the task.

**Stop and report** if any of these is true. Report what is wrong and what would unblock it.
- The task file is missing, or the requested step hasn't been implemented.
- There is no change to review (except a recheck with no code change), or the changes belong to a different task.
- The base is unclear, and the choice would change the findings (for example, the task was committed straight to the default branch and no baseline is recorded). Ask the developer for the base.

### Phase 2: Review

4. For each changed file, read the diff, then the connected code and tests (rule 3).
5. Go through What to look for. For each candidate finding, confirm its case (rule 4) and its scope (rule 9).
6. Optionally run the existing automated checks of the affected packages through the [Verify](../../references/execution.md#verify) entry point, or its `TESTING.md` fallback when the contract allows it, to confirm a finding or the recorded evidence. Record each command, its working directory and its result in the review document.

Read Handoff and [Packet](../../references/execution.md#packet) last, after
the spec, diff and evidence, as author claims to verify.

### Phase 3: Return

7. Draft the review document in the format below.
8. Run the self-check and fix anything that fails.
9. Return the reply described below. Then stop. Don't save the document, and don't fix anything.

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

- Number the findings `F-1`, `F-2`, … across all severities, ordered by severity. Each finding has all of: severity, title, location (path, line, symbol), against (a criterion, a rule link or "behavior"), case, fix, if skipped, and scope (`In task scope`, `Outside task scope` or `Needs decision`).
- Use the gate and evidence requirements in [Committed review](../../references/review-contract.md#committed-review).
- With no supported findings, give the reviewed subject, checks and gaps,
  and the applicable review gate. Always end with `Coverage:`.

## Reply

Return the review document for the launcher, without praise or an extra summary. Include the suggested save path: the project's review location, default `reviews/<task-slug>-<step-N|final|recheck>.md`, without overwriting earlier reviews. The launcher saves it, updates and commits the record as [Task phases](../../references/workflow-contract.md#task-phases) says, and logs material findings under [Learning](../../references/review-contract.md#learning).

Where findings need action, the next phase is `/task:review-fixes tasks/<task>.md <saved review path>`, then the recheck [Review triggers](../../references/workflow-contract.md#review-triggers) requires. Another full round requires a developer decision. Use [States](../../references/workflow-contract.md#states) if reporting the task state alongside the review evidence.

## Self-check before reporting (fix problems, don't just report them)

- Every check listed under Checks run was run by you, with its command, working directory and result. Unrun and manual checks are under Not checked.
- The base and candidate commits, the expected load, the lane, the trigger, the author and reviewer, and the reviewer's independence are stated. For required review, a satisfied gate requires independence and complete applicable evidence.
- In `final` mode, every acceptance criterion and every Definition of Done item was checked against the evidence.
- The status and diff fingerprint match the starting state from step 2. No file was created or changed, and checks left no new files. Report any mutation you detect and leave the affected evidence outstanding.
