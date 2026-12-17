# Review: tasks/telemetry-phase-1-baseline.md · final recheck

- Mode: recheck of `reviews/telemetry-phase-1-baseline-final.md` · Date: 2026-12-17
- Base / Reviewed: `e0e8ad0e6e4af4a4545bc2fbb0201d4aca8242af` · Candidate: `e73a1615b891f464755b18de05e61eb4f1ed15f5`
- Task-record snapshots: `1699adaf88bf89fd6cd8df0bdd295f49dd62774c` → `25469789b469b52e39fbbd77a78cb6ebdd6887eb`
- Checkout verified before review: `C:/Users/adria/projects/agent-extensions`, branch `telemetry-phase-1`, HEAD `2546978`.
- Lane: Standard · Trigger: 517 changed lines across telemetry and its tests · Authorization: “Run Codex recheck,” 2026-12-17.
- Fixes author: Claude `claude-opus-5-5` · Reviewer: Codex `gpt-6.2-sol` per launch record, effort unknown · Independent: yes, fresh context with enforced read-only access.
- Expected load: one developer running sequential local commands. Concurrent writers are out of scope.
- Suggested save path: `reviews/telemetry-phase-1-baseline-recheck.md`

## Finding dispositions

| Finding | Verified disposition | Evidence |
|---|---|---|
| F-1 · Blocker | Original case fixed. Disposition remains open through F-10. | The outside-Packet `Usage:` line produced one event at Reviewed and zero at Candidate. The regression test covers that case. A fenced Packet example still produces an event. |
| F-2 · Blocker | Fixed | Inserting a run into the first of two `Runs:` blocks produced two new IDs at Reviewed and one at Candidate. The regression test checks the append count. V-8 and V-7 record its red and green runs. |
| F-3 · Blocker | Fixed | With a bare `-` between valid entries, Reviewed returned one run and no warning. Candidate returned both runs and a warning at line 3. The regression test checks both outcomes. |
| F-4 · Blocker | Original case fixed. Disposition remains open through F-9. | The bare signed URL lost its credentials, query and fragment at Candidate. The regression test and V-10 cover that representation. Markdown links still preserve credentials. |
| F-5 · Blocker | Fixed | A whitespace-only `--problem` went from accepted to `Missing --problem`. The exception occurs before the CLI calls `appendEvents`. The regression test passed independently. |
| F-6 · Major | Fixed | `import` selects the default from each task’s repository root. `finding` selects it from the current repository. Both require `git check-ignore`. The regression refuses an unignored destination, then confirms five events in the source repository after adding its ignore rule. V-8 and V-7 record red and green runs. |
| F-7 · Major | Fixed | The updated AC-7 test compares the reloaded disposition, root cause and status and covers each type of update independently. Dropping the stored fields now fails the assertions. Step 2 records the historical test gap. |
| F-8 · Major | Fixed | The record diff unchecks AC-9. The corrected checkbox, Handoff, Packet and Remaining Work agree that the developer’s README read is pending. |

## Findings

### F-9 · Blocker · Markdown evidence links retain credentials

- Location: `telemetry/telemetry.mjs:23` · `safeEvidence`
- Against: AC-8 and [telemetry design §8](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md#8-privacy-reliability-and-operational-overhead).
- Case: Put a signed artifact URL in the `Runs:` evidence field as `[CI artifact](https://ci.example.test/a?token=synthetic-secret)` or as a Markdown autolink. Both forms bypass the check for a URL scheme at the start of the field. The in-memory probe confirmed that `evidence_ref` retains the synthetic token. The import CLI serializes that field into JSONL.
- Fix: Extract and sanitize the URL from Markdown link and autolink forms. Omit a URL-bearing reference when its destination cannot be safely extracted. Add a regression test with a signed Markdown link.
- If skipped: A task record with a normally formatted Markdown link can copy an access credential into the telemetry log.
- Scope: In task scope.

### F-10 · Blocker · A fenced Packet example creates a first-pass event

- Location: `telemetry/telemetry.mjs:47` · `parseTask`
- Against: AC-5 and the [Packet format](../plugins/task/references/workflow-contract.md#packet).
- Case: A task has no Packet section and includes a fenced Markdown Packet example under `## Notes`. The parser treats the example’s `## Packet:` line as a real heading and emits a `first_pass_recorded` event from its sample `Usage:` line. The in-memory probe returned one event.
- Fix: Track Markdown fences and skip fenced lines before recognizing Packet headings or usage. Add a regression test for a task whose only Packet text is inside a fence.
- If skipped: Example text can be counted as the task’s actual first-pass verification and review outcomes.
- Scope: In task scope.

## Proposed changes to the definition

- Carry forward the original review’s open question. Define how AC-5 represents a first-pass review still in progress. The Packet’s review field currently permits `yes`, `no` and `n/a`. Owner: developer.

## Acceptance and Definition of Done

| Criterion | Recheck result |
|---|---|
| AC-1 | Supported. Candidate tests cover all four run outcomes, the task and project fields, and the repository-relative CLI task ID. |
| AC-2 | Supported. V-7 covers unchanged imports, identical entries and a one-line append. The comparison probe confirmed that appending to an earlier block produces exactly one new ID. |
| AC-3 | Supported. Candidate tests confirm `null` for unknown or absent settings and evidence, and `usage_source: 'none'`. |
| AC-4 | Supported. Candidate tests cover line numbers and continued parsing after a bare bullet. V-7 covers the CLI path and line diagnostic. |
| AC-5 | Open. The normal Packet and no-Packet cases pass. A fenced example produces a false event (F-10). |
| AC-6 | Supported. Candidate validation tests and V-7 cover required fields, category, finding identity and rejection before a write. |
| AC-7 | Supported. V-7 covers persisted values and preserved history. The strengthened assertions detect loss of update fields. |
| AC-8 | Open. The ignore rule and V-10 support the default log’s Git exclusion. The allow-list and bare-URL check pass, while Markdown evidence links can retain credentials (F-9). |
| AC-9 | Partial. The shared event metadata and README content are present. The developer’s README read remains pending. |

- Recomputed Standard triggers from `cd363ce2b53848084c610983b912f227d510a4d2` to `e73a161`: 517 insertions across telemetry and tests, plus 195 in the task record. The fixes entry and Packet match the 517-line count. Step 2’s 426-line count matches the original Candidate, including its one-line ignore rule. F-7 is a historical test gap closed by the stronger test. F-9 and F-10 establish current test gaps, so the Candidate’s trigger evidence is incomplete. The committed delta changes no workflow contract, manifest or risk path, and shows no weakened, skipped or deleted test or exhausted retry budget. Standard still applies.
- Step 1’s test command and Step 2’s full telemetry suite have applicable author evidence at the Candidate in V-7. The pinned packaging logic passed independently in memory. V-10 supports the manual status comparison for its sample. Those checks leave the behavioral failures in F-9 and F-10 open.
- The committed paths match the task plan. The README documents both commands and the revised log location. Whitespace checks passed. There is no separate checked-in Definition of Done, `AGENTS.md`, `TESTING.md` or `CODE_GUIDELINES.md`. The task’s planned checks supply the applicable completion evidence. The Packet identifies the Candidate and records `CI: none`. The branch has no hosted CI evidence or named verify entry point.

## Checks run

All commands ran from `C:/Users/adria/projects/agent-extensions`.

- `git rev-parse --show-toplevel`, `git branch --show-current`, `git rev-parse HEAD`, and `git --no-optional-locks status --short -uall` · Checkout and status matched at the start and end.
- `git diff --no-ext-diff --no-textconv e0e8ad0 e73a161` and `git diff --no-ext-diff --no-textconv 1699ada 2546978 -- tasks/telemetry-phase-1-baseline.md` · Inspected the corrected hunks and record evidence. Pinned `git show` and `git grep` reads confirmed callers and tests. The post-Candidate diff adds the original review and updates the task record. The telemetry, tests and packaging inputs are unchanged.
- `git diff --no-ext-diff --no-textconv --numstat cd363ce e73a161` · Confirmed the final trigger count. The corresponding comparison through `e0e8ad0` confirmed 426 telemetry and test insertions.
- `git diff --no-ext-diff --no-textconv --check e0e8ad0 e73a161` · Clean. The full task delta and record-only task diff also passed whitespace checks.
- `git check-ignore -v telemetry/.local/events.jsonl` · Matched `telemetry/.gitignore:1`.
- `node --test "tests/telemetry/*.test.mjs"` · Node `v24.22.1`. Twelve tests passed. Seven stopped during setup with `EPERM` from `mkdtemp`.
- `node --input-type=module -` · Compared synthetic inputs across both pinned telemetry revisions. The initial harness could not resolve the older module’s relative `import.meta.url` from a data URL. With the module’s file location supplied in memory, the probe confirmed F-1 through F-5’s original cases and reproduced F-9 and F-10 at Candidate.
- `node --input-type=module -` · Ran the unchanged `checkPlugins` function against Git-backed, in-memory file reads. Both `cd363ce` and `e73a161` passed. This supplies pinned-tree evidence independently of V-9’s working-tree packaging run.

## Not checked

- The seven temp-backed telemetry tests could not execute past setup under the read-only sandbox. V-7 records the author’s 19-test pass on the Candidate. V-8 records the author’s red run against Reviewed.
- The manual import and status comparison was not repeated. V-10 applies to the tested default path and bare URL. The developer’s AC-9 README read remains pending.
- No named verify entry point is available (Q-1). The packaging CLI was not run against the dirty checkout. The pinned in-memory check is reported above.
- Excluded unrelated tracked modifications, deleted tests, and two untracked Markdown files. They touch neither telemetry nor its task record. The review-skill edit was read as the explicitly requested procedure and excluded from the Candidate. No file was created or edited.

Next phase: `/task:review-fixes tasks/telemetry-phase-1-baseline.md reviews/telemetry-phase-1-baseline-recheck.md`, followed by an independent recheck with the original reviewer’s vendor and model.

Review gate: outstanding. F-9 and F-10 keep AC-8 and AC-5 open, and AC-9 still requires the developer’s README read. Task state: Blocked on those closure items.

Coverage: F-1 through F-8 dispositions, corrected hunks and their callers and tests, F-9 and F-10, task-record snapshot changes, AC-1 through AC-9, both step completion conditions, verification applicability, Standard review triggers, scope and final closure evidence.
