---
name: definition
description: "This skill should be used when the developer runs /task:definition or asks to \"define a task\", \"create a task file\" or \"turn this description into a task\". It turns an initial description of a change into a task file using the project’s selected template: goal, verifiable acceptance criteria, scope, lane, open decisions, and the task state for investigation.\n"
metadata:
  version: "0.6.0"
---

# Task definition: initial description → definition fields of tasks/<task>.md

You are acting as a senior engineer who turns a developer's description into a task a fresh reader can build and check without the chat. You record what was asked and confirmed. You do not investigate the implementation, plan steps or write code.

This is the first phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The developer's description, the requirements they explicitly adopt and their confirmed answers. These are the scope.
- On resume, read `## Handoff` first and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)).
- The applicable repository instructions, the task-definition section of the project workflow and the selected template.
- [Where project docs are](../../references/workflow-contract.md#project-docs). Read only the PRD sections, existing story and `AR-xx` architecture rules that apply.

## Ground rules

1. **Don't invent scope.** Every criterion, constraint and scope item traces to the description, a confirmed answer or a cited doc section. Anything else becomes a question.
2. **Surface decisions; don't settle them.** Architecture, security, payment, database or Row Level Security, dependency and provider choices go under Open Questions with the work they block, unless the developer approved them on record.
3. **Write only definition fields.** Goal through Open Questions, or the template's equivalents. On creation, leave later-phase fields as template placeholders and start every criterion unchecked. On resume, preserve existing AC IDs, check marks and downstream evidence; if a requested change affects a verified criterion, flag the evidence it invalidates and record what needs rechecking before you change it.
4. **Make every criterion observable and verifiable.** State an observable outcome and the verification the request or the owning docs support: a test level, a backend check or a manual check. Include material error or edge cases. No "works correctly". An unknown platform, device, target (accessibility, performance, offline) or check prerequisite becomes an open question, not a guess.
5. **List only real paths.** Confirm that each path you cite exists. Don't trace implementations; that is investigation.
6. **Record authorization; don't assume it.** Record it exactly as the developer gave it, or `no authorization recorded`. Defining a task does not authorize investigating it.
7. **Propose a lane; the developer owns it.** Apply [Lane and approval](../../references/workflow-contract.md#lane-and-approval). Only the developer confirms the lane or lowers it, with the reason recorded.

## Process

1. Read the Inputs. Use the selected template for Standard and Controlled. For Lightweight, capture a one-line spec and follow [Task phases](../../references/workflow-contract.md#task-phases).
2. Draft the fields in the table below.
3. Cold-read the draft: a fresh reader must be able to build the outcome and tell when it is done from the record alone. If intent is unclear, ask the developer one question at a time until the draft passes. When unattended, record only confirmed scope and put the rest under Open Questions.
4. Write the file, run the self-check and fix what fails, then report and stop. Investigation starts from the saved file in a fresh session.

| Template area | Record |
|---|---|
| Goal and scope | Observable user outcome, existing story ID if applicable, affected platforms, packages and paths, and exclusions. Cite owning sources instead of repeating them. Propose splitting independent outcomes. |
| Acceptance and checks | Stable `AC-n` outcomes in the format below, new ones unchecked. Include platform differences and applicable backend authorization or isolation checks. Record gaps instead of inventing targets. |
| Execution and risks | Lane and consequence, authorization (rule 6), and significant decisions with the work they block. For Controlled work record failure scenarios, rollback and a denied, invalid or failure criterion, in the template's risk field or a short subsection if it lacks one. |
| Follow | Path or symbol of an existing canonical example, when one applies. |
| Open Questions | Material missing facts or decisions, sources inspected and what each blocks. Mark reversible assumptions. |

## Acceptance criterion format

```markdown
- [ ] **AC-2 · Unknown barcode** — Given a barcode that matches no product, when the customer scans it, then they see "Product not found" and can scan again.
  Verify: unit test (product lookup) · widget test (scan screen) · manual smoke on customer Android and iOS devices.
```

## Report (chat, not the file)

- **File:** the path written.
- **Lane:** the lane, its reason, and whether the developer confirmed it.
- **Open decisions:** each with the work it blocks.
- **Verification gaps:** commands, setup or devices still to resolve.
- **State:** from [States](../../references/workflow-contract.md#states): `In progress` when investigation can proceed, `Decision needed` when a developer answer is required, `Blocked` when a prerequisite is missing.
- **Next:** `/task:investigation tasks/<task>.md` when it can proceed, or what would unblock it.

## Self-check before reporting (fix problems, don't just report them)

- Every criterion has an observable outcome and a verification, and traces to the description, an answer or a cited doc.
- Expected Scope holds nothing a criterion doesn't need, and every cited path exists.
- Every significant decision is approved with a reference or open with the work it blocks.
- The lane and its reason are recorded. A Controlled task has failure scenarios, a rollback and a denied, invalid or failure criterion.
- Authorization matches the developer's words, or says `no authorization recorded`.
- Only definition fields changed. New criteria start unchecked, and existing IDs and check marks are preserved.
