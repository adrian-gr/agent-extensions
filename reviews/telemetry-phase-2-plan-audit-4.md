# Plan audit 4: tasks/telemetry-phase-2-usage-capture.md

- Subject: plan revision 4 `fe7482b5d75886ff6518b2662a83749f8ffb5f6c` · Prior audits: `reviews/telemetry-phase-2-plan-audit.md`, `-audit-2.md`, `-audit-3.md` · Date: 2026-12-17
- Auditor: Codex gpt-6.2-sol (config default), fresh read-only context, thread `01a2846a-a5a6-7c42-8192-792ae4684f12` · Plan author: Claude claude-opus-5-5

ISSUES

1. **A-1 · Blocker · Resolved · Accounting and Step 7.** Claude requests partition into agent rows, run links confer no ownership, and totals count each provider key once. The mixed fixture checks rows, keys and the distinct-key total against the narrowed AC-4.

2. **A-2 · Blocker · Resolved · Identifiers, First probe and Step 8.** The plan retains the early probes for the actual subagent ID and background Codex thread ID, then checks the identifiers on recorded runs. The approved AC-4 revision removes parent attribution.

3. **A-3 · Blocker · Resolved · Writer, First probe and FS-1/FS-2.** Unique temporary files isolate overlapping attempts. The checks cover concurrent publication, interruption and retry, and rejection of the temporary write separately from rename.

4. **A-4 · Major · Not resolved · Step 8 and FS-7.** The fold adds a real write fault with collection enabled, confirms the fault fired, preserves Codex usage import and exercises a denied approval gate. Any returned review verdict still passes the check, and the standalone `node --test` assertion can pass even if the workflow misrecords its result. Feed a fixed verdict through the launcher’s result handling and assert both the recorded verdict and the recorded verification result in the control and fault cases.

5. **A-5 · Major · Resolved · Codex adapter, AC-5 and Risks / Decisions.** The recorded developer ruling covers a missing source whose expiry cannot be established. The fixture checks `not_found` with unknown retention, and the plan requires a reason for each unavailable counter.

6. **A-6 · Major · Resolved · Provider semantics, Identifiers and Steps 3/5.** The restored fold accepts numeric Claude effort, preserves counters when settings are invalid, specifies the Claude cache subsets and retains ordered Codex model/effort pairs. Unverified Codex overlap stays unknown.

7. **A-7 · Major · Not resolved · Identifiers, Privacy, Step 0 and FS-5.** The Claude model pattern and Codex fallback accept provider-shaped secret strings and retain them. The Windows preflight checks directories only, so an existing destination file with its own broader ACL can pass preflight. Use recognized provider values or store `null` with a reason, check the actual destination file and directory before writing, and add fixtures for a shape-valid secret and a permissive existing destination.

8. **A-8 · Major · Resolved · Identifiers, Step 4 and FS-6.** Extraction again reads the original evidence field before URL sanitization. The CLI fixture checks both outputs, and the write-once rule preserves the IDs of previously imported lines.

9. **A-9 · Major · Resolved · Clean verification, Steps 0/2 and Approval record.** The separate worktree isolates the dirty checkout from the implementation and verification inputs. Separate index and worktree evidence, paired manifest updates and the approved-step comparison remain in the plan.

10. **A-10 · Major · Not resolved · Step 9 and `telemetry/telemetry.mjs:24`.** The rollback now exercises the restored launcher and all three retained identifier forms. Its reference is still the pre-rollback Phase 2 import. Phase 1 preserves an identifier-only field as `evidence_ref`, while the Phase 2 extraction rule sanitizes the remainder after removing identifiers. The stable-field comparison can therefore fail after a correct rollback. Generate the expected run events with the pinned Phase 1 importer on the same retained fixture, preserve the project and task paths, and compare the reconstruction with that reference.

11. **A-11 · Major · Resolved · Two commands and Step 4.** The same-task CLI check retains separate Phase 1 `import` and opt-in `usage` paths, checking legacy event counts and one `no_identifier` link per legacy run.

12. **A-12 · Major · Resolved · Steps 0–2, Base column and DEC-5.** The opt-in decision is recorded, synthetic prerequisites are separate from enabling collection, and legacy compatibility passes are distinguished from new behavior failures. The implementation vendor still needs to be bound as described in A-19.

13. **A-13 · Major · Resolved · Accounting and Step 7.** Sharing derives from links across separate imports. Comparing with the latest snapshot and including its ID in the next event ID allows an earlier state to become current again. Both cases and the mixed distinct-key totals have explicit checks.

14. **A-14 · Major · Not resolved · Accounting, AC-5 and FS-3.** Identity deduplication and the mixed reported/null fixture address duplicate requests and partial sums. The plan still leaves the counters of a row or session with only null-usage requests unspecified. A reducer initialized to zero could pass the mixed fixture while reporting zero for wholly unavailable usage. Specify `null` with `not_reported` when no request reports a counter, and add an all-null row and session fixture.

15. **A-15 · Major · Resolved · DEC-5 and Step 7.** The approved prune command is in the numbered plan. The checks cover age, preservation of provider logs and the derived log, and refusal of links and paths outside the sidecar directory.

16. **A-16 · Major · AC-8/AC-9, FS-1/FS-4 and Step 8.** The hook test checks that `$.session.id()` rejection leaves the prompt unchanged. FS-4 starts from an already-recorded line, and the real write-fault session expects the Claude ID to remain available. All checks could pass while the launcher drops a run when its ID lookup fails. Add a launcher case that forces ID lookup failure and checks that the phase completes, exactly one run line lands without the ID, and `usage` reports `no_identifier`.

17. **A-17 · Major · Two commands, Identifiers and Step 4.** One clause says `usage` reads run events and another says it reads the task files. The only CLI test runs `import` first, so it cannot detect links pointing to absent run events when a developer invokes the advertised `usage <task.md>` command against a fresh log. Define whether `usage` creates the prerequisite run events or requires a prior `import`, and check the fresh-log case.

18. **A-18 · Major · First probe and Step 1.** The early probes check `agentId`, writes and Codex thread discovery, but never check that the telemetry module’s `prompt.submit` context reaches the launcher alongside the existing band context. Step 8 is the first planned end-to-end check of the Claude session-ID path required by DEC-1. Add that check to Step 1, match the ID against the sidecar namespace, and constrain the transcript comparison to message IDs and counters to respect the content boundary.

19. **A-19 · Major · Step 2 and Approval record.** The plan assigns negative tests to Codex without assigning the production changes to Claude or making developer approval of those tests mandatory if Codex implements. The Controlled authorship gate can therefore appear satisfied even if one vendor writes both. Bind the implementation vendor in the approval record and require developer approval of the tests as written wherever the vendors coincide.

20. **A-20 · Minor · AC-6, Accounting and Step 7.** The snapshot checks can pass without the required README explanation. Add a Step 7 check that the README states that the latest snapshot per key wins and that superseded snapshots are excluded from totals.

**Not checked** — No tests, hooks or launcher evals ran. `claude` did not resolve on the audit shell’s PATH. Runtime module behavior, filesystem permissions, provider retention and Codex counter overlap remain unverified. The installed Claude declarations confirm `agentId`, `model`, optional string or numeric effort, nullable `TurnUsage` and `$.session.id()`. One Codex rollout was inspected for structural field names only.

Coverage: Verified `C:/Users/adria/projects/agent-extensions`, branch `telemetry-phase-1` and HEAD `fe7482b5d75886ff6518b2662a83749f8ffb5f6c` at entry and exit. Audited revision 4 against the `29af975` definition, all three prior audits, AC-1–AC-9, DEC-1–DEC-5 and the A-5 ruling, FS-1–FS-7, scope, rollback, the design and committed Phase 1 sources. The working tree was preserved. Controlled source edits remain **Blocked** pending folds or developer waivers and explicit developer approval of the resulting audit-record commit.
