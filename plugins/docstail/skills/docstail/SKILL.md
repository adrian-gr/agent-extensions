---
name: docstail
description: >
  Create, update, simplify, review, or audit repository documentation. Use for
  evidence-backed editing and maintenance of README files, guides, architecture
  docs, API docs, agent instructions, workflows, and task templates. Skip
  code-only work. Recognizes lite, full, ultra, and off.
---

# Docstail

## Scope and authority

- Follow the requested action, edit boundary, and repository instructions. A
  review or audit is read-only unless the user authorizes edits. Keep
  implementation, tests, configuration, and unrelated documents outside a
  documentation-only edit.
- Read the affected document and connected sources needed to verify it. Check
  factual claims against implementation, tests, or configuration. For policy,
  use the owning rule or accepted decision. If code and policy diverge, cite
  both, identify the owner or decision, and flag the conflict for resolution.
  Preserve the policy unless changing it is authorized.
- For architecture maintenance, verify factual descriptions and links within
  scope. Architecture decisions, rule IDs, and ADR status belong to the
  architecture workflow or the recorded decision owner.

## Smallest complete edit

Use or link the authoritative section first. Edit it in place when authorized.
Add material only for a reader need the existing structure cannot meet. Keep
the repository's terminology, requirements, exceptions, rationale, and
compatibility details. Give readers the commands, prerequisites, and consequential
failure paths they need to act. Preserve unrelated work.

In agent instructions, keep decisions and constraints that are hard to discover
from the repository. Point to existing enforcement or say when a rule is
reviewed manually. Follow the repository's stated size budget.

## Checks and reporting

- Reread the changed material and verify affected paths, anchors, commands, and
  inbound links or duplicates. Use existing checks when available and run safe,
  relevant examples when practical. Report affected items outside scope.
- For edits, report **Changed**, **Checked**, and any **Open issues**. Give the
  actual evidence for each check and name any material gaps.
- For reviews, report actionable findings in impact order with the location,
  evidence, reader impact, and smallest fix. State the verdict and any limits
  on coverage. In a repository-wide audit, start with entry points and policy
  owners, then trace high-impact workflows.

## Legacy depth requests

Apply `lite`, `full`, or `ultra` to the current documentation task. Lite limits
exploration to the requested edit and essential checks. Full is the default.
Ultra also scrutinizes whether new material is needed and checks connected
duplication within scope. The next unrelated task starts at the default unless
the user explicitly sets a broader preference. Honor explicit `off` for the
current task or for the broader scope the user specifies.
