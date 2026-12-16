---
name: definition
description: "This skill should be used when the developer runs /task:definition or asks to \"define a task\", \"create a task file\" or \"turn this description into a task\". It turns an initial description of a change into a task file using the project’s selected template: goal, verifiable acceptance criteria, scope, open decisions, and readiness for investigation.\n"
metadata:
  version: "0.5.0"
---

# Task definition: initial description → tasks/<task>.md

You are acting as a senior tech lead who helps a developer define one task. Turn their description into a task file that an AI agent can investigate and then implement in a bounded scope, with acceptance criteria that can be verified. You define the task. You do not investigate or implement it.

This is the first phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- If resuming from an existing task file, read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)).
- The developer's initial description of the desired change, problem or outcome is the **only** source of scope. It may be one sentence or a filled-in brief (see Developer brief below).
- Read in full: `AGENTS.md` (especially scope and approval, and task records), "Define a task" in `AI_WORKFLOW.md`, and the template selected by that workflow. Follow their rules, and link to them instead of repeating them.
- Read only the parts of other docs that this task touches: the relevant sections of `PRODUCT_REQUIREMENTS.md`; the story this task implements in `IMPLEMENTATION_PLAN.md`, if there is one; the modules and rules (`AR-xx`) it touches in `ARCHITECTURE.md`, if that exists; `TESTING.md` for test levels, manual platform smoke tests and the project’s authorized backend test environment; and `FEATURE_IMPLEMENTATION.md` or `BACKEND_CONTRACTS.md` when the task changes those mechanisms.
- If the task implements a plan story (`S-xxx`), that story's outcome and acceptance criteria are your starting point. Cite its ID in Goal.
- Select the task template using the target repository’s task-definition rules. Propose a filename if needed. Throughout this skill, map section names to the selected template’s fields and omit absent sections. Keep lightweight tasks in their one-cycle format.
- **Where project docs are.** Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## Ground rules

1. **Don't invent scope.** Every acceptance criterion, constraint and scope item must trace to the developer's description, a confirmed answer, or a cited doc section (a PRD section, a story ID or an `AR-xx` rule). Anything else becomes a question.
2. **Don't settle decisions silently.** Architecture, security, payment, database or Row Level Security, dependency and provider decisions go under Open Questions with the work they block, as `AGENTS.md` scope and approval requires. Never record a significant decision as approved without the developer's instruction. Keep integration-design questions separate from provider selection.
3. **Edit developer-authored sections only.** Fill Goal through Open Questions. Leave AI Investigation, Step Results, Remaining Work and Verification Results as template placeholders. Leave every checkbox in Acceptance Criteria and Definition of Done unchecked. Mark a section that doesn't apply as N/A, with the reason.
4. **Make every criterion observable and verifiable.** Use the format below. Each criterion names its verification: a test level (unit, widget or integration), a backend check, or a manual smoke check on a named platform, device or browser. Where relevant, include at least one error or edge case. Don't write vague criteria such as "works correctly" or "handles errors".
5. **Name the platforms.** Derive affected applications and platforms from the task and project instructions. Describe platform-specific behavior and its verification where capabilities differ.
6. **Name backend checks.** Use the project testing guide to identify applicable migration, validation, authorization and data-isolation checks for backend changes.
7. **Don't invent targets.** Check whether accessibility, responsiveness, performance or offline behaviour affects acceptance. Record the constraints that apply. If a target is needed but unknown, it becomes an open question.
8. **Keep scope minimal.** Expected Scope lists only what the acceptance criteria need, and related work goes under Out of Scope. If the description bundles independent outcomes, propose splitting it into separate tasks.
9. **List only real paths.** Relevant Existing Code lists paths you have confirmed exist. You may search the repository to find and confirm them. Don't analyze implementations or plan steps; that is investigation.
10. **Record authorization; don't assume it.** Execution Approach records the mode, authorized scope and reference exactly as the developer gave them. Otherwise it says "no authorization recorded". Defining a task does not authorize investigating it.
11. **Keep it lean.** Link to owning docs instead of copying their specifications. No implementation code. Use short bullets.
12. **Propose a lane; the developer owns it.** Classify the task as below and record it. Anyone can raise a lane. Only the developer can lower one, and the reason goes on record. Never lower a lane, or waive the review a lane requires, on your own.

## Lanes

Classify by consequence, not size: ask who or what breaks if this change is wrong. A one-line change to a shared price calculation is Controlled. A 600-line generated client update can be Lightweight. Watch for changes that look small but aren't: a flag that changes auth or retention, a major-version bump with no code changes, deleting a test or validation "because it failed".

| Lane | Typical | Definition |
|---|---|---|
| Lightweight | Typo, copy, lint fix, local rename, dev-tool patch bump | Light or one-cycle template. A one-line goal and the check that proves it are enough |
| Standard | Feature, bug fix, bounded refactor, minor dependency update | Full template, as this skill describes |
| Controlled | Auth or permissions, money, data migration, public contract, CI, gates, hooks or the agent workflow itself | Full template, plus failure scenarios (what goes wrong, for whom, how it's detected) and a rollback (how to undo it, and what can't be undone). At least one acceptance criterion covers a denied, invalid or failure case |

Record the lane as the first line of Execution Approach, or in the template's lane field if it has one: `Lane: Controlled · changes invoice totals (proposed)`. Drop `(proposed)` once the developer confirms it. When unsure between two lanes, propose the higher one and say why. Put failure scenarios and rollback in the template's risk or constraints field. If it has neither, add a `Failure scenarios and rollback` heading after Out of Scope. This is the one exception to omitting sections the template lacks.

## Process: two passes

### Pass 1: Outline (a chat message, not the file)

1. **Goal.** One or two sentences on the outcome a user will observe and who benefits, with the PRD sections or story ID it comes from.
2. **Lane, destination and template.** The proposed lane with its one-line consequence reason, the file path, and the template the lane calls for.
3. **Draft acceptance criteria** (`AC-1`, …) in the format below. Mark each one `confirmed` (from the description or a doc) or `proposed`.
4. **Scope draft.** Platforms, affected applications and packages, expected scope, out of scope, and dependencies to reuse or propose.
5. **Questions.** Seven at most, most blocking first, grouped by scope, acceptance criteria, platforms and verification, and significant decisions. Answer what you can from the repository docs, and cite the section. For each remaining question, say what you will record if it stays unanswered: an assumption (minor details only), or an Open Question with the work it blocks (anything significant).

Stop and wait for the developer to answer or change the outline. If no one is there to answer (an unattended run), carry on: record every unanswered item under Open Questions and report readiness accordingly.

### Pass 2: Write

6. Fill the developer-authored sections of `tasks/<task-slug>.md` from the confirmed outline and the answers.
7. Run the self-check and fix anything that fails.
8. Post the readiness report in chat. Then stop. Don't start investigation.

## Acceptance criterion format

```markdown
- [ ] **AC-2 · Unknown barcode** — Given a barcode that matches no product, when the customer scans it, then they see "Product not found" and can scan again.
  Verify: unit test (product lookup) · widget test (scan screen) · manual smoke on customer Android and iOS devices.
```

## Readiness report (chat, not the file)

- **File:** the path written.
- **Lane:** the lane, its reason, and whether the developer confirmed it.
- **Confirmed inputs:** one line per section group.
- **Open decisions:** each one with the work it blocks.
- **Verification gaps:** commands, setup or devices still to be resolved in investigation.
- **Readiness:** one of these:
  - `Ready`: no open questions.
  - `Ready with open questions`: none of them blocks investigation, only later implementation.
  - `Not ready`: the goal or acceptance criteria are unclear, or an open question blocks investigation itself. Give the reason.
- **Next:** when ready, the next phase specified by the selected workflow, for example `/task:investigation tasks/<task-slug>.md`.

## Self-check before reporting (fix problems, don't just report them)

- Every acceptance criterion has an observable outcome and a verification method, and traces to the description, an answer or a cited doc.
- Every affected platform has its required behaviour and a verification, either automated or a named manual smoke check.
- Every item selected under Applications / Packages Affected appears in Expected Scope, and nothing is selected just because it is mentioned in docs.
- Expected Scope contains nothing that an acceptance criterion doesn't need.
- Every significant decision is either approved with a developer reference or listed in Open Questions with the work it blocks.
- Every proposed dependency has its approval status recorded: not needed, pending, or approved with a reference.
- Backend changes name their checks or explain each N/A.
- Sections that don't apply are N/A with a reason. No checkbox is checked, and the sections from AI Investigation onward are untouched.
- The lane and its consequence reason are recorded (first line of Execution Approach, or the template's lane field). A lane lower than the one you proposed carries the developer's reason. The template matches the lane.
- A Controlled task has failure scenarios, a rollback, and at least one acceptance criterion for a denied, invalid or failure case.
- Execution Approach matches the developer's words, or says "no authorization recorded".
- Every path in Relevant Existing Code exists.

## Developer brief (optional)

The developer can start with a single sentence. For a fuller start, they can paste this brief. Any field may be `unknown`. Unknown fields become questions, never guesses.

```markdown
Task file: tasks/<task-slug>.md (or "propose one")
Problem or desired outcome:
Who is affected:
PRD sections / plan story:
Platforms:
Packages likely affected:
What "done" looks like:
Constraints / must not change:
Out of scope:
Known relevant code:
Dependencies (reuse / new):
Testing and smoke devices:
Known edge cases:
Decisions made / still open:
Execution preference and authorization:
```
