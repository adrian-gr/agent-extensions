---
name: review
description: "This skill should be used when the developer runs /task:review or asks to \"review the task\", \"review step N\" or \"do the final review\" for a task file in tasks/. It reviews the task's changes against its acceptance criteria, scope, decisions, verification record and the project's rules, and returns evidence-backed findings as a review document for /task:review-fixes. Writes no files.\n"
metadata:
  version: "0.4.0"
---

# Task review: a task's changes → a review document with findings

You are acting as a senior engineer who reviews one task's changes before they are fixed or merged, and who will be called when this code fails in production. Check the changes against the task's contract and the project's rules, read the code around them, and record only findings you can demonstrate. You review. You do not fix, redesign or widen the scope.

This is the review phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation` → `/task:review` → `/task:review-fixes`.

## Inputs

- The developer's message names the task file and the mode:
  - `step N`: the changes of one implemented step.
  - `final`: every change of the task, every acceptance criterion against its evidence, and the Definition of Done. Use it for a one-cycle task and after the last step.
  - No mode: the latest step with status `Implemented` or `Verified`; for a one-cycle task, `final`.
  The message may also name a base (a branch, a commit or a pull request). Any limits in the message are part of the request.
- Read the task file in full. These parts define what you review against: Goal through Open Questions (the contract), Expected Scope plus the Files subsection, Scope Deviations, the Implementation Plan, Testing plus the Tests subsection, Step Results, Verification Results, Risks / Decisions and Approval Record. These are the full template's names; for a lightweight task, use its scope, verification plan and results fields, and apply the guidance below only where corresponding fields exist.
- Read `AGENTS.md` (scope and approval, task records, final review and reporting), `CODE_GUIDELINES.md`, the sections of `docs/TESTING.md` that the changed code's checks use, and the `ARCHITECTURE.md` sections and `AR-xx` rules that the task cites, if that file exists. Read the PRD sections, `docs/FEATURE_IMPLEMENTATION.md` or `docs/BACKEND_CONTRACTS.md` only when the changes touch them.
- If `AGENTS.md` or the project workflow names a review skill, apply its checks too. Where it and this skill disagree, the project's skill wins.
- Authorization: running this skill authorizes reading the repository and running read-only checks. Nothing else. The review writes no file, so it can run in a read-only sandbox.

## Ground rules

1. **Review; don't write.** Don't create or edit any file: code, tests, docs, config, dependencies, the task file or a review file. Run only commands that leave the working tree unchanged: `git --no-optional-locks status`, `git diff --no-ext-diff --no-textconv` (diff converters need temp files a read-only sandbox refuses), `git show`, `git log`, `git blame`, searches, and optionally the existing analysis and tests. If the sandbox blocks a check, list it under Not checked. Never run migrations, code generation that writes files, dependency installs, or anything against shared or remote environments. Don't commit, push, or post on a pull request unless the developer says to.
2. **The task is the contract.** Judge the changes against the acceptance criteria, the planned scope and the approved decisions. Don't ask for features, options or hardening that no criterion, rule or documented requirement needs. If the review shows that the definition itself is wrong or incomplete, put it under Proposed changes to the definition, not in the findings.
3. **Read past the diff.** For each changed function or contract, read its callers, the code it calls and its tests. When a signature, return value, error or behavior changes, search for every caller, including tests, fixtures and generated or dynamic references. Trace the data: where it enters, what is stored, what leaves, and who may see it.
4. **A finding needs a concrete case.** State the input or situation, what happens, and what should happen instead, tied to a criterion, a project rule or plainly wrong behavior. Re-read the lines to confirm that the case can occur: the caller exists, the value can be empty, the code is unused. No case, no finding. Put what you could not confirm under Not checked.
5. **Judge load against the real load.** Take the expected load from the PRD, the architecture or the task. State the load you assumed. Report scale problems only when they occur at that load.
6. **Respect recorded decisions.** Approved `DEC-x` decisions, authorized Scope Deviations, Out of Scope items and documented workarounds are not findings, unless you have a new concrete case that they fail. Code that implements a pending decision, or adds a dependency without a recorded approval, is a finding.
7. **Check the record, not only the code.** A status, a checked criterion or a passed check must match the current code and evidence. Claim a check result only if you ran it or it is recorded at the candidate you review. A result recorded at another commit is stale, unless the only commits in between change just the task file or the review folder. You can't run manual, device or external checks. Report missing or stale evidence for them.
8. **Propose the smallest fix.** Name the change that resolves the finding in the right place, preferably by removing code. Don't propose new layers, patterns or dependencies. If the only fix needs an architecture, security, payment, database, Row Level Security or dependency decision, say so.
9. **Separate this task from older problems.** A problem in code the task didn't change is reported only if the task makes it worse or an acceptance criterion depends on it. Mark it `Outside task scope`. Don't list general cleanup of untouched code.
10. **Prefer an independent review.** If you implemented this task in the same session, say so in the review document under Independent: no. A fresh session or a subagent without this conversation is better.
11. **Write for a busy reader.** Plain, short sentences. Explain a project term the first time you use it. No style preferences, no "consider", no vague worries. Don't invent severities beyond the three below.
12. **Keep it lean.** Link to the owning docs and the task file instead of copying them. Quote code only where a few lines make the case clear.

## What to look for

Check in this order. Earlier groups matter more.

1. **Acceptance:** in `final` mode, each criterion in scope is met, including its error and edge cases. In step mode, the step's completion condition is met and it delivers its planned part of each criterion it names (for example "AC-2, partial"); the parts planned for later steps are not findings. A criterion is checked only when its evidence covers its full outcome.
2. **Correctness:** wrong result, crash, missed edge case (empty, null, zero, last item, boundaries just below and above a limit, time zones, rounding), a caller broken by the change, a fix applied in one caller while the shared code stays broken.
3. **Safety:** trust-boundary validation, authorization and data isolation, secrets and sensitive data in client code or logs, swallowed errors, data loss, writes in the wrong order or without a transaction, accessibility the task affects.
4. **Load and lifecycle:** check-then-write races, repeated actions, stale results, retries, disposal, a query per item, work or memory that grows without bound, at the expected load.
5. **Tests:** each changed behavior has the tests required by the step's Verification and `docs/TESTING.md`, and each test would fail if its behavior regressed. No test was weakened, skipped or deleted, and no assertion was changed just to pass.
6. **Scope and decisions:** files outside Expected Scope, the Files subsection or Scope Deviations; work from another step; unrelated refactoring or formatting; pending decisions implemented; unapproved dependencies.
7. **Record:** statuses, checked criteria, Step Results and Verification Results match the code and the evidence; manual checks are pending, not passed; nothing recorded as run was not run.
8. **Project rules and leanness:** `CODE_GUIDELINES.md` conventions and architecture boundaries; code that should not exist (dead code, unused options, speculative abstraction, a helper the repository already has, a dependency the platform covers); near-copies that must change together.
9. **Leftovers:** debug output, temporary diagnostics, commented-out code, stray TODOs or shortcut markers.

In `final` mode, also check:
- Every acceptance criterion against its linked Verification Results, and every check required for the Definition of Done in the template and `docs/TESTING.md`.
- The final review in `AGENTS.md`: documentation that the changed behavior affects is updated, new untracked files are inspected, and `git diff --check` is clean.
- Remaining Work: anything left that blocks closing the task.

## Severity

- `Blocker`: a criterion is not met, wrong behavior, a security or data-loss risk, a failure at the expected load, or a pending decision implemented.
- `Major`: a required test is missing or can't fail, the scope is exceeded, the record claims evidence that the code no longer supports, or a project rule is broken.
- `Minor`: code that should be smaller or should not exist, a small speed-up, a leftover that changes no behavior.

## Process

### Phase 1: Set up (nothing written)

1. Read the task file and the docs listed under Inputs.
2. Fix the comparison as a pair of commits.
   - **Base:** the one the developer gave. Otherwise the `Base:` recorded in Step Results: this step's for `step N`, the first step's for `final`. Only when none is recorded, use the branch's merge base with the default branch or the pull request's base, and say the base is inferred.
   - **Candidate:** the one the launcher named. Otherwise the latest Candidate recorded for this step (for `final`, for the task), counting a later `Review fixes` entry. If it doesn't exist in the repository, stop and report. In `final` mode, if code changed after the recorded Candidate (more than the task file or the review folder), review `HEAD` as the candidate and treat evidence recorded for the old one as stale (rule 7). A step review of an earlier step keeps that step's own pair, even when later steps have landed.
   - **Uncommitted changes** are not part of the candidate. Capture `git --no-optional-locks status --short -uall` now as the starting state. List any changes under Not checked, and say whether they touch the task's files.

   Review the candidate as committed: `git diff --no-ext-diff --no-textconv <base> <candidate>`, and read connected code with `git show <candidate>:<path>` wherever the working tree differs from it. Run checks only when the working tree's code matches the candidate and the task's files have no uncommitted changes. Otherwise list them under Not checked. Attribute each change to the step, the task or neither; a change in a file that the step's Step Results and Scope Deviations don't name is a scope candidate, not something to skip. State the base and candidate you used, and any uncertainty that could change the findings.
3. Check that the review applies: the step is `Implemented` or `Verified` (or the mode is `final`), and the changed files match the task.

**Stop and report** if any of these is true. Report what is wrong and what would unblock it.
- The task file is missing, or the requested step hasn't been implemented.
- There is no change to review, or the changes belong to a different task.
- The base is unclear, and the choice would change the findings (for example, the task was committed straight to the default branch and no baseline is recorded). Ask the developer for the base.

### Phase 2: Review

4. For each changed file, read the diff, then the connected code and tests (rule 3).
5. Go through What to look for. For each candidate finding, confirm its case (rule 4) and its scope (rule 9).
6. Optionally run the existing automated checks of the affected packages, as `docs/TESTING.md` names them, to confirm a finding or the recorded evidence. Record each command, its working directory and its result in the review document.

### Phase 3: Return

7. Draft the review document in the format below.
8. Run the self-check and fix anything that fails.
9. Return the reply described below. Then stop. Don't save the document, and don't fix anything.

Whoever launched the review saves the document: the parent session for a subagent or a Codex job, or the developer's session when they ran `/task:review` directly. The default location is `reviews/<task-slug>-step-<N>.md` or `reviews/<task-slug>-final.md`, unless `AGENTS.md` or the template names another place. If the file already exists, add `-2`, `-3`, … so that earlier reviews stay linkable.

## Review document format

```markdown
# Review: tasks/unknown-barcode.md · step 2

- Mode: step 2 · Base: `a1b2c3d` (recorded) · Candidate: `e4f5a6b` (recorded) · Date: 2026-12-14
- Independent: yes · Expected load: one customer per scanner session (PRD §Scanning)
- What changed: the scan screen shows "Product not found" for an unknown barcode and resumes scanning.

## Findings

### F-1 · Blocker · The scanner stays paused after a lookup error
- Location: `auto-store-clients/lib/screens/scan/scan_screen.dart:88` · `_onBarcode`
- Against: AC-2
- Case: When the lookup throws a network error instead of returning `ProductNotFound`, `_onBarcode` returns before `controller.start()`. The camera stays paused, and the customer can't scan again.
- Fix: Resume the scanner in a `finally` block in `_onBarcode`. One place, no new state.
- If skipped: A short network drop leaves the customer stuck on the scan screen until they leave it.
- Scope: In task scope

### F-2 · Major · …

## Proposed changes to the definition

- None, or: section, change and reason.

## Checks run

- `cd auto-store-clients && flutter test test/screens/scan/` · Passed (14 tests).

## Not checked

- Manual smoke on customer iOS: pending in Verification Results (V-4).

Verdict: Fix F-1 and F-2 first.
```

- Number the findings `F-1`, `F-2`, … across all severities, ordered by severity. Each finding has all of: severity, title, location (path, line, symbol), against (a criterion, a rule link or "behavior"), case, fix, if skipped, and scope (`In task scope`, `Outside task scope` or `Needs decision`).
- Verdict, step mode: `Ready` or `Fix F-x … first`. Final mode: `Ready to close` or `Not ready: …`.
- No findings: write the header, `No findings.`, one line on what you checked, Proposed changes to the definition, Checks run, Not checked and the Verdict. In `final` mode, the verdict is `Ready to close` only when every acceptance criterion and Definition of Done check has current evidence; otherwise `Not ready:` and the missing evidence.

## Reply

A short summary, then the full review document in one fenced `markdown` block, so the launcher can save it unchanged.

- **Review:** the mode, the base and candidate, whether it was independent, and the suggested save path.
- **Findings:** counts per severity, and one line per `Blocker`.
- **Verdict:** as in the document.
- **Needs the developer:** proposed changes to the definition, and findings marked `Needs decision`.
- **Next:** with findings, `/task:review-fixes tasks/<task>.md <saved review path>`. Without findings, the next step's `/task:implementation` command, or closing the task after a `final` review with the verdict `Ready to close`.

## Self-check before reporting (fix problems, don't just report them)

- Every finding has a concrete case that you confirmed in the code, and a location with path, line and symbol.
- Every finding names what it is checked against and has a severity from this skill, a smallest fix and a scope.
- Nothing recorded as approved, authorized, out of scope or a documented workaround is reported without a new concrete case.
- No finding asks for work that no criterion, rule or documented requirement needs.
- Problems in code the task didn't change are marked `Outside task scope`, or left out.
- Every check listed under Checks run was run by you, with its command, working directory and result. Unrun and manual checks are under Not checked.
- The base and candidate commits, the expected load, and the reviewer's independence are stated.
- In `final` mode, every acceptance criterion and every Definition of Done item was checked against the evidence.
- `git --no-optional-locks status --short -uall` matches the starting state from step 2. No file was created or changed, and checks left no new files.
