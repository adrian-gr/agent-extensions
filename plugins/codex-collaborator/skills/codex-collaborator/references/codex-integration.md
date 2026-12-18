# Codex integration (Claude Code plugin)

Load before any Codex dispatch or job handling. This supplements the core workflow; it
never authorizes implementation, changes settings or bypasses gates. When this file and
the installed plugin disagree, the installed plugin wins: check
`scripts/codex-companion.mjs` under the plugin's `installPath`.
Last verified against plugin v1.0.6 on 2026-12-17.

## Readiness

- Verify the official Codex plugin is available and authenticated. If not, ask the
  developer to run `/codex:setup` and resolve the reported blocker. Do not install
  software, change authentication or silently switch executors.
- Apply the model checks in `models.md` before the first dispatch on each route.

## Invocation

The main Claude session calls the companion's `task` command directly with
`Bash`, including for reviews and rechecks launched from task skills. Keep
dispatch and results in that session. The stock `/codex:rescue` command launches
`codex:codex-rescue`; use neither route for collaborator jobs. Its forwarder
infers permissions, resume and background behavior from prose, while this
workflow passes explicit flags that the band checks on Bash calls. A Claude
subagent that needs Codex returns the request to the main session.

The upstream `codex-cli-runtime` skill marks the companion command line internal.
Re-check `handleTask` in the installed `scripts/codex-companion.mjs` after each
Codex plugin update.

1. Find the companion: `installPath` of `codex@openai-codex` in
   `~/.claude/plugins/installed_plugins.json`, then `scripts/codex-companion.mjs`.
2. Write the prompt (`<house prefix>`, task text, envelope from `prompts.md`) to a
   file in the scratchpad with `Write`. Never put it on the command line or pipe it
   in: the band hook reads the command's flags and refuses a call without
   `--prompt-file`.
3. Run, in one `Bash` call:

   ```text
   node "<installPath>/scripts/codex-companion.mjs" task --fresh|--resume-last [--write]
     [--model <resolved>] [--effort <resolved>] --cwd "<C:/abs/checkout>" --prompt-file "<C:/abs/prompt.txt>"
   ```

- `--fresh` starts a new thread; `--resume-last` continues the latest one (not a
  chosen job). Always pass one of them.
- Without `--write` the run is read-only, enforced by the Codex sandbox. Add `--write`
  only to an authorized write job.
- `--model` and `--effort` only as `models.md` allows. When the band sets either, the
  hook refuses a call that lacks it (a higher `--effort` or an explicit `--model`
  stays) and says what to add; run it again with them.
- **Checkout binding.** `--cwd` is the workspace; pass the recorded checkout,
  using the worktree when one was recorded. Every prompt still carries the
  envelope's checkout check (root, branch, HEAD).
- **Windows paths.** Write every path with forward slashes (`C:/Users/x`) and compare
  checkout identity by normalized path. A single-argument call is re-split with `\`
  as an escape; the flags above always make it several.
  If the runtime probe fails despite a working Codex CLI, check the installed
  companion's child shell. In v1.0.6 an inherited PowerShell `SHELL` failed the
  Windows probe. A one-process test with the default Windows shell succeeded.
- **Completion path.** The command runs in the foreground and prints Codex's result.
  For a job that may outlast the Bash timeout, set `run_in_background: true` on the
  Bash call; Claude is notified when it exits. Do not pass the companion's own
  `--background`.
- Resume only when the task, checkout and permissions match and no competing thread
  makes identity uncertain. When switching from read-only to write-capable work, use
  `--fresh` after approval.
- Exit 0 is not Codex success; read the returned result.

## Job lifecycle

1. Record the task path, checkout, completion owner (Claude or developer), and job or
   Codex session ID when available. Use the job ID when provided and handle each terminal result once. A session ID can span multiple jobs. An empty or ambiguous dispatch result is pending:
   ask the developer to run `/codex:status` before retrying. Never launch another
   writer while an outcome is uncertain.
2. The job's outcome arrives as the Bash result (or its background notification). If
   a job was queued with the companion's `--background` anyway, ask the developer to
   run `/codex:status <job-id>` and `/codex:result <job-id>`; do not poll.
3. Completed, failed and cancelled are distinct outcomes. Completion is not proof of
   correct work; cancellation does not undo changes.
4. On failure, cancellation, timeout or usage-limit exhaustion, inspect partial
   changes against the baseline, preserve the task and evidence, and obtain approval
   before changing scope or executor. Do not retry repeatedly.

User-invoked commands (replace placeholders):

```text
/codex:setup
/codex:status <job-id>
/codex:result <job-id>
/codex:cancel <job-id>
```

Only cancel an authorized job.

## Run references

When the task workflow calls for a `Runs:` entry, the launcher records it once
per invocation and reuses it on replay. Start the optional fourth field with
the references it actually received, separated by `; `, before a job ID or
evidence link. Use these forms when their sources are available.

- `codex thread <uuid>` from the companion's `Thread ready (<uuid>)` output for
  that job.
- `claude session <uuid>` from the `telemetry: claude session <uuid>` prompt
  context for a Claude run. For a Claude subagent add `agent <agent-id>` from
  that run's Agent tool record to the same reference.

Omit unavailable identifiers. A missing reference affects usage reporting only.

## Reviews by Codex

When Claude wrote the code, use the Review insert from `prompts.md` and a fresh
read-only `task` call. Pass the committed review identity and compatible document
requirements for task reviews. Explicit work-in-progress review uses the distinct
snapshot route in `evidence.md`. If the installed route cannot enforce read-only
access or return required evidence, report the review as outstanding.

The stock commands are optional extras, never the required review:

```text
/codex:review --base <base-ref>
/codex:adversarial-review --base <base-ref> <specific risk or design question>
```

- They are user-invoked, do not implement fixes and cannot take the acceptance
  criteria. Do not run both by default.
- `--base` compares committed changes only. Use it when the whole task delta is
  committed and the base has no pre-existing developer edits.

## Usage controls

- Leave the automatic review gate (a Stop hook) disabled: it can create long
  Claude–Codex loops that drain both allowances. The developer can run
  `/codex:setup --disable-review-gate`. Never change it yourself, and never confuse it
  with repository-required review gates.
- Do not use `/codex:transfer` unless the conversation itself is needed and the
  developer approves.
- For scripted, repeatable chores with no judgment (changelog, version bump, commit
  message drafts), the developer may run `codex exec` directly instead of this
  workflow.

## Upstream

- [Plugin README](https://github.com/openai/codex-plugin-cc)
- [Companion runtime contract](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/skills/codex-cli-runtime/SKILL.md)
- [Review command](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/review.md)
- [Adversarial review](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/adversarial-review.md)
