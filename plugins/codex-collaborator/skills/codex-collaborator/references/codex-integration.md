# Codex integration (Claude Code plugin)

Commands and job handling. Nothing here authorizes implementation, changes settings or bypasses a gate. If this file and the installed plugin disagree, the plugin wins: check `scripts/codex-companion.mjs` under its `installPath`. Last verified against plugin v1.0.6 on 2026-12-17; re-check `handleTask` in that script after each update, because upstream treats the command line as internal.

## Readiness

Confirm the official Codex plugin is available and authenticated. If not, ask the developer to run `/codex:setup` and resolve the reported blocker. Don't install software, change authentication or switch executors silently.

If the runtime probe fails although the Codex CLI works, check the companion's child shell: in v1.0.6 an inherited PowerShell `SHELL` failed the Windows probe, and the default Windows shell worked.

## Invocation

The main Claude session calls the companion's `task` command directly with `Bash`, for reviews and rechecks too. Don't use `/codex:rescue` or the `codex:codex-rescue` agent: they infer permissions, resume and background from prose, while the band checks explicit flags on Bash calls.

1. Find the companion: `installPath` of `codex@openai-codex` in `~/.claude/plugins/installed_plugins.json`, then `scripts/codex-companion.mjs`.
2. `Write` the prompt to a file in the scratchpad. Never put it on the command line or pipe it in: the band hook refuses a call without `--prompt-file`.
3. Run, in one `Bash` call:

   ```text
   node "<installPath>/scripts/codex-companion.mjs" task --fresh|--resume-last [--write]
     [--model <resolved>] [--effort <resolved>] --cwd "<C:/abs/checkout>" --prompt-file "<C:/abs/prompt.txt>"
   ```

| Flag | Use |
|---|---|
| `--fresh` or `--resume-last` | Always pass one. `--resume-last` continues the latest thread, not a chosen job: only when task, checkout and permissions match and no other thread could be the latest. Going from read-only to write needs `--fresh` after approval |
| `--write` | Only for an authorized write job. Without it the Codex sandbox enforces read-only |
| `--model`, `--effort` | As [models.md](models.md) says. When the band sets one and the call lacks it, the hook refuses and says what to add; run it again with that. A higher effort or an explicit model stays |
| `--cwd` | The recorded checkout, or its worktree when one was recorded. The prompt still carries the envelope's checkout check |

- **Paths:** forward slashes everywhere (`C:/Users/x`), and compare checkouts by normalized path. A single-argument call is re-split with `\` as an escape; the flags above always make it several.
- **Long jobs:** set `run_in_background: true` on the Bash call; Claude is notified when it exits. Don't pass the companion's own `--background`.
- **Result:** exit 0 is not Codex success. Read what it returned.

## Job lifecycle

1. Record the task path, checkout, who completes the job (Claude or the developer), and the job or Codex session ID when available. Prefer the job ID, since one session can span several jobs. Handle each terminal result once.
2. The result arrives as the Bash output or its background notification. If it is empty or ambiguous, the job is pending: ask the developer to run `/codex:status` before any retry, and never start another writer while an outcome is uncertain.
3. If a job was queued with the companion's `--background` anyway, ask the developer to run `/codex:status <job-id>` and `/codex:result <job-id>`. Don't poll.
4. Completed, failed and cancelled are different outcomes. Completed doesn't prove correct work, and cancelling doesn't undo changes. Cancel (`/codex:cancel <job-id>`) only an authorized job.
5. On failure, cancellation, timeout or an exhausted usage limit, inspect partial changes against the baseline, keep the task and evidence, and get approval before changing scope or executor. Don't retry repeatedly.

## Stock commands and usage

- `/codex:review --base <ref>` and `/codex:adversarial-review --base <ref> <question>` are optional extras the developer runs, never the required review: they can't take the acceptance criteria. `--base` compares committed changes only, so use it when the whole task is committed and the base holds no earlier developer edits. Don't run both by default.
- Leave the automatic review gate (a Stop hook) off: it can start long Claude–Codex loops that drain both allowances. The developer can run `/codex:setup --disable-review-gate`. Never change it yourself or confuse it with a required review.
- Use `/codex:transfer` only when the conversation itself is needed and the developer approves.
- For scripted chores with no judgment (changelog, version bump, commit message drafts), the developer can run `codex exec` directly.

Upstream: [plugin README](https://github.com/openai/codex-plugin-cc) · [runtime contract](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/skills/codex-cli-runtime/SKILL.md) · [review](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/review.md) · [adversarial review](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/adversarial-review.md)
