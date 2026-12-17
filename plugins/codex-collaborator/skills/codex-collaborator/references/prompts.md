# Dispatch prompts

Read the envelope and exactly one stage insert by heading or by line range. Within Implementation, read the UI handoff subsection only for delegated UI work beyond a minor tweak. Add the configured house prefix if any. Pass only the task and required evidence, instructions and policy sections the executor cannot read itself. Never paste the conversation. Command flags and resolved settings are in [Codex integration](codex-integration.md).

## Envelope

```text
Stage: <one stage> · <read-only or write> · Authorization: <scope and recorded reference>
Checkout: <root, branch, exact HEAD>. Verify all three before proceeding. Stop on mismatch.
Subject: <task and section or standalone handoff; planned files or reviewed identity>
Inputs: <applicable instructions, approved plan/Candidate, relevant policy and evidence>
Checks: <resolved commands and working directories or none named>
State: <applicable workflow state; see workflow-contract.md#states>. Return only the terminal report.
Evidence: actual checks, revisions and exit statuses; changed paths or review
coverage; any unresolved decision, failure or missing prerequisite. Leave Runs
to the launcher.
```

For Codex, write the envelope and insert to the prompt file. Use `--fresh` for fresh work and required reviews. Add `--write` only to authorized implementation or corrections. Read-only jobs need enforced access. Never resume a read-only thread for writes.

## Investigation

Trace the requested acceptance criteria to existing code, tests, reusable patterns and gaps. Return affected paths and symbols, test prerequisites and blocking decisions for the plan owner. Use the record's Handoff first.

## Plan audit

Independently compare the named plan revision, acceptance criteria and applicable repository rules. Return `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION` with supporting locations and the smallest correction. Read Handoff and Packet last.

## Implementation

Implement the named authorized slice, respecting scope, the approved revision and [Write preflight](workflow-contract.md#write-preflight-and-resume). Include the fast and required commands from [Verify](workflow-contract.md#verify), and the applicable retry rules and prior attempts. Stop on changed scope, new risk or approval mismatch. Link first-pass verification evidence under [Runs](workflow-contract.md#runs) when applicable. Return the actual SHA and check evidence, including pending CI or unknown. Update only authorized phase fields.

### UI handoff

Before dispatch, Claude records a per-slice spec in the authorized task record or standalone handoff. Name the affected screens and states, existing components and tokens, relevant sizes and breakpoints, and interaction and accessibility invariants. Point Codex to that section and the checks to run. Consult the approved design source if the spec is materially ambiguous.

Codex implements the spec, preserves logic, navigation, state and accessibility, and returns observed interaction checks (including relevant failure and recovery states), test results and capture paths when available. Claude inspects the rendered result against the approved design and records unseen surfaces as unverified. Report fidelity, behavior and code-review evidence separately. Apply the existing lane and independent-review rules, including a fresh code review when required. For authorized visual corrections, name the element, expected value or token, and source location.

## Review and recheck

Read-only. Apply [Committed review](workflow-contract.md#committed-review).
Read the spec and acceptance criteria, then the pinned Base and Candidate
(or requested [snapshot](evidence.md#review-snapshot)), machine evidence,
repository and applicable rules. Read the author's Handoff and Packet last.

Judge against the acceptance criteria and callers. Check in order:
(1) wrong behavior or missed criteria, (2) security, data integrity and
compatibility, (3) tests that miss regressions or were weakened, (4) code
guidelines, architecture, needless complexity and scope. Leave formatting to
the formatter. Report only findings with credible failure scenarios. Give
each finding an ID, severity, path:line, scenario and fix.

For recheck, supply the original review and reviewer identity and the pinned
Reviewed and Candidate pair. Verify dispositions, corrected hunks, callers,
tests and affected evidence. Equal SHAs still require checking record changes.
Record provenance, passing checks, gaps and the applicable review gate.
End with `Coverage: <what you read>`. No praise or summary.

## Corrections

Use the authorized review, scope and preflight. Apply [Finding dispositions](workflow-contract.md#finding-dispositions) and record one outcome per original ID with evidence or next action. Preserve Reviewed and Candidate, even when equal. Include affected checks and prior attempts. Keep a valid out-of-scope Blocker blocked with an owner. Return changed files, verification and dispositions.

## Recovery

Diagnose the named failure read-only. Include the reproducer, expected and actual output, current strategy, and all prior attempts for that failure. Return root cause or qualified hypotheses, a minimal correction and a regression probe. A later authorized write uses the Implementation insert in a fresh job.
