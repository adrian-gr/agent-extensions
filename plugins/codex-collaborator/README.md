# codex-collaborator

Claude–Codex workflow through the official Codex plugin for Claude Code. Claude plans and accepts; Codex investigates, implements, tests and reviews. The workflow lives in `skills/codex-collaborator/SKILL.md`. Its [workflow contract](skills/codex-collaborator/references/workflow-contract.md) defines the plan, Handoff, closure Packet and retry budget.

For a recorded task, collaborator launches the requested phase and uses the same [task lifecycle](skills/codex-collaborator/references/workflow-contract.md#task-phases) and review document as the task plugin. The bundled contract also supports standalone installs. An explicit work-in-progress review carries its own snapshot identity. The launching session owns run entries.

## Band

In Claude Code (terminal or the Desktop Code tab) the plugin adds a band above the prompt. It shares that slot with other bands such as Ponytail's.

- **On/off:** off tells the skill not to dispatch to Codex.
- **Mode:** Auto, Lightweight, Standard or Controlled (the lanes of the AI workflow). Auto lets the skill pick the mode by consequence. A chosen mode is a floor: the skill raises it when the change calls for more, and says so.
- **Model** and **effort:** defaults for eligible direct `codex-companion task` calls. Explicit review-model requirements and stage effort floors still apply. The model list comes from `~/.codex/models_cache.json` or `$CODEX_HOME` and excludes banned models.

Settings are remembered across sessions. Prompts carry only the current values, and the skill gets a `Band settings` section when it loads. The band checks supported direct companion commands at dispatch. See [model and effort precedence](skills/codex-collaborator/references/models.md).

## Maintainer checks

Run the [collaborator evaluation cases](https://github.com/adrian-gr/agent-extensions/blob/HEAD/tests/fixtures/plugin-workflows/collaborator-evals.md)
from `tests/fixtures/plugin-workflows/collaborator-evals.md` in the source checkout.
