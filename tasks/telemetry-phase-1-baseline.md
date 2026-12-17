# Telemetry Phase 1: offline run and finding baseline

## Handoff

Lane: Standard   Base: cd363ce2b53848084c610983b912f227d510a4d2   Candidate: fcff281775bed8793536ef2dc2f384796ac0a75a   Worktree: C:\Users\adria\projects\agent-extensions (branch `telemetry-phase-1`)
Done: AC-1 to AC-8 at the new Candidate ([V-11, V-14](#verification-results)); F-1 to F-8 confirmed by recheck; F-9, F-10 fixed ([Recheck fixes](#review-fixes-reviewstelemetry-phase-1-baseline-recheckmd--fixed)). AC-9 waits for the developer's README read.
Next: `/task:review tasks/telemetry-phase-1-baseline.md recheck reviews/telemetry-phase-1-baseline-recheck.md` by Codex with `--model gpt-6.2-sol`, fresh read-only context; check `node --test "tests/telemetry/*.test.mjs"`
Open: recheck of F-9 and F-10 outstanding; AC-9 README read (developer); AC-5 pending-review question (developer); Q-1 verify gap; see [Remaining work](#remaining-work)
Read first: [design §3, §4.1, §4.2, §8, §9](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md); [Runs](../plugins/task/references/workflow-contract.md#runs); [Packet](../plugins/task/references/workflow-contract.md#packet)

## Goal

A developer can run one local command that turns the existing `Runs:` and Packet records in task files into a machine-readable event log. The command links each run to its task and keeps failed and successful runs apart. A second command records a workflow finding by hand. This is Phase 1 of the [telemetry design](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md#9-recommended-rollout). Its done-when: "A failed and successful run can be distinguished and linked to the task."

The task record stays the human-readable source. The log is a derived companion and is never edited by hand (design §2).

## Acceptance criteria

- [x] AC-1. Importing a task file writes one run event for each well-formed `Runs:` line, in the [Runs](../plugins/task/references/workflow-contract.md#runs) format. Each event carries the project, the task ID (the task file's path from the repository root), stage, vendor, effective model, effort, outcome and job ID or evidence link. A completed run and a failed run in the same file produce events whose `outcome` values differ, and both events carry the same task ID. Check: automated test on a synthetic task file with completed, failed, cancelled and resumed entries. Evidence: [V-11](#verification-results).
- [x] AC-2. Re-importing an unchanged task file adds no events. Appending one new `Runs:` line and re-importing adds exactly one event. Check: automated test. Evidence: [V-11](#verification-results).
- [x] AC-3. A value that is `unknown`, absent or not reported is stored as `null`, never `0` or an empty string. No token or cost figures are written in this phase: the usage source is `none`. Check: automated test on lines with `unknown` model/effort and no job ID. Evidence: [V-11](#verification-results).
- [x] AC-4. A malformed `Runs:` line, or a legacy line that does not match the format, is reported with its file path and line number. The other lines in the file are still imported. Check: automated test. Evidence: [V-11](#verification-results).
- [x] AC-5. Importing a task file with a Packet `First pass:` line writes one task-level event holding the first-pass verify result (`yes`, `no`, `pending` or `unavailable`) and review result (`yes`, `no` or `n/a`). A file without a Packet writes no such event. The Packet `Usage:` line is not imported, because it summarizes the same runs as `Runs:` (design §4.1, no double counting). Check: automated test. Evidence: [V-11](#verification-results).
- [x] AC-6. The finding command writes one finding event with a stable finding ID, task ID, lane, phase, category, severity, a short problem description and a disposition. The category must be one of the design §4.2 categories. A missing required field or an unknown category is rejected with a message and nothing is written. Check: automated test. Evidence: [V-11](#verification-results).
- [x] AC-7. Recording a later disposition or a confirmed root cause for an existing finding ID appends a new event. Earlier events for that finding stay unchanged. Check: automated test. Evidence: [V-11](#verification-results).
- [x] AC-8. Nothing in the log is copied from prompts, transcripts, source code, environment variables or secrets. Events hold only fields parsed from the `Runs:` and Packet lines and the finding command's arguments. The default log location is ignored by Git, so after an import `git status --short` shows no new files. Check: automated test for field allow-listing; manual run of `git status --short` after an import. Evidence: [V-11](#verification-results), [V-14](#verification-results).
- [ ] AC-9. Every event carries `schema_version`, `event_id`, `timestamp` and `event_type`. A short README next to the tool says what it records, where the log lives, how to run both commands, and that the log is local and git-ignored. Check: automated test for the common fields; README read by the developer. Evidence so far: [V-11](#verification-results) for the common fields; the README read by the developer is pending.

## Expected scope

- New: a telemetry tool folder (design §3 suggests `telemetry/`; investigation adapts it to plugin conventions) with one import script, one finding entry point, a README and `.gitignore` coverage for the local log.
- New: tests and synthetic fixtures under `tests/telemetry/`, using `node:test` like the other repository tests (DEC-1).
- No changes to `plugins/**` skills, references, hooks or the workflow contract.

## Out of scope

- Reading Claude Code or Codex session logs, or any token, allowance or cost capture (Phase 2).
- Launcher, hook or skill integration, including automatic collection (Phase 2; this would make the work Controlled).
- Importing review documents, CI results or Git/PR history (Phase 3).
- Aggregation, reports and baseline comparison (Phase 4).
- The optional workflow-optimizer skill (Phase 5).
- Concurrent-writer locking. Phase 1 is a manual, single-user command; record the limit and revisit it in Phase 2, when hooks may write in parallel.

## Execution approach

- Lane: Standard, confirmed by the developer on 2026-12-17 ("Approve all three"). Consequence: an offline, opt-in developer tool that reads task files and writes a git-ignored local log. It changes no workflow gate, hook, skill or contract. Any step that needs one of those stops with `Reclassify: Controlled`.
- Authorization: the developer asked to "Write Phase 1 task". Step 1 authorized on 2026-12-17 ("Implement step 1"), step 2 the same day ("Implement step 2"), and review fixes from `reviews/telemetry-phase-1-baseline-final.md` and `reviews/telemetry-phase-1-baseline-recheck.md` the same day ("Run review fixes", twice), on local branch `telemetry-phase-1` created at the developer's choice the same day.

## Decisions

- **DEC-1 Language** (approved 2026-12-17, developer in chat: "Approve all three"). Node `.mjs` with `node:test`, matching every existing script and test in the repository. Python, as the design suggests, was rejected to keep one toolchain.
- **DEC-2 Log location** (approved 2026-12-17, developer in chat: "Approve all three"). A git-ignored folder in each repository (for example `telemetry/.local/`) by default, overridable by a flag or environment variable. A shared per-user folder was rejected for now because it needs a cross-project path policy.

## Follow

- Script and test shape: `tests/packaging/check-plugins.mjs` and the `node:test` style of the repository's `*.test.mjs` files (see Q-2).
- Record formats: [Runs](../plugins/task/references/workflow-contract.md#runs) and [Packet](../plugins/task/references/workflow-contract.md#packet).
- Example events: design §4.1 and §4.2.

## Open questions

- **Q-1 Verify entry point.** The repository has no `AGENTS.md`, no named verify command and no `package.json`. Planned check: `node --test tests/telemetry/` plus `node tests/packaging/check-plugins.mjs`. Record `Verify: none named` as a gap. Blocks nothing; affects the Packet.
- **Q-2 Deleted tests.** The working tree has uncommitted deletions of five tracked test files, including `tests/packaging/check-plugins.test.mjs` and `tests/codex-collaborator/review-snapshot.test.mjs`. Are they intentional? Blocks a clean Base for implementation, because the write preflight must not mix ownership.
- **Q-3 Findings log.** The contract's [Learning](../plugins/task/references/workflow-contract.md#learning) section asks for a findings log. Should finding events from this tool become that log? Deciding yes changes the contract and belongs to a separate Controlled task. Blocks nothing here.
- Assumption (reversible): `project` is the repository root folder name.
- Assumption (reversible): run event IDs are derived from the task ID, the line's ordinal among `Runs:` entries and its text, so a re-import can detect duplicates without editing the task file.
- Sources inspected: the telemetry design, `AI_WORKFLOW_IMPROVEMENTS-v2.md` §8–9, `plugins/task/references/workflow-contract.md`, `plugins/task/README.md`, `tests/fixtures/plugin-workflows/full-task.md`, the repository's test layout.

## AI Investigation

Familiar code: yes. This is a new standalone Node script with `node:test` tests, the same shape as `tests/packaging/check-plugins.mjs`: exported functions plus a CLI guard on `import.meta.url`. No plan audit is required; the developer can flag it to request one.
Review flagged: no.
Decisions needing approval: none. DEC-1 and DEC-2 are approved.

### Understanding

| AC | Current behavior | Gap |
|---|---|---|
| AC-1 to AC-5, AC-8, AC-9 | No telemetry code exists. Run and Packet formats are defined only in [Runs](../plugins/task/references/workflow-contract.md#runs) (`- <stage> · <vendor> <model>/<effort> · <outcome> [· <job ID or link>]`) and [Packet](../plugins/task/references/workflow-contract.md#packet) (`Usage: … · First pass: verify <v>, review <v> · Human minutes: …`). No task file in this repository or in the sibling projects under `C:\Users\adria\projects` has a real `Runs:` block or `First pass:` line, so there is no legacy format to preserve, only the contract's. | Everything is new. |
| AC-6, AC-7 | No findings log exists (contract [Learning](../plugins/task/references/workflow-contract.md#learning)). The categories are listed in design §4.2. | Everything is new. |

`tests/packaging/check-plugins.mjs` checks links only inside `plugins/`, so a top-level `telemetry/` folder and this task file do not affect it. It passes today (`node tests/packaging/check-plugins.mjs`, exit 0, on the current working tree).

Q-2 resolved for implementation: the uncommitted test deletions are outside the planned paths (`telemetry/`, `tests/telemetry/`, this task file). The write preflight preserves them and only needs clean planned paths, which they are. Whether the deletions are intentional is still the developer's call, but it no longer blocks this task.

### Plan

- **Change:**
  - `telemetry/telemetry.mjs`, the only module. It exports:
    - `parseTask(text, taskId, project)`, which returns `{ events, warnings }`.
    - `appendEvents(logFile, events)`, which skips `event_id`s already in the log and returns the count written.
    - `findingEvent(args, existingEvents)`, which returns an event or throws a validation error.
  - The CLI takes `import <task.md>…` and `finding --task … --lane … --phase … --category … --severity … --problem … --disposition …` (`--id <finding-id>` for later events). `--log <file>` overrides the default `telemetry/.local/events.jsonl`.
  - `telemetry/.gitignore` holds `.local/`.
  - `telemetry/README.md` covers AC-9.
- **Reuse:** the `check-plugins.mjs` module and CLI-guard pattern; Node built-ins only (`node:fs`, `node:crypto`, `node:child_process` for `git rev-parse --show-toplevel`). No dependencies.
- **AC → check:** AC-1 to AC-9 → `tests/telemetry/telemetry.test.mjs` (one test or more per AC, synthetic fixture strings and a temp log file). AC-8's `git status --short` part → a manual run after the first real import.
- **First probe:** `node --test "tests/telemetry/*.test.mjs"` with the AC-1 test written first. Expected: red, because the module is missing. Green once step 1 lands.
- **Assumptions (reversible):**
  - Parsing: a `Runs:` block is the lines starting with `- ` that directly follow a line that is exactly `Runs:`, and a file may have several blocks. Fields split on ` · `. The vendor is the first word of field 2. Model and effort split on its last `/`. Outcome and stage are kept verbatim.
  - Run `event_id`: a SHA-256 of task ID, ordinal among all run entries in the file, and the line text. Identical repeated runs stay distinct, and appending keeps earlier IDs stable. The first-pass `event_id` hashes the task ID and the line text, so a changed Packet appends a new event and the latest one wins.
  - Malformed lines: each is printed to stderr as `path:line: …`, and the exit code stays 0 when every malformed line was reported. A missing file or an unwritable log exits 1.
  - New finding IDs are `finding-` plus a random UUID. A later event with `--id` must name an existing finding, or it is rejected. `--problem` is capped at 200 characters and rejected above that, to keep text short (AC-8).
  - `project` is the repository folder name from `git rev-parse --show-toplevel` run beside the task file, and the task ID is the path from that root with `/` separators.
  - `timestamp` is the import time in ISO-8601 UTC and is not part of `event_id`.

### Steps

1. **Import runs and first-pass results** — Status: Implemented. (AC-1, AC-2, AC-3, AC-4, AC-5, AC-8 allow-list, AC-9 common fields). Write the failing tests, then `parseTask`, `appendEvents`, the `import` CLI and `telemetry/.gitignore`. Done when the step's tests pass. Check: `node --test "tests/telemetry/*.test.mjs"`.
2. **Finding command and README** — Status: Verified. (AC-6, AC-7, AC-9 README). Add the tests, then `findingEvent`, the `finding` CLI and `telemetry/README.md`. Done when all tests pass, `node tests/packaging/check-plugins.mjs` passes, and a manual import of a sample task file leaves `git status --short` unchanged apart from the planned files. Depends on step 1 (shared log handling).

### Files and tests

- Expected scope holds. New paths: `telemetry/telemetry.mjs`, `telemetry/README.md`, `telemetry/.gitignore`, `tests/telemetry/telemetry.test.mjs`.
- Automated: `node --test "tests/telemetry/*.test.mjs"` from the repository root. Node 24 does not accept a bare directory argument here (checked: `node --test tests/telemetry/` fails), so use the quoted glob. Then `node tests/packaging/check-plugins.mjs`.
- Manual (step 2): import a synthetic task file and run `git status --short`.
- Verify: none named (Q-1). These two commands stand in.

### Risks

- Concurrent writers are out of scope. Two imports at once could interleave lines. This is acceptable for a manual single-user command and is listed in Out of scope.
- Expected review triggers: none. The change is new code with new tests, well under about 400 lines, and changes no contract or manifest.

## Step results

### Step 1 — Implemented

- Base: `cd363ce2b53848084c610983b912f227d510a4d2` · Candidate: `dd7104d1d7b4cbb478f10347f0db01b2960250f6`
- Changed: `telemetry/telemetry.mjs` (`parseTask`, `appendEvents`, `import` CLI), `telemetry/.gitignore` (`.local/`), `tests/telemetry/telemetry.test.mjs` (9 tests).
- First probe: `node --test "tests/telemetry/*.test.mjs"` was red before the module existed (`ERR_MODULE_NOT_FOUND`), then green at Candidate.
- Assumption added: the default log is `telemetry/.local/events.jsonl` beside the tool, so it is git-ignored. Writing into another project's repository by default would create an unignored file there, which breaks AC-8. Use `--log` for a per-project location. Malformed Runs entries still take an ordinal, so fixing one later does not shift the IDs of later entries. A corrupt log line stops the import with its line number instead of being skipped.
- Attempts: none beyond the first probe. Scope deviations: none.

### Step 2 — Verified

- Base: `5fdcfd6cea53d75a506ef87ca5bfe12e048583a4` · Candidate: `e0e8ad0e6e4af4a4545bc2fbb0201d4aca8242af`
- Changed:
  - `telemetry/telemetry.mjs`: adds `findingEvent`, `readLog` (now shared with `appendEvents`), the `finding` command and one option parser for both commands.
  - `tests/telemetry/telemetry.test.mjs`: 4 new tests.
  - `telemetry/README.md`: new.
- First probe: red before the change (`findingEvent` export missing), green at Candidate.
- Assumptions added:
  - Allowed values for lane, severity (`blocker`, `major`, `minor`, `nit`), disposition (`open`, `fixed`, `disputed`, `deferred`) and root-cause status, alongside the design §4.2 categories as slugs.
  - The finding's `project` is the folder name of the Git repository the command runs in.
  - A `finding --id` event copies `project` and `task_id` from the original finding.
- Attempt 1: the first finding CLI run failed because the repository root was looked up from the parent of the working directory. Fixed by passing the directory itself; reran green. A path bug, not a retry-budget concern.
- Scope deviations: none.
- Review triggers: more than about 400 changed lines · `git diff --stat cd363ce e0e8ad0 -- telemetry tests/telemetry` shows 426 insertions (191 code, 170 tests, 64 README), excluding the task record. Demonstrably untested changed behavior · F-7 showed the AC-7 test could not fail if update values were lost (corrected by review fixes). Other triggers: none (no contract or manifest change, no weakened or deleted test).

### Review fixes (reviews/telemetry-phase-1-baseline-final.md) — Fixed

- Reviewed: `e0e8ad0e6e4af4a4545bc2fbb0201d4aca8242af` · Candidate: `e73a1615b891f464755b18de05e61eb4f1ed15f5` · Code of steps 1 and 2 changed.

| Finding | Severity | Disposition | Change or evidence |
|---|---|---|---|
| F-1 | Blocker | Fixed | `parseTask` reads `First pass:` only from a `Usage:` line inside a `## Packet` section. Regression test `F-1` (V-8 red, V-7 green). |
| F-2 | Blocker | Fixed | A run's ID now hashes its entry text and its repeat count among identical entries, not its file-wide position. Regression test `F-2` (V-8, V-7). |
| F-3 | Blocker | Fixed | A bare `-` is a malformed entry: reported with its line, and the block continues. Regression test `F-3` (V-8, V-7). |
| F-4 | Blocker | Fixed | `safeEvidence` keeps scheme, host and path of URL evidence; credentials, query and fragment are dropped. Regression test `F-4` (V-8, V-7); manual probe V-10. |
| F-5 | Blocker | Fixed | `checked` trims values before the required check. Regression test `F-5` (V-8, V-7). |
| F-6 | Major | Fixed | The default log is `<repository root>/telemetry/.local/events.jsonl`, per DEC-2. The tool refuses it unless `git check-ignore` confirms the path is ignored, and asks for `--log` otherwise. This replaces the step 1 assumption that put the log beside the tool. Regression test `F-6` (V-8, V-7); README updated. |
| F-7 | Major | Fixed | The AC-7 test asserts the stored disposition and root-cause values and covers disposition-only and root-cause-only updates. It passed on the old code too (V-8), as expected for a test-gap finding. The `Review triggers` line in Step 2 now includes this trigger. |
| F-8 | Major | Fixed | Record-only: AC-9 unchecked until the developer reads the README; Handoff corrected. |

- Changed: `telemetry/telemetry.mjs`, `telemetry/README.md`, `tests/telemetry/telemetry.test.mjs` (6 regression tests and a stronger AC-7 test; 19 tests in total).
- One existing assertion changed in meaning: the AC-5 test for invalid first-pass values now puts its line under a `## Packet` heading, because F-1 makes text outside the Packet ignored. The assertion is unchanged; the fixture follows the corrected rule.
- Note: event IDs from logs written before these fixes do not match the new run IDs. Only throwaway probe logs existed, and they were deleted. The two red runs on the old code wrote 10 synthetic events to the old default log beside the tool; that log was deleted after V-10.
- Attempts: none beyond the expected red runs. Scope deviations: none.
- Proposed definition change from the review, not applied: say how AC-5 treats a first-pass review that is still `pending`. Owner: developer.
- Review triggers at the new Candidate: more than about 400 changed lines (517 insertions in `telemetry/` and `tests/telemetry/` from `cd363ce`); demonstrably untested changed behavior (F-7, now fixed). Other triggers: none.

### Review fixes (reviews/telemetry-phase-1-baseline-recheck.md) — Fixed

- Reviewed: `e73a1615b891f464755b18de05e61eb4f1ed15f5` · Candidate: `fcff281775bed8793536ef2dc2f384796ac0a75a` · Code of step 1 (`parseTask`, `safeEvidence`) changed.

| Finding | Severity | Disposition | Change or evidence |
|---|---|---|---|
| F-1 to F-8 | as in the final review | Fixed, confirmed by recheck | See the recheck's disposition table. |
| F-9 | Blocker | Fixed | `safeEvidence` finds a URL anywhere in the evidence field (bare, Markdown link, autolink) and stores only its scheme, host and path; link text is dropped. Regression test `F-9` (V-12 red, V-11 green); manual probe V-14. |
| F-10 | Blocker | Fixed | `parseTask` skips every line inside a ```` ``` ```` or `~~~` fence, so Packet and Runs examples are not imported. A fence also ends an open `Runs:` block. Regression test `F-10` (V-12, V-11). |

- Changed: `telemetry/telemetry.mjs`, `telemetry/README.md`, `tests/telemetry/telemetry.test.mjs` (2 regression tests; 21 in total).
- Attempts: none beyond the expected red run. Scope deviations: none.
- Review triggers at the new Candidate: more than about 400 changed lines (554 insertions in `telemetry/` and `tests/telemetry/` from `cd363ce`); demonstrably untested changed behavior (F-7, F-9, F-10, each now covered by a regression test). Other triggers: none.

Runs:
- implementation step 1 · claude claude-opus-5-5/unknown · completed
- implementation step 2 · claude claude-opus-5-5/unknown · completed
- final review · codex gpt-6.2-sol/medium · completed · thread 01a28447-1b99-7d20-bf9c-69d0a638a229
- review fixes · claude claude-opus-5-5/unknown · completed
- final recheck · codex gpt-6.2-sol/unknown · completed · thread 01a2844c-e060-7281-bdeb-aa4f82079aa4
- recheck fixes · claude claude-opus-5-5/unknown · completed

## Verification results

- **V-1 · Step 1 · telemetry tests** · 2026-12-17 · at `dd7104d` · `node --test "tests/telemetry/*.test.mjs"` from the repository root · Passed (9 tests: AC-1, AC-2 ×2, AC-3, AC-4, AC-5, AC-8/AC-9 field allow-list, CLI import, CLI missing file). Observer: Claude. Inputs are only committed files.
- **V-2 · Step 1 · packaging check** · 2026-12-17 · at `dd7104d` · `node tests/packaging/check-plugins.mjs` · Passed. The working tree also held the developer's unrelated uncommitted `plugins/**` edits, which this check reads, so this result covers that tree rather than the clean Candidate.
- **V-11 · Recheck fixes · telemetry tests** · 2026-12-17 · at `fcff281` · `node --test "tests/telemetry/*.test.mjs"` from the repository root · Passed (21 tests). Observer: Claude. Inputs are only committed files. Current evidence for AC-1 to AC-8; supersedes V-7.
- **V-12 · Recheck fixes · regression tests on unfixed code** · 2026-12-17 · tool at `e73a161` with the new tests · Failed as expected: exactly `F-9` and `F-10` (2 of 21).
- **V-13 · Recheck fixes · packaging and whitespace** · 2026-12-17 · at `fcff281` · `node tests/packaging/check-plugins.mjs` passed (working tree with unrelated uncommitted `plugins/**` edits; the recheck ran it in memory against the pinned trees of `cd363ce` and `e73a161`); `git diff --check e73a161 fcff281` clean.
- **V-14 · Recheck fixes · manual AC-8 probe** · 2026-12-17 · at `fcff281` · Imported a throwaway task file into the per-repository default log. It had a Markdown evidence link with a synthetic token and a fenced Packet example. Result: 1 run event stored as `https://ci.example.test/a`, the token absent from the log, no first-pass event. `git status --short -uall` was identical before and after; probe file and log deleted. Observer: Claude. Supersedes V-10.
- **V-7 · Review fixes · telemetry tests** (stale after recheck fixes) · 2026-12-17 · at `e73a161` · `node --test "tests/telemetry/*.test.mjs"` from the repository root · Passed (19 tests). Observer: Claude. Inputs are only committed files. Current evidence for AC-1 to AC-8; supersedes V-4.
- **V-8 · Review fixes · regression tests on unfixed code** · 2026-12-17 · tool at `e0e8ad0` (unchanged working copy) with the new tests · Failed as expected: exactly `F-1` to `F-6` (6 of 19); the strengthened AC-7 test passed.
- **V-9 · Review fixes · packaging and whitespace** · 2026-12-17 · at `e73a161` · `node tests/packaging/check-plugins.mjs` passed (same caveat as V-2: unrelated uncommitted `plugins/**` edits in the tree); `git diff --check 1699ada e73a161` clean.
- **V-10 · Review fixes · manual AC-8 probe** (stale after recheck fixes) · 2026-12-17 · at `e73a161` · Imported a throwaway task file into the per-repository default log and recorded one finding. Output: 2 runs imported, the bare `-` reported at `:5`, 1 finding recorded. A signed URL with credentials was stored as `https://ci.example.test/a`. `git status --short -uall` was identical before and after; probe file and log deleted. Observer: Claude. Supersedes V-6.
- **V-4 · Step 2 · telemetry tests** (stale after review fixes) · 2026-12-17 · at `e0e8ad0` · `node --test "tests/telemetry/*.test.mjs"` from the repository root · Passed (13 tests; adds AC-6 ×2, AC-7, CLI finding). Observer: Claude. Inputs are only committed files. Supersedes V-1 for the final Candidate.
- **V-5 · Step 2 · packaging check** · 2026-12-17 · at `e0e8ad0` · `node tests/packaging/check-plugins.mjs` · Passed. Same caveat as V-2: the developer's unrelated uncommitted `plugins/**` edits were in the tree.
- **V-6 · Step 2 · manual AC-8 probe** (stale after review fixes) · 2026-12-17 · tool at `e0e8ad0` (identical content, run just before the commit) · Imported a throwaway `tasks/probe-manual.md` (2 runs and 1 malformed line) and recorded one finding into the default log. Output: 2 events imported, 1 warning at `:6`, 1 finding recorded, 3 lines in `telemetry/.local/events.jsonl`. `git status --short -uall` was identical before and after, apart from the probe file, which was removed. The probe log was deleted afterwards. Observer: Claude.
- **V-3 · Step 1 · log ignored** · 2026-12-17 · at `dd7104d` · `git check-ignore -v telemetry/.local/events.jsonl` · Matched `telemetry/.gitignore:1`. Partial evidence for AC-8; the manual `git status --short` after a real import is due in step 2.

## Remaining work

- [ ] Recheck of F-9 and F-10 (required): `/task:review tasks/telemetry-phase-1-baseline.md recheck reviews/telemetry-phase-1-baseline-recheck.md` by Codex with `--model gpt-6.2-sol`, in a fresh read-only context. The first recheck (2026-12-17, saved at `reviews/telemetry-phase-1-baseline-recheck.md`) confirmed F-1 to F-8. The task cannot close before this one.
- [ ] Reviewer's proposed definition change: say how AC-5 treats a first-pass review that is still `pending` (the Packet allows only `yes`, `no`, `n/a`). Owner: developer.
- [ ] Developer reads `telemetry/README.md` (AC-9 manual part).
- [ ] Q-1: no verify entry point is named (`Verify: none named`). Owner: developer.
- [ ] Push and a PR only on the developer's request. No CI is configured for this branch.

## Packet: telemetry-phase-1-baseline — Standard
Candidate: fcff281775bed8793536ef2dc2f384796ac0a75a
CI: none

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| AC-1 | `AC-1` test, CLI import test | n/a | Pass, [V-11](#verification-results) |
| AC-2 | `AC-2` tests ×2, CLI re-import | n/a | Pass, [V-11](#verification-results) |
| AC-3 | `AC-3` test | n/a | Pass, [V-11](#verification-results) |
| AC-4 | `AC-4` test, CLI warning line | n/a | Pass, [V-11](#verification-results) |
| AC-5 | `AC-5` test | n/a | Pass, [V-11](#verification-results) |
| AC-6 | `AC-6` tests ×2, CLI finding test | n/a | Pass, [V-11](#verification-results) |
| AC-7 | `AC-7` test | n/a | Pass, [V-11](#verification-results) |
| AC-8 | Field allow-list test; manual probe and `git status` | n/a | Pass, [V-11, V-14](#verification-results) |
| AC-9 | Common-field test; README | n/a | Partial: [V-11](#verification-results); README read pending (developer) |

Risk paths and test integrity: none. No CI; all results are agent-reported and unverified by CI.
Files outside plan: none
Review triggers: more than about 400 changed lines · 554 insertions in `telemetry/` and `tests/telemetry/`; demonstrably untested changed behavior · F-7, F-9, F-10
Review: Codex gpt-6.2-sol/medium (config default), final: 5 Blockers, 3 Majors; recheck by Codex gpt-6.2-sol: gate outstanding, 2 new Blockers · [review](../reviews/telemetry-phase-1-baseline-final.md)
- F-1 to F-8 → Fixed at `e73a161`, confirmed by recheck ([recheck](../reviews/telemetry-phase-1-baseline-recheck.md))
- F-9, F-10 (recheck, Blocker) → Fixed at `fcff281` ([Recheck fixes](#review-fixes-reviewstelemetry-phase-1-baseline-recheckmd--fixed)); recheck pending
Usage: claude claude-opus-5-5/unknown × 4, codex gpt-6.2-sol × 2 · First pass: verify yes, review no · Human minutes: not recorded

### For the human
- Decisions the spec didn't cover: the default log must be git-ignored in its repository or the tool refuses it; evidence URLs (bare, Markdown link or autolink) keep only scheme, host and path; code-fenced examples are ignored; allowed values for severity, disposition and lane; the finding's project comes from the working directory's repository.
- Hunks to read first: `telemetry/telemetry.mjs`, `parseTask` (Runs parsing and event IDs) and `findingEvent` (validation).
- Manual checks left: developer reads `telemetry/README.md`.
