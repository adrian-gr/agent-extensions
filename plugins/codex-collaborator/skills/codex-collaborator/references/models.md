# Model and effort

Resolve each eligible route once per unchanged checkout, config/profile, band and phase. Resolve again after settings change or a hook denial. Keep the existing developer ban on Claude Fable and GPT Astra in all stages.

1. **Model.** A recheck requires the original reviewer's recorded, allowed model, passed explicitly. Otherwise use the developer's explicit model or approved plan, then the current band selection for a direct companion `task`, then that route's effective configured default. Include `CODEX_HOME`, the active profile and project overrides when resolving defaults. Check model availability using the installed route and account model list when available. Stop if eligibility is unknown or the model is unavailable. An unknown original reviewer cannot be substituted without a developer decision and a new eligible review.
2. **Effort.** Controlled review and recheck require high effort or higher. For direct companion `task`, the band effort is a floor. Honor explicit developer choices that meet both floors. If an explicit choice is below a floor, surface the conflict before dispatch. Without an explicit choice use the band value raised to the stage minimum, otherwise the effective configured default raised to that minimum. If the route cannot prove the minimum, use a supported explicit qualifying value or leave required review outstanding. For other tasks a missing non-required effort can be recorded as unknown.
3. **Dispatch and record.** Pass `--model` for any selected override, and `--effort` for any explicit or floor-selected value. Leave flags unset when a qualifying configured default applies. Do not retry with a guessed slug or silently switch model. Record the observed effective vendor/model/effort from dispatch or resolved config. Label unverifiable values `unknown`. If observed settings violate a gate, the resulting review cannot count.

For Claude use a fresh, enforceably read-only context for required review. A named model on a subagent or session is usable only if the host can establish effective model and required effort. Stock `/codex:review` is supplementary and does not inherit direct-task band enforcement.

## Recommend a model

Advice for the developer, who chooses. It never dispatches, changes a setting or replaces the rules above: required review, recheck, effort floors and the model ban apply first. A recommendation the developer accepts counts as their explicit choice.

Take the first row that matches the step.

| Step | Claude | Codex |
|---|---|---|
| Required review or recheck | Only when Codex wrote the code: Opus 5.6, high for Controlled, else medium | Only when Claude wrote the code: Sol 6.2, high for Controlled, else medium |
| Controlled work | Opus 5.6, high | Sol 6.2, high |
| Definition, planning, UI design, unfamiliar or cross-module code, hard debugging | Opus 5.6, medium | Sol 6.2, medium (not for UI design) |
| Read-only search or log summary; scripted chore with no judgment | Haiku 5.5, medium (trial) | Luna 6, high (trial) |
| Lightweight change; Standard step with a settled plan, familiar code and an automated check | Sonnet 5.6, medium (trial) | Terra 6.1, medium (trial) |
| Anything else | Opus 5.6, medium | Sol 6.2, medium |

- **Recheck:** the original reviewer's recorded model replaces the one in the table.
- **Inputs:** the lane, the step's plan, `Familiar code:` and its checks, from the task record or the request. If one is missing, say which and use the last row.
- **Vendor:** stay with the vendor already implementing the task, so the other can review all of it. For new work suggest Claude unless the developer prefers Codex.
- **Trial:** not yet proven on this workflow. Say so, and name the non-trial model as the fallback.
- **Not enough:** when Sonnet at medium falls short, suggest Opus at medium before raising Sonnet's effort. A larger model can be the strategy change the retry budget asks for. It doesn't reset the attempts.
- **Session:** suggest a fresh session for a different model, because switching mid-session writes the whole context to the new model's cache. Keep `all` in one session, on the model its hardest remaining step needs.

Answer with the model and effort, one reason tied to the step, the fallback for a trial, and how to start it:

- **Claude:** `claude --model <id> --effort <level> "<next command>"`, with `claude-opus-5-6`, `claude-sonnet-5-6` or `claude-haiku-5-5`. In the Desktop app, pick them in a new session. Opus 5.6 and Sonnet 5.6 need Claude Code 2.1.354 or later.
- **Codex:** `gpt-6.2-sol`, `gpt-6.1-terra` or `gpt-6-luna`, passed as rule 3 says once the developer asks for the dispatch.

### Basis

Last verified 2026-12-22. Recheck when either vendor releases a model.

| Model | Input / output per 1M tokens | Vendor's stated use |
|---|---|---|
| Opus 5.6 | $4 / $20 | Long-running agentic coding, hard debugging, front-end work |
| Sonnet 5.6 | $2 / $10 | Well-scoped coding and bug fixes |
| Haiku 5.5 | $0.10 / $0.50, prompts up to 100K tokens | High-volume, simple work and subagents |
| Sol 6.2 | 50 / 250 credits | Everyday coding |
| Terra 6.1 | 25 / 125 credits | Writing, visual understanding, computer use |
| Luna 6 | 2.5 / 12.5 credits | Focused, repeatable work; OpenAI suggests starting at high |

Dollars and credits can't be compared. On Anthropic's FrontierCode 2.0 results, Opus scores 56% at medium, and Sonnet 47% at medium and 52.1% at xhigh. No comparable coding result was found for Terra or Luna.

Sources: [Claude models](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model), [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6), [Codex models](https://learn.chatgpt.com/docs/models), [Codex rates](https://learn.chatgpt.com/docs/pricing.md).
