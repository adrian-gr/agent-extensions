# Dispatch prompts

Read the envelope and exactly one stage insert by heading or by line range. Within Implementation, read the UI handoff subsection only for delegated UI work beyond a minor tweak. Add the configured house prefix if any. Pass only the task and required evidence, instructions and policy sections the executor cannot read itself. Never paste the conversation. Command flags and resolved settings are in [Codex integration](codex-integration.md).

## Envelope

```text
Stage: <one stage> · <read-only or write> · Authorization: <scope and recorded reference>
Checkout: <root, branch, exact HEAD>. Verify all three before proceeding. Stop on mismatch.
Subject: <task and section or standalone handoff; planned files or reviewed identity>
Inputs: <applicable instructions, approved plan/Candidate, relevant policy and evidence>
Checks: <resolved commands and working directories or none named>
Result: <done | partial | blocked>; report actual check identity, revision and exit status,
changed paths or reviewed coverage, evidence, and unresolved blockers. Return first verify
when due, or reviewer provenance and verdict where applicable. Leave Runs to the launcher.
```

For Codex, write the envelope and insert to the prompt file. Use `--fresh` for fresh work and required reviews. Add `--write` only to authorized implementation or corrections. Read-only jobs need enforced access. Never resume a read-only thread for writes.

## Investigation

Trace the requested acceptance criteria to existing code, tests, reusable patterns and gaps. Return affected paths and symbols, test prerequisites and blocking decisions for the plan owner. Use the record's Handoff first.

## Plan audit

Independently compare the named plan revision, acceptance criteria and applicable repository rules. Return `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION` with supporting locations and the smallest correction. Read Handoff and Packet last.

## Implementation

Implement the named authorized slice, respecting scope, the approved revision and [Write preflight](workflow-contract.md#write-preflight-and-resume). Include the fast and required commands from [Verify](workflow-contract.md#verify), and the applicable retry rules and prior attempts. Stop on changed scope, new risk or approval mismatch. Preserve the first required verify observation before fixing or rerunning. Return the actual SHA and check evidence, including pending CI or unknown. Update only authorized phase fields.

### UI handoff

Before dispatch, Claude records a per-slice spec in the authorized task record or standalone handoff. Name the affected screens and states, existing components and tokens, relevant sizes and breakpoints, and interaction and accessibility invariants. Point Codex to that section and the checks to run. Consult the approved design source if the spec is materially ambiguous.

Codex implements the spec, preserves logic, navigation, state and accessibility, and returns observed interaction checks (including relevant failure and recovery states), test results and capture paths when available. Claude inspects the rendered result against the approved design and records unseen surfaces as unverified. Report fidelity, behavior and code-review evidence separately. Apply the existing lane and independent-review rules, including a fresh code review when required. For authorized visual corrections, name the element, expected value or token, and source location.

## Review and recheck

Use [Committed review](workflow-contract.md#committed-review) and its compatible review schema for the task and selected mode. Provide the exact review identity, task-record snapshot and reviewer requirements. Review the pinned evidence, then read Handoff and Packet last. For a requested work-in-progress review give the distinct [snapshot](evidence.md#review-snapshot) and scope. Report reviewer provenance, coverage, verdict and findings separately.

For a recheck also provide the original review, its reviewer identity, and the Reviewed and Candidate pair from the fixes entry. Check all dispositions and changed code evidence. An equal pair calls for a record recheck. Keep omitted or unavailable checks visible.

## Corrections

Use the authorized review, scope and preflight. Apply [Finding dispositions](workflow-contract.md#finding-dispositions) and record one outcome per original ID with evidence or next action. Preserve Reviewed and Candidate, even when equal. Include affected checks and prior attempts. Keep a valid out-of-scope Blocker blocked with an owner. Return changed files, verification and dispositions.

## Recovery

Diagnose the named failure read-only. Include the reproducer, expected and actual output, current strategy, and all prior attempts for that failure. Return root cause or qualified hypotheses, a minimal correction and a regression probe. A later authorized write uses the Implementation insert in a fresh job.
