---
name: definition
description: "Turn a description of a change into a task file in tasks/: goal, verifiable acceptance criteria, scope, lane and open questions. Use for /task:definition, \"define a task\" or \"create a task file\". Doesn't investigate code or plan steps."
metadata:
  version: "0.8.0"
---

# Define a task

Write down what was asked and confirmed, so a fresh reader can build it and tell when it is done without the chat.

## Read

- The developer's description, the requirements they adopt and their confirmed answers. These are the scope.
- `AGENTS.md`, the workflow's task-definition section and the task template. Without a template in the repository, use the [plugin's](../setup/assets/TASK_TEMPLATE.md) and suggest `/task:setup`.
- Only the PRD sections, existing story and `AR-xx` rules that apply ([where they are](../../references/record.md#project-docs)).
- When resuming, the [Handoff block](../../references/record.md#handoff-block) first.

## Rules

1. **Don't invent scope.** Every criterion, constraint and scope item traces to the description, a confirmed answer or a cited doc section. Anything else becomes a question.
2. **Surface [decisions](../../references/lanes.md#decisions); don't settle them.** Put them under Open Questions with the work they block, unless the developer approved them on record.
3. **Make every criterion observable and verifiable,** in the format below, with the material error and edge cases. No "works correctly". An unknown platform, device, target (accessibility, performance, offline) or check prerequisite is a question, not a guess.
4. **Cite only paths you confirmed exist.** Don't trace implementations; that is investigation.
5. **Record authorization in the developer's words,** or `no authorization recorded`. Defining a task doesn't authorize investigating it. When the developer's answers also authorize investigation or implementation, record that, finish the task file and stop: those phases start in a fresh session, never in this one.
6. **Write only Goal through Open Questions, and the lane and next action in Handoff.** On creation leave later fields as placeholders and criteria unchecked. On resume keep `AC-n` IDs, check marks and downstream evidence. Before changing a verified criterion, flag the evidence it invalidates and what needs rechecking.

## Steps

1. Propose a [lane](../../references/lanes.md#lane-and-approval) with its consequence. The developer confirms it. A Lightweight change gets a one-line spec instead of a task file: stop here with the `one cycle` command.
2. Draft the fields:
   - **Goal and scope:** the user-visible outcome, story ID, platforms, packages, paths and exclusions. Cite owning docs instead of repeating them. Propose splitting independent outcomes.
   - **Acceptance and checks:** the criteria, platform differences, and backend authorization or isolation checks that apply.
   - **Risks:** for Controlled, failure scenarios, a rollback and at least one denied, invalid or failure criterion.
   - **Follow:** the path or symbol of an existing canonical example, when one applies.
   - **Open Questions:** each missing fact or decision, the sources you inspected and what it blocks. Mark reversible assumptions.
3. Cold-read it as someone without the chat. Where intent is unclear, ask one question at a time. When unattended, record only confirmed scope and leave the rest open.
4. Save the file, check it against the rules, report and [stop](#stop-here).

```markdown
- [ ] **AC-2 · Unknown barcode** — Given a barcode that matches no product, when the customer scans it, then they see "Product not found" and can scan again.
  Verify: unit test (product lookup) · widget test (scan screen) · manual smoke on customer Android and iOS devices.
```

## Report

- The file, and the lane with its reason and whether it is confirmed.
- Open decisions with the work they block, and checks, setup or devices still to resolve.
- The [state](../../references/record.md#states), and the next command in a fresh session: `/task:investigation tasks/<task>.md`, or what would unblock it.

## Stop here

This session ends with the task file, also when the developer's answers arrive in a later message and say "plan and build it" or "go ahead". Those words authorize the next session, not this one:

1. Record them under Execution Approach and update the task file.
2. Don't load the investigation or implementation skill, edit code or tests, or commit.
3. End the report with the next command and: "Run this in a fresh session. No code was changed."
