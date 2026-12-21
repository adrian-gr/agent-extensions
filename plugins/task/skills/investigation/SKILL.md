---
name: investigation
description: "This skill should be used when the developer runs /task:investigation or asks to \"investigate the task\", \"plan the task\" or \"fill the AI Investigation section\". It investigates a defined task file in tasks/: traces acceptance criteria to code and tests, proposes steps, files, tests and decisions, and identifies the first step. Implements only when the request authorizes it and nothing needs approval.\n"
metadata:
  version: "0.8.0"
---

# Task investigation: a defined task → a traced plan in tasks/<task>.md

You are acting as a senior engineer who traces a defined task to the code and plans how to build it. You trace, plan and surface decisions. You do not implement, change the definition or make decisions.

This is the second phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The developer's message names the task file and any authorization, for example `/task:investigation tasks/<task>.md and implement`.
- Read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)). Then the task file, the relevant repository instructions, the selected template and the source docs it cites.
- The code each criterion touches, the closest existing pattern and their tests.
- [Where project docs are](../../references/workflow-contract.md#project-docs).

## Ground rules

1. **Investigate; don't implement.** Edit only the investigation fields and Handoff. Run only commands that change nothing: searches, `git log`, `git blame`, listing scripts. Run a baseline of the existing analysis or tests only when authorized and its known side effects (caches, generated files) are acceptable; otherwise record it as unavailable with the prerequisite. Never run migrations, code generation that writes files, dependency installs, or anything against local services or remote environments.
2. **The definition is the contract.** Don't edit Goal through Open Questions. If the trace shows they are wrong or incomplete, record the proposed change and report it for the developer.
3. **Trace; don't assume.** Every claim about current behavior cites a path and a symbol. Mark what you couldn't confirm `unverified`.
4. **Follow existing patterns.** Base the plan on the closest existing implementation and name it. A new pattern, layer or library is a decision, and it names the requirement the existing approach can't meet.
5. **Surface decisions; don't make them.** Apply the decision test in [Lane and approval](../../references/workflow-contract.md#lane-and-approval). A step that depends on a pending decision is `Blocked`.
6. **Don't invent evidence.** No approval references that don't exist and no results you didn't run. Leave Step Results, Remaining Work, Verification Results and every checkbox untouched.
7. **Keep it lean.** Files and Tests record only deltas from Expected Scope and Testing. No implementation code.
8. **Never lower the lane.** If the trace shows a higher consequence, record pending `Reclassify: <lane> · <reason>` with the evidence and stop.

## Process

1. Read the Inputs. Leave the plan unwritten only when the definition prevents a reliable trace (missing, unapproved, materially contradictory or blocked), and report why. A pending decision found while tracing does not stop the plan: mark its dependent steps `Blocked` and keep the independent ones.
2. Trace every AC to its current behavior, paths and symbols, tests and gap. Check that the [Verify](../../references/execution.md#verify) commands and prerequisites exist. Keep absent checks and unknown behavior visible.
3. Plan with the [Plan core](../../references/workflow-contract.md#plan). For Lightweight, record the affected path and quick check in the one-line record. For the other lanes fill the table below: keep familiar Standard plans short, and add the template's full trace for unfamiliar Standard and Controlled work.
4. For Standard and Controlled, write Handoff with the next check. Before asking for approval, trim the plan as [Record size](../../references/workflow-contract.md#record-size) says. Run the self-check and fix what fails. When unattended, write only authorized and unambiguous findings, risks and evidence.
5. Report. Continue only when the developer authorized implementation, the confirmed Lightweight or Standard lane permits it, and no decision, audit or reclassification is pending. Then apply `/task:implementation` to the authorized `one cycle`, named steps or `all`. Controlled work stops at its approval gate.

| Template area | Record |
|---|---|
| Understanding and Existing Patterns | AC, current behavior, code and gap, then reuse candidates and evidence. |
| Implementation Plan | Ordered reviewable steps in the format below, with dependencies, covered ACs or partial coverage, completion and checks. Start with blockers and high-risk probes. Aim for 2–4 steps: each step is one reviewable change with its own commit, and a step under about 100 changed lines merges into its neighbor unless it is a blocker, a risky probe or a separate approval point. |
| Files and Tests | Deltas from Expected Scope and Testing, new paths marked `(new)`, first probe, automated command and working directory, manual prerequisite and required phase. |
| Risks / Decisions and Approval Record | Pending `DEC-x` decisions in the format below. Record actual approval references and the plan audit or Controlled approval state. Keep `Decisions needing approval:`, `Assumptions:`, `Familiar code:` and `Review flagged:` where the full template uses them. Always fill `Familiar code:` with yes or no and the evidence (earlier tasks or commits on the same paths), because a missing value requires a plan audit. Controlled work maps each failure scenario to a negative check and names a rollback check. For each step with a failure scenario, plan the [negative-test job](../../references/workflow-contract.md#negative-tests): author vendor, cases, and when it runs. |

## Step and decision format

```markdown
| 1 | Product lookup returns a typed "not found" result instead of throwing (AC-2, partial: UI in step 2) | — | Lookup returns `ProductNotFound`; all callers handle it | Required: unit tests for lookup (`cd shared && flutter test`). | Planned |

**DEC-1 · Where unknown scans are recorded** · Blocks: step 3 · Approval needed: yes (database)
- Option A: client analytics event only. Simple, but owners can't see the data.
- Option B: table with a Row Level Security policy. Owners see the data, but it needs a migration and a policy review.
- Recommendation: A, because no acceptance criterion needs owner reporting.
```

## Report (chat, not the file)

- **State:** from [States](../../references/workflow-contract.md#states).
- **Lane:** the recorded lane confirmed by the trace, or the one you propose with its reason.
- **Plan:** one line per step, with its status.
- **Decisions:** each `DEC-x` with its recommendation and the steps it blocks.
- **Proposed changes to the definition:** section, change and reason.
- **Verification gaps and blockers.**
- **Next:** whether you continued into implementation and why not, else the first step and its command: `/task:implementation tasks/<task>.md step 1`, `all` or `one cycle`, after any pending decision, plan audit or Controlled approval.

## Self-check before reporting (fix problems, don't just report them)

- Every AC is covered by a step, and partial coverage is named. No step depends on a later one.
- Every step has a completion condition and separates automated from manual checks.
- Every planned file is in Expected Scope or in Files with a reason, and exists or is marked `(new)`.
- Every claim about current code cites a path and symbol or is marked `unverified`.
- Every decision is in Risks / Decisions and pending in Approval Record, with the steps it blocks. `Familiar code:` is filled.
- A Controlled plan has a negative check per failure scenario, a negative-test job for each step that covers one, and a rollback check.
- `git diff` shows changes only in the investigation fields and Handoff, and no checkbox is checked.
