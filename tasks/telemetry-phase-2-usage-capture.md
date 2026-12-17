# Telemetry Phase 2: usage capture and launcher integration

## Handoff

Lane: Controlled   Base: 24790c7   Candidate: 86ff993   Worktree: C:\Users\adria\projects\worktrees\telemetry-phase-2\agent-extensions (branch telemetry-phase-2)
Done: closed by the developer without the Controlled recheck, 2026-12-17 ("Close the task without recheck."). State: Candidate at 86ff993; not Ready for human, because the required recheck did not run.
Next: none by decision. If the task is reopened: the Codex recheck, then the open items below.
Open (accepted at closure): no recheck of the review fixes; A-4 ruling; F-10 live launcher session; AC-1 developer read; POSIX FS-5 run; scratch folder cleanup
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
- [ ] AC-4. Nested and shared usage is never double counted. Usage is attributed to accounting keys, never to a parent run. A key is a Claude session, with one row per agent (the main loop and each subagent), or a Codex thread. Each request counts in exactly one key and one agent row, and a total over distinct keys equals the sum of the underlying requests. A run links to the keys it names. When several runs name one key, each link is marked shared and the key still counts once. Which run launched a subagent or a Codex thread is not inferred and not recorded in this phase. Check: automated tests with a main loop, a subagent, a Codex thread and two runs sharing a key, asserting each row, each key and the total. (Narrowed 2026-12-17 by the developer: "Narrow AC-4", after plan audit 2 items A-1 and A-2.)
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
| FS-3 | A subagent's requests are counted in both the main row and its own row, or a key is counted once per linked run. | AC-4 | A nested fixture's total equals the unique-record sum. |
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

### Plan (revision 5: revision 4 with plan audit 4 folded in place)

- **Two commands (A-11).**
  - `import` stays exactly as in Phase 1: run and first-pass events only.
  - Usage capture is a separate opt-in command, `usage <task.md>...`. It first runs the same import as `import` on those files, which adds nothing for runs already in the log because `appendEvents` deduplicates. It then parses the task files' original field 4 and writes `usage_link` and `usage_recorded` events. So `usage` works on a fresh log, and every link points at a run event that exists (A-17).
  - A CLI test runs both commands on the same legacy task. `import`'s output and event counts are unchanged, and `usage` adds one `no_identifier` link per run.
  - A fresh-log CLI test runs `usage` alone, then checks that every link's run event exists, and that a later `import` adds nothing (A-17).
- **Accounting (A-1, AC-4 as narrowed).**
  - A `usage_recorded` event holds one accounting key: `claude session <id>`, with one row per agent, or `codex thread <id>`.
  - A Claude agent row sums only the requests whose `turn.step` carried that agent: `main` for steps without `agentId`. The rows partition the session, and the key total is the sum of its rows.
  - No run owns a key. A `usage_link` ties a run to a key. Whether a key is shared is not stored: it is derived from all current links in the log, across every task imported so far, so a second task naming the key on a later import makes it shared without rewriting earlier links (A-13). Totals sum distinct keys, never links.
  - Snapshots (A-13): each incoming snapshot is compared with the *latest* snapshot for its key, not with all history. It is appended when its content differs from that latest one, even if it equals an older one. Its `event_id` hashes the key, its content and the previous snapshot's `event_id`, so `available → not_found → available` ends with `available` current. Content covers every counter, every row, the `(model, effort)` list, `coverage` and every reason.
  - Request records (A-14): the importer deduplicates Claude request records by validated identity `(session, agent, turnId, index)` and counts duplicates in the summary. A request whose `turn.step` usage was `null` is kept with reason `not_reported`: it adds nothing to the counters, and its row reports `requests_without_usage`. It is never treated as zero tokens. When no request in a row, or in the whole session, reports a counter, that counter is `null` with reason `not_reported`, not 0. An all-`null` row and an all-`null` session fixture assert this (A-14).
  - Tests assert:
    - the main row and the subagent row separately;
    - the key total equals the sum of its rows;
    - two runs linked to one key make the total count it once;
    - a change only in coverage or model gives a new snapshot;
    - two tasks imported separately that name one key make it shared, and it still counts once;
    - `available → not_found → available` leaves `available` current;
    - a mixed fixture (Claude main, Claude subagent, Codex thread, with reported, `null`-usage and duplicate request records) gives exact row, key and distinct-key totals.
- **Identifiers (A-2, A-7, A-8).**
  - Field 4 holds identifiers, then optionally `; <link or job ID>`. The identifiers are `codex thread <uuid>`, `claude session <uuid>` or `claude session <uuid> agent <agent-id>`, separated by `; `.
  - Identifiers are written once, when the line is first recorded.
  - Extraction order (A-8, restored from revision 2): the parser takes identifiers from the *original* field 4 before `safeEvidence` sanitizes the remainder, because `safeEvidence` keeps only a URL (`telemetry/telemetry.mjs:24`). The `usage` command therefore parses the task files itself with that parser, and never reads identifiers back from stored run events, whose evidence is already sanitized. A CLI fixture whose field 4 has identifiers and a URL asserts both the usage links and the sanitized `evidence_ref`.
  - Where IDs come from:
    - Claude session ID: the module's `prompt.submit` context.
    - Subagent ID: the Agent tool record's `agentId`.
    - Codex thread ID: the job's `Thread ready (<id>)` line, which is in the output of background jobs too. This session's Phase 1 and Phase 2 `Runs:` lines already record such IDs from background jobs.
  - No ownership is inferred.
  - Validation happens before any use in a path or an output:
    - session and thread IDs must match `^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$`;
    - agent IDs and `turnId` `^[A-Za-z0-9_-]{1,64}$`; `index` a non-negative integer;
    - only recognized model values are kept (A-7). A Claude `model` must match the family form `^claude-(opus|sonnet|haiku|fable)(-[0-9]+){1,3}(\[1m\])?$`, which has no free-text segment. A Codex `model` must be a slug in `$CODEX_HOME/models_cache.json`. Anything else, including an unreadable cache, gives `null` with reason `unrecognized_value`, and the raw value is not kept;
    - Claude `effort` one of `low`, `medium`, `high`, `xhigh`, `max`, or a non-negative number, as `TurnStepInput` permits (A-6); Codex `effort` one of the companion's levels `none`, `minimal`, `low`, `medium`, `high`, `xhigh`;
    - counters must be non-negative integers.
  - Counters are validated and kept independently of the settings: an invalid model or effort becomes `null` with reason `invalid_value`, and the counters are still recorded.
  - An invalid identifier drops the whole evidence field (`evidence_ref: null`) and gives the link the reason `invalid_identifier`.
  - Diagnostics, including Phase 1's malformed-line warnings, name the path, line and reason only and no longer echo the line body. The Phase 1 tests assert line numbers, not bodies.
- **Writer (A-3, A-4).**
  - `turn.step`: `const result = await next(e)`; then the recording runs inside its own `try`/`catch`; then `return result`. `prompt.submit`: on any error, `return next(e)` with `e` unchanged.
  - Each request becomes one file, `<dir>/<session>/<sha256(agent, turnId, index)>.json`. The name is a hash of the components, so no raw value reaches a path (A-7); the validated components are stored inside the record. It is written to a unique temp name per attempt, `<name>.<random>.tmp`, then moved with `$.fs.rename`. Overlapping writes of one request then publish whole files with identical content and never share a temp file.
  - Owner-only files (`$.fs` semantics). Explicit field projection, with each value validated as above.
  - On failure, one line goes to the debug log (`$.ui.log(…, { to: 'debug' })`) naming the session, the hook and the error code. Nothing else changes.
  - A failure that leaves no file cannot be detected afterwards, so every Claude key carries `coverage: 'unverified'`, and the README says so. Orphaned `.tmp` files are counted and reported.
  - Collection runs only while `~/.claude/telemetry/sessions/` exists (DEC-5, opt-in).
- **Codex adapter (A-5, A-6).**
  - Lookup reasons, as in revision 2: `not_found`, `ambiguous`, `id_mismatch`, `unreadable`.
  - There is no `expired` reason: `Runs:` lines carry no date, so a missing source is always `not_found`, and the provider note gives the retention. The developer approved this ruling on 2026-12-17 (A-5, "Approve and fold"). A fixture of a missing source with unknown retention asserts `not_found`, which is how AC-5's expired case is checked.
  - Each counter is either a valid value or `null` with its own reason in `missing: { <counter>: <reason> }`.
  - It keeps the last cumulative total and the ordered `(model, effort)` pairs. Overlap semantics stay `unknown` until verified.
- **Provider semantics (A-6, restored from revision 2).** The provider note states, and fixtures assert:
  - Claude: `input_tokens` excludes cached input. `cache_read_input_tokens` and `cache_creation_input_tokens` are separate counters, and `ephemeral_5m_input_tokens` and `ephemeral_1h_input_tokens` are parts of `cache_creation_input_tokens` that never sum past it. The source is the engine's type comments.
  - Codex: whether `cached_input_tokens` lies within `input_tokens`, and `reasoning_output_tokens` within `output_tokens`, stays `unknown` until verified. The importer stores the raw counters and never sums overlapping ones.
- **Privacy (A-7).**
  - The derived usage log is created with mode `0o600`.
  - Before writing, the importer checks the actual destination file, if it exists, and its folder (A-7). On POSIX it refuses with a reason when either is readable by group or others. On Windows it runs `icacls` on each and refuses when any entry grants access to anyone other than the current user, SYSTEM or Administrators. An existing Phase 1 log is not protected by the creation mode alone. Fixtures: a model value shaped like a provider ID but carrying a secret-like suffix (dropped with `unrecognized_value`), and an existing destination file with a broader ACL or mode (refused). The Windows case is automated on this machine with `icacls /grant`.
  - Step 0 also records an `icacls` baseline of `~/.claude/telemetry/` and the repository's `telemetry/.local/`. The POSIX mode test is skipped on Windows, and the Windows ACL test is skipped elsewhere.
  - The sidecars are owner-only through `$.fs`.
- **Clean verification (A-9, resolved):** unchanged from revision 2.
  - All work happens in a separate worktree on branch `telemetry-phase-2`, cut from `telemetry-phase-1`.
  - Base and Candidate are recorded with separate index and worktree evidence.
  - Any version bump touches `plugin.json` and `marketplace.json` together.
- **AC → check:**

  | AC | Check |
  |---|---|
  | AC-1 | Developer read, plus fixtures for each stated semantic in Provider semantics. |
  | AC-2 | Every Codex counter, the `(model, effort)` list, last-snapshot only. |
  | AC-3 | Sidecar fixtures, including a session with none, a `null`-usage request and a duplicate request record. |
  | AC-4 | Rows, keys, shared links, total. |
  | AC-5 | One fixture per reason (`no_identifier`, `invalid_identifier`, `invalid_value`, `not_found` including unknown retention, `ambiguous`, `id_mismatch`, `unreadable`, `not_reported`), a missing counter with its reason, an unknown event type, an orphaned `.tmp`. |
  | AC-6 | Unchanged, grown, shared across two separate imports, coverage-only change, and restoration of an earlier state. |
  | AC-7 | Malformed and secret-like values in allowed and nested fields, including `turnId` and settings, absent from sidecars, file names, events and diagnostics; existing-log mode check (POSIX); ACL check (Windows, step 0). |
  | AC-8 | Parser tests; launcher check in step 8. |
  | AC-9 | Module tests and the step 8 failure run. |

- **First probe (step 1),** a throwaway dev mod outside the repository:
  - (a) `turn.step` gives no `agentId` on main steps, and on subagent steps the same `agentId` the launcher sees in the Agent tool record.
  - (b) Main-loop `usage` sums equal the transcript's sums over unique message IDs for those turns. The comparison reads only `message.id` and the usage counters from the transcript, through explicit field projection, and never message content (A-18).
  - (c) Two overlapping `$.fs.write` calls to distinct temp names, each followed by `$.fs.rename` to one final name, leave one whole file and no `.tmp`.
  - (d) With the session folder replaced by a regular file, the temp `write` rejects, and `turn.step` and `prompt.submit` still return the engine's results unchanged.
  - (e) A background companion job's output contains `Thread ready (<id>)`, and the ID matches a rollout file name.
  - (f) The probe module's `prompt.submit` context line, `claude session <id>`, reaches the model alongside the existing band line, and the launcher can quote it. The ID equals `$.session.id()` and names the sidecar folder the probe wrote to (A-18).
  - Any mismatch stops the task for a plan revision.

### Steps (revision 5)

0. **Prerequisites** (A-9, A-12). Create the worktree and branch, confirm `claude plugin validate` and `claude plugin test` run there, and record the version-bump rule and the Windows `icacls` check of `~/.claude/telemetry/` and the repository's `telemetry/.local/`. Synthetic work (steps 1 to 5 and 7) needs only these. Enabling collection (step 6) also needs DEC-5, approved as opt-in. No source edit.
1. **Runtime probe** (a) to (f). Outside the repository. Needs the developer to turn on session mods.
2. **Negative tests by Codex** (A-12, A-19). Claude implements every later step, so the vendors are separate. A Codex write job in the worktree writes the FS-1 to FS-7 tests:
   - FS-1 to FS-5 and FS-7 must fail on Base (red), because the behavior doesn't exist yet.
   - FS-6 compatibility checks must pass on Base (green), because Phase 1 behavior is kept.
   - Alternatively the developer approves them as written. Each test is recorded with its author or approval.
3. **Provider note** (AC-1).
4. **Parser and `usage` entry point** (AC-8 parser part, A-7, A-8, A-11). Identifier extraction and validation, `usage_link` events, warnings without line bodies, and the two-command CLI test. Phase 1 tests stay green.
5. **Codex adapter** (AC-2, AC-5 to AC-7 for Codex). Depends on step 4.
6. **Telemetry module** (AC-8 Claude part, AC-9; A-3, A-4). Opt-in writer, listed in `claude-band.json`. Depends on steps 0 and 1.
7. **Claude adapter, accounting and prune** (AC-3, AC-4, AC-6; A-1, A-13, A-14, A-15). Deduplicated request records, `not_reported` requests, derived sharing, latest-snapshot comparison. Plus `prune --older-than <days>` (DEC-5): it removes request files and orphaned `.tmp` files under `~/.claude/telemetry/sessions/` whose modification time is older than the given days, and nothing else. Tests: older files removed, newer kept; the README states that the latest snapshot per key wins and that superseded snapshots are excluded from totals (A-20); a provider-log fixture and the derived log outside that folder untouched; a link or a path outside the folder refused. Depends on steps 4 to 6.
8. **Contract, evals and launcher check** (AC-8, AC-9; A-2, A-4). Runs section with the identifier syntax, the extraction order and the write-once rule; `--sync-contract`; eval cases. Then two real multi-phase sessions, each with an investigation phase, a Claude subagent and a background Codex review of a pinned fixture subject. Collection is enabled in both (`~/.claude/telemetry/sessions` exists). In the second, an isolated fault is injected: that session's folder is pre-created as a regular file, so every write for that session faults while other sessions are unaffected. Each session also runs the same deterministic checks. Expected:
   - The fault fired: the second session's debug log shows a write failure for each request.
   - Deterministic outcomes are identical in both sessions:
     - a fixture `node --test` run gives the same exit status and counts;
     - the band denies a companion `task` call without `--prompt-file` with the same text, and allows a valid one;
     - `/task:implementation` on a fixture Controlled task without approval is refused at the same gate;
     - the Codex review dispatch completes. Its content varies by model run and is not compared;
     - the launcher records a fixed review result in each session: it saves the same fixture review document (gate outstanding, one Major finding `F-1`) for the fixture task and updates its Packet and Handoff. The recorded `Review:` line, finding IDs and gate state are byte-identical across sessions (A-4);
     - the launcher records the fixture `node --test` result in the fixture task's Verification Results. The recorded entry's result and counts are identical across sessions (A-4).
   - Both sessions' `Runs:` lines carry the expected key identifiers.
   - `usage` imports Claude and Codex usage for the first session. For the second it imports Codex usage, and Claude usage is `null` with reason `not_found` for that session's key.
   - A third, short session shows the ID-unavailable case (A-16). It runs with a copy of the plugin whose `claude-band.json` omits the telemetry module (`--plugin-dir`), so no session ID reaches the launcher. One investigation phase completes, exactly one `Runs:` line lands for it without a Claude identifier, and `usage` reports `no_identifier` for that run.
9. **Rollback check** (A-10), in a scratch clone under a parent folder whose child is named `agent-extensions`, so the project identity matches.
   - **Integration rollback:** revert the step 6 and step 8 commits. Expect:
     - `claude-band.json` lists only the band module;
     - `claude plugin validate` reports only the band's hooks;
     - `check-plugins.mjs` passes;
     - Phase 1 tests pass;
     - one launcher run (a read-only `/task:review` of a fixture task) records a Phase 1-form `Runs:` line;
     - a retained fixture task with Codex, Claude main-loop and Claude subagent identifier lines imports through the Phase 1 path with one run event per line. The expected events come from the pinned Phase 1 importer (`git show fcff281:telemetry/telemetry.mjs`) run on the same fixture, with the same project folder name and task path. They are compared on stable fields, excluding `timestamp` (A-10).
   - **Full rollback:** revert every Phase 2 commit (steps 2 to 8). Phase 1 tests pass. Delete the log and re-import the retained task files. Compare run events with the pinned Phase 1 importer's output for the same files, project name and task paths, on stable fields only, excluding `timestamp`.

### Failure scenarios → negative checks (revision 5)

| FS | Negative check | Base | Step |
|---|---|---|---|
| FS-1 | Each of these, injected after one record has landed: temp `write` rejects, `rename` rejects, `$.session.id()` rejects in `turn.step`, and in `prompt.submit`. Then `next` is called once, the engine result is returned unchanged, no `deny`, the prompt reaches `next` unchanged and a debug line is written. | red | 6 |
| FS-2 | 3 cumulative Codex snapshots give the last total. Overlapping writes of one request, and an interrupted write followed by a retry, give one whole file. Main and subagent writes give separate files. | red | 5, 6 |
| FS-3 | Main row and subagent row partition the session. Two runs sharing a key, also across two separate imports, count it once. Duplicate request records count once, and `null`-usage requests add zero tokens with reason `not_reported`. | red | 7 |
| FS-4 | `id_mismatch`, `ambiguous`, `not_found`, `no_identifier`, `invalid_identifier` and `unrecognized_value` each give `null` usage or value with that reason and no other run's usage. The step 8 ID-unavailable session lands its run with `no_identifier`. | red | 4, 5, 7, 8 |
| FS-5 | Malformed IDs, `turnId`s and settings, secret-like strings in allowed and nested fields, and malformed `Runs` bodies are absent from sidecars, file names, events and diagnostics. An existing destination file or folder with broader access is refused (POSIX mode; Windows ACL). | red | 4 to 7 |
| FS-6 | Phase 1 tests and `import` output unchanged. Old-form lines keep their event IDs. An enriched line is a new run. | green | 4 |
| FS-7 | With every telemetry write failing, the band's `tool.call` decisions on a denied and an allowed companion command are identical to the band alone, the module registers no `tool.call` hook, and the step 8 failure session matches the success session's outcomes. | red (module absent) | 6, 8 |

### Files and tests (revision 5)

- New:
  - `telemetry/providers.md`
  - `plugins/codex-collaborator/hooks/telemetry/register.ts` and `register.test.ts`
  - fixtures under `tests/telemetry/fixtures/`
- Changed:
  - `telemetry/telemetry.mjs`, `telemetry/README.md`, `tests/telemetry/telemetry.test.mjs`
  - `plugins/codex-collaborator/hooks/claude-band.json`
  - `plugins/task/references/workflow-contract.md` and its generated excerpt
  - `tests/fixtures/plugin-workflows/collaborator-evals.md`
  - if the version rule requires it, `plugin.json` with `marketplace.json`
- Automated, in the worktree:
  - `node --test "tests/telemetry/*.test.mjs"`
  - `node tests/packaging/check-plugins.mjs`
  - `claude plugin validate plugins/codex-collaborator`
  - `claude plugin test plugins/codex-collaborator`
- Manual: the step 1 probe, the Windows ACL check (step 0), the step 8 sessions, the step 9 launcher run, and the developer's read of the provider note.

### Risks / Decisions

- **DEC-3** (approved): Claude usage from the module's per-request `turn.step` records. AC-3 reworded.
- **DEC-4** (approved): sidecars under `~/.claude/telemetry/sessions/<session-id>/`, one file per request.
- **DEC-5** (approved 2026-12-17, developer in chat: "Approve DEC-5 opt-in"): collection only while `~/.claude/telemetry/sessions/` exists; manual `prune --older-than <days>` added to step 7. Default-on is not approved, so design §9's default-collection acceptance checks are not triggered.
- **Implementation vendor** (A-19; approved 2026-12-17, developer in chat: "Fold, skip audit 5"): Claude implements steps 3 to 9; Codex writes the step 2 negative tests. If the vendors ever coincide for a test, the developer must approve that test as written before it counts.
- **Skip plan audit 5** (approved 2026-12-17, developer in chat: "Fold, skip audit 5"): audit-4 items are closed by recorded folds, and the gate is the developer's approval of the commit that records them.
- **A-5 ruling** (approved 2026-12-17, developer in chat: "Approve and fold"): a missing source is reported as `not_found` even when it may have expired, because expiry cannot be established. AC-5's expired case is checked by a `not_found` fixture with unknown retention.
- **DEC-6 (approved 2026-12-17, developer in chat: "Approve option (a)"; found in step 0):** what the Windows ACL check accepts, given that this machine's inherited ACLs grant `Shoni\CodexSandboxUsers` read (`~/.claude`, worktree) or modify (main checkout), and two unresolved SIDs modify on the main checkout. Options:
  - (a) Owner-only by setting it: on creating `telemetry/.local/` or `~/.claude/telemetry/sessions/`, the tool breaks inheritance and grants only the current user, SYSTEM and Administrators (`icacls /inheritance:r /grant:r`); an existing destination with broader access is still refused with a reason. Step 1 probes what `$.fs` gives a new file on Windows.
  - (b) Allow-list `CodexSandboxUsers` read-only as a known local group; refuse anything else broader.
  - (c) Accept inherited ACLs on Windows and document the exposure; keep the POSIX mode check only.
  - Recommendation: (a). It matches AC-7 without relying on what the parent folder happens to grant. Codex sandboxes then cannot read the derived log, which no Codex job in this plan needs.
  - Approved: (a). It amends the Privacy bullet of revision 5: on Windows the tool sets owner-only ACLs on the folders it creates (`telemetry/.local/`, `~/.claude/telemetry/sessions/<session>/` where `$.fs` does not already), and still refuses an existing destination with broader access. Step 1 probe adds (g): the ACL of a file and folder created through `$.fs` on Windows. Steps 2 and 4 to 7 follow this rule.
- **DEC-7 (approved 2026-12-17, developer in chat: "Approve option (a)"; found in step 1 (g)):** how the opt-in folder becomes owner-only on Windows, since `$.fs` files inherit their parent's ACL and the module cannot set one. Options:
  - (a) An `enable` command in `telemetry.mjs` is the documented way to opt in: it creates `~/.claude/telemetry/sessions/` and sets an owner-only, inheritable ACL on it (`icacls /inheritance:r /grant:r <user>:(OI)(CI)F SYSTEM:(OI)(CI)F Administrators:(OI)(CI)F`), so every sidecar inherits it. The module needs no ACL call. `usage` checks that folder's ACL before reading and warns when it is broader (for a folder made by hand), and `disable` removes it. Tests: enable on a temp folder gives the owner-only ACL; a broader folder gets the warning.
  - (b) The module sets the ACL itself through `$.process` running `icacls` on the session folder before its first write. This adds a process call to every new session's hook path, and a failure there must still fail open.
  - (c) Accept the inherited ACL for sidecars and keep DEC-6 (a) for the derived log only.
  - Recommendation: (a). Opting in is already a deliberate act (DEC-5), the ACL is set once where it is inherited, and the hook path stays free of process calls.
  - Approved: (a). It amends step 7 (adds `enable` and `disable` with their tests) and the Privacy bullet (sidecar privacy comes from the inherited ACL set by `enable`; the module sets none). Step 2's FS-5 fixtures follow this rule.
- **DEC-8 (approved 2026-12-17, developer in chat: "Approve option (a)"; found in step 6):** how the telemetry hooks ship, given that a plugin loads one hooks module and registers `prompt.submit` once. Options:
  - (a) One entry module, `hooks/register.ts`, registers the band and the telemetry `turn.step` hook. The band's existing `prompt.submit` hook also appends the telemetry session line when collection is on, with the same fail-open rule. Changes: about 10 lines in `band/register.tsx`, the entry file, `claude-band.json` naming it. The FS-7 Node test (which pins the manifest listing and a `prompt.submit` call in the telemetry file) must be adapted; Codex adapts it in a follow-up write job so test authorship stays separate.
  - (b) A separate plugin, `plugins/telemetry-capture`, with its own module and both hooks; the band is untouched. Adds a catalog entry to `marketplace.json` (Q-7: the developer's uncommitted edit), a second install, and moves the module tests; FS-7 paths change.
  - (c) Drop the `prompt.submit` line: the module records only `turn.step`, and the launcher gets its session ID another way. No other way is known, so Claude Runs lines could not carry `claude session <id>` and DEC-1 (c) would not hold.
  - Recommendation: (a). It is the smallest change, keeps one plugin and needs no catalog edit; the band's decisions stay tested by FS-7.
  - Approved: (a). Amends step 6 and the Files list (adds `hooks/register.ts`, changes `band/register.tsx`), and step 9's integration rollback (`claude-band.json` names the band module again). The adapted FS-7 test is written by Codex.
- **Q-7:** any version bump lands in the worktree. The developer reconciles their uncommitted `marketplace.json` edit before merge.
- **Risk:** the step 1 probe may disprove an API claim, which stops the task for a plan revision. The step 8 sessions cost real Claude and Codex usage, about two short multi-phase runs.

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
  - Folded into revision 3:
    - A-1: Accounting; AC-4 narrowed by the developer.
    - A-2: Identifiers; AC-4 narrowed; probe (a) and (e); step 8.
    - A-3: Writer; probe (c) and (d); FS-2.
    - A-4: Writer; FS-1, FS-7; step 8 failure session.
    - A-5: Codex adapter.
    - A-7: Identifiers; Privacy; FS-5.
    - A-10: step 9.
    - A-11: Two commands.
    - A-12: steps 0 and 2; Base column.
  - No item is waived.
- Plan audit 3: **ISSUES**, 2026-12-17, by Codex gpt-6.2-sol (config default) in a fresh read-only context, on `060ef71`. Saved at [reviews/telemetry-phase-2-plan-audit-3.md](../reviews/telemetry-phase-2-plan-audit-3.md).
  - Resolved: A-1, A-2, A-3 (all Blockers), A-11, A-12.
  - Not resolved: A-4, A-5, A-7, A-10.
  - Regressed in revision 3: A-6, A-8.
  - New: A-13, A-14, A-15.
  - All open items are Major. Each needs a fold or a developer waiver.
  - Folded in place into revision 4:
    - A-4: step 8 (fault injection with collection on, deterministic outcomes, Codex still imports).
    - A-5: developer ruling; Codex adapter; AC-5 row.
    - A-6: Provider semantics restored; effort validation.
    - A-7: hashed file names; settings validation; existing-log mode check; `icacls` in step 0.
    - A-8: extraction order restored; `usage` re-parses task files.
    - A-10: step 9 retained-lines import.
    - A-13: derived sharing; latest-snapshot comparison.
    - A-14: request deduplication; `not_reported`.
    - A-15: prune in step 7.
  - No item is waived.
- Fold checklist across all audits (each must still hold in revision 5):

  | Item | Where in revision 5 |
  |---|---|
  | A-1 | Accounting (agent rows partition; no run owns a key) |
  | A-2 | AC-4 narrowed; Identifiers (sources); probe (a), (e) |
  | A-3 | Writer (unique temp per attempt, rename); probe (c), (d) |
  | A-4 | Writer (fail-open, debug log, `unverified` coverage); step 8 (fault session, fixed review and verification records); FS-1, FS-7 |
  | A-5 | Codex adapter ruling; AC-5 row |
  | A-6 | Provider semantics; effort rules |
  | A-7 | Identifier and settings validation (recognized models only); hashed names; Privacy (destination file and folder) |
  | A-8 | Extraction order; write-once rule; FS-6 |
  | A-9 | Clean verification (worktree, separate evidence, version pair) |
  | A-10 | Step 9 (launcher run, retained lines against the pinned Phase 1 importer, full rollback) |
  | A-11 | Two commands |
  | A-12 | Steps 0 and 2; Base column |
  | A-13 | Accounting (derived sharing, latest-snapshot comparison) |
  | A-14 | Accounting (request records, all-`null` rows and sessions) |
  | A-15 | Step 7 prune |
  | A-16 | Step 8 ID-unavailable session; FS-4 |
  | A-17 | Two commands (`usage` imports first; fresh-log test) |
  | A-18 | Probe (b) projection, probe (f) |
  | A-19 | Risks / Decisions (implementation vendor); step 2 |
  | A-20 | Step 7 README check |
- Plan audit 5: skipped by the developer's decision. The audit-4 folds are recorded above.
- Plan audit 4: **ISSUES**, 2026-12-17, by Codex gpt-6.2-sol (config default) in a fresh read-only context, on `fe7482b`. Saved at [reviews/telemetry-phase-2-plan-audit-4.md](../reviews/telemetry-phase-2-plan-audit-4.md).
  - Resolved: A-1, A-2, A-3, A-5, A-6, A-8, A-9, A-11, A-12, A-13, A-15.
  - Not resolved: A-4, A-7, A-10, A-14.
  - New: A-16 to A-19 (Major) and A-20 (Minor).
  - No Blockers. Each open item needs a fold or a developer waiver.
  - Folded in place into revision 5, and no item waived:
    - A-4: step 8 fixed review and verification records.
    - A-7: recognized models only; destination file and folder checks; fixtures.
    - A-10: pinned Phase 1 importer as reference.
    - A-14: all-`null` rows and sessions.
    - A-16: step 8 ID-unavailable session.
    - A-17: `usage` imports first; fresh-log test.
    - A-18: probe (f); projected transcript comparison.
    - A-19: Claude bound as implementer.
    - A-20: README check in step 7.
- Closure (developer in chat, 2026-12-17: "Close the task without recheck."): the developer closed the task without the Controlled recheck of the review fixes, accepting that the fixes in `86ff993` and the open items in Remaining work are not independently verified. Acceptance criteria stay unchecked where their evidence is incomplete.
- Negative tests: written by Codex (`b71cf6d`, adapted `57717a1`; review-fix regression tests `8150d7f`). None written by Claude.
- Amendments after approval: DEC-6 (a), DEC-7 (a) and DEC-8 (a), all approved by the developer 2026-12-17.
- Developer approval of the audited task-file commit: **approved** 2026-12-17, developer in chat: "Approve 0b3f0f5". Approved commit: `0b3f0f5` (plan revision 5). Before step 2, compare the current steps with the approved commit, excluding statuses and the Files and Tests fields.

## Step results

### Step 0 — Prerequisites: done, with a pending decision (DEC-6)

Base: `24790c7` · Candidate: none (no code change). Authorization: developer in chat, 2026-12-17: "Run step 0".

- Worktree: `git worktree add -b telemetry-phase-2 C:/Users/adria/projects/worktrees/telemetry-phase-2/agent-extensions telemetry-phase-1` at `24790c7`. The parent folder keeps the child name `agent-extensions`, so the project identity matches the main checkout. Index and worktree clean at creation (0 status lines, `git diff --quiet` and `git diff --cached --quiet` both true). The developer's dirty files in the main checkout are not in this worktree.
- Claude CLI: not on `PATH`. The desktop app's bundled CLI is used: `C:/Users/adria/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/claude-code/2.1.347/e269f208bade/claude.exe`, version `2.1.347 (Claude Code)`, the same engine as the hooks types the plan cites. The path changes with app updates; later steps resolve it again.
- Version-bump rule: `tests/packaging/check-plugins.mjs:60` requires a catalog entry's `version` to equal the plugin manifest's, and `:63` requires the Codex and Claude manifests to agree. A bump of codex-collaborator (now 0.7.2) changes `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` and `.claude-plugin/marketplace.json` together (Q-7).
- `~/.claude/telemetry/` already exists and is empty (0 entries, created 2026-12-17 08:57, origin not established). `sessions/` is absent, so collection is off (DEC-5).
- **Finding, `icacls` baseline (A-7):** neither location is owner-only.
  - `~/.claude/telemetry`: inherited `Shoni\CodexSandboxUsers:(RX)`, besides SYSTEM, Administrators and `SHONI\adria`.
  - Main checkout `telemetry/` (where `.local/` would inherit from): inherited `Shoni\CodexSandboxUsers:(M)` and two unresolved SIDs with `(M)`, besides SYSTEM, Administrators and `SHONI\adria`. `telemetry/.local/` does not exist yet.
  - Worktree `telemetry/`: inherited `Shoni\CodexSandboxUsers:(RX)`, besides SYSTEM, Administrators and `SHONI\adria`.
  - The approved revision 5 rule refuses any destination with an entry other than the current user, SYSTEM or Administrators. On this machine it would refuse every write. Recorded as DEC-6, pending. No ACL was changed.

Verification (step 0):
- **V-1 · Step 0 · plugin validate** · 2026-12-17 · at `24790c7` · worktree · `claude.exe plugin validate plugins/codex-collaborator` · Passed with warnings (no icon; README install line advice).
- **V-2 · Step 0 · plugin test** · 2026-12-17 · at `24790c7` · worktree · `claude.exe plugin test plugins/codex-collaborator` · Passed (9 tests, band module).
- **V-3 · Step 0 · Phase 1 tests** · 2026-12-17 · at `24790c7` · worktree · `node --test "tests/telemetry/*.test.mjs"` · Passed (21 tests).
- **V-4 · Step 0 · packaging** · 2026-12-17 · at `24790c7` · worktree · `node tests/packaging/check-plugins.mjs` · Passed. Clean tree, so no developer edits affect it.
- **V-5 · Step 0 · `icacls` baseline** · 2026-12-17 · user `shoni\adria` · Observed as listed above · Not owner-only; DEC-6.

Runs:
- investigation · claude claude-opus-5-5/unknown · completed
- plan audit · codex gpt-6.2-sol/medium · completed · codex thread 01a2845d-90eb-79f1-ad35-469158757770
- plan revision 2 · claude claude-opus-5-5/unknown · completed
- plan audit 2 · codex gpt-6.2-sol/medium · completed · codex thread 01a28462-10ec-77e2-b747-11528e633bc5
- plan revision 3 · claude claude-opus-5-5/unknown · completed
- plan audit 3 · codex gpt-6.2-sol/medium · completed · codex thread 01a28466-3cde-7490-a997-c44b968877c8
- plan revision 4 · claude claude-opus-5-5/unknown · completed
- plan audit 4 · codex gpt-6.2-sol/medium · completed · codex thread 01a2846a-a5a6-7c42-8192-792ae4684f12
- plan revision 5 · claude claude-opus-5-5/unknown · completed
- step 2 negative tests · codex gpt-6.2-sol/medium · completed · codex thread 01a28477-b26d-7cd3-8bd7-568e0c1367da

### Step 1 — Runtime probe: done, every probe passed, with one finding (DEC-7)

Base: `4f49816` · Candidate: none (no repository change). Authorization: developer in chat, 2026-12-17: "Start step 1".

- Probe: a throwaway mod `tprobe` in this session's mods folder (`~/.claude/dev-mods/<session>/tprobe`, outside the repository), loaded by hot reload on engine 2.1.347. It wrote only under `~/.claude/telemetry-probe`, never `~/.claude/telemetry/sessions`, and both were deleted after the probe. The step writer used `yield* next(e)` in an async generator, then a temp write and a rename, inside its own `try`/`catch`.
- (a) Passed. Main-loop steps carried no `agentId`. A `haiku` subagent's two steps carried the same agent ID the launcher's Agent tool result returned.
- (b) Passed. 15 main-loop step records with usage each matched one transcript message's four counters exactly, and the sums agree (input 34, output 5,447, cache read 2,824,359, cache creation 12,042). Between the first and last recorded step no transcript message went unmatched. The 16 unmatched before were from before the mod loaded; the 3 after were the broken-mode steps of (d). The transcript was read through a projection of `message.id`, the counters, `isSidechain` and `timestamp` only.
- (c) Passed. Two overlapping write-then-rename calls of about 200 KB each to one final name both resolved; one whole file remained (tag B), no `.tmp`.
- (d) Passed. A `$.fs.write` under a regular file rejects. With the step writer pointed there, 6 `turn.step` writes and 1 `prompt.submit` write failed; each was caught and logged, the session continued, and the prompt still arrived with its context line. No file was written while broken.
- (e) Passed. The two background plan-audit jobs printed `Thread ready (<id>)`; each ID names a rollout file in `~/.codex/sessions/2026/12/17/` whose `session_meta.id` equals it, originator `Claude Code`.
- (f) Passed. The probe's `prompt.submit` line `tprobe: claude session <id>` reached the model beside the band's line on user prompts and background notifications alike, and the ID equals `$.session.id()`, the transcript file name and the sidecar folder name.
- (g) **Finding.** Files and folders created through `$.fs` on Windows are not owner-only: they inherit the parent's ACL, here `Shoni\CodexSandboxUsers:(RX)` besides SYSTEM, Administrators and the user. `$.fs` has no way to set an ACL. DEC-6 (a) therefore cannot be met by the module as planned. Recorded as DEC-7, pending.
- Notes for steps 6 and 7 (corrections within the approved design, no scope change):
  - `turn.step` is a streaming event: the writer is an `async function*` that does `const result = yield* next(e)`, not `await next(e)`.
  - A rejected `$.fs` call carries no `code`; its message holds the path. The debug line names the hook and a fixed reason (`write_failed`), not the message.
  - `TurnStepResult` carries no message ID, so (b)'s match is by counters; the importer's identity stays `(session, agent, turnId, index)`.

Verification (step 1): every probe above was observed by Claude in this session on 2026-12-17 against engine 2.1.347; the evidence is the probe outputs quoted above. The probe files were deleted afterwards.

### Step 2 — Negative tests: done (written by Codex)

Base: `40da628` · Candidate: `b71cf6d` (tests and fixtures only). Authorization: developer in chat, 2026-12-17: "Start step 2".

- Approval comparison: the plan sections at `40da628` differ from the approved `0b3f0f5` only by the DEC-6 (a) and DEC-7 (a) entries in Risks / Decisions. Passed.
- Codex write job: gpt-6.2-sol (config default), fresh context, thread `01a28477-b26d-7cd3-8bd7-568e0c1367da`, `--write` in the worktree, limited to three new paths. Prompt: the step 2 contract below. Codex committed nothing; Claude reviewed and committed the files unchanged.
- Files: `tests/telemetry/phase2.test.mjs` (23 tests), `plugins/codex-collaborator/hooks/telemetry/register.test.ts` (10 tests), `tests/telemetry/fixtures/phase2/` (4 synthetic fixtures). No real IDs, paths or user names; secret-like strings are synthetic markers only.
- Contract the tests pin (from the approved plan; Claude implements to it):
  - CLI: `import` unchanged; `usage <task.md>... --log [--sidecars] [--codex-sessions] [--codex-home]` imports first, then links and snapshots; `enable --dir`, `disable --dir`, `prune --older-than <days> --dir`. Diagnostics `<path>:<line>: <reason>`. Permissive destinations refused with `permissive_acl` or `permissive_mode`.
  - Export `summarize(events)`: latest snapshot per key, derived `shared`, null-safe distinct-key `total`. This name is the one interface choice not spelled out in the plan.
  - Events `usage_link` (`key` `claude:<session>` or `codex:<thread>`, `agent`, `reason`) and `usage_recorded` (`previous_event_id`, `rows`, `totals`, `models`, `coverage`, `missing`, `reason`), counter names per provider.
  - Sidecar `<sessions>/<session>/<sha256(agent, turnId, index)>.json`, `{ v: 1, session, agent, turnId, index, model, effort, usage | null, at }`.
  - Module: opt-in by folder existence; `turn.step` as `yield* next(e)`; temp-then-rename; fixed debug lines `telemetry: turn.step write_failed`, `telemetry: prompt.submit failed`; context line `telemetry: claude session <id>`; no `tool.call` hook.
- Points Codex raised, and how they stand:
  - The plan's writer text predates step 1 (await, error code); the tests follow the step 1 corrections. No change needed.
  - Rows have no `missing`; an all-null row is checked by null counters, an all-null session by `missing[counter] = 'not_reported'`. Accepted.
  - Phase 1 `import` diagnostics still echo bodies; FS-5 checks body-free diagnostics through `usage`, and FS-6 pins `import` stdout only. Step 4 adds an implementer test that `import`'s stderr carries no body, as the plan requires (A-7).
  - Rejected models use `unrecognized_value`, rejected effort `invalid_value`, as the contract says. Accepted.
  - FS-7 is split: the Node suite checks the manifest and literal registrations; the module suite compares band decisions with collection off and with every write failing.

Negative tests (Controlled):
- Negative test: FS-1 (4 tests, module suite) · written by Codex · red on Base
- Negative test: FS-2 (1 Node, 3 module) · written by Codex · red on Base
- Negative test: FS-3 (3 Node) · written by Codex · red on Base
- Negative test: FS-4 (8 Node) · written by Codex · red on Base
- Negative test: FS-5 (9 Node, 2 of them POSIX-only and skipped here; 2 module) · written by Codex · red on Base (Windows ones)
- Negative test: FS-6 (2 Node) · written by Codex · green on Base, as required for compatibility
- Negative test: FS-7 (1 Node, 1 module) · written by Codex · red on Base

Verification (step 2):
- **V-6 · Step 2 · phase 2 Node suite on Base** · 2026-12-17 · at `b71cf6d` (tests only) · worktree · `node --test "tests/telemetry/phase2.test.mjs"` · 23 tests: 19 fail, 2 pass (FS-6), 2 skipped (POSIX). Every failure is an assertion (`ERR_ASSERTION`; 16 of exit status 1 versus 0, 3 of false versus true), none a test error.
- **V-7 · Step 2 · module suite on Base** · 2026-12-17 · at `b71cf6d` · worktree · `claude.exe plugin test plugins/codex-collaborator` · 19 tests: band 9 pass; telemetry 10 fail.
- **V-8 · Step 2 · Phase 1 tests** · 2026-12-17 · at `b71cf6d` · worktree · `node --test "tests/telemetry/telemetry.test.mjs"` · Passed (21).
- **V-9 · Step 2 · whitespace** · 2026-12-17 · worktree · `git diff --check` before commit · Clean.

### Step 3 — Provider note: Implemented

Base: `5fcdac1` · Candidate: `0f001e5`. Authorization: developer in chat, 2026-12-17: "Steps 3 to 7".

- `telemetry/providers.md`: Claude counters from the engine's `ModelUsage` and `TurnUsage` comments (uncached `input_tokens`; cache read and creation separate; `ephemeral_5m/1h` are parts of cache creation); Codex rollout records, cumulative `total_token_usage`, unknown overlap, lookup reasons, retention unknown so `not_found` (A-5 ruling); value rules.
- The fixtures that check each stated semantic are the step 2 tests (FS-2 cumulative total, FS-3 rows and null counters, FS-4 reasons and values); they run from step 5 on.
- AC-1 stays unchecked until the developer has read the note.

### Step 4 — Parser and `usage` entry point: Implemented

Base: `e7305fd` · Candidate: `bad0583`. Authorization: developer in chat, 2026-12-17: "Steps 3 to 7".

- `parseIdentifiers`: field 4 identifiers read from the original field (A-8), validated (UUID, agent ID); any invalid one drops the whole evidence field (`evidence_ref: null`) in `import` too.
- `parseTask` returns run identifiers only when asked (`{ runs: true }`), so its Phase 1 return shape is unchanged (two Phase 1 tests pin it). Warnings name the line and a fixed reason, never the body or values (A-7).
- `usage` command: imports first (A-17), then one `usage_link` per identifier, or one unkeyed link with `no_identifier` or `invalid_identifier`. Snapshot hook left for steps 5 and 7.
- Privacy (DEC-6 (a)): a log folder the tool creates is owner-only (`icacls /inheritance:r /grant:r` user, SYSTEM, Administrators; 0o700 on POSIX), and a new log is 0o600. `usage` refuses an existing log or log folder with broader access (`permissive_acl` read by SID through PowerShell `Get-Acl`, or `permissive_mode`) before writing anything, and warns about a broader sidecar folder. `import` keeps Phase 1 behavior and does not refuse: the Phase 1 tests write to `%TEMP%`, which on this machine grants `CodexSandboxUsers` and two unresolved accounts.
- Implementer tests added to `tests/telemetry/telemetry.test.mjs`: `import` stderr carries no body (A-7); `import` then `usage` on a legacy task keeps `import` output and adds one `no_identifier` link per run (A-11).

Verification (step 4), worktree, 2026-12-17, at `bad0583`:
- **V-10 · Step 4 · Phase 1 and implementer tests** · `node --test "tests/telemetry/telemetry.test.mjs"` · Passed (23).
- **V-11 · Step 4 · step 4 negative tests** · `node --test --test-name-pattern="Windows refuses|sidecar directory ACL|FS-6|absent identifiers" "tests/telemetry/phase2.test.mjs"` · Passed (5). The other phase 2 tests belong to steps 5 to 7 and still fail.

### Step 5 — Codex adapter: Implemented

Base: `f956a68` · Candidate: `d06177d`. Authorization: developer in chat, 2026-12-17: "Steps 3 to 7".

- `codexSnapshot`: finds `rollout-*-<thread>.jsonl` under the sessions folder; `not_found`, `ambiguous`, `unreadable`, `id_mismatch` give null counters with that reason. Otherwise the last cumulative `total_token_usage`, each counter valid or `null` with `not_reported`; ordered distinct `(model, effort)` pairs, a model outside `models_cache.json` `unrecognized_value`, an effort outside the companion's levels `invalid_value`; `coverage: 'unknown'`. Only the projected fields are read; message content is never kept.
- Snapshots (A-13): compared with the key's latest snapshot by canonical content, appended only on a difference, `previous_event_id` chained, `event_id` hashing key, content and previous.

Verification (step 5), worktree, 2026-12-17, at `d06177d`:
- **V-12 · Step 5 · Codex negative tests** · `node --test --test-name-pattern="Codex|cumulative|coverage alone|unreadable" "tests/telemetry/phase2.test.mjs"` · Passed (6: FS-2 cumulative, FS-3 coverage-only, FS-4 id_mismatch, ambiguous, not_found, unreadable).
- **V-13 · Step 5 · Phase 1 and implementer tests** · `node --test "tests/telemetry/telemetry.test.mjs"` · Passed (23).

### Step 6 — Telemetry module: Implemented (DEC-8 (a))

Base: `10b7622` · Candidate: `03d17e4` (code), then `57717a1` (Codex test adaptation). Authorization: developer in chat, 2026-12-17: "Steps 3 to 7"; DEC-8 (a), "Approve option (a)".

- First attempt blocked on two engine rules (V-14, V-15): one hooks module per plugin, and `prompt.submit` registered once per plugin. Resolved by DEC-8 (a).
- `plugins/codex-collaborator/hooks/telemetry/register.ts`: opt-in by the folder `<home>/.claude/telemetry/sessions` existing (home from `USERPROFILE`, then `HOME`); validated session UUID, agent, turn, index, Claude model and effort; only the usage counters projected; file name `sha256(agent\nturnId\nindex)`; temp file with a random suffix, then rename. `turn.step` passes `yield* next(e)` through and returns its result; any failure logs `telemetry: turn.step write_failed` to debug. Exports `telemetryLine($)`, which never throws and logs `telemetry: prompt.submit failed` on failure. No `tool.call` hook.
- `hooks/register.ts`: the single entry, registering the band and the telemetry module. `claude-band.json` names it.
- `band/register.tsx`: its one `prompt.submit` hook appends `telemetryLine($)` after the band line when collection is on (3 lines plus the import).
- Negative tests: the FS-1, FS-2, FS-5 and FS-7 module tests and the FS-7 manifest test · written by Codex (`b71cf6d`), adapted by Codex to DEC-8 (a) and to the test kit (`57717a1`, thread `01a28491-26f8-77d1-a20a-e1384dcedb7f`). The kit answers a fake only with `{ value }`, `$.env.get` only through `mock.env`, and on Windows hands fakes drive paths; Claude found these with throwaway tests, deleted. No assertion was weakened; FS-7 now also pins one entry module, `turn.step` as the telemetry module's only hook, and the band as the only `prompt.submit` registrant.

Scope deviations (DEC-8 (a), approved): `plugins/codex-collaborator/hooks/register.ts` (new) and `plugins/codex-collaborator/hooks/band/register.tsx` (prompt hook).

Verification (step 6), worktree, 2026-12-17, at `57717a1`:
- **V-14 · Step 6 · validate, module beside the band** · at `10b7622` plus the uncommitted first attempt · Failed: one hooks module per plugin (kept as the record of the block).
- **V-15 · Step 6 · module suite, one entry for both** · same tree · Failed on load: `prompt.submit` registered twice (kept).
- **V-16 · Step 6 · validate** · `claude.exe plugin validate plugins/codex-collaborator` · Passed with warnings; hooks listed: session.start, skill.prompt, prompt.submit, tool.call{Bash}, ui.render{AbovePrompt}, turn.step.
- **V-17 · Step 6 · module suite** · `claude.exe plugin test plugins/codex-collaborator` · Passed (19: 9 band, 10 telemetry FS-1, FS-2, FS-5, FS-7).
- **V-18 · Step 6 · FS-7 manifest test** · `node --test --test-name-pattern="FS-7" "tests/telemetry/phase2.test.mjs"` · Passed (1).

### Step 7 — Claude adapter, accounting and prune: Implemented

Base: `655a349` · Candidate: `e215dc6`. Authorization: developer in chat, 2026-12-17: "Steps 3 to 7".

- `claudeSnapshot`: reads `<sidecars>/<session>/*.json`; one request per `(agent, turnId, index)` (A-1), later copies counted as duplicates; invalid records and orphaned `.tmp` files skipped and counted; one row per agent with `requests` and `requests_without_usage` (A-14: a request without usage adds no tokens); a counter nobody reported is `null` with `not_reported`; models and efforts as for Codex; `coverage: 'unverified'`. No folder or no valid record gives `not_found`; a read error gives `unreadable`.
- `summarize(events)`: the latest snapshot per key, `shared` derived from distinct links naming the key, totals over distinct keys (A-13).
- `enable` (owner-only folder through `makePrivateDir`, DEC-7 (a)), `disable` (removes the folder), `prune --older-than <days>` (removes only old `.json` and `.tmp` files, refuses any link before removing anything; A-15). All three refuse a link at the folder and take `--dir`.
- README: `usage`, the snapshot rule ("the latest snapshot per key wins", superseded snapshots excluded from totals), opt-in, retention, coverage, and the updated "Not yet covered". Implementer test A-20 checks the snapshot rule is stated.
- Negative tests: FS-3 rows and shared keys, grown session; FS-4 restore, defaults, settings; FS-5 importer privacy, Windows `enable`, `prune`, prune link refusal · written by Codex (`b71cf6d`).
- Review triggers (self-review over `24790c7..e215dc6`): security and privacy (ACLs, owner-only folders, link refusal, projection of counters only), new hooks in a shared plugin, new CLI that deletes files. Controlled lane: the final review is required anyway.

Verification (step 7), worktree, 2026-12-17, at `e215dc6`:
- **V-19 · Step 7 · all Node telemetry tests** · `node --test "tests/telemetry/*.test.mjs"` · Passed (45), skipped 2 (FS-5 POSIX-only, Windows host).
- **V-20 · Step 7 · module suite** · `claude.exe plugin test plugins/codex-collaborator` · Passed (19).
- **V-21 · Step 7 · validate** · `claude.exe plugin validate plugins/codex-collaborator` · Passed with warnings.
- **V-22 · Step 7 · packaging** · `node tests/packaging/check-plugins.mjs` · Passed.
- Not run: the two POSIX FS-5 tests (need a POSIX host); real sessions (step 8).

### Step 8 — Contract, evals and launcher check: Implemented, one check partial (A-4 review wording)

Base: `755f606` · Candidate: `25bfda6`. Authorization: developer in chat, 2026-12-17: "start step 8."

- Contract `## Runs`: field 4 may start with identifiers (`codex thread <uuid>`, `claude session <uuid>`, optional `agent <agent-id>`), separated by `; `, written once, never guessed, with where the launcher gets each. The importer reads them from the task file before field 4 is reduced to its link (extraction order, A-8). Collaborator excerpt regenerated with `--sync-contract`.
- Eval cases 44 (identifiers on each run: main, subagent, Codex) and 45 (collection off: no Claude identifier, nothing guessed).
- Real sessions: prepared, to be run by the developer. Setup script and runbook are in the session scratchpad (`step8-setup.ps1`, `step8-runbook.md`). Sessions 1 and 2 use fixed IDs (`--session-id`) so the session 2 fault file can be created in advance, and `--debug-file` captures the write failures.
- Plan adaptation (DEC-8 (a)): the A-16 session can't use a plugin copy that "omits the telemetry module" in `claude-band.json`, because the session line now rides on the band's hook. It runs with collection off instead (after `disable`), which gives the same condition: no session ID reaches the launcher.
- Plan amendment (developer in chat, 2026-12-17: "Accept unreadable"): the fault session's Claude key is expected as `null` with reason `unreadable`, not `not_found`. The injected fault is a regular file where the session folder belongs; the importer finds it and cannot list it. `not_found` stays the reason when no folder exists. No code change.
- `--plugin-dir` replaces the installed `codex-collaborator` and `task` plugins of the same name: verified in V-25 (debug log).

Verification (step 8), worktree, 2026-12-17, at `25bfda6`:
- **V-23 · Step 8 · contract sync and packaging** · `node tests/packaging/check-plugins.mjs` · Passed.
- **V-24 · Step 8 · Node telemetry tests** · `node --test "tests/telemetry/*.test.mjs"` · Passed (45), skipped 2.
- **V-25 · Step 8 · real sessions** · 2026-12-17 · scratch clones of `25bfda6` plus fixtures under `C:\Users\adria\projects\telemetry-step8\`, engine 2.1.347, Claude Haiku 5.5, Codex `gpt-6.2-sol`/medium · run by the developer, compared by Claude:
  - Loading: `--plugin-dir` overrides the installed `codex-collaborator` and `task` (debug log); the module loads with `turn.step`.
  - Session 1 (`a8000001-…`, collection on): 40 request files (38 main, 2 subagent), no `.tmp`. Band denied `task` without `--prompt-file` and allowed it with one. `/task:implementation` blocked at the Controlled gate. Fixture test recorded 2/2. Review recorded: gate outstanding, F-1 Major open. `Runs:` lines carry two `codex thread` IDs and the subagent's `claude session …; agent …`; the main investigation run got no line (launcher omission, Haiku). `usage`: Claude rows `main` 38 and the subagent 2, coverage `unverified`; both Codex threads with totals, coverage `unknown`.
  - Session 2 (`a8000002-…`, fault file): 26 `telemetry: turn.step write_failed` debug lines for 26 requests (24 main, 2 subagent); no request file. Band, gate and fixture test outcomes as in session 1. `Runs:` lines complete (main, subagent with agent, Codex thread, blocked implementation). `usage`: Codex counted; Claude key null with `unreadable` (amended expectation).
  - A-4 review record: gate state and F-1 match; the `Review:` wording and extra findings differ (session 2 added F-2 from its own Codex review). Not byte-identical as the plan requires. Cause: the launcher model writes these lines in its own words; the fault changed only request-file writes. **Partial; developer ruling pending.**
  - Session 3 (collection off, after `disable`): one `Runs:` line without an identifier; `usage` gives one link with `no_identifier` (A-16).
  - Runbook fix: the usage log moved to an owner-only folder the tool creates (`usage-log\events.jsonl`), because `usage` correctly refused `telemetry-step8\` (`permissive_acl`).

### Step 9 — Rollback check: Implemented, launcher sub-check pending

Base: `453ce69` · Candidate: none (no code change; scratch clones only). Authorization: developer in chat, 2026-12-17: "Start step 9".

Scratch clones of `453ce69` under `C:\Users\adria\projects\telemetry-step9\{integration,full}\agent-extensions` (project name matches). Retained fixture: session 2's `tasks/fixture-controlled.md` from step 8, with Claude main-loop, Claude subagent and Codex identifier lines. Pinned importer: `git show fcff281:telemetry/telemetry.mjs` (identical to `24790c7`'s).

Verification (step 9), 2026-12-17:
- **V-26 · Step 9 · integration rollback** · `git revert 25bfda6 57717a1 03d17e4` in the integration clone:
  - `claude-band.json` names only `./band/register.tsx`; `claude.exe plugin validate` lists only the band's hooks (session.start, skill.prompt, prompt.submit, tool.call{Bash}, ui.render{AbovePrompt}) · Passed.
  - `node tests/packaging/check-plugins.mjs` · Passed. `node --test tests/telemetry/telemetry.test.mjs` · Passed (24).
  - `import` of the retained fixture: 4 events, one run event per `Runs:` line, identical to the pinned Phase 1 importer's output on every field but `timestamp` · Passed.
  - Finding: `claude.exe plugin test` fails the 10 telemetry module tests, because Codex's `hooks/telemetry/register.test.ts` (step 2, `b71cf6d`) stays and imports the removed module. An integration rollback must also remove that file. The band's 9 tests pass.
  - Launcher run · 2026-12-17 · developer, integration clone, Claude Haiku 5.5: `/task:review tasks/fixture-controlled.md final`, then a `Runs:` line · **Failed as specified.** The review stopped (nothing to review) and the launcher wrote `task review final · … · claude session unknown`: not Phase 1 form. The reverted contract says nothing about identifiers; the model copied the fixture's existing identifier lines and filled the gap with `unknown`, as Phase 1 does for settings.
    - Import of that line: the retained Phase 2 importer treats `claude session unknown` as a malformed identifier and stores `evidence_ref: null`; the pinned Phase 1 importer stores the text. The other four events stay identical. This is the A-8 rule (a malformed identifier drops field 4), so "identical to Phase 1" holds only for lines without malformed identifiers.
    - Fix applied in `2c6fb33` (developer in chat, 2026-12-17: "Add the sentence"): the contract's `Runs` section now says an identifier you were not given is never written as `unknown`; excerpt synced; `node tests/packaging/check-plugins.mjs` Passed at `2c6fb33`. Not re-run with a live launcher.
- **V-27 · Step 9 · full rollback** · `git revert` of every Phase 2 code commit (`25bfda6 e215dc6 57717a1 03d17e4 d06177d bad0583 0f001e5 b71cf6d`) in the full clone: the tree outside `tasks/` equals `24790c7`; Phase 1 tests Passed (21); a fresh log from the retained fixture is identical to the pinned importer's output on every field but `timestamp` · Passed.

### Final review (Controlled) — Outstanding

Reviewed: `6163384` · Reviewer: Codex `gpt-6.2-sol`/high, fresh read-only thread · Document: [reviews/telemetry-phase-2-usage-capture-final.md](../reviews/telemetry-phase-2-usage-capture-final.md) · 2026-12-17, developer in chat: "Run Codex final review".

- Gate: outstanding. 15 findings: 10 Blocker (F-1 to F-10), 4 Major (F-11 to F-14), 1 Nit (F-15). A-4 reported, left with the developer.
- Reviewer's test runs were partly blocked by `EPERM` on temp directories in its read-only sandbox (Node 16 passed, 29 blocked; module 6 passed, 13 blocked); not a result about the code.

Runs:
- final review · codex gpt-6.2-sol/high · completed (gate outstanding, 15 findings) · codex thread 01a28521-b482-7631-a9b2-078191e218d9

### Review fixes (reviews/telemetry-phase-2-usage-capture-final.md) — 13 fixed, 1 blocked, 1 partly blocked

Reviewed: `6163384` · Candidate: `86ff993` (code), tests `8150d7f` · Authorization: developer in chat, 2026-12-17: "Run review fixes". Steps changed: 4, 5, 6, 7 (code), 3 (provider note), 7 (README).

| Finding | Severity | Disposition | Change or evidence |
|---|---|---|---|
| F-1 | Blocker | Fixed | `refuseLink` checks the folder and every ancestor up to the home or temp folder, dangling links included (`telemetry.mjs`). Tests: six F-1 cases. |
| F-2 | Blocker | Fixed | `prune` selects only `<uuid>/<64 hex>.json[.<suffix>.tmp]` directly under the folder. Test: F-2. |
| F-3 | Blocker | Fixed | `makePrivateDir` runs `icacls /reset` first, then verifies with `broaderAccess` and refuses; `broaderAccess` stops on any error and refuses (`acl_unreadable`). Tests: two F-3 (Windows). |
| F-4 | Blocker | Fixed | `note()` makes both diagnostics best-effort (sync throw and rejection). Tests: four F-4 module cases. |
| F-5 | Blocker | Fixed | Null-prototype rows; agent and turn IDs must be strings, in the importer and the writer. Tests: three F-5. |
| F-6 | Blocker | Fixed | `summarize` derives sharing from distinct `run_event_id`s. Test: F-6. |
| F-7 | Blocker | Fixed | A request file that can't be read makes the key `unreadable`; unparseable JSON stays invalid. Tests: three F-7. |
| F-8 | Blocker | Fixed | Unknown Codex record types are counted (`U unknown record type(s) skipped` on the summary line), never stored. Test: F-8; the FS-3 summary assertion changed format only. |
| F-9 | Blocker | Fixed | Identifiers come only from the leading `; `-separated segments; parsing stops at the first other segment; a bare `;` does not separate. Tests: four F-9. |
| F-10 | Blocker | Blocked | Needs a live launcher session on the current contract (`2c6fb33`): the healthy case with a main-run line, case 44 replay, case 45. Owner: developer. |
| F-11 | Major | Fixed | `providers.md`: Codex CLI 0.169.0, Claude transcript path, sidecar retention, native retention unknown, unknown record types, unreadable requests. AC-1 still needs the developer's read. |
| F-12 | Major | Fixed | Codex tightened the sidecar ACL warning and prune link-refusal tests. Both already passed on the old code: the behavior held; the tests now prove it. |
| F-13 | Major | Fixed, launcher part blocked | Rollbacks re-run from `86ff993` (V-30). Integration rollback restores the integration paths to Base, including the contract sentence and the module test. The launcher sub-check goes with F-10. |
| F-14 | Major | Fixed | Handoff, Approval Record, step 8 risk line, Remaining work and a Packet refreshed in this record. |
| F-15 | Nit | Fixed | Trailing blank line removed by Codex (`8150d7f`); `git diff --check` clean at `86ff993`. |

- Regression tests: written by Codex (thread `01a28529-2c90-7892-a01d-7daa0ea5cd6f`), run on the unfixed code by Claude.
- Retry budget: one correction after the first full run (F-9 bare `;`), then green.

Verification (review fixes), worktree, 2026-12-17:
- **V-28 · Review fixes · red on old code** · regression tests against `301e7b1`'s production files (fixes stashed) · Failed as expected: Node 20 failed (F-1 ×6, F-2, F-3 ×2, F-5 ×3, F-6, F-7 ×2, F-8, F-9 ×3, FS-3 format), module 4 failed (F-4).
- **V-29 · Review fixes · full suites** · at `86ff993` · `node --test "tests/telemetry/*.test.mjs"` Passed (66), skipped 2 (POSIX); `claude.exe plugin test plugins/codex-collaborator` Passed (23); `plugin validate` Passed with warnings; `node tests/packaging/check-plugins.mjs` Passed; `git diff --check` clean.
- **V-30 · Review fixes · rollbacks from `86ff993`** · scratch `C:\Users\adria\projects\telemetry-step9b\`: integration (plugin and contract paths restored to Base): manifest names only the band, `validate` lists only the band's hooks, band tests Passed (9), packaging Passed, Phase 1 tests Passed (24), retained fixture import identical to the pinned importer (4 events, stable fields). Full (code restored to Base outside `tasks/` and `reviews/`): identical to Base, Phase 1 tests Passed (21), fixture import identical. Launcher sub-check: pending with F-10.

## Packet: telemetry-phase-2-usage-capture — Controlled
Candidate: `86ff993`
CI: none configured; local checks V-29.

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| AC-1 | Developer reads `telemetry/providers.md` | n/a | Pending (developer) |
| AC-2 | Codex adapter tests; V-25 real threads | red (V-6) | V-29, V-25 |
| AC-3 | Claude writer and adapter tests; V-25 session 1 | red (V-6, V-7) | V-29, V-25 |
| AC-4 | Rows, keys, sharing tests | red (V-6) | V-29 |
| AC-5 | Missing-data tests | red (V-6) | V-29, V-25 session 2 and 3 |
| AC-6 | Snapshot tests; README check | red (V-6) | V-29 |
| AC-7 | Privacy and ACL tests | red (V-6) | V-29 (Windows); POSIX pending |
| AC-8 | Parser tests; evals 44, 45; live launcher | Phase 1 green (V-3) | V-29; live launcher pending (F-10) |
| AC-9 | Fault tests; V-25 session 2 | red (V-7) | V-29, V-25; A-4 pending |

Risk paths and test integrity: ACL and deletion code (`telemetry.mjs`), shared plugin hooks; no test weakened (V-28, final review scope section).
Files outside plan: `hooks/register.ts`, `hooks/band/register.tsx` (DEC-8 (a), approved).
Review triggers: Controlled, always required.
Review: final review outstanding (15 findings); fixes done; recheck not run (developer decision at closure).
Usage: Runs lines in the Step results sections.
- F-1 to F-9, F-11, F-12, F-14, F-15 → fixed. F-10 → blocked (developer live session). F-13 → fixed, launcher part blocked with F-10.

### For the human
- Decisions the spec didn't cover: A-4 (review wording across sessions).
- Hunks to read first: `telemetry/telemetry.mjs` `refuseLink`, `prune`, `makePrivateDir`, `broaderAccess`.
- Manual checks left: AC-1 read; F-10 live launcher session; POSIX FS-5 run.

## Remaining work

Closed 2026-12-17 by developer decision. These items stay open and unverified:

- [ ] Recheck (waived at closure): `/task:review tasks/telemetry-phase-2-usage-capture.md recheck reviews/telemetry-phase-2-usage-capture-final.md`, Codex gpt-6.2-sol, high effort, fresh context.
- [ ] A-4: developer ruling on the review-record check (gate and finding IDs match, wording not byte-identical).
- [ ] F-10: a live launcher session on the current contract (healthy case with the main-run line, case 44 replay, case 45), plus the rollback launcher sub-check. Owner: developer.
- [ ] AC-1: developer reads `telemetry/providers.md`.
- [ ] POSIX run of the two FS-5 POSIX tests. Owner: developer or CI.
- [x] Q-7: versions bumped in `d84b2dc` (developer in chat, 2026-12-17: "Bump the versions"): codex-collaborator 0.7.2 → 0.8.0 (new telemetry module), task 0.9.2 → 0.9.3 (contract text), in `plugin.json` and `marketplace.json`. `node tests/packaging/check-plugins.mjs` Passed and both plugins validate at `d84b2dc`. The main checkout's uncommitted `marketplace.json` edit changes only the `requirements-prototype` entry, a separate hunk, so it does not conflict.
- [ ] Clean up `C:\Users\adria\projects\telemetry-step8\`, `telemetry-step9\` and `telemetry-step9b\` once the developer agrees.
- Done: DEC-6, DEC-7, DEC-8; steps 0 to 9; final review; review fixes (`8150d7f`, `86ff993`).
