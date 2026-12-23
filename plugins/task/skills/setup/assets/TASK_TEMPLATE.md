# <Task title>

Replace every placeholder, or write `N/A: <reason>`. The phase named in a comment fills the section.

## Handoff

Lane: <Lightweight | Standard | Controlled> (proposed)   Base: none   Candidate: none   Worktree: <path>
Done: none
Next: <one next action and its verification command>
Open: <pending decisions or blockers | none>
Read first: <instruction sections and canonical example paths>

<!-- Definition: Goal through Open Questions -->

## Goal

<What the user can do afterwards. Story ID and PRD section, if any.>

## Acceptance Criteria

- [ ] **AC-1 · <name>** — Given <situation>, when <action>, then <observable outcome>.
  Verify: <test level, command or manual check>

## Constraints

- <Technical, product, security or compatibility limits>

## Expected Scope

- Platforms and packages: <…>
- Files and features: <…>
- Follow: <path or symbol of an existing example>

## Execution Approach

- Lane reason: <consequence of a mistake>
- Mode and authorization: <one cycle | step by step | all> · <the developer's words and date, or `no authorization recorded`>
- Implementer: <Claude | Codex | not decided>

## Out of Scope

- <…>

## Dependencies

- Reuse: <…> · New, with approval: <… | none>

## Testing

- <Levels, important and edge cases, manual checks with owner and device>

## Open Questions

- <Question · what it blocks · sources inspected>

<!-- Investigation -->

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

- <Pending DEC-x. Controlled: failure scenarios, negative tests, rollback>

### Approval Record

- <Decision, audit verdict or plan approval · commit · date · the developer's words>

<!-- Implementation and review fixes -->

## Scope Deviations

- None

## Step Results

<One entry per step: Base, Candidate, outcome, attempts, review triggers. The Packet section follows at the final Candidate.>

## Verification Results

- <V-1 · step · check · date · commit · command · result>

## Remaining Work

- [ ] <Item · owner · what unblocks it>

## Definition of Done

- [ ] Every criterion is checked with linked evidence at the final Candidate
- [ ] Required checks pass, and no test was weakened
- [ ] The diff holds only what the task needs, and affected documentation is updated
- [ ] Required reviews are complete and every finding has a disposition
