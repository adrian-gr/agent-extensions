# Telemetry Phase 2: usage capture and launcher integration

## Handoff

Lane: Controlled   Base: none   Candidate: none   Worktree: C:\Users\adria\projects\agent-extensions
Done: none
Next: fold or waive the open items of plan audit 2 ([audit 2](../reviews/telemetry-phase-2-plan-audit-2.md)): A-1 to A-5, A-7 and A-10 to A-12; then plan audit 3
Open: plan audit 2 items (3 Blockers, 6 Majors); Q-7; negative-test authorship; developer approval of the audited commit
Read first: [design §4.1, §4.3, §8, §9](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md); [Phase 1 task](telemetry-phase-1-baseline.md); [Runs](../plugins/task/references/workflow-contract.md#runs); [Lane and approval](../plugins/task/references/workflow-contract.md#lane-and-approval); [Codex dispatch from Claude Code](../plugins/task/references/workflow-contract.md#codex-dispatch-from-claude-code)

## Goal

After a task, a developer can import the actual token usage of each run from the local Claude Code and Codex session logs into the telemetry log, without counting anything twice and without guessing missing values. The task workflow records the identifiers that make this linking possible, so the developer doesn't have to find session IDs by hand.

This is Phase 2 of the [telemetry design](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md#9-recommended-rollout). Its done-when: "Available usage is captured accurately without missing/double counting nested runs; unknowns stay explicit." It extends the Phase 1 tool in `telemetry/` ([Phase 1 task](telemetry-phase-1-baseline.md)).

## Facts observed during definition (2026-12-17, this machine)

These came from field names and counts only, with no message content read. Investigation must verify them on the installed versions.

- Codex CLI 0.169.0 writes one file per thread at `~/.codex/sessions/YYYY/MM/DD/rollout-<timestamp>-<thread-id>.jsonl`. Its `session_meta` carries the thread `id`, `cwd` and `originator`. `token_count` events carry a cumulative `total_token_usage` and a per-turn `last_token_usage`, each with `input_tokens`, `cached_input_tokens`, `cache_write_input_tokens`, `output_tokens`, `reasoning_output_tokens` and `total_tokens`, plus `last_usage_includes_reasoning`. The model and effort appear in the log. The thread ID the companion prints (`Thread ready (<id>)`) matches the file name, and the Phase 1 task's `Runs:` lines already record it.
- Claude Code writes one file per session at `~/.claude/projects/<encoded-cwd>/<session-id>.jsonl`, with subagent transcripts under `<session-id>/subagents/`. Assistant records carry `message.id`, `message.model` and `usage` (`input_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`, `output_tokens`, `output_tokens_details.thinking_tokens`). In the session that wrote this task, 204 usage records covered only 84 unique message IDs. Summing every record would overcount by about 2.4 times.
- The Claude session ID is not reliably known to the model during a run. Hook input carries it (to be verified, Q-3).

## Acceptance criteria

- [ ] AC-1. A provider note in `telemetry/` records, for the installed Claude Code and Codex CLI versions, where the session logs live, which usage fields exist, whether each counter is cumulative or per record, which counters overlap (for example cached input within input, reasoning within output), and how long the logs are kept. Each statement says how it was verified, and anything unverified is marked unknown. Check: developer reads the note; adapter tests use synthetic fixtures built from the documented shapes.
- [ ] AC-2. For a run whose record names a Codex thread ID, import attaches that thread's usage: input, cached input, output and reasoning tokens, and the observed model and effort. Cumulative counters are normalized, so several snapshots of one thread count once and are never summed. Check: automated test on a synthetic thread log with several cumulative snapshots.
- [ ] AC-3. For a run whose record names a Claude session ID, import attaches the per-request usage the telemetry module recorded for that session, each request once. A session with no module record gets `null` usage with that reason. Check: automated test on synthetic module records, including a session with none. (Reworded 2026-12-17 under DEC-3, approved by the developer: "Approve both".)
- [ ] AC-4. Nested runs are never double counted. A Claude subagent and a Codex thread launched from a Claude session are linked to their parent run. Each usage event states whether it is exclusive (this run only), inclusive (this run and its children) or unknown. A total built from exclusive events, or from an inclusive parent without its children, matches the sum of the underlying unique records. When coverage cannot be established, the scope is `unknown`. Check: automated test with a parent session, a subagent and a Codex thread.
- [ ] AC-5. Missing data stays explicit. A run with no linkable ID, a log that is missing, expired or unreadable, or a field the provider did not report gives `null` usage values and a stated reason, never `0`. Unknown record types are skipped and counted in the import summary. Check: automated tests for each case.
- [ ] AC-6. Re-importing an unchanged log adds no events. If a session's log has grown since the last import (for example a resumed run), import appends one new usage event for that run that supersedes the earlier one. The README states that the latest event wins and that superseded events are not summed. Check: automated test.
- [ ] AC-7. Usage events hold only counters, identifiers, model, effort, timestamps and the documented scope fields. Nothing from prompts, message text, tool input or output, file contents or environment values is copied. Check: automated test with secret-like strings in fixture message content, asserting they are absent from the log.
- [ ] AC-8. Launcher integration: when the task workflow launcher records a run, the record carries the identifiers that AC-2 to AC-4 need. That is the Codex thread ID for a Codex job, and the Claude session ID (and the subagent ID when the run is a subagent) for a Claude run, by the mechanism chosen in DEC-1. Existing `Runs:` lines without identifiers still parse, and the Phase 1 tests still pass. Check: automated parser tests for new and old line forms; the collaborator evaluation cases that cover run recording, updated and run as the investigation plans.
- [ ] AC-9. Failure criterion: a failure in telemetry capture never blocks, fails or changes a workflow phase, Codex dispatch, review verdict, verification result or approval gate. Failures covered: a missing or unreadable log, a hook error, an unavailable identifier or a telemetry write failure. The run is still recorded without the missing identifier or usage, and the gap is reported. Check: negative tests that force each failure, written by the vendor that does not implement, or approved by the developer.

## Expected scope

Exact files follow from DEC-1 (c), and investigation lists them.

- `telemetry/`: adapters for Codex and Claude session logs, the usage import command, the provider note and README updates.
- `tests/telemetry/`: adapter, nesting, privacy and failure tests with synthetic fixtures only.
- Launcher integration, by DEC-1:
  - The [Runs](../plugins/task/references/workflow-contract.md#runs) section of `plugins/task/references/workflow-contract.md` and the regenerated collaborator excerpt (`node tests/packaging/check-plugins.mjs --sync-contract`).
  - The task and codex-collaborator skill text that records runs.
  - Hooks under `plugins/codex-collaborator/hooks/`.
  - Plugin version manifests, where the repository's release rules need them.
- `tests/fixtures/plugin-workflows/collaborator-evals.md`: cases for run recording.

## Out of scope

- Allowance, quota or billed-cost capture. Record as unknown unless a provider exposes it locally (design §4.1).
- Importing review documents, CI results or Git/PR history (Phase 3).
- Aggregation, reports and comparisons (Phase 4).
- A shared cross-project store or dashboard (Phase 6).
- Concurrent-writer locking, unless DEC-1 picks a hook that writes during runs. In that case it is in scope for that writer only.
- Reading or storing any message content.

## Execution approach

- Lane: Controlled, chosen by the developer on 2026-12-17 ("Adapters + launcher integration"). Consequence: it changes the workflow contract's `Runs` format and the agent workflow or hooks that record runs. The contract names agent workflows, hooks and public contracts as Controlled.
- Authorization: the developer asked to "Write Phase 2 task" on 2026-12-17. No investigation or implementation authorization recorded.
- Gates (from [Lane and approval](../plugins/task/references/workflow-contract.md#lane-and-approval)):
  - A read-only plan audit by the vendor that will not implement.
  - Negative tests written by the vendor that does not implement, or approved by the developer.
  - Explicit developer approval of the task-file commit that records the audit and every fold or waiver, before any source edit.
  - An independent final review at high effort, and a recheck after fixes.
  - Developer and domain-owner approval before merge.

### Failure scenarios

| ID | Scenario | Criterion | Negative check |
|---|---|---|---|
| FS-1 | A hook or capture error blocks or fails a Claude turn or a Codex dispatch. | AC-9 | Force a hook error; the turn or dispatch completes and the gap is reported. |
| FS-2 | Repeated message records or cumulative snapshots inflate usage. | AC-2, AC-3 | Fixtures with repeats and several snapshots give the true total. |
| FS-3 | A subagent's or Codex thread's usage is counted in both parent and child. | AC-4 | A nested fixture's total equals the unique-record sum. |
| FS-4 | Usage is attributed to the wrong run or task, for example a stale or reused ID. | AC-2, AC-3, AC-8 | An unknown or mismatched ID gives `null` usage with a reason, not another run's usage. |
| FS-5 | Message content, tool output or secrets reach the log. | AC-7 | Fixture content with secret-like strings is absent from the log. |
| FS-6 | The changed `Runs` format breaks existing task records or the Phase 1 parser. | AC-8 | Old-form lines still parse; Phase 1 tests pass. |
| FS-7 | A telemetry failure changes a review verdict, verification result or approval gate. | AC-9 | A forced failure leaves the gate outcome unchanged. |

### Rollback

- Revert the contract, skill and hook commits. Runs then return to the Phase 1 format, which the parser still reads (FS-6).
- The usage adapters are opt-in commands. Reverting them removes nothing from task records.
- The telemetry log is derived data. Delete it and re-import from the task files and session logs that remain.
- Rollback check: after reverting the integration commits, the Phase 1 tests pass and a task record with new-form lines still imports, with identifiers ignored.

## Decisions

- **DEC-1 Linking mechanism** (approved 2026-12-17, developer in chat: "Approve all three": option (c)).
  - (a) Contract convention: the launcher writes `codex thread <id>` or `claude session <id>` in the `Runs` evidence field. This is simple and visible to people. It works for Codex, because the companion prints the thread ID. For Claude it is unreliable, because the model does not reliably know its own session ID.
  - (b) A Claude Code hook in the codex-collaborator plugin records session ID, subagent ID, turn timestamps and dispatched Codex thread IDs to the local telemetry log. This is automatic and covers Claude. It adds a writer during runs, which needs FS-1 and FS-7 protection and possibly locking.
  - (c) Both: (a) for Codex thread IDs in `Runs`, and (b) for Claude session and subagent IDs.
  - Recommendation: (c). Each identifier comes from the place that reliably knows it, and `Runs` stays readable. Investigation should confirm that hooks receive the session and subagent IDs (Q-3).
- **DEC-2 Claude attribution granularity** (approved 2026-12-17, developer in chat: "Approve all three": option (a), per session).
  - (a) Per session: a session covering several runs gets one usage event with scope `shared`, linked to all of them, and per-task totals report it separately.
  - (b) Per turn: hook-recorded turn boundaries split a session's usage across its runs.
  - Recommendation: (a) first. It is exact and needs no boundary inference. The workflow already favors a fresh session per phase. Revisit (b) if Phase 4 reports show shared sessions dominate.

## Follow

- The Phase 1 tool's structure and tests: `telemetry/telemetry.mjs`, `tests/telemetry/telemetry.test.mjs` (`parseTask`, `appendEvents`, `safeEvidence`, per-repository default log).
- The existing hook: `plugins/codex-collaborator/hooks/band/register.tsx` and `plugins/codex-collaborator/hooks/claude-band.json`.
- The contract sync: `tests/packaging/check-plugins.mjs --sync-contract`.

## Open questions

- **Q-1 Phase 1 dependency** (answered 2026-12-17, "Approve all three"). Phase 2 branches from `telemetry-phase-1`, where Phase 1 is at Candidate `fcff281` with its second recheck pending. If Phase 1 changes after the Phase 2 Base, rebase or merge it before Phase 2 review.
- **Q-2 Subagent usage.** Does a Claude main session's usage include its subagents' usage, or are they separate? This decides AC-4's scope values. Verify on fixtures during investigation; record `unknown` if it can't be established.
- **Q-3 Hook input.** Do the installed Claude Code hooks receive the session ID and subagent ID? Verify during investigation. Blocks DEC-1 option (b).
- **Q-4 Log retention.** How long do Claude Code and Codex keep session logs? Usage must be imported before they are deleted. Feeds AC-1.
- **Q-5 Verify entry point.** No verify command is named (Phase 1 Q-1). The planned checks are `node --test "tests/telemetry/*.test.mjs"` and `node tests/packaging/check-plugins.mjs`.
- **Q-6 Uncommitted test deletions.** The working tree still has five deleted test files, including `tests/packaging/check-plugins.test.mjs`. This task changes the contract and the packaging check covers the contract, so whether those deletions are intentional now matters for the planned paths.
- Assumption (reversible): Codex reasoning tokens are within output tokens, because the log sets `last_usage_includes_reasoning: true`. Verify for AC-1.
- Sources inspected: the telemetry design, the Phase 1 task, `workflow-contract.md` (Runs, Lane and approval, Codex dispatch), field names and counts in one Codex session log and one Claude Code session log on this machine.

## AI Investigation

Familiar code: no. The mod hook API and the Codex session format are new to this repository's telemetry work. A plan audit by Codex is required.
Review flagged: no.
Decisions needing approval: none. DEC-3 and DEC-4 were approved on 2026-12-17.
Assumptions: listed under Plan.

### Findings

- **Claude usage is available from a supported interface (answers Q-2 and Q-3).** This is the hooks-module API of Claude Code 2.1.347, read from the engine's own type file (`plugin-authoring/types/claude-code.d.ts`) on 2026-12-17. Not yet observed at runtime.
  - `turn.step` input carries `model`, `effort` and `agentId`. `agentId` is absent on the main loop and set for a subagent or teammate.
  - The `turn.step` result carries `usage: TurnUsage | null` for exactly one API request: `input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens` and the answering `model`.
  - `$.session.id()` returns the session ID, which is the transcript file's name.
  - So per-request usage is exclusive to one loop by construction (Q-2), and the module receives the session ID and agent ID (Q-3).
  - The transcript instead repeats usage per content block (204 records, 84 messages in this session), and its format is undocumented.
- **No mod event sees a background Codex job's output.** `tool.call` with `await next(e)` sees a Bash result, but a `run_in_background` call returns only its task ID. The thread ID reaches the launcher through the job's output (`Thread ready (<id>)`). So DEC-1 (c)'s split holds: Codex thread IDs are written by the launcher into `Runs`; Claude IDs come from the module.
- **The model can be told its session ID.** The existing band module already adds context on every `prompt.submit`, which is how this session sees the band line. A telemetry module can add `claude session <id>` the same way, so the launcher can write it into `Runs` without guessing.
- **Codex usage needs a file adapter.** There is no supported local API. The rollout file named by the thread ID (`~/.codex/sessions/**/rollout-*-<thread-id>.jsonl`, or `$CODEX_HOME/sessions`) holds:
  - `session_meta` (thread `id`, `cwd`, `originator`);
  - `turn_context` (`model`, `effort`);
  - `token_count` events, whose `info.total_token_usage` is cumulative, with `last_usage_includes_reasoning: true`.
  - The last `total_token_usage` is the thread total.
- **Where runs are recorded.** Every phase skill (`plugins/task/skills/{investigation,implementation,review,review-fixes}/SKILL.md`) and the collaborator skill link to [Runs](../plugins/task/references/workflow-contract.md#runs) rather than restating it. So the format change goes in the canonical contract and the generated excerpt only.
- **Uncommitted developer changes on planned paths (write preflight).**
  - These are dirty: `plugins/codex-collaborator/hooks/band/register.tsx`, `.claude-plugin/marketplace.json`, `plugins/codex-collaborator/skills/codex-collaborator/references/codex-integration.md` and `plugins/task/skills/review/SKILL.md`.
  - `register.test.ts` is deleted.
  - The plan avoids all of them except a possible version bump in `marketplace.json` (Q-7).
  - These are clean: `plugins/task/references/workflow-contract.md`, its excerpt, `plugins/codex-collaborator/hooks/claude-band.json`, `plugins/codex-collaborator/.claude-plugin/plugin.json` and `tests/fixtures/plugin-workflows/collaborator-evals.md`.
- **Log retention (Q-4).** `~/.claude/settings.json` sets no `cleanupPeriodDays`, so the Claude Code default applies (not verified here). No retention setting was found in `~/.codex/config.toml`. Both stay unknown in the provider note until verified.
- Verify (Q-5): `node --test "tests/telemetry/*.test.mjs"` and `node tests/packaging/check-plugins.mjs` exist and pass on the Phase 1 Candidate. Mod tests run with `claude plugin test <plugin folder>`, per the engine's authoring guide. Its prerequisite is a local `claude` CLI: `claude` is not on the Bash PATH in this environment, so the investigation could not confirm it.

### Understanding

| AC | Current behavior | Gap |
|---|---|---|
| AC-1 | Facts sit only in this task file. | Provider note in `telemetry/`. |
| AC-2 | Phase 1 stores `codex thread <id>` evidence verbatim; no usage. | Codex adapter and `usage` import. |
| AC-3 | No Claude usage captured. | Per-request records from a module (DEC-3), then import. |
| AC-4 | No parent or child links; `usage_source: none`. | `parent_run_id` and scope on usage events. |
| AC-5 | Phase 1 stores nulls with no reason. | Reasons for missing, expired, unreadable and unlinked. |
| AC-6 | Phase 1 dedupes by `event_id`. | Snapshot ID per run and log state; latest wins. |
| AC-7 | Phase 1 allow-lists its fields. | Same allow-list rule for usage and sidecar records. |
| AC-8 | `Runs` evidence is free text. | Contract convention plus a module that injects the session ID. |
| AC-9 | Band module hooks already fail open on errors (`.catch(($, e, next) => next(e))`), except its deliberate deny on companion calls. | Telemetry module that only observes and never denies. |

### Plan (revision 2, folds plan audit A-1 to A-10)

- **Accounting model (A-1).**
  - Usage is stored per *accounting key*, not per run. A key is `claude session <id>` or `codex thread <id>`.
  - A `usage_recorded` event holds one key's exclusive totals. For Claude, it also holds a breakdown per agent (`main` or the subagent's `agentId`). Each request appears in exactly one key and one agent row.
  - A `usage_link` event ties a run's `event_id` to a key. Several runs may link to one key, for example DEC-2's shared session or a resumed Codex thread, and each link carries `shared: true` when more than one run names that key.
  - A total sums distinct keys, never links, so a key can't be counted twice. Every key's scope is `exclusive`. AC-4's `inclusive` is not produced in this phase, and `unknown` is used when a key's records are incomplete (an orphaned temp file or a missing agent row).
  - The `usage_recorded` event ID hashes the key and its totals. Re-importing an unchanged source adds nothing; a grown source adds one superseding event, and the latest per key wins (AC-6).
- **Identifiers and linkage (A-2, A-8).**
  - Syntax, in the Runs evidence field (field 4): `codex thread <id>`, `claude session <id>` or `claude session <id> agent <id>`. Several identifiers are separated by `; `, followed optionally by `; <link or job ID>`. A Codex job's run line carries its own `codex thread <id>` and the launching `claude session <id>`. That gives the informational parent link without any time or cwd matching.
  - The launcher writes identifiers when it first records a line and never adds them to a line already imported, because Phase 1's run ID hashes the whole entry text (`telemetry/telemetry.mjs:76`). The contract text says so, and a test pins that enriching an old line yields a new run event with no usage link to the old one.
  - The parser extracts identifiers *before* `safeEvidence` runs on the remainder. Today `safeEvidence` keeps only a URL and would drop them (`telemetry/telemetry.mjs:24`).
  - Where IDs come from:
    - Claude session ID: context added by the telemetry module on `prompt.submit`.
    - Subagent ID: the `agentId` in the Agent tool's record, per the engine types; probed in step 1.
    - Codex thread ID: the job output's `Thread ready (<id>)`.
  - A run line without identifiers gets `usage_link` reason `no_identifier`. An identifier naming several candidate sources gets `ambiguous` with no usage. In both cases, the link gap is reported.
- **Writer (A-3, A-4, A-7).**
  - The telemetry module observes `turn.step` as `const result = await next(e)`, then records inside its own `try`, then `return result`. `next` runs exactly once, and a telemetry error can't change the result.
  - Each request becomes one file, `<dir>/<session-id>/<agent>-<turnId>-<index>.json`. It is written to `<name>.tmp` with `$.fs.write`, then moved with `$.fs.rename`, which is one step and replaces the file.
  - So concurrent main and subagent loops never share a file. A repeated request record rewrites the same name with the same content. An interrupted write leaves only a `.tmp`, which the importer ignores and reports.
  - New files are owner-only (`$.fs` semantics). There is no `$.fs.append`, and the plan uses none.
  - The record holds exactly `{ session, agent, turnId, index, model, effort, input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens, ephemeral_5m_input_tokens, ephemeral_1h_input_tokens, answered_model }`, projected field by field from `e` and `result.usage`. Nothing nested is copied whole.
  - The module registers only `turn.step` and `prompt.submit`. It never hooks `tool.call` and never returns `deny`, so it cannot alter a dispatch, review, verification or approval.
- **Codex adapter (A-5, A-6).** `codexUsage(threadId)` searches `$CODEX_HOME/sessions` (default `~/.codex/sessions`) for `rollout-*-<threadId>.jsonl`.
  - Zero files gives `not_found`, and more than one gives `ambiguous`.
  - A file whose `session_meta.id` differs from the requested ID gives `id_mismatch`.
  - An unreadable file gives `unreadable`.
  - `expired` is reported only with evidence: a run line older than the provider note's documented retention. Otherwise it is `not_found`.
  - It records the last `info.total_token_usage`, with each counter `null` when absent, and the distinct `(model, effort)` pairs from `turn_context` in order, so a change within a thread is visible.
  - Unknown event types are counted in the import summary.
- **Provider semantics (A-6).** The provider note states, and the fixtures assert:
  - Claude: `input_tokens` excludes cached input. `cache_read_input_tokens` and `cache_creation_input_tokens` are separate, and the ephemeral fields are parts of `cache_creation_input_tokens`. The source is the engine's type comments.
  - Codex: whether `cached_input_tokens` lies within `input_tokens`, and `reasoning_output_tokens` within `output_tokens`, stays `unknown` until verified. The importer stores the raw counters and never sums overlapping ones.
- **Privacy and retention (A-7).**
  - Explicit field projection on both outputs. Diagnostics name only paths, IDs and reasons, never record content.
  - The sidecar folder is `~/.claude/telemetry/sessions/`, owner-only.
  - Collection default and retention are DEC-5, which blocks enabling the writer.
- **Clean verification (A-9).**
  - All work happens in a separate worktree on branch `telemetry-phase-2`, cut from `telemetry-phase-1`, at a path outside this checkout. Your uncommitted manifests, band hook and deleted tests are then not inputs to any check.
  - Each step's Base and Candidate are recorded with `git status --short -uall`, and with the index and worktree diffs kept separate, per Write preflight.
  - If the release rule needs a version bump, the `codex-collaborator` version changes in `plugin.json` and `.claude-plugin/marketplace.json` together in the worktree, to satisfy `tests/packaging/check-plugins.mjs:60`. Q-7 covers the later merge with your uncommitted `marketplace.json` edit.
- **AC → check:**

  | AC | Check |
  |---|---|
  | AC-1 | Developer read of `telemetry/providers.md`, plus fixtures asserting each stated semantic. |
  | AC-2 | Codex fixtures assert every counter, the `(model, effort)` list and the no-sum rule. |
  | AC-3 | Sidecar fixtures, including a session with none. |
  | AC-4 | Nested fixture: main, subagent and Codex thread; distinct-key sum equals the per-request sum; incomplete gives `unknown`. |
  | AC-5 | Fixtures for `no_identifier`, `not_found`, `id_mismatch`, `ambiguous`, `unreadable`, a missing counter, an unknown event type and an orphaned `.tmp`. |
  | AC-6 | Re-import unchanged, grown and shared-key cases. |
  | AC-7 | Secret-like values in nested and unexpected fields, absent from sidecar, log and diagnostics. |
  | AC-8 | Parser tests for every identifier form, old lines and enriched-line identity; launcher eval on a real multi-phase session. |
  | AC-9 | Module tests and the gate-baseline test (FS-1, FS-7). |

- **First probe (step 1):** a throwaway dev mod in this session's `dev-mods` folder, outside the repository. Three expected results:
  - `turn.step` gives no `agentId` on main-loop steps and a stable one on subagent steps, equal to the Agent tool record's `agentId` that the launcher sees.
  - Main-loop `usage` sums equal the transcript's unique-`message.id` sums for the same turns.
  - A `$.fs.write` plus `$.fs.rename` pair to `~/.claude/telemetry/probe/` succeeds and leaves no `.tmp`. A write forced to fail (a directory at the target name) leaves `turn.step`'s result unchanged.
  - Any mismatch stops the task for a plan revision.

### Steps (revision 2)

0. **Prerequisites** (A-9). Create the worktree and branch, confirm `claude plugin validate` and `claude plugin test` run there, and record the outcome in Approval record:
   - the release-version rule;
   - DEC-5;
   - negative-test authorship.

   No source edit. Done when every item is recorded or the task is `Blocked` with its missing prerequisite.
1. **Runtime probe** (A-2, A-3; Q-2, Q-3). As above, outside the repository. Done when all three expected results are observed and recorded.
2. **Negative tests by Codex** (Controlled gate, A-9). A Codex write job in the worktree writes the FS-1 to FS-7 tests from the table below, against stub modules, and they fail red. Alternatively the developer approves them as written. Recorded as `Negative test: <test> · written by Codex` or `approved by developer`. Depends on steps 0 and 1.
3. **Provider note** (AC-1, A-6). Depends on step 1.
4. **Parser identifiers** (AC-8 parser part, A-8). Extract identifiers before `safeEvidence`; `usage_link` events; old and enriched-line tests. Phase 1 tests unchanged and green.
5. **Codex adapter** (AC-2, AC-5, AC-6, AC-7 for Codex). Depends on step 4.
6. **Telemetry module** (AC-8 Claude part, AC-9; A-3, A-4, A-7). Writer as above, enabled per DEC-5, and listed in `claude-band.json`. Depends on steps 0, 1 and DEC-5.
7. **Claude adapter and accounting** (AC-3, AC-4; A-1). Distinct-key totals, agent rows, shared links, `unknown` on incomplete keys. Depends on steps 4 to 6.
8. **Contract, evals and launcher check** (AC-8; A-2). Runs section with the identifier syntax and the write-once rule; `--sync-contract`; eval cases. Then one real multi-phase session (an investigation, a Claude subagent and a background Codex job) whose `Runs:` lines and imported links are inspected. Depends on steps 4 to 7.
9. **Rollback check** (A-10). In a scratch clone of the Candidate:
   - **Integration rollback:** revert the step 6 and step 8 commits. Expect:
     - `claude-band.json` lists only the band module;
     - `claude plugin validate plugins/codex-collaborator` reports only the band's hooks;
     - the generated contract matches the canonical one and `node tests/packaging/check-plugins.mjs` passes;
     - Phase 1 tests pass;
     - a task with every new Codex and Claude identifier form still imports through the Phase 1 path as runs.
   - **Full rollback:** also revert steps 4, 5 and 7. Delete the log, re-import the retained task files, and compare run events with a Phase 1 import of the same files.

### Failure scenarios → negative checks (revision 2)

| FS | Negative check | Step |
|---|---|---|
| FS-1 | `$.fs.write` rejects, `$.fs.rename` rejects, and `$.session.id()` rejects, each after one record has already landed. In each case `turn.step` returns the engine's result unchanged, `next` was called exactly once, no `deny` is returned, and the gap is reported on the next import. | 6 |
| FS-2 | A rollout with 3 cumulative snapshots gives the last total, never the sum. A request written twice gives one file. Main and subagent writes in the same turn give separate files, and none is lost. | 5, 6 |
| FS-3 | Nested fixture: the distinct-key sum equals the per-request sum. Two runs linked to one key count it once. | 7 |
| FS-4 | Fixtures for `id_mismatch` (a file whose meta ID differs), `ambiguous` (two files with one ID), `not_found` and `no_identifier` all give `null` usage with that reason, and no other run's usage. A cwd-only or time-only match is never attempted. | 5, 7 |
| FS-5 | Secret-like strings in message text, nested `usage` extras, unknown fields and malformed IDs are absent from sidecars, the log and every diagnostic line. | 5, 6 |
| FS-6 | Phase 1 tests unchanged and green. Old-form lines import with identical event IDs. An enriched line is a new run with no link to the old one. | 4 |
| FS-7 | Gate baseline: with the module loaded and every telemetry write failing, the module's hook list has no `tool.call`. A companion dispatch that the band denies is still denied with the same text, and one it allows is still allowed. The review, verification and approval records of a fixture task are byte-identical before and after an import that fails. | 6, 9 |

### Files and tests (revision 2)

- New:
  - `telemetry/providers.md`
  - `plugins/codex-collaborator/hooks/telemetry/register.ts` and its `register.test.ts`
  - synthetic fixtures under `tests/telemetry/fixtures/`
- Changed:
  - `telemetry/telemetry.mjs`, `telemetry/README.md`, `tests/telemetry/telemetry.test.mjs`
  - `plugins/codex-collaborator/hooks/claude-band.json`
  - `plugins/task/references/workflow-contract.md` and its generated excerpt
  - `tests/fixtures/plugin-workflows/collaborator-evals.md`
  - if the version rule requires it, `plugins/codex-collaborator/.claude-plugin/plugin.json` with `.claude-plugin/marketplace.json`
- Automated, all in the clean worktree:
  - `node --test "tests/telemetry/*.test.mjs"`
  - `node tests/packaging/check-plugins.mjs`
  - `claude plugin validate plugins/codex-collaborator`
  - `claude plugin test plugins/codex-collaborator`
- Manual: the step 1 probe (developer turns on session mods), the step 8 launcher check and the developer's read of the provider note.

### Risks / Decisions

- **DEC-3 Claude usage source** (approved 2026-12-17, developer in chat: "Approve both": option (b), with the AC-3 rewording applied).
- **DEC-4 Sidecar location** (approved 2026-12-17, developer in chat: "Approve both": option (a), a per-user folder outside any repository). Refined by A-3 to one file per request under `~/.claude/telemetry/sessions/<session-id>/`.
- **DEC-5 Collection default and retention** (approved 2026-12-17, developer in chat: "Approve DEC-5 opt-in": option (a); recorded after plan audit 2, which ran on `6e0602e` with DEC-5 still pending).
  - (a) Opt-in: the module writes only while `~/.claude/telemetry/sessions/` exists, so the developer creates it once. Retention is manual, with `telemetry prune --older-than <days>` added to step 7.
  - (b) On by default when the plugin is installed, with a fixed retention.
  - Recommendation: (a). Nothing is collected without a deliberate act, which fits the design's "local by default, unobtrusive".
- **Q-7 Plugin version bump and the dirty `marketplace.json`.** The bump, if required, lands in the worktree. Your uncommitted `marketplace.json` edit must be committed or reconciled before merging the branch. Owner: developer.
- **Risk:** the step 1 probe may disprove an API claim. That stops the task for a plan revision before step 2.

### Approval record

- Plan audit 1 (Controlled): **ISSUES**, 2026-12-17, by Codex gpt-6.2-sol (config default) in a fresh read-only context, on plan revision `29af975`. Saved at [reviews/telemetry-phase-2-plan-audit.md](../reviews/telemetry-phase-2-plan-audit.md).
  - Every item is folded into revision 2:
    - A-1: Accounting model.
    - A-2: Identifiers and linkage; steps 1 and 8.
    - A-3: Writer; step 1; FS-1 and FS-2.
    - A-4: Writer; FS-1 and FS-7.
    - A-5: Codex adapter; FS-4.
    - A-6: Provider semantics; Codex adapter.
    - A-7: Writer; Privacy and retention; DEC-5; FS-5.
    - A-8: Identifiers and linkage; FS-6.
    - A-9: Clean verification; steps 0 and 2.
    - A-10: step 9.
  - No item is waived.
- Plan audit 2: **ISSUES**, 2026-12-17, by Codex gpt-6.2-sol (config default) in a fresh read-only context, on `6e0602e`. Saved at [reviews/telemetry-phase-2-plan-audit-2.md](../reviews/telemetry-phase-2-plan-audit-2.md).
  - Resolved: A-6, A-8, A-9.
  - Not resolved: A-1, A-2, A-3 (Blockers); A-4, A-5, A-7, A-10 (Majors).
  - New: A-11, A-12 (Majors).
  - Each open item needs a fold or a developer waiver.
- Negative tests: pending (step 2, written by Codex).
- Developer approval of the audited task-file commit: pending. No source edit before it. Before step 2, compare the current steps with the approved commit, excluding statuses and the Files and Tests fields.

## Step results

_Pending._

Runs:
- investigation · claude claude-opus-5-5/unknown · completed
- plan audit · codex gpt-6.2-sol/medium · completed · codex thread 01a2845d-90eb-79f1-ad35-469158757770
- plan revision 2 · claude claude-opus-5-5/unknown · completed
- plan audit 2 · codex gpt-6.2-sol/medium · completed · codex thread 01a28462-10ec-77e2-b747-11528e633bc5

## Remaining work

_Pending._
