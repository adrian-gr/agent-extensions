# Codex integration (Claude Code plugin)

Load before any Codex dispatch or job handling. This supplements the core workflow; it
never authorizes implementation, changes settings or bypasses gates. When this file and
the installed plugin disagree, the installed plugin wins: check
`~/.claude/plugins/cache/openai-codex/codex/<version>/agents/codex-rescue.md`.
Last verified against plugin v1.0.6 on 2026-12-02.

## Readiness

- Verify the official Codex plugin is available and authenticated. If not, ask the
  developer to run `/codex:setup` and resolve the reported blocker. Do not install
  software, change authentication or silently switch executors.
- Apply the model checks in `models.md` before the first dispatch on each route.

## Invocation

- From the main session, use `Agent` with `subagent_type: "codex:codex-rescue"`. It is
  a subagent, not a skill. Do not call `Skill(codex:rescue)`; it re-enters itself and
  can hang.
- The rescue wrapper is a Sonnet subagent that forwards the prompt to the Codex
  runtime. Its behavior in plugin v1.0.6:
  - `--fresh` starts a new thread; `--resume` maps to `--resume-last` (the latest
    thread, not a chosen job).
  - Without either flag, wording like "continue", "keep going" or "apply the top fix"
    makes the wrapper resume automatically. Always pass `--fresh` or `--resume`
    explicitly.
  - Runs are write-capable by default. Saying `Read-only: do not modify any files.`
    makes the wrapper omit `--write`, so read-only is enforced by the sandbox, not
    only requested.
  - `--wait` and `--background` are wrapper-side execution controls; the wrapper
    strips them from the task text.
  - `--model` and `--effort` are runtime flags. Pass them only as `models.md`
    allows.
  - If the Bash call fails, the wrapper returns nothing.
- Put routing and runtime flags first, then the `<house prefix>`, then the task text,
  then the envelope from `prompts.md`.
- **Windows paths.** The companion's raw-argument splitter treats `\` as an escape
  character even inside quotes, so `C:\Users\x` can arrive as `C:Usersx`. Write every
  path in prompts and flags with forward slashes (`C:/Users/x`) and compare checkout
  identity by normalized path.
- **Checkout binding.** The wrapper's single Bash call runs in the main session's
  working directory, and the companion uses it as the workspace. Before dispatch,
  make sure the session is in the recorded checkout (SKILL.md §3.6; switch into the
  worktree first if one was recorded). The companion's `task` also accepts `--cwd <path>`, but the
  wrapper does not document forwarding it, so do not rely on it. Every prompt carries
  the envelope's checkout check (root, branch, HEAD).
- **Completion path.** `/codex:status` and `/codex:result` are user-only, and the
  wrapper never polls. So Claude can own the result only when the companion runs in
  the foreground:
  - Always add `--wait` to the flags, or the wrapper may background long tasks.
  - For long jobs, launch the `Agent` call itself with `run_in_background: true`.
    Claude is notified with Codex's final output when it ends.
  - Use `--background` only if the developer agrees to fetch the result with
    `/codex:status` and `/codex:result`. Say so before launch.
- Resume only when the task, checkout and permissions match and no competing thread
  makes identity uncertain. When switching from read-only to write-capable work, use
  `--fresh` after approval.
- Agent completion is not Codex success; read the returned result.

## Job lifecycle

1. Record the task path, checkout, completion owner (Claude or developer), and job or
   Codex session ID when available. An empty or ambiguous dispatch result is pending:
   ask the developer to run `/codex:status` before retrying. Never launch another
   writer while an outcome is uncertain.
2. With `--wait`, the job's outcome arrives as the Agent result. If a job was
   backgrounded anyway, ask the developer to run `/codex:status <job-id>` and
   `/codex:result <job-id>`; do not make the rescue subagent poll.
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

## Reviews by Codex

When Claude wrote the code, a required review (Controlled, or a Standard trigger)
uses the read-only "Codex — independent review of Claude-written code" template in
`prompts.md`, run as a fresh rescue job. Only that route carries the acceptance
criteria and the record's Base and Candidate.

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
- [Rescue subagent](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/agents/codex-rescue.md)
- [Review command](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/review.md)
- [Adversarial review](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/commands/adversarial-review.md)
