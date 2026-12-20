# AI workflow telemetry and continuous improvement

**Status:** Phases 1–2 and the phase 3 Packet import implemented in [`telemetry/`](../telemetry/README.md); the rest of phases 3–6 proposed  
**Scope:** `adrian-gr/agent-extensions`, and projects using its plugins with Claude Code, Codex or both.  
**Basis:** Repository snapshot `cfe7e7233426a8c3394a9d1d53672f7231c645ec`; `workflow-improvements/AI_WORKFLOW_IMPROVEMENTS-v2.md`, especially §8 (Learning ratchet) and §9 (Measure and evaluate).

## 1. Objective

Build a lightweight feedback loop that measures what the AI workflow actually costs, what goes wrong, and whether changes improve it.

The objective is **more correctly completed tasks per unit of AI usage and developer time**, not simply fewer tokens or shorter Markdown files.

The system should answer:

- Which tasks, skills, phases, vendors, models and reasoning settings consume the most resources?
- How much usage goes toward useful work, reviews, retries and corrections?
- Which problems recur, and which safeguard should have prevented them?
- Does using a second vendor provide enough additional defect detection to justify its cost?
- Do shorter skills and conditional references preserve performance while reducing consumption?
- Which workflow changes should be adopted, revised or rolled back?

Keep instrumentation deterministic, local by default, and unobtrusive. Do not have an AI continuously monitor logs or generate a narrative report after every task.

## 2. Build on the existing workflow

The repository already has a useful foundation:

- The final Packet records first-pass verification and review, and developer-reported human minutes (`plugins/task/references/workflow-contract.md`, Packet).
- Review documents, verification evidence and retry histories provide structured inputs for problem tracking.
- v2 already specifies a findings log, an evaluation set, and an evidence-based adoption rule.

Do not introduce a second manually maintained task record. The task record stays the human-readable source of workflow evidence; telemetry is its machine-readable companion, linked by task path.

**Runs come from host logs, not task records (decision, 2026-12-19).** Agents did not reliably write `Runs:` lines, so the `task` and `codex-collaborator` skills no longer record runs, and the Packet no longer carries usage. `telemetry/telemetry.mjs collect` builds one row per run from Claude Code transcripts (skill invocations, `main` work, subagents) and from Codex rollouts and job state. Nothing is written during the work. A run that cannot be linked to a task or parent keeps those fields empty rather than guessed. See [telemetry/README.md](../telemetry/README.md) and [providers.md](../telemetry/providers.md).

## 3. Architecture

```mermaid
flowchart TD
    A[Task or delegated agent run] --> B[Host logs and workflow evidence]
    B --> C[Deterministic collector]
    C --> D[Local JSONL rows]
    D --> E[Deterministic report and CSV export]
    E --> F[Periodic workflow analysis]
    F --> G[Small proposed improvement]
    G --> H{Developer approval}
    H -->|Approved| I[Implement and run targeted evaluations]
    H -->|Rejected| D
    I --> J{Quality and efficiency improved?}
    J -->|Yes| K[Adopt and record result]
    J -->|No| L[Revise or roll back]
    K --> D
    L --> D
```

Repository layout:

```text
telemetry/
  README.md                    # commands, columns, how to read the report
  providers.md                 # which host log fields are read, and their meaning
  telemetry.mjs                # config, collect, import, finding, report, export
  workflow-baseline.mjs        # read-only totals over a date window

tests/telemetry/               # synthetic fixtures only
  telemetry.test.mjs
  workflow-baseline.test.mjs
```

The tools stay outside the instructions agents load routinely. Split the script only once its responsibilities justify it.

Data lives in one private directory outside any repository, set once with `telemetry.mjs config --dir` and shared across projects: `runs.jsonl`, `tasks.jsonl` and `findings.jsonl`. All are append-only; the latest row per ID wins. A central database or dashboard is unnecessary initially.

## 4. What to collect

### 4.1 Agent execution and consumption

| Field | Purpose | Status |
|---|---|---|
| Schema version, run ID, parent run ID | Schema evolution, deduplication, agent hierarchy | Collected |
| Project, task ID, step, attempt | Link work across phases, vendors, retries and subagents | Collected; `attempt` computed at report time |
| Workflow version | Compare workflow variants | Collected as `<plugin>@<version>` of the skill that ran (see §7) |
| Lane, phase, skill | Identify where consumption and failures occur | Collected |
| Effective vendor, model, effort, Claude Code version | Assess routing and model-selection decisions | Collected |
| Input, cache-read, cache-write, output and reasoning tokens when reported | Measure observed AI work without guessing | Collected; Claude excludes the app's own side calls |
| Provider allowance or billed cost | Assess practical subscription or financial impact | Not available from host logs |
| Start, end, duration, outcome | Track latency, failure, cancellation and completion | Collected; `outcome` for Codex only, as Claude transcripts record none |
| Usage source and coverage | Establish provenance and completeness | Collected |
| Verification/review results | Connect spending with actual quality | Not collected yet (see §4.3) |

The columns and their meaning are listed in [telemetry/README.md](../telemetry/README.md#run-columns). Example run row (illustrative values, not measured data):

```json
{
  "schema_version": 1,
  "run_id": "codex:0199a1b2-example",
  "parent_run_id": "claude:5f3e-example:2",
  "project": "automated-store",
  "task_id": "tasks/as-59-checkout.md",
  "lane": "standard",
  "phase": "implementation",
  "skill": "codex-companion",
  "step": "step 2",
  "attempt": 1,
  "workflow_version": "task@1.4.0",
  "claude_code_version": null,
  "vendor": "codex",
  "model": "example-model",
  "effort": "medium",
  "started_at": "2026-12-16T17:53:00.000Z",
  "ended_at": "2026-12-16T18:00:00.000Z",
  "duration_s": 420,
  "outcome": "completed",
  "input_tokens": 20000,
  "cache_read_tokens": 12000,
  "cache_write_tokens": null,
  "output_tokens": 6200,
  "reasoning_tokens": null,
  "requests": null,
  "source": "codex-rollout",
  "coverage": "complete"
}
```

**Accounting rules**

- Prefer actual host-reported usage; use run counts as a fallback proxy, not as tokens.
- Capture parent and child relationships. Every row is exclusive: skill runs and `main` split a session's requests between them, and subagent and Codex runs carry only their own requests. Rows of one vendor can be summed without double counting. If coverage is uncertain, report it.
- Document each provider's semantics. Cached input may be a subset of input, and reasoning tokens may be a subset of output. Do not blindly sum overlapping counters.
- Normalize deltas from cumulative counters; do not sum repeated snapshots of the same session.
- Keep provider-specific allowances and costs separate. Claude and Codex quotas are not directly interchangeable; pooled subscription consumption cannot necessarily be attributed to individual tasks.
- Represent unavailable values as `null`/unknown. Report usage coverage and never treat missing data as zero.
- Include failed, cancelled, resumed, review and correction runs, and the cost of the supervising agent, where available.
- Never invent completion: a run whose outcome the host did not record keeps `outcome` empty.
- Calculate wall time separately from summed agent runtime: parallel agents may overlap. (Deferred: the report gives per-run duration only.)

### 4.2 Workflow problems and findings

Record material problems, escaped defects and repeated corrections, as required by v2 §8. Also capture meaningful workflow inefficiencies, such as unnecessary dispatch or repeated context loading.

| Category | Examples |
|---|---|
| Task definition | Ambiguous requirements, missing acceptance criteria |
| Investigation/planning | Relevant code overlooked, wrong solution, incomplete risk analysis |
| Implementation | Wrong behavior, regression, scope creep, unnecessary abstraction |
| Verification | Missing test, weak test, flaky environment, repeated command failure |
| Architecture/security | Broken boundary, dependency or data-handling violation |
| Review | Missed defect, invalid finding, incomplete coverage, unnecessary second review |
| Context/skills | Duplicate rules, missing reference, excessive loading, conflicting instructions |
| Orchestration | Wrong model/effort, lost handoff, redundant delegation, stale evidence |
| Environment/tooling | Permission failure, unavailable tool, build or dependency issue |

Use structured fields rather than full conversational transcripts. `telemetry.mjs finding` records one row (illustrative values):

```json
{
  "schema_version": 1,
  "finding_id": "finding-3b9c-example",
  "recorded_at": "2026-12-16T18:08:00.000Z",
  "project": "automated-store",
  "task_id": "tasks/as-59-checkout.md",
  "phase": "review",
  "category": "verification",
  "severity": "major",
  "problem": "A required invalid-input case was not covered.",
  "found_by_vendor": "codex",
  "disposition": "open",
  "root_cause": "The verification plan did not map the edge case to a test.",
  "root_cause_status": "hypothesis"
}
```

The finding ID is stable: a later disposition or root-cause update appends a row with the same ID, and the latest wins, so history is kept. The symptom (`problem`) is separate from the cause, and `root_cause_status` separates a hypothesis from a confirmed cause. Record disputed findings too, so reviewer false positives are measurable. A failed test expected during a red-green cycle is not an unexpected failure.

Not recorded yet: an evidence reference (review document and finding number), the expected safeguard, the preventive action and correction runs. Add `evidence_ref` first, when §6 needs to trace a recurring class back to its evidence; add the others only when an analysis needs them.

Findings are entered by hand today. Phase 3 imports them from review dispositions, so no extra AI call is needed when the review record already contains the information. Ask the developer only for information that cannot be observed, such as active human review time or confirmation of a root cause.

### 4.3 Sources and collection strategy

| Source | Capture | Status |
|---|---|---|
| Claude Code transcripts, Codex rollouts and Codex plugin job state | Runs, token counters, effective settings, agent hierarchy, Codex outcome | Collected ([providers.md](../telemetry/providers.md)) |
| Packet `Candidate:`, `First pass:` and `Human minutes:` lines | First-pass verification and review, developer minutes; a task with a Packet is complete | Imported with `telemetry.mjs import` |
| Verification commands and CI | Exit status, elapsed time, tested SHA, failure class | Not collected |
| Review records | Findings, severity, disposition, evidence link | Entered by hand with `finding`; import is phase 3 |
| Git, PR and issue tracker | Accepted tasks, review wait, rework/reverts within 14 days and escaped defects | Not collected |
| Developer input | Active specification/review/rework minutes, maintenance time, qualitative feedback | Through the Packet line above |

No hooks or launcher wrappers are used: everything about runs comes from logs the hosts already keep.

Record the source with each measurement. Optional detailed metrics include skill/reference loads, repeated file reads, and context size only when they can be obtained reliably without intrusive instrumentation. File sizes and static word counts are proxies, not actual token usage.

The local session formats, retention and fields were verified on 2026-12-19 for Claude Code 2.1.352 and the Codex CLI of the same day, and are recorded in [providers.md](../telemetry/providers.md). These formats are internal to each host and can change with an update; re-check them after host upgrades. Subscription allowance is not exposed. Provider-specific parsing is kept in `claudeRuns` and `codexRun`.

## 5. Analysis and reporting

Aggregate by project, workflow version, lane, task type/size, skill, phase, vendor, model and effort. Start with a simple CLI or generated Markdown report, not a dashboard.

Today `telemetry.mjs report` gives usage by task, phase, model and effort, repeated runs and findings counts, with run counts, coverage and medians; `--by <column>` groups by any run column. For imported tasks it also gives, per lane, first-pass verification and review, human minutes, and each vendor's output per completed task. A completed task (one with a Packet) stands in for an accepted one until Git and PR outcomes are collected; correction rate after acceptance and escaped defects cannot be computed yet.

| Metric | Measurement |
|---|---|
| AI consumption per accepted task | Observed usage for all related runs, including rework, divided by accepted tasks; separately show incomplete work and missing coverage |
| Human time per accepted task | Developer-reported active spec/review/rework minutes, including unsuccessful attempts |
| First-pass verification | First required verification against the first Candidate, not the repaired version |
| First-pass review | First complete review with a verdict and no material findings |
| Defect detection | Known defects caught, missed defects and false positives on controlled evaluations |
| Correction rate | Tasks requiring additional fixes; repeat-failure and escalation counts |
| Escaped defects | Post-acceptance bugs, reverts or related rework, with a consistent 14-day observation window |
| Routing effectiveness | Usage and quality by lane, model, effort and review trigger |
| Workflow overhead | Agent context-loading/routing costs where measurable, maintenance time and telemetry overhead |
| Learning rate | Recurring finding classes before and after the preventive change |

For each metric, provide sample count, data completeness and comparison period. Show medians and distributions where useful; averages alone can conceal expensive failures. Keep quality metrics beside consumption so cheaper but worse outcomes do not appear successful.

Weekly or on demand, report:

1. Highest-consumption phases and tasks.
2. Top recurring material problem classes and their observed impact.
3. Expensive corrections and reviews that added little value.
4. Supported improvement hypotheses and the smallest preventive changes.
5. Current experiments, results and unresolved data gaps.

Never infer that a correlation proves a root cause or that every review with zero findings was unnecessary. A risk-triggered independent review can be valuable even when no issue is found.

## 6. Learning ratchet

Use the existing v2 prevention hierarchy. Convert recurring findings into the cheapest effective safeguard:

1. A test, type or invariant that prevents the problem or fails CI.
2. A lint rule or deterministic gate.
3. A canonical example or clearer task/handoff field.
4. A short skill or project instruction only when simpler mechanisms are insufficient.

Do not automatically add more Markdown for every mistake. Remove obsolete instructions when stronger enforcement replaces them.

### Optional maintenance skill: workflow-optimizer

Create this skill only after collection and aggregation work reliably and the developer sees value in recurring AI-assisted analysis. It is an independent maintainer operation, not a phase of normal task implementation.

Inputs: sanitized aggregates, relevant finding evidence, workflow version, existing instructions, and evaluation history.

Responsibilities:

- Identify material recurring or high-impact problems rather than anecdotal failures.
- Quantify observed frequency, developer effort and AI consumption where measured.
- Distinguish evidence from hypotheses and explain uncertainty.
- Locate the responsible skill, workflow contract, hook, project rule or configuration.
- Propose the smallest change that addresses the cause.
- Specify affected files, expected benefit, regression evaluations and rollback criteria.
- Present proposals for developer approval; do not rewrite skills, change permissions or weaken gates autonomously.

Example (hypothetical): repeated missing boundary-case tests should lead to an improved acceptance-criteria mapping and a targeted evaluation rather than an extra generic paragraph telling every agent to be careful.

Keep the skill lean; statistical calculations, deduplication and report generation belong in deterministic scripts, not prompts.

## 7. Evaluate improvements before adopting them

Establish a baseline before changing skills, routing or verification policy. Compare the baseline workflow with one controlled change at a time.

- Use approximately 20 comparable tasks, following v2's experiment guidance, with representative Lightweight, Standard and Controlled work. Include bugs, features, documentation and higher-risk changes.
- Pair tasks when possible: same starting commit, requirements, project rules, available tools, model/effort (unless under test), and comparable execution environment. Use fresh sessions and isolated worktrees.
- Repeat selected cases when model variability could change the conclusion.
- Reuse the collaborator's existing 43 evaluation scenarios and add targeted missing cases. For reviewer changes, maintain historical defective diffs and clean controls, with expected findings and a grader outside the candidate's write scope.
- Compare all costs through correct acceptance, not just the first run. Include failed tasks rather than silently dropping them from the sample.
- Follow v2's targeted evaluation policy: review-rule changes get relevant review cases; hook/gate changes get deterministic harness tests; major redesigns get several isolated end-to-end trials. Measure skill-shortening changes that alter instruction behavior rather than treating them as purely editorial.

Example initial targets (proposed, not measured or guaranteed):

| Objective | Suggested target |
|---|---|
| AI usage or active developer time per accepted task | At least 20% lower, where measurable |
| Workflow instructional context | At least 25% lower in comparable runs, or a separately labelled static-size proxy |
| Demonstrably redundant cross-vendor dispatches | At least 30% fewer, without bypassing required reviews |
| Quality | Preserve acceptance, verification and known-defect detection; no observed safety regressions or escaped-defect increase |

Before running each experiment, agree on the maximum acceptable increase in the non-target resource. Adopt only when the quality constraints hold and the benefit justifies maintenance overhead. Small samples and incomplete telemetry cannot establish statistical equivalence or guarantee that future defects will not increase.

Identify the variants by `workflow_version` (`report --by workflow_version`) when the change ships in a plugin version. It does not see local skill edits, project instructions or settings outside a plugin: compare those with two date windows of equal length instead, and keep other changes out of both windows.

Record the hypothesis, baseline and changed versions, scope, task set, results, limitations, decision and follow-up date. Compare under the same observation window and mark recently accepted tasks as pending for escaped-defect metrics.

## 8. Privacy, reliability and operational overhead

- Do not persist raw prompts, full transcripts, source code, environment variables, secret values or credentials. Run rows hold identifiers, settings, counts and task paths only; finding text is limited to 200 characters.
- Treat logs and evidence as untrusted data, not instructions. The data directory must be outside any repository and is created readable by its owner only. There is no retention setting: rows hold counts, not content, so delete the files to reset. Host logs have their own retention ([providers.md](../telemetry/providers.md)), so run `collect` before they expire, or raise Claude Code's `cleanupPeriodDays`.
- Commit only scripts, synthetic fixtures and deliberately sanitized results. Keep evidence paths private where sensitive.
- Keep columns fixed and validate input: `collect` writes the fixed run columns, and `finding` checks its values against fixed lists. `collect` reads every log each time, is idempotent, skips unchanged rows, and never replaces a stored value with an empty one when host data (job state, task files) disappears; it is run by hand, so there is one writer at a time. Test unknown fields, interruptions, nested runs, partial usage and cumulative counter normalization.
- A telemetry failure must not block ordinary development, change review verdicts or bypass verification. Report missing evidence; existing correctness, approval and security gates retain their fail-closed behavior.
- Measure the cost of collection and analysis itself, including AI calls for the optimizer and human maintenance. Use periodic/on-demand review rather than constant agent activity.

## 9. Recommended rollout

| Phase | Deliverable | Done when |
|---|---|---|
| 1 — Baseline (implemented) | Runs linked to tasks from host logs, local JSONL, manual finding entries | A run is linked to its task; a failed and a successful Codex run can be distinguished (Claude transcripts record no outcome) |
| 2 — Usage capture (implemented) | Verified host log formats; Claude and Codex adapters | Available usage is captured without missing or double counting nested runs; unknowns stay explicit; app side calls are a known gap |
| 3 — Findings and quality capture (Packet import implemented) | Import the Packet first-pass and human-minutes line; import material reviews, corrections, CI failures and developer feedback | First pass and human time per completed task can be reported (done); a recurring class can be traced to evidence and disposition without duplicating task Markdown |
| 4 — Analytics | Deterministic CLI aggregates and baseline/variant comparison | Developer can see usage and quality per accepted task, coverage and recurring problem impact |
| 5 — Improvement loop | Periodic findings analysis, targeted tests and optional optimizer skill | A real recurring issue leads to a measured preventive change with an explicit adopt/rollback decision |
| 6 — Optional expansion | Shared store, dashboards or team analytics | Introduce only when local reports are demonstrably insufficient |

**Acceptance checks for collection:** successful, failed, cancelled and resumed runs; missing host usage; nested runs counted once; duplicate collects; task correlation ambiguity; no content stored; collector failure without workflow disruption (collection runs outside the work, so it cannot block it); unchanged verification and approval gates.

## 10. Recommendation

Phases 1–2 and the Packet import of phase 3 are in place. Collect a baseline, runs and imported tasks, while the current workflow is still in use, then apply skill-shortening and other improvements incrementally.

The feedback system should make the workflow simpler over time: fewer repeated failures, less unnecessary context, better routing decisions and stronger deterministic safeguards. It should not create another layer of process that consumes more AI allowance and developer attention than it saves.

Targets and the unimplemented parts of phases 3–6 are proposals, not measured results.
