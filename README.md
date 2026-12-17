# agent-extensions

Skills and plugins for AI-assisted software development, packaged as a plugin
marketplace for Claude Code and Codex.

| Plugin | Skills | What it does |
| --- | --- | --- |
| `task` | `definition`, `investigation`, `implementation`, `review`, `review-fixes` | Define a task, plan and implement its steps, review them, and address verified review findings. See [plugins/task](plugins/task/README.md). |
| `milestone-planning` | `milestone-planning` | `PRODUCT_REQUIREMENTS.md` → `IMPLEMENTATION_PLAN.md` with stories and milestones. |
| `architecture` | `architecture` | Requirements + plan → `ARCHITECTURE.md` and ADRs. |
| `docstail` | `docstail` | Create, simplify, review or audit repository documentation. |
| `visual-design` | `visual-design` | Create, refine or critique visual design. |
| `requirements-prototype` | `requirements-prototype` | Clickable HTML/CSS/JS prototype traced to a product spec. |
| `codex-collaborator` | `codex-collaborator` | Claude plans and accepts; Codex investigates, implements, tests and reviews. Claude Code only; needs the [Codex plugin](https://github.com/openai/codex-plugin-cc). |

## Install

**Claude Code**

```text
/plugin marketplace add adrian-gr/agent-extensions
/plugin install task@agent-extensions
```

`codex-collaborator` also needs OpenAI's Codex plugin:

```text
/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
```

**Codex**

```text
codex plugin marketplace add adrian-gr/agent-extensions
codex plugin add task@agent-extensions
```

**Hermes**

Hermes installs skills, not plugins. Install each skill by its path:

```text
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/definition
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/investigation
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/implementation
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/review
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/review-fixes
hermes skills install adrian-gr/agent-extensions/plugins/milestone-planning/skills/milestone-planning
hermes skills install adrian-gr/agent-extensions/plugins/architecture/skills/architecture
hermes skills install adrian-gr/agent-extensions/plugins/docstail/skills/docstail
hermes skills install adrian-gr/agent-extensions/plugins/visual-design/skills/visual-design
hermes skills install adrian-gr/agent-extensions/plugins/requirements-prototype/skills/requirements-prototype
```

Skills land in `~/.hermes/skills/` without a plugin prefix, so the `task` skills are
`definition`, `investigation`, `implementation`, `review` and `review-fixes`.
Copy `plugins/task/references/` to `~/.hermes/references/`, beside `skills/`.

**Other agents**: each skill is a plain [Agent Skills](https://agentskills.io) folder at
`plugins/<plugin>/skills/<skill>/SKILL.md`. Copy it into the agent's skills directory.
For task skills, also copy `plugins/task/references/` beside the skills directory
so `../../references/` resolves from each installed skill folder.

## Layout

```text
.claude-plugin/marketplace.json     Claude Code marketplace
.agents/plugins/marketplace.json    Codex marketplace
plugins/<name>/
  .claude-plugin/plugin.json
  .codex-plugin/plugin.json
  skills/<skill>/SKILL.md
```

To add a plugin, create `plugins/<name>/` with both manifests and list it in both
marketplace files. A Claude Code–only plugin (such as `codex-collaborator`) has only
the Claude manifest and marketplace entry.

## Maintainer checks

The [43 collaborator evaluation cases](tests/fixtures/plugin-workflows/collaborator-evals.md)
define the scenarios and expected outcomes for paired host runs in scratch checkouts.

Edit the canonical workflow contract in `plugins/task/references/`. The standalone
collaborator keeps a generated excerpt at its existing reference path. Generate
it after policy edits, then run the package check, Claude validation, hook tests
and `git diff --check`. The package check also verifies both catalogs and packaged
Markdown links.

```powershell
node tests/packaging/check-plugins.mjs --sync-contract
node tests/packaging/check-plugins.mjs
```
