# Dispatch prompts

Write the envelope and one stage insert to the prompt file, plus the UI handoff only for delegated UI work beyond a minor tweak. Pass only the task, evidence, instructions and policy sections Codex can't read itself. Never paste the conversation.

When a `/task:` skill exists for the stage, name its file and arguments and use the insert only for what it adds. Name the stage in the first line with the words of its heading below: telemetry classifies jobs by them.

## Envelope

```text
Stage: <one stage> · <read-only or write> · Authorization: <scope and recorded reference>
Checkout: <root, branch, exact HEAD>. Verify all three before proceeding. Stop on mismatch.
Subject: <task and section or standalone handoff; planned files or reviewed identity>
Inputs: <applicable instructions, approved plan/Candidate, relevant policy and evidence>
Checks: <resolved commands and working directories or none named>
State: <applicable state from the phase instructions or standalone handoff>. Return only the terminal report.
Evidence: actual checks, revisions and exit statuses; changed paths or review
coverage; any unresolved decision, failure or missing prerequisite.
```

## Investigation

Trace the acceptance criteria to existing code, tests, reusable patterns and gaps. Return paths and symbols, test prerequisites and blocking decisions for the plan owner.

## Plan audit

Follow `task:audit`. Compare the named plan revision with the acceptance criteria and repository rules. Return `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`, with locations and the smallest correction. Read Handoff and Packet last.

## Implementation

Follow `task:implementation` for the named, authorized slice, with its preflight, checks and retry rules and the attempt history supplied here. Stop on changed scope, new risk or an approval mismatch. Return revisions and check evidence, including the first required result. Update only authorized record fields.

### UI handoff

Claude first records a spec for the slice in the task record or standalone handoff: affected screens and states, existing components and tokens, sizes and breakpoints, and interaction and accessibility invariants. Point Codex to it, and to the approved design source if the spec is materially ambiguous.

Codex implements the spec and preserves logic, navigation, state and accessibility. It returns observed interaction checks with failure and recovery states, test results and capture paths. Claude compares the rendered result with the approved design and records unseen surfaces as unverified. A faithful render doesn't replace a required code review. For a visual correction, name the element, the expected value or token, and the source location.

## Negative tests

A write job limited to test files and fixtures, for code Claude implements. Pass the acceptance criteria, the failure scenarios with their planned cases, the exported signatures or interface, the test conventions and the check command. Say whether the code exists yet, so an expected failure isn't reported as a defect.

Write the planned cases, then derive further ones from the criteria, such as overwritten inputs, inherited or duplicate names, and boundary values. Don't change the implementation or weaken an assertion. Return each test with its scenario and result, which cases you added, and any case that needs a decision. Claude doesn't write in the checkout until the job returns.

## Review and recheck

Read-only. Follow `task:review` or `task:recheck` and return its document, using the pinned subject. For a standalone review or a [snapshot](evidence.md#review-snapshot), read the request and criteria, then the changes, their callers, the tests and the applicable rules, and the author's claims last. Check in order: (1) wrong behavior or missed criteria, (2) security, data integrity and compatibility, (3) tests that miss regressions or were weakened, (4) guidelines, architecture, needless complexity and scope. Leave formatting to the formatter. Report only findings with a credible failure, each with an ID, severity, path:line, scenario and fix. End with `Coverage: <what you read>`. No praise or summary.

For a recheck, supply the original review, its reviewer's identity, and the Reviewed and Candidate commits. Equal commits still require checking record changes.

## Corrections

Follow `task:review-fixes`. Return one disposition per finding with its evidence or next action, the Reviewed and Candidate commits, changed files, affected checks and attempts.

## Recovery

Diagnose the named failure read-only. Supply the reproducer, expected and actual output, the current strategy and every earlier attempt. Return the root cause or qualified hypotheses, a minimal correction and a regression probe. An authorized fix is a fresh Implementation job.
