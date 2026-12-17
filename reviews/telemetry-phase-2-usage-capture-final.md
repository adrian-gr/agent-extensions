# Final review — Telemetry Phase 2 usage capture

- **Task** `tasks/telemetry-phase-2-usage-capture.md` · **Mode** `final` · **Date** 2026-12-17
- **Base** `24790c72c3c556cfae55cc81c26cbe217b6f4f6c` · **Candidate and task-record snapshot** `6163384ccc6cf173315a0ec177f11431a0b616a3`
- **Lane and trigger** Controlled. The task changes shared hooks, the launcher workflow contract, private telemetry storage and file deletion.
- **Author** Claude, production code. **Reviewer** `codex gpt-6.2-sol/high`, independent of production implementation. Codex authored the FS-1 through FS-7 tests and their DEC-8 adaptation. Review ran in a fresh, enforced read-only context.
- **Expected load** One developer’s local worktree, including overlapping Claude main-loop and subagent requests. **Checkout** `telemetry-phase-2`, clean before and after the review.

## Findings

All findings are in task scope.

### F-1 — Blocker — Retention commands can follow a linked ancestor outside the sessions tree

**Location** `telemetry/telemetry.mjs:489`, `refuseLink`; `:495`, `prune`; `:546`, `enable` and `disable`. **Against** DEC-5, DEC-7 and A-15.

`refuseLink` checks the final path component. If an ancestor such as `~/.claude/telemetry` is a Windows junction or POSIX symlink, its `sessions` child can appear to be a normal directory. `enable` then changes permissions on the target directory, and `disable` or `prune` can delete data there. The existing prune test covers a linked leaf and a linked child.

**Fix** Validate path components through the sessions directory before applying permissions or deleting. Treat dangling links as links and add an ancestor-link regression test. Without this, the retention commands can modify files outside the intended tree.

### F-2 — Blocker — Prune removes unrelated JSON and temporary files

**Location** `telemetry/telemetry.mjs:501`, `prune.walk`. **Against** DEC-5 and step 7.

The recursive walk selects any old file ending in `.json` or `.tmp`. An old `settings.json` in a session folder, or an old JSON file under an unrelated subdirectory, is eligible for deletion. The test only checks that `keep.txt` survives.

**Fix** Select the writer’s request and temporary filename patterns inside validated session directories. Add an old unrelated `.json` and `.tmp` to the test. Without this, a normal prune can delete files it did not create.

### F-3 — Blocker — Windows can report an unverified directory as owner-only

**Location** `telemetry/telemetry.mjs:157`, `makePrivateDir`; `:169`, `broaderAccess`; `:546`, `enable`. **Against** AC-7, DEC-6 and DEC-7.

On an existing sessions directory with an explicit grant to another principal, `/inheritance:r` removes inherited entries and `/grant:r` replaces grants for the named principals. The other explicit grant can survive while `enable` prints `owner-only`. Separately, `broaderAccess` allows PowerShell ACL-read errors to be nonterminating. An ACL read can fail, yield no matching rules, and leave the final JSON command successful.

**Fix** Verify the resulting ACL before reporting successful enablement and refuse an unsafe existing directory. Make ACL inspection errors terminate the check and refuse the affected destination. Cover an existing explicit grant and an ACL-read failure. Without this, collection or import can proceed without the approved access guarantee.

### F-4 — Blocker — A diagnostic failure can escape both telemetry hooks

**Location** `plugins/codex-collaborator/hooks/telemetry/register.ts:52`, `telemetryLine`, and `:64`, `turn.step`; `plugins/codex-collaborator/hooks/band/register.tsx:124`, `prompt.submit`. **Against** AC-9 and DEC-8.

Both capture handlers call `$.ui.log` inside their catch blocks without protecting the diagnostic itself. An in-memory probe forced `session.id` and then `ui.log` to throw. Both hooks rejected. `turn.step` lost the downstream result after delegation had completed. The band retains its `.catch`, but that fallback forwards the original input and loses the band context on this path.

**Fix** Make telemetry diagnostics best-effort, including synchronous throws and rejected promises, and preserve the original downstream result and band context. Extend FS-1 to fault the diagnostic sink. Without this, a telemetry failure can change the turn or prompt path.

### F-5 — Blocker — A valid agent identifier can lose a Claude usage row

**Location** `telemetry/telemetry.mjs:391`, `validRequest`, and `:416`, `claudeSnapshot`. **Against** AC-3 and AC-4.

The approved identifier pattern accepts `constructor`. With `rows = {}`, that identifier resolves to an inherited property, so the row initializer never runs. The request is missing from the serialized rows and from the session total.

**Fix** Use a `Map` or a null-prototype object for rows and test a validated identifier that matches an inherited property. Require string identities before applying the regular expressions in the writer and importer so coercible values cannot become row keys. Without this, accepted requests can disappear from accounting.

### F-6 — Blocker — One run can make its own key appear shared

**Location** `telemetry/telemetry.mjs:258`, `linkEvents`, and `:468`, `summarize`. **Against** AC-4.

A single run can name the same Claude session with two different agent qualifiers. The two links receive distinct event IDs. `summarize` counts those IDs and marks the key shared even though both links have the same `run_event_id`. An in-memory probe returned `shared: true` for that case. The token total still counts the key once.

**Fix** Derive sharing from distinct `run_event_id` values per key. Test one run with two qualifiers, then a second run naming the same key. Without this, sharing status misrepresents which runs name the key.

### F-7 — Blocker — An unreadable Claude request is reported as missing or silently omitted

**Location** `telemetry/telemetry.mjs:398`, `claudeSnapshot`; `tasks/telemetry-phase-2-usage-capture.md:581`, step 7. **Against** AC-5 and the step 8 ruling.

When `readdirSync` fails, the adapter returns `unreadable` as approved for the regular-file fault. When listing succeeds but reading a request file fails, the exception is treated as invalid JSON. A session with only that file becomes `not_found`. A session with another readable request emits partial totals without a key-level unreadable reason. The step record’s claim that a read error gives `unreadable` is too broad.

**Fix** Distinguish filesystem read errors from JSON and schema errors. Preserve `not_found` for an absent source and report `unreadable` for a source the importer cannot read. Test a listable session containing an unreadable request. Without this, an access failure looks like missing data or a usable total.

### F-8 — Blocker — Unknown provider records are skipped without being counted

**Location** `telemetry/telemetry.mjs:302`, `usageTasks`, and `:367`, `codexSnapshot`; `tests/telemetry/phase2.test.mjs:386`, importer privacy test. **Against** AC-5.

The Codex loop ignores unfamiliar record types. The import summary reports Claude duplicates, temporary files and invalid requests, but has no unknown-record count. The privacy fixture appends a `response_item`, yet never asserts a skip count.

**Fix** Count unknown provider record types in the usage summary without retaining their payloads. Add an explicit unknown-type fixture and assert the count and unchanged usage. Without this, provider format drift is invisible in the summary.

### F-9 — Blocker — The parser attributes identifiers found after the evidence suffix

**Location** `telemetry/telemetry.mjs:43`, `parseIdentifiers`; `plugins/task/references/workflow-contract.md:263`, `Runs`. **Against** AC-4, AC-8 and A-8.

The format places identifiers at the start of field 4, followed by optional evidence. The parser scans every semicolon-delimited segment. An in-memory probe with a URL first and a Codex identifier afterward returned a usage key. A legacy evidence field can therefore acquire usage for a thread that the run did not name in the identifier position.

**Fix** Parse the leading identifier sequence and stop at the evidence suffix. Keep whole-field refusal for malformed identifiers in the identifier sequence and preserve legacy evidence handling. Without this, evidence text can attach usage to the wrong run.

### F-10 — Blocker — The live launcher missed the healthy main-loop run

**Location** `tasks/telemetry-phase-2-usage-capture.md:609`, V-25; `tests/fixtures/plugin-workflows/collaborator-evals.md:61`, case 44; retained `telemetry-step8/s1/agent-extensions/tasks/fixture-controlled.md:89`. **Against** AC-8.

The healthy fixture records two Codex reviews and the Claude subagent. It has no main investigation `Runs:` entry. The fault fixture records its main, subagent and Codex runs, and the collection-off fixture records one investigation without a Claude ID. Those outcomes leave the healthy case incomplete. The artifacts also do not establish case 44’s replay behavior. No live result exercises the `2c6fb33` wording.

**Fix** Address the omitted main-loop record and verify cases 44 and 45 against the current contract, including replay. Without this, a successful investigation can complete without an attributable run. A-4 remains a separate developer decision.

### F-11 — Major — The provider note leaves required AC-1 facts implicit

**Location** `telemetry/providers.md:7`, verification basis; `:10`, Claude Code; `:38`, Codex CLI; `tasks/telemetry-phase-2-usage-capture.md:21`, installed Codex version and Claude transcript location. **Against** AC-1.

The note names Claude Code 2.1.347 but omits Codex CLI 0.169.0. It describes the Claude sidecars but omits the native transcript path and does not state sidecar retention or mark native retention unknown. The developer read is still pending. The recorded or inspected sample shapes support the fields and cumulative behavior, with overlap appropriately marked unknown where needed.

**Fix** Add both versioned source locations, distinguish manual sidecar retention from unknown native retention, and record the developer read. Without this, AC-1 remains open even with passing adapter fixtures.

### F-12 — Major — Two security assertions can pass for the wrong reason

**Location** `tests/telemetry/phase2.test.mjs:493`, sidecar ACL warning, and `:522`, prune link refusal. **Against** FS-5 and the test-integrity gate.

The ACL warning test matches a loose stderr pattern without requiring command success or imported usage. An `Access denied` error mentioning the sidecar path can satisfy it. The two link-refusal assertions accept any nonzero exit from the faulted commands, including an unrelated failure before the link check.

**Fix** Require successful usage plus the exact ACL warning and expected snapshot. Require the link-specific refusal for direct and nested links, and verify an eligible in-tree file survives the nested refusal. Without this, a green result can conceal a broken warning or refusal path.

### F-13 — Major — Integration rollback is incomplete, and full rollback predates the last contract change

**Location** `tasks/telemetry-phase-2-usage-capture.md:624`, V-26, and `:632`, V-27; `plugins/codex-collaborator/hooks/telemetry/register.test.ts:1`, retained module tests.

I confirmed that the integration rollback restores the band-only manifest, leaves the telemetry tests in place after removing their module, and records the failed launcher line with `claude session unknown`. The full rollback’s tracked tree matches Base outside `tasks/`, and its two saved logs match on all four events excluding timestamps. Both clones start at `453ce69`. Their revert lists therefore omit the final contract change at `2c6fb33`. That forward clarification also disappears under a complete integration rollback.

**Fix** Document the additional test-file removal and include `2c6fb33` in rollback from this Candidate. Verify the band suite and the Phase 1-form launcher record after rollback. Without this, the current rollback procedure leaves failing tests or residual integration behavior.

### F-14 — Major — The task record cannot serve as the final evidence index

**Location** `tasks/telemetry-phase-2-usage-capture.md:5`, Handoff; `:432`, Approval Record; `:604`, step 8 risk; `:634`, Remaining work; `plugins/task/references/workflow-contract.md:213`, Packet.

Handoff says `Candidate: none` and lists only Q-7 under Open. The Approval Record still says negative tests are pending, although step 2 records their authorship and commits. Step 8 leaves plugin override unverified at line 604 and records it as observed at line 610. Remaining work lists a general scratch rollback after V-27 records a completed full-rollback check. The task has no Packet or direct AC-to-result links. All nine AC checkboxes are open, which is appropriate given the evidence gaps.

**Fix** Refresh Handoff, Approval Record, Remaining work and Packet against the actual Candidate and checks. Link each AC to its results, distinguish attempted from satisfied checks, and record the CI and verify status. Without this, the launcher can reuse stale or partial evidence as though it met the final gate.

### F-15 — Nit — The committed whitespace check fails

**Location** `plugins/codex-collaborator/hooks/telemetry/register.test.ts:305`; `tasks/telemetry-phase-2-usage-capture.md:523`, V-9.

`git diff --check` reports a new blank line at EOF on the final delta and at line 294 on the step 2 committed delta. V-9 was a precommit check, so it does not establish a clean committed diff.

**Fix** Remove the extra blank line and record the check against the committed revision.

## Acceptance and verification coverage

| Criterion | Evidence and disposition |
|---|---|
| **AC-1 — Provider note** | **Open.** Checked the note, fixtures, and metadata from three V-25 Codex rollouts. Their session IDs match, all three contain model and effort fields, and their cumulative records have the six documented counters. V-12 and V-19/V-24 support the synthetic shapes. The documentation and developer read remain incomplete under F-11. |
| **AC-2 — Codex usage** | **Supported for the reviewed paths, with the full rerun blocked.** V-12 at `d06177d` covers last-cumulative-only and lookup failures. V-19/V-24 cover the resulting implementation, and V-25’s rollout metadata independently corroborates the input shape. The adapter projects the last cumulative counters and ordered recognized settings. F-9 leaves end-to-end attribution open. |
| **AC-3 — Claude per-request usage** | **Open.** V-17/V-20 support writer identity and write behavior. V-19/V-24 cover request dedupe by `(agent, turnId, index)`, null usage and an empty source. V-25 records healthy and faulted imports. F-5 loses a valid row, and F-7 misreports request read errors. |
| **AC-4 — Keys, rows and sharing** | **Open.** V-19/V-24 cover mixed provider totals, separate Claude rows, duplicate requests and sharing across separate task imports. The ordinary totals are over distinct keys. F-5, F-6 and F-9 leave row, sharing and attribution failures. |
| **AC-5 — Explicit missing data** | **Open.** V-11/V-12 and V-19/V-24 cover unlinked and malformed identifiers, ambiguity, ID mismatch, absent sources, unreadable Codex input and null counters. The approved `not_found` expiry ruling and the step 8 regular-file `unreadable` ruling are implemented. F-7 and F-8 remain. |
| **AC-6 — Idempotence and latest snapshot** | **Supported by static review and prior applicable evidence.** V-12, V-19/V-24 and the tests cover unchanged and grown sources, a coverage-only change, and restoration of an older state. The snapshot chains to the previous event and `summarize` uses the last snapshot per key. The README assertion passed on Candidate. The fixture-backed rerun remains blocked. |
| **AC-7 — Privacy and retention** | **Open.** V-5 is a Windows ACL baseline. V-11, V-17 and V-19/V-24 cover the recorded ACL and projection cases. The new sidecar and usage snapshot paths project counters and metadata, and the hook diagnostics use fixed messages. `usage` also retains the approved Phase 1 evidence-import path. F-1 through F-3 and F-12 remain. The POSIX checks have no executed result. |
| **AC-8 — Launcher and compatibility** | **Open.** V-3/V-8/V-10/V-13/V-19/V-24 support Phase 1 compatibility. The 21 original tests have zero deletions or edits. The tracked legacy fixture and the four well-formed retained `Runs:` events match the pinned parser on stable event fields. Approved malformed-identifier handling and body-free diagnostics intentionally differ. V-18 and Candidate validation establish the hook layout. V-25/V-26 leave F-9 and F-10 open. |
| **AC-9 — Fail-open behavior** | **Open.** V-17/V-20 cover the recorded write, rename and session-ID faults. V-25 shows real capture failures with matching recorded band, approval-gate and fixture-test outcomes, plus a completed Codex dispatch. The fixed review-record comparison remains partial under A-4. F-4 demonstrates an additional failure path. |

**Result provenance.** V-1–V-5 are Base prerequisites and observations. V-6–V-9 belong to the tests-only revision or its precommit tree. V-6/V-7 establish expected red at that stage, with the original module fakes also needing correction, so they do not prove that the final tests detect every regression. V-10–V-13 are scoped checks at `bad0583` and `d06177d`. V-14/V-15 are failed uncommitted experiments that motivated DEC-8. V-16–V-18 apply to the adapted hooks at `57717a1`. V-19–V-22 apply to `e215dc6`, with the two POSIX skips explicit. V-23/V-24 apply to `25bfda6`. The Node and hook test inputs are unchanged since their recorded runs. The launcher’s contract input changed at `2c6fb33`, so V-25 cannot establish live behavior for that wording. V-26 is a partial rollback result. V-27 establishes the historical full rollback described in F-13. These historical passes are author-reported except where independently corroborated above or below.

## Scope, decisions and test integrity

- All 18 changed paths map to Expected Scope, the Files list, the step 2 test record or the approved DEC-8 deviation. The Files list omits the literal path `tests/telemetry/phase2.test.mjs`, which step 2 explicitly names and authorizes. Both DEC-8 paths, `hooks/register.ts` and `hooks/band/register.tsx`, are recorded. No dependency or version manifest changed.
- `24790c7` records approval of its parent `0b3f0f5`. DEC-3 through DEC-5 are reflected in the per-request sidecar design and opt-in lifecycle. DEC-6 and DEC-7 are reflected in the implementation with the enforcement defects above. DEC-8’s single entry, band `.catch` and separate `turn.step` registration are present. The `not_found` and `unreadable` rulings are honored for their specified cases. The approved `unknown` sentence is present and synchronized. **A-4 remains with the developer.** The fixture records agree on the outstanding gate and F-1, and differ in wording and additional findings.
- I found no deleted or weakened Phase 1 assertion and no new skip introduced to make a test pass. The platform-specific skips were present in the original negative-test commit. The Codex-authored DEC-8 adaptation retains runtime assertions, corrects the test-kit mock responses and checks the new registration layout. F-12 identifies assertions that can pass for unrelated failures.

## Checks run

Commands ran from the named worktree unless accessing the retained scratch artifacts.

| Check | Result |
|---|---|
| `node --test "tests/telemetry/*.test.mjs"` | **16 passed, 29 blocked by `EPERM` creating fixture temp directories, 2 POSIX skips.** The runner returned exit 1. The blocked tests did not reach their behavioral assertions. |
| `node tests/packaging/check-plugins.mjs` | **Passed** on Candidate, including generated contract consistency. |
| Bundled Claude Code 2.1.347 `plugin test plugins/codex-collaborator` | **6 passed, 13 blocked** by `EPERM` creating the runner’s temp directory, exit 1. All 10 telemetry tests were among the blocked cases. |
| Bundled Claude Code 2.1.347 `plugin validate plugins/codex-collaborator` | **Passed with warnings.** The validator found the single entry, `turn.step` and the band’s catch. It reported six TypeScript diagnostics in the new telemetry tests, plus existing band and packaging warnings. |
| `git diff --no-ext-diff --no-textconv --check 24790c7..6163384` | **Failed** on the EOF blank line in F-15. Starting and ending `git --no-optional-locks status --short --branch -uall` were clean. |
| Read-only Node probes and scratch-artifact inspection | Reproduced F-4, F-6 and F-9. Compared legacy events in memory. Confirmed the V-25 fixture run records and fault diagnostics, both rollback histories, and the four-event V-27 log match. The owner-only usage log and some V-26 output logs were inaccessible. |

## Not checked

- A passing full suite on a writable test host, the two POSIX FS-5 checks, the developer’s provider-note read, live launcher replay on the current wording, and rollback from the present Candidate.
- The owner-only V-25 derived log and the inaccessible V-26 comparison output. The scratch artifacts support the available fixture and diagnostic observations.
- Candidate CI and merge approvals. No `AGENTS.md`, `CODE_GUIDELINES.md`, `TESTING.md` or named verify entry point was found in the worktree.

## Proposed changes to the definition

None. The approved decisions and pending A-4 ruling are sufficient to evaluate the findings.

**Suggested save path** `reviews/telemetry-phase-2-usage-capture-final.md`  
**Next phase** `/task:review-fixes tasks/telemetry-phase-2-usage-capture.md reviews/telemetry-phase-2-usage-capture-final.md`, followed by the required independent recheck.

Review gate: outstanding — confirmed blockers, incomplete AC-1 and launcher evidence, pending A-4 ruling, incomplete Candidate rollback, and unavailable full suite results.

Coverage: All 18 changed paths, AC-1 through AC-9, V-1 through V-27, FS-1 through FS-7, Controlled approval and scope, and the final task record.
