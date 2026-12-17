---
name: "milestone-planning"
description: "Turn a product requirements file (e.g. PRODUCT_REQUIREMENTS.md) into IMPLEMENTATION_PLAN.md: features, user stories with acceptance criteria, and their assignment to milestones."
---

# Plan implementation milestones

Use the requested requirements file. On updates, otherwise use the plan's existing `Requirements:` pointer, then the project's designated requirements file, with `PRODUCT_REQUIREMENTS.md` as the default. Resolve project docs using `AGENTS.md`, then the repository root or `docs/`. Ask about ambiguous copies. Read requirements in full, then the applicable decisions, architecture and task-template fields. Use the existing plan location and format for updates.

Work from the scope and priorities actually stated. Preserve existing requirement, feature, story and AC IDs. Assign IDs only where absent. Trace each story to an explicit requirement, a necessary enabler or a bounded investigation. Put any material unknown in Open Questions with affected stories and its decision deadline. State provisional assumptions. Ask or pause only when requested, required by the repository or necessary to resolve a consequential choice. Keep work that depends on that choice blocked.

For a new plan, start with `Requirements: <repository-relative path>`. Record scope, open questions, ordered milestones, story outcomes and explicit deferrals. Use one requirement index that maps requirements to story IDs or deferral reasons. Each milestone has an observable exit for the project, such as a runnable flow, CLI invocation, integration probe or migration check.

Each story is a reviewable vertical slice when practical. Name its stable `S-xxx`, feature or requirement references, prerequisites, and stable `AC-n` outcomes with checks. Include material failure cases. Within and across milestones, place prerequisites first and avoid cycles. Check that the selected task template can consume each story and that all required outcomes are covered or deferred explicitly.

Add scaffold, checks, seed data or a stack decision spike only where the product and current project need them. Put the riskiest prerequisite first. Keep implementation work that depends on an undecided stack neutral or marked provisional until the prerequisite is decided. When adding a verification entry point, identify how local focused checks and CI's fuller checks fit the project.
