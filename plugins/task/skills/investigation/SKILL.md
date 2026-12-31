---
name: investigation
description: "Trace a defined task in tasks/ to the code and write its implementation plan: steps, files, tests, decisions and risks. Use for /task:investigation, \"investigate the task\" or \"plan the task\". Implements only when the request says so and nothing needs approval."
metadata:
  version: "0.10.0"
---

# Plan a task

Find out how the code works today and plan the smallest set of reviewable steps that meets the criteria. Decisions stay with the developer.

## Read

- The [Handoff block](../../references/record.md#handoff-block) when present, then the task file, `AGENTS.md`, and the source docs the task cites ([where they are](../../references/record.md#project-docs)).
- The code each criterion touches, the closest existing pattern and their tests.

## Rules

1. **Change nothing but the investigation fields and Handoff.** Run only read-only commands: searches, `git log`, `git blame`, listing scripts. Run existing analysis or tests as a baseline only when authorized and their side effects are acceptable. Never run migrations, generators that write files, installs, or anything against local services or remote environments.
2. **The definition is the contract.** If the trace shows it is wrong or incomplete, report the proposed change; don't edit it.
3. **Every claim about current behavior cites a path and symbol,** or is marked `unverified`. Confirm every unfamiliar function, option, endpoint and package the plan relies on in the version it uses or proposes, from source, types or official documentation, not from memory; else mark it `unverified` too. Never record an approval that wasn't given or a result you didn't run.
4. **Plan on the closest existing pattern** and name it. A new pattern, layer or library is a [decision](../../references/lanes.md#decisions), and names the requirement the existing approach can't meet.
5. **If the consequence is higher than the lane,** [reclassify](../../references/lanes.md#lane-and-approval) and stop.

## Steps

1. Trace each criterion to its current behavior, code, tests and gap. For a bug, find the cause, not only the place it shows. Search for everything that uses what will change (callers, tests, stored data, other packages) and note in the plan what must keep working. Confirm that the [Verify](../../references/execution.md#verify) commands and prerequisites exist. If the definition is missing, unapproved or contradictory enough to prevent a reliable trace, report that instead of planning.
2. Write the plan. Every lane needs the core:
   - **Change:** files or symbols and intent.
   - **Reuse:** the existing pattern or helper.
   - **AC → check:** each criterion and the test, command or manual probe that proves it.
   - **First probe:** the first check and its expected result, from the table below.
   - **Assumptions:** reversible choices, or `none`.
3. For Standard and Controlled, fill the template:
   - **Implementation Plan:** ordered steps in the format below, blockers and risky probes first. Aim for 2–4. Each is one reviewable change with its own commit; merge a step under about 100 changed lines into its neighbor, unless it is a blocker, a risky probe or a separate approval point. No step depends on a later one, and partial coverage of a criterion is named.
   - **Files and Tests:** only what differs from Expected Scope and Testing. Mark new paths `(new)`. Name each command with its working directory, and manual prerequisites.
   - **Risks / Decisions:** each pending `DEC-x` in the format below, also listed in Approval Record, with its dependent steps `Blocked`. Keep planning the independent ones.
   - **`Familiar code:`** `yes` or `no` with evidence, such as earlier tasks or commits on the same paths. `no` or missing requires a plan audit.
   - **Understanding and Existing Patterns:** the full trace, only for unfamiliar Standard and Controlled work.
   - **Controlled also:** a negative check per failure scenario, a rollback check, and a [negative-test job](../../references/lanes.md#negative-tests) (author vendor, cases, timing) for each step that covers a scenario.
4. Trim the plan as [Record size](../../references/record.md#record-size) says, with no implementation code. Update Handoff. Confirm with `git diff` that only the investigation fields and Handoff changed and no box is checked.
5. Report. Continue into `/task:implementation` only when the request authorized it, the lane is a confirmed Lightweight or Standard, and no decision, audit or reclassification is pending. For Lightweight, the plan core is one line.

| Task type | First probe |
|---|---|
| Bug fix | A reproducer that is red on Base and green on Candidate, with the command and failing line |
| Refactor | Characterization tests green on Base and Candidate |
| Access rule | Allow and deny cases for the affected roles and resources |
| Complex business logic | Acceptance tests, written first |
| Straightforward feature | A test for each automatable criterion |
| Visual change | Drive the flow, check behavior and capture the result |
| Docs or prose | `n/a: <reason>` |
| Other | The check that proves the riskiest criterion |

```markdown
| 1 | Product lookup returns a typed "not found" result instead of throwing (AC-2, partial: UI in step 2) | — | Lookup returns `ProductNotFound`; all callers handle it | Required: unit tests for lookup (`cd shared && flutter test`). | Planned |

**DEC-1 · Where unknown scans are recorded** · Blocks: step 3 · Approval needed: yes (database)
- Option A: client analytics event only. Simple, but owners can't see the data.
- Option B: table with a Row Level Security policy. Owners see the data, but it needs a migration and a policy review.
- Recommendation: A, because no acceptance criterion needs owner reporting.
```

## Report

- The [state](../../references/record.md#states), the lane, and one line per step with its status.
- Each `DEC-x` with its recommendation and what it blocks. Proposed changes to the definition. Verification gaps.
- The next command in a fresh session: `/task:audit tasks/<task>.md` when the lane needs it, else `/task:implementation tasks/<task>.md all` (or `step 1`, `one cycle`) after any pending decision.
