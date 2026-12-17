---
name: "architecture"
description: "Turn PRODUCT_REQUIREMENTS.md and IMPLEMENTATION_PLAN.md into ARCHITECTURE.md plus ADRs: drivers, modules, data and sync, and checkable rules for AI-implemented stories."
---

# Document the architecture for the plan

Read the implementation plan and the requirements named by its repository-relative `Requirements:` pointer. Without a pointer use the project-designated requirements document or `PRODUCT_REQUIREMENTS.md`. Follow `AGENTS.md` for locations and workflow. Read relevant existing architecture, Accepted ADRs, scaffold and testing rules. Plan assumptions are provisional. Surface conflicts with accepted decisions and identify the dependent design work. Do not select an unapproved consequential option.

Update architecture in place. Preserve existing anchors, `AR-xx` rules, decision identifiers and ADR status. Use `ARCHITECTURE.md` at the designated location, defaulting to the root for a new document. Use the project's ADR location or `docs/adr/`. Ask about competing copies. For a new document, use a small core:

- **Drivers and constraints.** Link requirements and story IDs to the decisions they affect. Identify the first relevant milestone.
- **Boundaries and ownership.** Map requirements and features to modules, named entry points, dependency direction, and relevant shared patterns. Show where a new change belongs. Add data, state, sync, migration, platform, integration, test or deployment guidance only where it changes an implementation decision.
- **Checkable rules.** Give stable `AR-xx` IDs and name existing automated enforcement, proposed verification, or manual review. Identify risk paths with their consequence. Follow the repository's risk path policy.
- **Decisions and gaps.** Link owning ADRs for rationale and trade-offs, candidate stack constraints and affected stories. Use the existing ADR format, or record the identifier, status, date, linked drivers, decision, alternatives and consequences. A new ADR is Proposed until the developer explicitly approves its decision. Keep other stack details provisional until decided. Cite or propose superseding an existing ADR rather than silently replacing it.

Run a checkpoint when requested or needed to resolve a consequential conflict. Otherwise write the authorized draft and expose what is provisional. Record proposed changes to plan or policy docs without editing those files unless requested. Check that every in-scope story has a valid module and dependency path, existing links remain valid, and reviewers can verify each rule.
