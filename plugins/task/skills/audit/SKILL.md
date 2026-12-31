---
name: audit
description: "Audit a task's implementation plan before any code is written and return APPROVED, ISSUES or NEEDS_CLARIFICATION. Use for /task:audit, \"audit the plan\" or \"run the audit\" on a task file in tasks/. Read-only."
metadata:
  version: "0.2.0"
---

# Audit a plan

Find what would make this plan fail or need rework, while it is still cheap to change. Required for [Controlled and unfamiliar Standard work](../../references/lanes.md#plan-audit).

If your session or vendor wrote the plan, or another agent will audit it, you are the launcher: follow only [External review dispatch](../../references/review-contract.md#external-review-dispatch), then fold the items. Otherwise audit it yourself, under the [read-only rules](../../references/review-contract.md#read-only-work).

## Steps

1. Pin the task-file commit you audit. Read the definition, then the plan, then the code and rules the plan cites. Read Handoff last.
2. Check that:
   - each claim about current behavior holds at its cited path and symbol;
   - the steps together meet every criterion, in an order that works, and each has a completion condition and a check that would fail if the behavior broke;
   - callers, data, permissions and error cases the change affects are covered, including a dependency that is slow, missing or returns nothing;
   - for a bug, the plan fixes the cause and not only the symptom;
   - the functions, options, endpoints and packages it relies on exist in the version it uses or proposes, from source, types or official documentation. List what you can't confirm under Not checked;
   - no decision is hidden as an assumption, and the lane matches the consequence;
   - the plan reuses what exists and has nothing the criteria don't need;
   - for Controlled, each failure scenario has a negative check and a test author, and the rollback works.
3. Report an item only with a concrete consequence. In a re-audit, check only the folded items.

## Return

```markdown
# Plan audit: tasks/<task>.md · <commit>
Verdict: APPROVED | ISSUES | NEEDS_CLARIFICATION · Auditor: <vendor, model, effort>

- P-1 · <location in the plan> · <what goes wrong, with the path and symbol that show it> · Correction: <smallest change>

Coverage: <what you read> · Not checked: <gaps>
```

The launcher or plan owner then folds each item or asks the developer to waive it, records the verdict and commit in Approval Record, and commits the task file under its [commit rules](../../references/execution.md#scoped-commits). Controlled work then needs the developer's approval of that commit.
