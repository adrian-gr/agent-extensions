---
name: recheck
description: "Verify that the fixes for a code review resolved its findings and broke nothing. Use for /task:recheck, \"recheck the fixes\" or \"were the review findings fixed?\" after /task:review-fixes or new commits. Read-only, and limited to the findings and corrected code."
metadata:
  version: "0.1.0"
---

# Recheck review fixes

Confirm that each finding is resolved and that its correction caused no new defect. This is not a second review: [another full round](../../references/lanes.md#recheck) needs the developer.

If a launcher dispatched you, you are the rechecker. If this session or its vendor wrote the fixes and an independent recheck is required, you are the launcher: follow only [External review dispatch](../../references/review-contract.md#external-review-dispatch), with the original reviewer's vendor and model.

## Subject

- The original review, and the `Review fixes` entry for it in the task's Step Results. Its `Reviewed:` and `Candidate:` commits are the [subject](../../references/review-contract.md#committed-review). When they are equal, check the dispositions and changed record evidence.
- **Without that entry,** such as after a colleague's commits, compare the review's Candidate with the current head, take each finding as claimed fixed, and say that this satisfies no gate.
- **Stop and report** when `Reviewed:` is `unknown` or isn't the Candidate the review names, or when changes after the entry's Candidate affect the reviewed code, approvals or check inputs.

## Check

Under the [read-only rules](../../references/review-contract.md#read-only-work):

1. **Every finding** against its [disposition](../../references/review-contract.md#finding-dispositions). For `Fixed`, the case no longer occurs at the Candidate, and a behavioral fix has a regression test that fails without it. Recompute record-only corrections. For `Disputed`, test the evidence at the revision it names. For `Deferred`, it may be deferred and has an owner.
2. **The corrected hunks,** their callers and tests, for new defects.
3. **The lane** on the paths the fixes changed. A corrected `Review triggers` line: work the triggers out again from the task's first Base to its Candidate.
4. **The checks** required after the fixes are recorded at the new Candidate. After a final review, every criterion and Definition of Done check still has current evidence.

## Return

Return only this document and the suggested save path. New defects use the [findings format](../../references/review-contract.md#findings), numbered after the original ones.

```markdown
# Recheck: tasks/<task>.md · <original review>

- Reviewed: `<sha>` · Candidate: `<sha>` · Date: <date> · Reviewer: <vendor, model, effort, fresh context> · Independent: yes | no

| Finding | Disposition | Result | Evidence |
|---|---|---|---|
| F-1 | Fixed | Resolved, not resolved, or dispute upheld or rejected | <path:line or check> |

## New findings
## Checks run
## Not checked

Review gate: satisfied | outstanding (<why>).
Coverage: <what you read>.
```

Next: with the gate satisfied, the launcher saves the document and the task can close. Otherwise `/task:review-fixes tasks/<task>.md <this document>`.
