# Task record

Where facts live, who writes them and how to keep the file small. The task file is the only memory between sessions, so a fresh session must be able to continue from it alone.

## Project docs

Find each doc at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. The PRD is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; without that line, look for `PRODUCT_REQUIREMENTS.md` like any other doc.

## Reading

Every model request re-reads the whole conversation, so each round trip and large read is paid for again by every later request.

- Read `## Handoff` first and follow its `Read first` links. Then read only the sections the phase needs, found by heading, each once. Read a short task file whole.
- Read long code and test files by the ranges the step or finding points to.
- Batch independent reads and searches into one message. Chain commands that need no judgment between them into one command, such as format, fast Verify and `git add`.
- Update the record with targeted edits. Never generate a script that rewrites the task file.

## Who writes what

One invocation owns a phase. Don't start a parallel workflow over the same record. Use the repository's own template and field names; when a field below is missing, add it under the closest heading.

| Phase | Writes |
|---|---|
| Definition | Goal through Open Questions, and the lane and next action in Handoff |
| Investigation | The investigation fields and Handoff |
| Implementation, review fixes | The [result fields](#result-fields), Handoff and Packet |
| Audit, review, recheck, next | Nothing. The session that launched them saves what they return |

**Saving a review.** When findings need action, the launcher saves only the review file, uncommitted; review fixes commits it with the record of its fixes. Otherwise, a clean recheck included, the launcher fills the Packet's `Review:` line, refreshes Handoff and commits both with the review file in one record commit.

**Lightweight** has a one-line spec and a one-line result with the check, the checked revision and the outcome. No template, Handoff, Packet or record commit, unless the repository requires them. Record authorization, checkout or a blocker only when a safe handoff needs it.

**No task record.** Keep a transient handoff in chat: objective, scope, checkout, planned checks, approval and outcome. Don't invent a task file or an approval. The same review and approval gates apply; if one needs durable evidence and the project has no place for it, ask where to record it.

## States

Report the task state by name. A phase result alone never advances it. When Base or Candidate changes, reassess the affected checks and review evidence first.

| State | Evidence |
|---|---|
| In progress | Definition, investigation or implementation is underway |
| Candidate | Implemented, relevant checks passed, diff self-reviewed, Base and Candidate recorded |
| Ready for human | Required review and recheck complete, dispositions resolved, Packet complete. CI may still be running |
| Mergeable | Read on the PR: required CI passes for the exact candidate as merged into the current base. Manual checks passed or have an authorized exception, and required approvals are recorded. Needs no commit |
| Decision needed | Paused on a developer decision. Name the question and what it blocks |
| Blocked | Name the missing prerequisite or failure and the next action |

## Result fields

- **Execution Approach:** the authorized scope with the developer's instruction and date, if not already there.
- **Implementation Plan:** the step's status only. `Implemented`: the completion condition holds and the required automated checks pass. `Verified`: every check required for it passed, manual ones included. `Blocked`: with the reason.
- **Step Results:** one `Step N — Outcome` entry per step, starting `Base: <sha> · Candidate: <sha>`. Update it instead of adding a second one. It also holds retry attempts, negative tests and review triggers.
- **Verification Results:** one line per check, naming the commit it ran at. Update the line when the check reruns at a new Candidate. A result that proves something on its own commit, such as a regression test failing on the old code, keeps its own line.
- **Acceptance Criteria:** check one only when linked results establish its full outcome. Uncheck it when that evidence goes stale.
- **Remaining Work:** a short list in priority order, each item with its owner and what would unblock it.
- **Scope Deviations:** each scope change, with its reason and authorization.
- **Risks / Decisions:** a new `DEC-x` or `Reclassify`, as pending.

```markdown
- **V-3 · Step 2 · widget tests** · 2026-12-11 · at `e4f5a6b` · `cd auto-store-clients && flutter test test/scan/` · Passed (14 tests).
- **V-4 · Step 2 · manual smoke, customer iOS** · Pending · Owner: developer · Device: as named in Testing · Check: an unknown barcode shows "Product not found" and the scanner resumes.
```

Propose changes to any other section in the report.

## Record size

State each fact once and link to it from anywhere else.

- **Leave out** command output, logs, implementation code, and diagnostic mutation runs that changed no test.
- **Plan:** a folded audit item keeps one line with its verdict and subject. A decided `DEC-x` keeps the chosen option and reason. Trim before asking for approval, never after: the [Controlled gate](lanes.md#controlled-gate) compares approved steps with current ones.
- **Always keep:** Base and Candidate, the approved plan revision, approval evidence, finding dispositions, retry attempts and a regression test's failing run.

## Handoff block

Keep it under the task title or in the template's Handoff field. Every phase that writes the record updates it in the same commit, including on `Blocked`. If it disagrees with the record, the record wins; report the stale block. Auditors and reviewers read Handoff and Packet last, as author claims to verify.

```markdown
## Handoff
Lane: <lane>   Base: <sha | none>   Candidate: <sha | none>   Worktree: <path>
Done: <criteria with linked evidence>
Next: <one next action and its verification command>
Open: <pending decisions or blockers, not pending merge CI | none>
Read first: <instruction sections and canonical example paths>
```

`Next` and `Open` summarize Remaining Work and link to it.

## Packet

The one-screen PR description, written at the final Candidate as its own `## Packet` section after Step Results. Keep the line formats: telemetry reads them.

```markdown
## Packet: <task> — <lane>
Candidate: <sha>
CI: see PR checks

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| <criterion> | <test or probe> | <result or n/a> | <result and evidence link> |

Risk paths and test integrity: see PR checks | <local fallback result>
Files outside plan: none | <path — reason>
Review triggers: <trigger · evidence> | none
Review: pending | self | <vendor, model/effort, verdict and evidence link>
- <finding> → <disposition>
First pass: verify <yes | no | pending | unavailable>, review <yes | no | n/a> · Human minutes: spec <n> / review <n> / rework <n> | not recorded

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <checks and owners>
```

- **Candidate** is the verified change commit. Name the PR head too if it differs.
- **CI** stays fixed; write `CI: none` only without hosted CI. Label a local fallback as agent-reported and unverified by CI.
- **Completeness:** the repository's Packet check should reject missing AC checks and unexplained integrity items or out-of-plan paths. Without such a check, record the gap and keep machine readiness outstanding.
- **First pass:** the first required verify result for the first proposed Candidate, and whether the first full review had zero Blockers and Majors. If history can't retain the first verify result, record its check, SHA and outcome before retrying.
- **Human minutes:** ask the developer before the last record commit. Never estimate.
- Leave an unknown value as `pending` or `not recorded`. Don't make a commit only to fill it in later; the telemetry import also reads an uncommitted edit.
- **After fixes,** refresh the affected lines, relink current evidence and mark stale evidence.
