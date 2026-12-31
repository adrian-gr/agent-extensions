# <Task title>

Replace every placeholder, or write `N/A: <reason>`. The skill named in a comment fills the section.

## Handoff

Lane: <Lightweight | Standard | Controlled> (proposed)
Done: none
Next: <one next action>
Open: <pending decisions or blockers | none>
Read first: <instruction sections and example paths>

<!-- define: Goal through Open Questions -->

## Goal

<Who has what problem today, and what they can do afterwards. Story or requirement, if any.>

## Acceptance Criteria

- [ ] **AC-1 · <name>** — Given <situation>, when <action>, then <observable outcome>.
  Verify: <test level, command or manual check>

## Constraints

- <Limits, what must keep working, permissions, safeguards>

## Expected Scope

- Platforms and packages: <…>
- Files and features: <…>
- Follow: <path or symbol of an existing example>

## Execution Approach

- Lane reason: <consequence of a mistake>
- Authorization: <the developer's words and date, or `no authorization recorded`>

## Out of Scope

- <…>

## Dependencies

- Reuse: <…> · New, with approval: <… | none>

## Testing

- <Levels, important and edge cases, manual checks with owner and device>

## Open Questions

- <Question · recommendation · what it blocks · sources inspected>

<!-- investigate -->

## AI Investigation

### Understanding and Existing Patterns

<Unfamiliar Standard and Controlled only: criterion, current behavior, code, gap, reuse>

### Implementation Plan

First probe: <check and expected result>
Assumptions: <reversible choices | none>
Familiar code: <yes | no> · <evidence>
Review flagged: <no | the developer's reason for wanting an independent review>

| Step | Outcome (criteria) | Depends on | Completion condition | Checks | Status |
|---|---|---|---|---|---|
| 1 | <…> | — | <…> | <…> | Planned |

### Files and Tests

- <Only what differs from Expected Scope and Testing>

### Risks / Decisions

- <Likely failures and safeguards, pending DEC-x. Controlled: failure scenarios, negative tests, rollback>

### Approval Record

- <Pending decision, plan check result or plan approval · commit · date · the developer's words>

<!-- implement -->

## Scope Deviations

- None

## Step Results

<One entry per step: Base, Candidate, outcome, failed attempts, review triggers>

## Verification Results

- <V-1 · step · check · date · commit · command · result>

## Remaining Work

- [ ] <Item · owner · what unblocks it>

## Summary

<After the last step: the pull request description>

## Definition of Done

- [ ] Every criterion is checked with linked evidence at the final Candidate
- [ ] Required checks pass, and no test was weakened
- [ ] The diff holds only what the task needs, and affected documentation is updated
- [ ] Required reviews are complete and every finding has a recorded outcome
