# Docstail

**The minimalist senior documentation engineer.** A portable, instruction-only
Agent Skill inspired by [Ponytail](https://github.com/DietrichGebert/ponytail).
It creates, updates, simplifies, reviews, and audits software-repository
documentation without unnecessary rewrites or scope creep.

## Install

Copy `SKILL.md` into the appropriate directory (creating it if necessary):

| Agent | Repository-local | All projects |
| --- | --- | --- |
| Codex | `.agents/skills/docstail/SKILL.md` | `~/.agents/skills/docstail/SKILL.md` |
| Claude Code | `.claude/skills/docstail/SKILL.md` | `~/.claude/skills/docstail/SKILL.md` |

Reload or restart your agent if it does not discover the new skill.
The skill needs no scripts, dependencies, hooks, or network access.

## Use

- **Codex:** `$docstail Review docs/AI_WORKFLOW.md for correctness and duplication.`
- **Claude Code:** `/docstail Review docs/AI_WORKFLOW.md for correctness and duplication.`
- **Edit:** `Use docstail to simplify docs/CODE_GUIDELINES.md without removing requirements.`
- **Audit:** `Use docstail to audit the repository documentation; report findings only.`
- **Modes:** `docstail lite`, `docstail full` (default), `docstail ultra`, `docstail off`.

For a documentation-only review, the skill reports findings without editing.
For an edit, it only changes documents within the authorized scope and checks
connected references. Repository-specific instructions remain authoritative
within their applicable scope.

## Design

Adapts Ponytail's *smallest complete solution* principle to documentation:
check whether content is needed, reuse an existing source of truth, edit the
smallest relevant section, and only then create new material. It keeps the
important distinction between **what the code currently does** and **what
project policy requires**.

This skill is an independent adaptation, not an official Ponytail component.
