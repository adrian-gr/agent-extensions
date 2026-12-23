---
name: model-advice
description: "Recommend a model, vendor and effort for a task, step or session in Claude Code or Codex, at the lowest cost that fits. Use for \"which model for step 2?\", \"can Sonnet do this?\" or \"try a bigger model?\". Advice only. Not for an app's own API calls."
---

# Recommend a model

Read only the task record or request you need, answer, and stop. Don't start the step, dispatch a job or change a setting: the developer chooses, and a recommendation they accept counts as their explicit choice.

Fixed rules come first: the vendor that didn't write the code reviews it, a recheck keeps the original reviewer's model, Controlled review and recheck run at high effort or above, and Claude Fable and GPT Astra are banned. When the band says Codex is off, recommend Claude only; if the step needs the other vendor, say so.

Take the first row that matches the step.

| Step | Claude | Codex |
|---|---|---|
| Required review or recheck | Only when Codex wrote the code: Opus 5.6, high for Controlled, else medium | Only when Claude wrote the code: Sol 6.2, high for Controlled, else medium |
| Controlled work | Opus 5.6, high | Sol 6.2, high |
| Definition, planning, UI design, unfamiliar or cross-module code, hard debugging | Opus 5.6, medium | Sol 6.2, medium (not for UI design) |
| Read-only search or log summary; scripted chore with no judgment | Haiku 5.5, medium (trial) | Luna 6, high (trial) |
| Lightweight change; Standard step with a settled plan, familiar code and an automated check | Sonnet 5.6, medium (trial) | Terra 6.1, medium (trial) |
| Anything else | Opus 5.6, medium | Sol 6.2, medium |

- **Recheck:** the original reviewer's recorded model replaces the one in the table. If the record names none, the developer decides.
- **Inputs:** the lane, the step's plan, `Familiar code:` and its checks, from the task record or the request. If one is missing, say which and use the last row.
- **Vendor:** stay with the vendor already implementing the task, so the other can review all of it. For new work suggest Claude unless the developer prefers Codex.
- **Trial:** not yet proven on this workflow. Say so, and name the non-trial model as the fallback.
- **Not enough:** when Sonnet at medium falls short, suggest Opus at medium before raising Sonnet's effort. A larger model can be the strategy change the retry budget asks for. It doesn't reset the attempts.
- **Session:** suggest a fresh session for a different model, because switching mid-session writes the whole context to the new model's cache. Keep `all` in one session, on the model its hardest remaining step needs.

## Answer

Give the model and effort, one reason tied to the step, the fallback for a trial, and how to start it:

- **Claude:** `claude --model <id> --effort <level> "<next command>"`, with `claude-opus-5-6`, `claude-sonnet-5-6` or `claude-haiku-5-5`. In the Desktop app, pick them in a new session. Opus 5.6 and Sonnet 5.6 need Claude Code 2.1.354 or later.
- **Codex:** `gpt-6.2-sol`, `gpt-6.1-terra` or `gpt-6-luna`, dispatched with `codex-collaborator` once the developer asks for it.

## Basis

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
