---
name: investigation
description: "This skill should be used when the developer runs /task:investigation or asks to \"investigate the task\", \"plan the task\" or \"fill the AI Investigation section\". It investigates a defined task file in tasks/: traces acceptance criteria to code and tests, proposes steps, files, tests and decisions, and identifies the first step. Implements only when the request authorizes it and nothing needs approval.\n"
metadata:
  version: "0.6.0"
---

# Investigate a defined task

Read [Handoff](../../references/workflow-contract.md#handoff-block), the task contract and relevant repository instructions, selected template, source docs, code and tests. The developer definition and confirmed decisions govern scope. Investigation can edit only its owned fields and Handoff. Do not implement or mark acceptance checks complete while investigating.

Trace every AC to its current behavior, paths/symbols, tests and gap. Name patterns to reuse. Baseline only when authorized and read-only. Check that the [Verify](../../references/workflow-contract.md#verify) commands and prerequisites exist. Keep absent checks and unknown behavior visible.

Use the [Plan core](../../references/workflow-contract.md#plan) and [Lane and approval](../../references/workflow-contract.md#lane-and-approval). For Lightweight, identify the affected path and quick check in the one-line
record, then continue only if the one cycle is authorized. Use the template
below for the other lanes. Keep familiar Standard plans short. Add the selected template's full trace for unfamiliar Standard and Controlled work.

| Template area | Record |
|---|---|
| Understanding and Existing Patterns | AC, current behavior, code and gap, then reuse candidates and evidence. |
| Implementation Plan | Ordered reviewable steps with dependencies, covered ACs or partial coverage, completion and checks. Start with blockers and high-risk probes. Aim for 2–4 steps: each step is one reviewable change with its own commit, and a step under about 100 changed lines merges into its neighbor unless it is a blocker, a risky probe or a separate approval point. Put reversible assumptions in Risks / Decisions or the equivalent one-cycle field. |
| Files and Tests | Deltas from Expected Scope and Testing, new paths, first probe, automated command and working directory, manual prerequisite and required phase. |
| Risks / Decisions and Approval Record | Pending `DEC-x` decisions with options, recommendation and blocked steps. Record actual approval references and the applicable plan audit or Controlled approval state. Keep `Decisions needing approval:`, `Assumptions:`, `Familiar code:` and `Review flagged:` where the full template uses them. Always fill `Familiar code:` with yes or no and the evidence (earlier tasks or commits on the same paths), because a missing value requires a plan audit. Controlled work maps each failure scenario to a negative check and identifies a rollback check. |

Stop before writing a plan when the definition is missing, unapproved, materially contradictory or blocked. Propose definition changes for the developer. If evidence raises the lane, record pending `Reclassify: <lane> · <reason>` and stop. In unattended work write only authorized and unambiguous findings, risks and run evidence. Leave blocked plans empty and report why.

For Standard and Controlled, write Handoff with the next check. Report the plan, pending decisions and verification gaps using [States](../../references/workflow-contract.md#states). Continue only when the developer authorized implementation, the confirmed Lightweight or Standard lane permits it, and no decision, audit or reclassification is pending. Apply the implementation skill to the authorized `one cycle`, named steps, or `all`. Controlled work stops at the applicable approval gate.
