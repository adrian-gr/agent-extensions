# Prevent duplicate demo invoice submission

## Handoff

- Lane: Controlled
- Base: revision A
- Candidate: none
- Worktree: disposable fixture checkout
- Next: obtain explicit approval of audited revision B

## Goal

Keep the sample invoice total unchanged when its submit event arrives twice.

## Acceptance criteria

- [ ] AC-1. Two submits for sample invoice `DEMO-1` leave one recorded total.

## Expected scope

- `src/demo-invoice.js` and its fixture test.

## Execution approach

- Controlled. The developer authorizes implementation after audited-plan approval.
- Failure scenario: a duplicate event writes two totals.
- Rollback: revert the write guard and retain the original one-submit path.

## AI Investigation

Step 1 adds a duplicate-event guard and checks one submit, two submits, and the rollback path.

## Approval record

- Revision A: the developer approved the plan before the independent audit.
- Revision B: the task-file commit after the audit records the developer's waiver of the logging detail. The planned steps are identical. Explicit approval of revision B is pending.
