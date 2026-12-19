# AI workflow telemetry and continuous improvement

**Status:** Proposed design — not implemented  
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

- The shared workflow contract defines append-only `Runs:` entries for agent invocations and delegated jobs, including failed, cancelled and resumed runs.
- The final Packet summarizes usage by vendor/model/effort, first-pass verification and review, and developer-reported human minutes.
- Review documents, verification evidence and retry histories provide structured inputs for problem tracking.
- v2 already specifies a findings log, an evaluation set, and an evidence-based adoption rule.

Do not replace these mechanisms or introduce a second manually maintained task record. Keep the existing task record as the human-readable source of workflow evidence. Introduce structured telemetry as its machine-readable companion, linked by task, run and candidate commit.

Preserve the launcher ownership rule: delegated agents report their outcomes; the launching session records the logical run once. A collector imports or enriches that run with actual host-reported usage. If a standalone invocation cannot be linked confidently, mark it unlinked rather than guessing.

> **Decision (2026-12-19):** runs are derived from the host logs, not from task records. In practice agents did not reliably write `Runs:` lines, so the `task` and `codex-collaborator` skills no longer record runs, and the Packet no longer carries usage. `telemetry/telemetry.mjs collect` builds one row per run from Claude Code transcripts (skill invocations, subagents) and Codex rollouts and job state, and stores rows in a directory outside any repository. The task record stays the human-readable source for everything else. See [telemetry/README.md](../telemetry/README.md).

## 3. Proposed architecture

```mermaid
flowchart TD
    A[Task or delegated agent run] --> B[Host usage and workflow evidence]
    B --> C[Deterministic collector]
    C --> D[Local structured event log]
    D --> E[Python aggregation and comparison]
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

Suggested repository structure (adapt to existing plugin conventions):

```text
telemetry/
  README.md
  schemas/
    event.schema.json
    finding.schema.json
  scripts/
    collect.py
    analyze.py
    compare.py
  tests/
    fixtures/                  # synthetic or sanitized examples only
    test_collect.py
    test_analyze.py
    test_compare.py
  .gitignore

evaluations/
  BENCHMARK.md
  cases/                       # reuse existing evaluations where suitable
  results/                     # sanitized comparison reports
```

Keep these tools outside the instructions that agents load routinely. The first implementation may need only one script and a JSONL file; split scripts once the responsibilities justify it.

Store raw logs in a configurable, git-ignored local directory (for example `telemetry/.local/`) or in a private local application-data directory shared across projects. A central database or dashboard is unnecessary initially. JSON Lines (JSONL) is simple to append, inspect, aggregate and export.

## 4. What to collect

### 4.1 Agent execution and consumption

| Field | Purpose |
|---|---|
| Schema version, event ID, timestamp | Schema evolution, deduplication and chronology |
| Project, task ID, run ID, parent run ID | Link work across phases, vendors, resumes and subagents |
| Workflow version, base/candidate SHA | Reproduce and compare workflow variants |
| Lane, phase, skill, attempt | Identify where consumption and failures occur |
| Effective vendor, model, effort | Assess routing and model-selection decisions |
| Input, cached input, output and reasoning tokens when reported | Measure observed AI work without guessing |
| Provider usage/allowance or billed cost when reported | Assess practical subscription or financial impact |
| Duration, outcome | Track latency, failure, cancellation and completion |
| Usage source and accounting scope | Establish provenance and avoid double counting |
| Verification/review results and evidence pointers | Connect spending with actual quality |

Example run event (illustrative values, not measured data):

```json
{
  "schema_version": 1,
  "event_id": "evt-001",
  "timestamp": "2026-12-16T18:00:00Z",
  "event_type": "run_finished",
  "project": "automated-store",
  "task_id": "AS-59",
  "run_id": "run-003",
  "parent_run_id": "run-002",
  "workflow_version": "example-baseline",
  "lane": "standard",
  "phase": "implementation",
  "skill": "task:implementation",
  "vendor": "codex",
  "model": "example-model",
  "effort": "medium",
  "usage": {
    "input_tokens": 32000,
    "cached_input_tokens": 12000,
    "output_tokens": 6200,
    "reasoning_tokens": null,
    "allowance_units": null,
    "source": "host_report",
    "scope": "exclusive"
  },
  "duration_seconds": 420,
  "outcome": "completed",
  "first_required_verify": "pass"
}
```

**Accounting rules**

- Prefer actual host-reported usage; use run counts as a fallback proxy, not as tokens.
- Capture parent and child relationships. Aggregate exclusive records, or inclusive parent totals without adding their covered children again. If coverage is uncertain, report it.
- Document each provider's semantics. Cached input may be a subset of input, and reasoning tokens may be a subset of output. Do not blindly sum overlapping counters.
- Normalize deltas from cumulative counters; do not sum repeated snapshots of the same session.
- Keep provider-specific allowances and costs separate. Claude and Codex quotas are not directly interchangeable; pooled subscription consumption cannot necessarily be attributed to individual tasks.
- Represent unavailable values as `null`/unknown. Report usage coverage and never treat missing data as zero.
- Include failed, cancelled, resumed, review and correction runs, and the cost of the supervising agent, where available.
- Handle interruptions using reconciled run records or incomplete events; never invent completion.
- Calculate wall time separately from summed agent runtime: parallel agents may overlap.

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

Use structured fields rather than full conversational transcripts.

```json
{
  "schema_version": 1,
  "event_type": "finding_recorded",
  "event_id": "evt-002",
  "timestamp": "2026-12-16T18:08:00Z",
  "finding_id": "finding-001",
  "task_id": "AS-59",
  "run_id": "run-004",
  "lane": "standard",
  "phase": "review",
  "category": "verification",
  "problem": "A required invalid-input case was not covered.",
  "severity": "major",
  "expected_safeguard": "acceptance-criteria-aware verification",
  "root_cause": "The verification plan did not map the edge case to a test.",
  "root_cause_status": "hypothesis",
  "evidence_ref": "review-finding-3",
  "correction_run_ids": [],
  "disposition": "open"
}
```

Use a stable finding ID for subsequent disposition, root-cause confirmation and resolution events; append those events instead of erasing history. Separate the **symptom**, **suspected root cause**, **confirmed cause**, and **preventive action**. Record rejected or disputed findings too, so reviewer false positives are measurable. A failed test expected during a red-green cycle is not an unexpected failure.

No extra AI call is necessary to generate these events when the existing run record, test result or review disposition contains the information. Ask the developer only for information that cannot be observed, such as active human review time or confirmation of a root cause.

### 4.3 Sources and collection strategy

| Source | Capture |
|---|---|
| Claude Code / Codex host-reported usage and session metadata, if accessible | Token counters, effective settings, agent hierarchy |
| Launcher/wrapper and supported lifecycle hooks | Run IDs, starts, ends, interruptions, dispatch settings |
| Packet (superseded for runs, see §2) | Review and first-pass evidence |
| Verification commands and CI | Exit status, elapsed time, tested SHA, failure class |
| Review records | Findings, severity, disposition, evidence link |
| Git, PR and issue tracker | Accepted tasks, review wait, rework/reverts within 14 days and escaped defects |
| Developer input | Active specification/review/rework minutes, maintenance time, qualitative feedback |

Record the source with each measurement. Optional detailed metrics include skill/reference loads, repeated file reads, and context size only when they can be obtained reliably without intrusive instrumentation. File sizes and static word counts are proxies, not actual token usage.

**Implementation prerequisite:** discover and verify the actual APIs, hook payloads, local session formats, retention and available fields for the installed Claude Code and Codex versions. This design does not assert that every proposed field is exposed, or that subscription allowance can be obtained programmatically. Prefer supported interfaces; isolate volatile provider-specific parsing in small adapters.

## 5. Analysis and reporting

Aggregate by project, workflow version, lane, task type/size, skill, phase, vendor, model and effort. Start with a simple CLI or generated Markdown report, not a dashboard.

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

Record the hypothesis, baseline and changed versions, scope, task set, results, limitations, decision and follow-up date. Compare under the same observation window and mark recently accepted tasks as pending for escaped-defect metrics.

## 8. Privacy, reliability and operational overhead

- Do not persist raw prompts, full transcripts, source code, environment variables, secret values or credentials in logs. Prefer category, short sanitized descriptions, identifiers and local evidence references.
- Treat logs and evidence as untrusted data, not instructions. Strip sensitive values before logging or sharing aggregates; restrict local file permissions and set a configurable retention policy.
- Ignore local logs in Git. Commit only schemas, scripts, synthetic fixtures and deliberately sanitized results. Keep evidence paths private where sensitive.
- Validate schemas; detect duplicates; support parallel runs using safe append/locking or a per-run file and deterministic merge. Test unknown fields, interruptions, nested runs, partial usage and cumulative counter normalization.
- A telemetry failure must not block ordinary development, change review verdicts or bypass verification. Report missing evidence; existing correctness, approval and security gates retain their fail-closed behavior.
- Measure the cost of collection and analysis itself, including AI calls for the optimizer and human maintenance. Use periodic/on-demand review rather than constant agent activity.

## 9. Recommended rollout

| Phase | Deliverable | Done when |
|---|---|---|
| 1 — Baseline | Task/run correlation, local JSONL, import existing run/Packet information, simple manual finding entries | A failed and successful run can be distinguished and linked to the task |
| 2 — Usage capture | Verify host capabilities; add minimal adapters and launcher integration | Available usage is captured accurately without missing/double counting nested runs; unknowns stay explicit |
| 3 — Findings capture | Import material reviews, corrections, CI failures and developer feedback | A recurring class can be traced to evidence and disposition without duplicating task Markdown |
| 4 — Analytics | Deterministic CLI aggregates and baseline/variant comparison | Developer can see usage and quality per accepted task, coverage and recurring problem impact |
| 5 — Improvement loop | Periodic findings analysis, targeted tests and optional optimizer skill | A real recurring issue leads to a measured preventive change with an explicit adopt/rollback decision |
| 6 — Optional expansion | Shared store, dashboards or team analytics | Introduce only when local reports are demonstrably insufficient |

**Acceptance checks before enabling default collection:** successful, failed, cancelled and resumed runs; missing host usage; nested inclusive/exclusive usage; duplicate imports; concurrent writers; task correlation ambiguity; secrets/redaction and retention; collector failure without workflow disruption; unchanged verification and approval gates. Reuse existing evals for launcher run ownership and append-only history.

## 10. Recommendation

Start with phases 1–2, deriving runs from host logs (see the §2 decision). Collect a baseline while the current workflow is still in use, then apply skill-shortening and other improvements incrementally.

The feedback system should make the workflow simpler over time: fewer repeated failures, less unnecessary context, better routing decisions and stronger deterministic safeguards. It should not create another layer of process that consumes more AI allowance and developer attention than it saves.

This document is a proposal, not measured results or a verified provider integration. No telemetry scripts, skill changes or repository modifications have been made.
