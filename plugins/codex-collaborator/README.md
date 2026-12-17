# codex-collaborator

Claude–Codex workflow through the official Codex plugin for Claude Code. Claude plans and accepts; Codex investigates, implements, tests and reviews. The workflow lives in `skills/codex-collaborator/SKILL.md`. Its [workflow contract](skills/codex-collaborator/references/workflow-contract.md) defines the plan, Handoff, closure Packet and retry budget.

For a recorded task, collaborator launches the requested phase and uses the same [task lifecycle](skills/codex-collaborator/references/workflow-contract.md#task-phases) and review document as the task plugin. The bundled contract also supports standalone installs. An explicit work-in-progress review carries its own snapshot identity. The launching session owns run entries.

## Band

In Claude Code (terminal or the Desktop Code tab) the plugin adds a band above the prompt. It shares that slot with other bands such as Ponytail's.

- **On/off:** off tells the skill not to dispatch to Codex.
- **Mode:** Auto, Lightweight, Standard or Controlled (the lanes of the AI workflow). Auto lets the skill pick the mode by consequence. A chosen mode is a floor: the skill raises it when the change calls for more, and says so.
- **Model** and **effort:** the Codex model and reasoning effort required on every direct `codex-companion task` call, or the default (the Codex config's model, the skill's per-stage effort). The list comes from `~/.codex/models_cache.json` (or `$CODEX_HOME`), without models `references/models.md` bans.

Settings cost no turn and are remembered across sessions. Every prompt carries them as one line of context Claude reads (not shown to you), so Claude knows the band without the skill loaded. The skill also gets them as a `Band settings` section each time it loads.
