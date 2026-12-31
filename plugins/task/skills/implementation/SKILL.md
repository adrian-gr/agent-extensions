---
name: implementation
description: "Implement authorized steps of a planned task in tasks/: code, tests, required checks and an updated task record. Use for /task:implementation, \"implement step N\", \"implement the task\", `all` for every remaining step, or \"one cycle\" for a small change."
metadata:
  version: "0.12.0"
---

# Implement task steps

Build exactly what is authorized, prove it with checks and keep the task record true.

## What is authorized

- **`step N`:** that step, then stop.
- **`all`:** every remaining step in order, in this session. For Standard tasks, and Controlled ones past their gate.
- **`one cycle`:** a whole small task. See [Lightweight](#lightweight-one-cycle).
- Limits and stop conditions in the message are part of the authorization.
- **Who writes:** you, unless the message or the task's `Implementer:` field names the other vendor. Then hand the step over (in Claude Code, `codex-collaborator` sends it to Codex), don't edit the checkout while it writes, and check what it returns against the repository.

## Read

- The task file, [by section](../../references/record.md#reading): Handoff, Goal, Acceptance Criteria, Expected Scope, Execution Approach, the current step with its Files and Tests, Risks / Decisions, Approval Record, Remaining Work. Earlier results only when the step depends on or retries them.
- [Project docs](../../references/record.md#project-docs): `AGENTS.md`, `CODE_GUIDELINES.md`, the `TESTING.md` sections the checks use, and the architecture rules the task cites.
- The code this step touches, the pattern named in Existing Patterns, and their tests. Don't re-investigate the task, but before changing what existing code does, search for callers, tests and stored data the plan missed. Keep them working within the approved scope; otherwise the scope, decision and lane rules decide.

Follow the [rules for every change](../../references/execution.md#rules-for-every-change). No work from later steps.

## Steps

### 1. Check that the step can start

Stop before editing, and record what would unblock it, unless:

- the authorization covers the step, the lane is confirmed, and no pending `DEC-x` or `Reclassify` blocks it;
- the [plan audit](../../references/lanes.md#plan-audit) and, for Controlled, the [approval gate](../../references/lanes.md#controlled-gate) pass;
- the step isn't `Blocked`, except by a check that failed or couldn't run at its committed Candidate, and the steps it depends on are `Implemented` or `Verified`;
- the planned paths and symbols still exist as planned;
- the [preflight](../../references/execution.md#write-preflight-and-resume) and [branch rule](../../references/execution.md#scoped-commits) allow the start. Record the step's Base from it; when resuming, keep the earlier Base.

### 2. Implement

1. Record the authorization and set the step to `In progress`.
2. Write the tests with the code: those the plan names, and one for each error or edge case a criterion describes. In a Controlled step with a failure scenario, dispatch the [negative-test job](../../references/lanes.md#negative-tests) at its planned time, and don't edit while it writes.
3. Work in small increments, with the fast form of [Verify](../../references/execution.md#verify) as you go. A failed fix counts against the [Retry budget](../../references/execution.md#retry-budget).
4. If something blocks you, finish the independent work in the step first (except on a reclassification), then set it to `Blocked` with the [resume evidence](../../references/execution.md#write-preflight-and-resume).

### 3. Verify and record

1. Review your own diff against the [rules for every change](../../references/execution.md#rules-for-every-change), [compare old and new](../../references/execution.md#compare-old-and-new) when you changed existing code, and fix what you find.
2. Make the code commit and run the required checks at it. After a correction, commit again and rerun the affected checks.
3. Update the [result fields](../../references/record.md#result-fields) and Handoff. Before the record commit, confirm that every required check has a result or a named blocker, that statuses and checked criteria match linked evidence, and that a Controlled step has its negative tests.
4. Make the record commit and confirm with `git status` that nothing is left over.
5. With `all`, go on to the next step. Otherwise report and stop.

### 4. After the last step

1. Confirm current evidence for every criterion and Definition of Done check at the final Candidate, and rerun stale ones.
2. Self-review the whole task diff, from the first step's Base, and record the [review triggers](../../references/lanes.md#review-triggers). Then look for bugs outside the task: go through every function in the files it touches, the unchanged ones too, and through the real output you produced, and ask whether an ordinary, short or empty input gives what the name and docs promise. An existing test or old output that shows the behavior doesn't make it right. Write `Noticed, not changed:` in Remaining Work: at most three, each with `path:line` and its consequence, or `none`. Don't fix them.
3. When a review is required, add `/task:review tasks/<task>.md final` to Remaining Work for the other vendor in a fresh context, at high effort for Controlled. You can't run it yourself. When no trigger fired on a Standard task, your self-review is the review.
4. Write the [Packet](../../references/record.md#packet).

## Running `all`

- Start at the first step that isn't `Verified` and either isn't `Implemented` or has a due check that hasn't passed. Run every phase above for each step, with its own commits.
- A step that needs no code change reruns its due checks at its latest Candidate and gets only a record commit.
- Stop at the first step that is or becomes `Blocked`, depends on a pending decision, needs reclassifying, or has a due check, automated or manual, that fails or can't run. A check scheduled for later doesn't stop it. Don't skip ahead.

## Lightweight one cycle

Confirm the authorization, lane and [preflight](../../references/execution.md#write-preflight-and-resume). Make the change, run the relevant quick checks and self-review the diff. If a changed path is a risk gate or the consequence rises, stop and reclassify. Make one scoped commit and leave the [one-line result](../../references/record.md#who-writes-what); if the result lives in that commit, name the checked revision in the report. Required CI still applies.

A full task file marked for one cycle uses the steps above, with its numbered plan as the step.

## Report

- The [state](../../references/record.md#states), and each step run with its status and any stop condition.
- Changed files with one line each. Checks with results; pending manual checks with owner and device; failures that existed before.
- Criteria now checked or partly covered. Scope deviations, new decisions and proposed changes to other sections.
- **Noticed, not changed:** the problems recorded in Remaining Work, or `none`. Always include this line.
- The next command: the next step in a fresh session or `all`, the required review, or that the task can close. When it can close, include the Packet as the PR description.
