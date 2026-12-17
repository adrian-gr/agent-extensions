# Telemetry Phase 2: usage capture and launcher integration

## Handoff

Lane: Controlled   Base: none   Candidate: none   Worktree: C:\Users\adria\projects\agent-extensions
Done: none
Next: fold or waive audit items A-1 to A-10 ([audit](../reviews/telemetry-phase-2-plan-audit.md)) by revising the plan with `/task:investigation`, then a Codex re-audit of the revised commit
Open: A-1 to A-10 (3 Blockers, 7 Majors); Q-7 (marketplace.json is dirty); Controlled gates: negative-test authorship, developer approval of the audited commit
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

### Plan

- **Change:**
  - `telemetry/telemetry.mjs` gains `usage <task.md>...`. It reads run events with `codex thread <id>` or `claude session <id>[ agent <id>]` evidence and appends `usage_recorded` events.
  - `telemetry/providers.md` is new.
  - A new module, `plugins/codex-collaborator/hooks/telemetry/register.ts`, is listed second in `claude-band.json`. It:
    - observes `turn.step` and appends `{ session, agentId, turnId, index, model, effort, usage }` to a per-session sidecar (DEC-4);
    - adds `claude session <id>` to prompt context;
    - never denies or rewrites.
  - The contract [Runs](../plugins/task/references/workflow-contract.md#runs) gains the identifier convention, and the excerpt is regenerated.
  - `collaborator-evals.md` gains run-recording cases.
- **Reuse:** the Phase 1 parser, `appendEvents`, `readLog` and per-repository log; the band module's `prompt.submit` context pattern and `.catch` fail-open pattern; `check-plugins.mjs --sync-contract`.
- **AC → check:**

  | AC | Check |
  |---|---|
  | AC-1 | Developer read, plus fixtures matching the note. |
  | AC-2, AC-5, AC-6, AC-7 | `tests/telemetry/*.test.mjs` with synthetic rollout files. |
  | AC-3, AC-4 | `tests/telemetry` with synthetic sidecars, plus the module test (`claude plugin test plugins/codex-collaborator`) for record shape. |
  | AC-8 | Parser tests for old and new `Runs` lines, plus collaborator eval cases. |
  | AC-9 | Module tests that force fs and session errors, plus importer tests for missing or unreadable logs. |
  | Rollback | Revert the integration commits in a scratch clone, then Phase 1 tests pass and new-form lines import with identifiers ignored. |

- **First probe:** a throwaway dev mod in this session's `dev-mods` folder, outside the repository. It logs `turn.step` `agentId`, `turnId` and `usage` for one main-loop prompt and one subagent. Expected: every main-loop step has no `agentId`, and every subagent step has one. The summed main-loop `usage` equals the transcript's sum over unique `message.id`s for the same turns. This needs the developer to turn on mods for the session (the engine asks once).
- **Assumptions:**
  - Codex `reasoning_output_tokens` are within `output_tokens` (`last_usage_includes_reasoning: true`), and `cached_input_tokens` are within `input_tokens`. Both are verified or marked unknown in AC-1.
  - A run event's usage is linked through its evidence identifiers only, never by time or working-directory matching (FS-4).
  - Each Claude session writes its own sidecar, so no two sessions share a file.

### Steps

1. **Runtime probe** (Q-2, Q-3, DEC-3 evidence). Dev mod outside the repository as above. Done when the expected result is observed and recorded, or disproved, in which case stop and revise DEC-3. No repository change.
2. **Provider note** (AC-1). Write `telemetry/providers.md` from step 1 and the Codex rollout inspection, marking unverified statements unknown. Depends on step 1.
3. **Codex adapter** (AC-2, AC-5, AC-6, AC-7 for Codex). In `telemetry/telemetry.mjs`, add the `usage` command and `codexUsage(threadId)`. Tests on synthetic rollouts: several cumulative snapshots, missing file, unreadable line, unknown event types, a secret-like string in message content. Independent of steps 4 and 5.
4. **Telemetry module** (AC-8 Claude part, AC-9 module part). Add `hooks/telemetry/register.ts` and list it in `claude-band.json`. Tests force `$.fs` failure and `$.session.id()` failure and expect the turn to complete with no deny. Depends on DEC-4.
5. **Claude adapter and nesting** (AC-3, AC-4, AC-5 to AC-7 for Claude). Read sidecars by session ID, sum per `agentId` as exclusive, and link children to the parent run. Codex threads named in a run that a Claude session launched get that session's run as parent. Depends on steps 4 and 3.
6. **Contract and evals** (AC-8). Change the Runs section, run `--sync-contract`, parse identifiers from evidence (old lines unchanged), add eval cases. Depends on steps 3 to 5 for the final identifier forms.
7. **Negative tests and rollback check** (FS-1 to FS-7, AC-9). Codex writes or reviews these per the Controlled gate before step 3 starts; they land with the steps they cover. Rollback check runs last, in a scratch clone.

### Failure scenarios → negative checks

| FS | Negative check | Step |
|---|---|---|
| FS-1 | Module test: `$.fs.append` throws; `turn.step` resolves with the engine's result and the module never returns `deny`. | 4 |
| FS-2 | Rollout fixture with 3 cumulative snapshots gives the last total. A sidecar never holds a request twice: `turnId` + `index` is unique. | 3, 5 |
| FS-3 | Nested fixture: main session, subagent and Codex thread; the exclusive sum equals the per-request sum. | 5 |
| FS-4 | Unknown thread or session ID gives `null` usage, `reason: not_found`. The cwd-only match test is rejected. | 3, 5 |
| FS-5 | Fixture message text with secret-like strings is absent from sidecar and log. The sidecar writes only the allow-listed keys. | 3, 4 |
| FS-6 | Phase 1 tests unchanged and passing. Old-form `Runs` lines import identically. | 6 |
| FS-7 | Module tests show no `deny` or rewrite in any path. Importer failures exit non-zero without touching task files or reviews. | 4, 7 |

Rollback check: in a scratch clone, revert the step 4 and step 6 commits. Then `node --test "tests/telemetry/*.test.mjs"` passes, and a task with `codex thread <id>` evidence still imports as Phase 1 runs.

### Files and tests

- New: `telemetry/providers.md`, `plugins/codex-collaborator/hooks/telemetry/register.ts` and its `*.test.ts`, synthetic fixtures under `tests/telemetry/fixtures/`.
- Changed: `telemetry/telemetry.mjs`, `telemetry/README.md`, `tests/telemetry/telemetry.test.mjs`, `plugins/codex-collaborator/hooks/claude-band.json`, `plugins/task/references/workflow-contract.md`, the generated excerpt `plugins/codex-collaborator/skills/codex-collaborator/references/workflow-contract.md`, `tests/fixtures/plugin-workflows/collaborator-evals.md`, and possibly `plugins/codex-collaborator/.claude-plugin/plugin.json` (version, Q-7).
- Automated: `node --test "tests/telemetry/*.test.mjs"`, `node tests/packaging/check-plugins.mjs` (repository root), `claude plugin validate plugins/codex-collaborator` and `claude plugin test plugins/codex-collaborator`. The prerequisite is the `claude` CLI on PATH: not found in this Bash environment, so confirm before step 4.
- Manual: the step 1 probe (developer turns on session mods), and one real task run after step 6 to confirm both identifiers land in `Runs` and import with usage.

### Risks / Decisions

- **DEC-3 Claude usage source** (approved 2026-12-17, developer in chat: "Approve both": option (b), with the AC-3 rewording applied).
  - (a) Transcript parsing, as AC-3 is written: works for past sessions and without the module, but the format is undocumented and repeats usage per content block.
  - (b) The telemetry module's per-request `turn.step` usage: a supported, typed interface, exclusive per loop, no repeat handling. It covers only sessions where the module was loaded.
  - (c) (b) with (a) as a fallback.
  - Recommendation: (b). Sessions without the module get `null` usage with `reason: no_module_record` (AC-5).
  - Proposed AC-3 wording: "For a run whose record names a Claude session ID, import attaches the per-request usage the telemetry module recorded for that session, each request once; a session with no module record gets `null` usage with that reason." The developer owns that edit.
- **DEC-4 Sidecar location** (approved 2026-12-17, developer in chat: "Approve both": option (a), a per-user folder outside any repository).
  - (a) A per-user folder outside any repository, for example `~/.claude/telemetry/<session-id>.jsonl`, read by `usage`.
  - (b) The working repository's `telemetry/.local/`, which must be git-ignored there.
  - Recommendation: (a). The module runs in every repository the plugin is used in, and most won't ignore `telemetry/.local/`. It also keeps Claude data beside Claude's own logs.
- **Q-7 Plugin version bump.** If changing the module needs a version bump, `.claude-plugin/marketplace.json` holds the developer's uncommitted edit, which the preflight cannot mix with this task. Options: the developer commits or stashes it first, or the bump goes to a follow-up.
- Risk: the step 1 probe may show that `turn.step` usage differs from the transcript's unique-message sum, for example because of server tools or compaction. Then DEC-3 is revised before step 4.

### Approval record

- Plan audit (Controlled): **ISSUES**, 2026-12-17, by Codex gpt-6.2-sol (config default) in a fresh read-only context, on plan revision `29af975`. The audit is saved at [reviews/telemetry-phase-2-plan-audit.md](../reviews/telemetry-phase-2-plan-audit.md).
  - Blockers: A-1 (shared-session and resumed-thread accounting key), A-2 (subagent ID and Codex-thread parent linkage), A-3 (`$.fs.append` does not exist; concurrent main and subagent writes).
  - Majors: A-4 to A-10.
  - Each item needs a fold into the plan or a developer waiver before approval. All are pending. Expected result: `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`.
- Negative tests: pending. Codex writes them, or the developer approves them as written, per the table above.
- Developer approval of the audited task-file commit: pending. No source edit before it.

## Step results

_Pending._

Runs:
- investigation · claude claude-opus-5-5/unknown · completed
- plan audit · codex gpt-6.2-sol/medium · completed · codex thread 01a2845d-90eb-79f1-ad35-469158757770

## Remaining work

_Pending._
