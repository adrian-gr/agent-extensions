---
name: definition
description: "This skill should be used when the developer runs /task:definition or asks to \"define a task\", \"create a task file\" or \"turn this description into a task\". It turns an initial description of a change into a task file using the project’s selected template: goal, verifiable acceptance criteria, scope, open decisions, and readiness for investigation.\n"
metadata:
  version: "0.5.0"
---

# Define a task

Use the developer's requested outcome, explicitly adopted requirements and confirmed answers as scope. Read the applicable repository instructions, the task-definition section of its workflow, and the selected template. On resume follow [Handoff](../../references/workflow-contract.md#handoff-block). Resolve [project docs](../../references/workflow-contract.md#project-docs) and read only the source sections, existing story and architecture rules that apply. Verify existing paths without tracing implementation.

Apply [Lane and approval](../../references/workflow-contract.md#lane-and-approval). Use the selected template for Standard and Controlled. For Lightweight, capture a one-line spec and follow [Task phases](../../references/workflow-contract.md#task-phases). Only the developer confirms the lane or lowers it with a recorded reason.

| Template area | Record |
|---|---|
| Goal and scope | Observable user outcome, existing story ID if applicable, affected platforms, packages and paths, and exclusions. Cite owning sources instead of repeating them. Split independent outcomes. |
| Acceptance and checks | Stable, unchecked `AC-n` outcomes with the verification level or named manual check. Include material failure cases, platform differences and applicable backend authorization or isolation checks. Record gaps instead of inventing targets. |
| Execution and risks | Lane and consequence, authorization exactly as given or `no authorization recorded`, and significant decisions with the work they block. For Controlled work record failure scenarios, rollback and a denied, invalid or failure criterion. Use the template's risk field or add a short subsection if it lacks one. |
| Follow | Path or symbol of an existing canonical example, when one applies. |
| Open Questions | Material missing facts or decisions, sources inspected and what each blocks. Mark reversible assumptions. |

Write only definition-owned fields (Goal through Open Questions or template equivalents). Leave investigation, results, remaining work and verification as template placeholders. Leave every completion box unchecked. Preserve existing AC IDs.

Cold-read the spec before handing it off. A fresh reader must be able to build
the requested outcome and tell when it is done from the record alone. If intent
is unclear, ask one question at a time until the spec passes, then write it and
stop. Start implementation from the saved spec in a fresh session. When
unattended, record only confirmed scope and what remains open.

Report the file, lane, verification gaps and next authorized phase using
[States](../../references/workflow-contract.md#states). Use `In progress` when
investigation can proceed, `Decision needed` when a developer answer is required,
or `Blocked` when a prerequisite is missing.
