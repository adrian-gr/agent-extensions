# codex-collaborator

Use the [collaborator skill](skills/codex-collaborator/SKILL.md) to coordinate
Claude and Codex through the official Codex plugin for Claude Code.

For a recorded task, make the repository's task phase or the `task` plugin
available to the launcher. That phase owns approvals, verification, the task
record and closure. Collaborator dispatches it and returns its evidence.
Standalone planning, handoffs and second opinions use a minimal handoff.
An explicit work-in-progress review carries its own snapshot identity.

## Model advice

Ask "which model for step 2 of `tasks/<task>.md`?" to get a model, effort,
reason and start command. The [routing table](skills/codex-collaborator/references/models.md#recommend-a-model)
covers Opus 5.6, Sonnet 5.6, Haiku 5.5 and the Codex models. It is advice only:
you choose, and it starts nothing. Entries marked as trials are unproven here.
With the band off, the skill doesn't give advice either.

## Band

In Claude Code (terminal or the Desktop Code tab) the plugin adds a band above the prompt. It shares that slot with other bands such as Ponytail's.

- **On/off:** off tells the skill not to dispatch to Codex.
- **Mode:** Auto follows the applicable workflow's risk assessment. An explicit
  Lightweight, Standard or Controlled setting applies a floor. The task
  workflow owns recorded lane changes.
- **Model** and **effort:** defaults for eligible direct `codex-companion task` calls. Explicit review-model requirements and stage effort floors still apply. The model list comes from `~/.codex/models_cache.json` or `$CODEX_HOME` and excludes banned models.

Settings are remembered across sessions. Prompts carry only the current values, and the skill gets a `Band settings` section when it loads. The band checks supported direct companion commands at dispatch. See [model and effort precedence](skills/codex-collaborator/references/models.md).

## Maintainer checks

Run the [collaborator evaluation cases](https://github.com/adrian-gr/agent-extensions/blob/HEAD/tests/fixtures/plugin-workflows/collaborator-evals.md)
from `tests/fixtures/plugin-workflows/collaborator-evals.md` in the source checkout.
