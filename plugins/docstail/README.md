# Docstail

An instruction-only skill for editing, reviewing, and auditing repository
documentation. It checks factual descriptions against the implementation and
flags conflicts with the owning policy or decision.

## Install

Use the [shared installation instructions](https://github.com/adrian-gr/agent-extensions#install).
For a manual install, copy the `skills/docstail` folder into your host's skills
directory. Docstail has no scripts or runtime dependencies.

## Use

- **Codex** — `$docstail Review docs/AI_WORKFLOW.md for correctness and duplication.`
- **Claude Code** — `/docstail Review docs/AI_WORKFLOW.md for correctness and duplication.`
- **Edit** — `Use docstail to simplify docs/CODE_GUIDELINES.md while preserving its requirements.`
- **Audit** — `Use docstail to audit the repository documentation and report findings.`

Reviews and audits are read-only by default. Edits stay within the authorized
documentation scope and include checks of affected references. Docstail accepts
`lite`, `full` (default), and `ultra` for the current documentation task. Use
`docstail off` to opt out.

Docstail is an independent skill inspired by
[Ponytail](https://github.com/DietrichGebert/ponytail).
