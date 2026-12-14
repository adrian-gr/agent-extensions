# codex-collaborator

Claude–Codex workflow through the official Codex plugin for Claude Code. Claude plans and accepts; Codex investigates, implements, tests and reviews. The workflow lives in `skills/codex-collaborator/SKILL.md`.

## Band

In Claude Code (terminal or the Desktop Code tab) the plugin adds a band above the prompt. It shares that slot with other bands such as Ponytail's.

- **Mode:** Auto, Lightweight, Standard or Critical. Auto lets the skill pick the mode by risk. Any other choice is sent as `Mode: <name>.` at the start of each button's request. Clicking a mode only changes what the buttons send, so it costs no turn. The choice is remembered across sessions.
- **Buttons:** Investigate, Plan audit, Implement and Review each run `/codex-collaborator:codex-collaborator` with a short request for that stage. The skill's gates still apply, so Implement stops when no step is approved. Status runs `/codex:status`.
- **Compact row:** the mode, the running or last Codex job with its time, and Claude's cost so far.
- **Details:** Claude's cost (last turn and average), tokens, turns and time, the number of Codex jobs (done, failed or running), the flags of the last job (read-only or write, model, effort, fresh or resume) and the total wall-clock time of Codex dispatches.

A Codex job is any start of the `codex:codex-rescue` subagent; it ends when that subagent's turn ends. User-run `/codex:review` commands aren't counted. Codex's own tokens aren't visible to Claude Code, so the token figures cover Claude and the rescue wrapper only.
