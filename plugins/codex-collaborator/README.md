# codex-collaborator

Lets Claude Code send single jobs to Codex and check what comes back. Claude Code only; it needs OpenAI's [Codex plugin](https://github.com/openai/codex-plugin-cc).

```text
/plugin marketplace add openai/codex-plugin-cc
/plugin install codex@openai-codex
/plugin marketplace add adrian-gr/agent-extensions
/plugin install codex-collaborator@agent-extensions
```

| Skill | Ask | What you get |
|---|---|---|
| [`codex-collaborator`](skills/codex-collaborator/SKILL.md) | "Have Codex implement step 2 of `tasks/<task>.md`" · "Get a second opinion from Codex on this approach" | One Codex job, checked against the repository |
| [`model-advice`](skills/model-advice/SKILL.md) | "Which model for step 2 of `tasks/<task>.md`?" | A model, effort, reason and start command. It starts nothing |

**Codex writes code only when you say so,** in the request or in the task's `Implementer:` field. The [`task`](https://github.com/adrian-gr/agent-extensions/tree/main/plugins/task) workflow asks for Codex by itself only where the other vendor is required: plan audits, negative tests, and independent reviews and rechecks. Without `task`, you can still ask for one-off handoffs and second opinions.

## Band

The band above the prompt (terminal and Desktop Code tab) holds the settings, which are remembered across sessions.

- **On/off:** off tells the skill not to dispatch and refuses direct Codex job commands. `model-advice` still answers, with Claude models only.
- **Mode:** a floor for how careful the workflow is. Auto follows the task's lane. Lightweight, Standard or Controlled sets a minimum. It doesn't choose who writes the code.
- **Model** and **effort:** defaults for Codex jobs. Review and recheck requirements still win ([rules](skills/codex-collaborator/references/models.md)). The list comes from `~/.codex/models_cache.json` or `$CODEX_HOME`, without banned models.

It shares its slot with other bands, such as Ponytail's.

## Maintainer checks

Run the [collaborator evaluation cases](https://github.com/adrian-gr/agent-extensions/blob/HEAD/tests/fixtures/plugin-workflows/collaborator-evals.md)
from `tests/fixtures/plugin-workflows/collaborator-evals.md` in the source checkout.
