# Review: tasks/telemetry-phase-1-baseline.md · final

- Mode: final · Date: 2026-12-17 · Base: `cd363ce2b53848084c610983b912f227d510a4d2` · Candidate: `e0e8ad0e6e4af4a4545bc2fbb0201d4aca8242af`
- Task-record snapshot: `1699adaf88bf89fd6cd8df0bdd295f49dd62774c`. Verified checkout root `C:/Users/adria/projects/agent-extensions`, branch `telemetry-phase-1`, and HEAD `1699ada` before review.
- Lane: Standard · Trigger: 426 insertions across telemetry source, documentation, ignore rule, and tests · Authorization: developer request “Run Codex review” on 2026-12-17.
- Author: Claude, `claude-opus-5-5` · Reviewer: Codex, GPT-6, effort unknown · Independent: yes, fresh context with enforced read-only access.
- Expected load: one developer running sequential local commands. Concurrent writers are out of scope.
- Suggested save path: `reviews/telemetry-phase-1-baseline-final.md`

## Findings

### F-1 · Blocker · Text outside the Packet creates first-pass events

- Location: `telemetry/telemetry.mjs:63` · `parseTask`
- Against: AC-5 and the [Packet format](plugins/task/references/workflow-contract.md#packet).
- Case: A task with no Packet contains `First pass: verify yes, review no` as an example under `## Notes`. The parser emits a first-pass event and attributes both results to that task. The read-only probe reproduced this.
- Fix: Track the Packet section and parse its structured first-pass line there. Add a regression test with the same text outside the Packet.
- If skipped: Notes and examples can become recorded verification or review outcomes.
- Scope: In task scope.

### F-2 · Blocker · Appending to an earlier Runs block duplicates later runs

- Location: `telemetry/telemetry.mjs:41` and `telemetry/telemetry.mjs:52` · `parseTask`
- Against: AC-2 and the task’s explicit support for several `Runs:` blocks.
- Case: Import a task with one run in each of two blocks. Append one entry to the first block and re-import. The later run receives a new ID because its file-wide ordinal changed. The probe found two new IDs for one new run.
- Fix: Derive the occurrence number from repetitions of the same run entry, so inserting a different entry preserves the IDs of existing runs. Cover an append to the first of two blocks.
- If skipped: Re-imports inflate run counts and can double-count failures.
- Scope: In task scope.

### F-3 · Blocker · An empty Runs bullet hides the next valid run

- Location: `telemetry/telemetry.mjs:37` · `parseTask`
- Against: AC-1 and AC-4.
- Case: Put a bare `-` between two valid run entries. The parser silently ends the block at the empty bullet and drops the second run. The read-only probe returned one run and zero warnings.
- Fix: Recognize an empty bullet as a malformed entry, report its line number, and continue reading the block. Test with a valid run on either side.
- If skipped: A single unfinished Markdown bullet can hide every later run in the block.
- Scope: In task scope.

### F-4 · Blocker · Credential-bearing evidence links are persisted verbatim

- Location: `telemetry/telemetry.mjs:58` · `parseTask`
- Against: AC-8 and [telemetry design §8](workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md#8-privacy-reliability-and-operational-overhead).
- Case: A well-formed Runs entry supplies a signed artifact URL as its evidence link. The probe with a synthetic signature confirmed that the event retains the full URL. `appendEvents` serializes that value into JSONL.
- Fix: Remove credentials and authorization parameters from evidence URLs before storing them. Omit the reference when it cannot be safely retained. Test with a synthetic signed link.
- If skipped: The local log holds a second copy of credentials from the task record.
- Scope: In task scope.

### F-5 · Blocker · A blank finding description is accepted

- Location: `telemetry/telemetry.mjs:99` · `checked`
- Against: AC-6.
- Case: All required finding options are present, but `--problem "   "` contains only spaces. The validator accepts it and constructs an event. The CLI then passes that event to `appendEvents`.
- Fix: Trim strings before checking required fields. Add a test that verifies a whitespace-only description is rejected before any append.
- If skipped: The log accepts findings with no usable problem description.
- Scope: In task scope.

### F-6 · Major · Cross-repository imports share the tool’s default log

- Location: `telemetry/telemetry.mjs:7` and `telemetry/telemetry.mjs:177` · `defaultLog` and CLI dispatch
- Against: approved DEC-2 and AC-1.
- Case: One tool installation imports `tasks/sample.md` from two repositories with the same root folder name. Both imports use the tool’s log. Identical run entries at the same ordinal produce identical IDs, so the second repository’s run is skipped. The recorded assumption about the default location changes the approved per-repository behavior.
- Fix: Resolve the default log per source repository and check that its location is Git-ignored. Where a source repository has no ignored default, require an explicit `--log`.
- If skipped: The default mixes repository histories and can silently discard runs.
- Scope: In task scope.

### F-7 · Major · The finding update test can pass when update values are lost

- Location: `tests/telemetry/telemetry.test.mjs:148` · AC-7 update test
- Against: AC-7 and the recorded claim that all changed behavior is tested.
- Case: The test would still pass if `findingEvent` omitted `disposition`, `root_cause`, and `root_cause_status` from the update event. Its assertions cover the event type, identity, preserved prefix, and line count.
- Fix: Assert the values in the reloaded JSONL event. Exercise disposition-only and root-cause-only updates. Record the demonstrated test gap in `Review triggers`.
- If skipped: An update that preserves history but loses the disposition or confirmed cause can ship with a passing test.
- Scope: In task scope.

### F-8 · Major · The Handoff marks AC-9 complete while its manual check is pending

- Location: `tasks/telemetry-phase-1-baseline.md:6` at `1699ada` · Handoff
- Against: AC-9 and the [Verify evidence rules](plugins/task/references/workflow-contract.md#verify).
- Case: The Handoff says AC-1 through AC-9 are done. The same snapshot lists the developer’s README read as pending in Remaining Work and in the Packet.
- Fix: Mark AC-9 as partially verified and keep the README read pending until the developer records it.
- If skipped: The task can be closed on a Handoff that overstates the available evidence.
- Scope: In task scope.

## Proposed changes to the definition

- Clarify how AC-5 handles a review still in progress. Both AC-5 and the Packet contract enumerate `yes`, `no`, and `n/a` for the first-pass review result, while the task-record snapshot says `review pending`. Decide whether pending evidence should be represented by an absent first-pass result or by an explicit value agreed with the Packet format.

## Checks run

All commands ran from `C:/Users/adria/projects/agent-extensions`.

- `git rev-parse --show-toplevel --abbrev-ref HEAD` and `git rev-parse HEAD` · Root, branch, and HEAD matched at the start and end.
- `git --no-optional-locks status --short -uall` · Starting and ending output matched. No files were created or edited.
- `git diff --no-ext-diff --no-textconv --numstat cd363ce e0e8ad0` · Confirmed 426 insertions outside the task record and no committed changes to `plugins/**`.
- `git diff --no-ext-diff --no-textconv --exit-code e0e8ad0 -- telemetry tests/telemetry` · Test and source inputs in the checkout matched the Candidate.
- `git diff --no-ext-diff --no-textconv --check cd363ce e0e8ad0` · Passed.
- `git check-ignore -v telemetry/.local/events.jsonl` · Matched `telemetry/.gitignore:1`.
- `node --test "tests/telemetry/*.test.mjs"` · Node v24.22.1 ran 13 tests. Eight passed. Five stopped during setup with `EPERM` creating OS temporary directories.
- `node --input-type=module -` · In-memory probes reproduced the cases in F-1 through F-5 using synthetic inputs.

## Not checked

- The sandbox blocked the five filesystem-backed telemetry tests. V-4 records the author’s earlier 13-test pass on the Candidate with matching test and source inputs.
- `node tests/packaging/check-plugins.mjs` was not rerun. V-2 and V-5 read unrelated working-tree changes and do not establish a packaging pass for the pinned Candidate. No verify entry point is named, as recorded in Q-1.
- The manual AC-8 import and status comparison was not repeated. V-6 records the author’s probe with matching telemetry inputs. The developer’s README read for AC-9 remains pending.
- The unrelated working-tree changes to the marketplace manifest, root README, plugins, and tests, plus two untracked Markdown files, were excluded. None touches the task record or telemetry paths.

Next phase: `/task:review-fixes tasks/telemetry-phase-1-baseline.md reviews/telemetry-phase-1-baseline-final.md`, followed by an independent recheck using the same reviewer vendor and model in a fresh read-only context.

Review gate: outstanding (F-1 through F-8 require dispositions and recheck. The Candidate packaging result and AC-9 manual evidence remain open).

Coverage: Full pinned task delta and record snapshot, AC-1 through AC-9, both step completion conditions, verification applicability, Approved Decisions, scope and lane, Standard review triggers, and final closure evidence.
