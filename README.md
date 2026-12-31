# agent-extensions

Skills and plugins for AI-assisted software development, packaged as a plugin
marketplace for Claude Code and Codex.

| Plugin | Skills | What it does |
| --- | --- | --- |
| `task` | `setup`, `definition`, `investigation`, `audit`, `implementation`, `review`, `review-fixes`, `recheck`, `next` | Take a change from idea to reviewed pull request in one task file. Start with [plugins/task](plugins/task/README.md). |
| `milestone-planning` | `milestone-planning` | `PRODUCT_REQUIREMENTS.md` → `IMPLEMENTATION_PLAN.md` with stories and milestones. |
| `architecture` | `architecture` | Requirements + plan → `ARCHITECTURE.md` and ADRs. |
| `docstail` | `docstail` | Create, simplify, review or audit repository documentation. |
| `visual-design` | `visual-design` | Create, refine or critique visual design. |
| `requirements-prototype` | `requirements-prototype` | Clickable HTML/CSS/JS prototype traced to a product spec. |
| `engineering` | `define`, `investigate`, `implement`, `proactive`, `code-check` | Take a change from request to checked code; needs no other plugin. `define` questions a rough request and writes the definition part of a task file. `investigate` traces the code, compares approaches, tries to break its own plan and writes the investigation part. `implement` builds the planned steps, proves each one and stops when the plan is wrong. `proactive` thinks ahead while building a change without a task file: callers, reuse, failures, tests. `code-check` answers eleven plain questions about finished code, especially AI-generated, or reviews a finished task, and is read-only. |
| `codex-collaborator` | `codex-collaborator`, `model-advice` | Send single jobs to Codex and check the results; get model advice for a step. Claude Code only; needs the [Codex plugin](https://github.com/openai/codex-plugin-cc). See [plugins/codex-collaborator](plugins/codex-collaborator/README.md). |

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
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/setup
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/definition
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/investigation
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/audit
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/implementation
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/review
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/review-fixes
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/recheck
hermes skills install adrian-gr/agent-extensions/plugins/task/skills/next
hermes skills install adrian-gr/agent-extensions/plugins/milestone-planning/skills/milestone-planning
hermes skills install adrian-gr/agent-extensions/plugins/architecture/skills/architecture
hermes skills install adrian-gr/agent-extensions/plugins/docstail/skills/docstail
hermes skills install adrian-gr/agent-extensions/plugins/visual-design/skills/visual-design
hermes skills install adrian-gr/agent-extensions/plugins/requirements-prototype/skills/requirements-prototype
hermes skills install adrian-gr/agent-extensions/plugins/engineering/skills/define
hermes skills install adrian-gr/agent-extensions/plugins/engineering/skills/investigate
hermes skills install adrian-gr/agent-extensions/plugins/engineering/skills/implement
hermes skills install adrian-gr/agent-extensions/plugins/engineering/skills/proactive
hermes skills install adrian-gr/agent-extensions/plugins/engineering/skills/code-check
```

Skills land in `~/.hermes/skills/` without a plugin prefix, so the `task` skills are
`setup`, `definition`, `review` and so on.
Copy `plugins/task/references/` to `~/.hermes/references/`, beside `skills/`.

**Other agents**: each skill is a plain [Agent Skills](https://agentskills.io) folder at
`plugins/<plugin>/skills/<skill>/SKILL.md`. Copy it into the agent's skills directory.
For task skills, also copy `plugins/task/references/` beside the skills directory
so `../../references/` resolves from each installed skill folder.

## Telemetry

[`telemetry/`](telemetry/README.md) is a local, offline tool that turns task records into an append-only event log (`telemetry/.local/events.jsonl`, git-ignored). It tracks runs, first-pass results, review findings and, optionally, token usage per Claude or Codex session. Task files stay the source of truth; the log is derived from them and never edited by hand. Read [providers](telemetry/providers.md) before trusting token numbers.

Typical use, from inside the repository:

```powershell
node telemetry/telemetry.mjs import tasks/<task>.md
node telemetry/telemetry.mjs finding --task tasks/<task>.md --lane standard --phase review --category verification --severity major --problem "Short description" --disposition open
node telemetry/telemetry.mjs usage tasks/<task>.md
```

- Log each run as a `Runs:` line in the task file. `import` skips duplicates, so re-running it is safe.
- Token usage is off until you run `node telemetry/telemetry.mjs enable`. Run `prune --older-than 30` now and then; nothing is deleted automatically.
- Only counters, IDs, models and efforts are stored. No prompts, transcripts or code.

Tests: `node --test "tests/telemetry/*.test.mjs"`.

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

The [collaborator evaluation cases](tests/fixtures/plugin-workflows/collaborator-evals.md)
and the [task cases](tests/fixtures/plugin-workflows/task-evals.md)
define the scenarios and expected outcomes for host runs in scratch checkouts.

Edit task lifecycle policy in `plugins/task/references/`. Edit Claude–Codex
dispatch in the collaborator skill and its references. Run the package check,
Claude validation, hook tests and `git diff --check` for collaborator changes.
The package check verifies both catalogs and packaged Markdown links.

```powershell
node tests/packaging/check-plugins.mjs
```
