# Provider sources: what `collect` reads

`telemetry.mjs collect` reads logs that Claude Code and Codex already keep. It
stores counts, settings and identifiers, never message content. Checked on
2026-12-19 against Claude Code 2.1.352 and Codex CLI rollouts of the same day.
These formats are internal to each tool and can change with an update.

## Claude Code

**Source.** The transcript `~/.claude/projects/<encoded-cwd>/<session-id>.jsonl`,
with subagents under `<session-id>/subagents/agent-<id>.jsonl` and their
`agent-<id>.meta.json` (agent type).

| Field | Used for |
|---|---|
| `type: assistant` rows with `message.usage` | One request each, keyed by `message.id` (else `requestId`). A request spans several rows, and a resumed session repeats earlier rows, so each ID counts once across all files. |
| `attributionSkill` | The skill a request worked for. Requests without it go to the session's `main` run. |
| `invokedSkill.name` | A skill invocation: one run starts here. |
| `<command-args>` of a slash command, `Skill` tool `args` | Task path and step. The text is read, never stored. |
| First user prompt, `Edit` and `Write` `file_path` | The [session's task](README.md#session-task) when no skill arguments name one. Only the task path is stored. |
| `Base directory for this skill: …/cache/<marketplace>/<plugin>/<version>/skills/…` | `workflow_version`, as `<plugin>@<version>`. |
| `effort`, `message.model`, `cwd`, `version` | Settings, project, Claude Code version. |

| Counter | Column | Meaning |
|---|---|---|
| `input_tokens` | `input_tokens` | Uncached input; cached input is not inside it. |
| `cache_read_input_tokens` | `cache_read_tokens` | Input the prompt cache served. |
| `cache_creation_input_tokens` | `cache_write_tokens` | Input written to the cache. |
| `output_tokens` | `output_tokens` | Tokens generated, thinking included. |
| `output_tokens_details.thinking_tokens` | `reasoning_tokens` | The thinking part of `output_tokens`. |

- Not counted: the app's own side calls (prompt hooks, side questions) under
  `subagents/model-calls/`. The session's `cost-state` total can be higher.
- **Retention:** Claude Code deletes transcripts after `cleanupPeriodDays`
  (default 30). Run `collect` before then, or raise it in `~/.claude/settings.json`.

## Codex CLI

**Source.** The rollout `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<thread-id>.jsonl`
(`$CODEX_HOME` when set). Only rollouts whose `session_meta.originator` is
`Claude Code` are runs of this workflow.

| Record | Used for |
|---|---|
| `session_meta.payload` | Thread ID, start time, `cwd` (project and task file). |
| First user `response_item` message | Phase (`kind()` in `workflow-baseline.mjs`), task path and step. Read, never stored. |
| `turn_context.payload.model`, `.effort` | Settings. |
| Last `event_msg` `token_count` `info.total_token_usage` | Totals. The counter is cumulative for the thread: only the last one counts. |
| `event_msg` `task_complete` / `turn_aborted` | Outcome when job state is gone. |

`total_tokens` equals `input_tokens + output_tokens`, so `cached_input_tokens`
lies inside `input_tokens` and `reasoning_output_tokens` inside
`output_tokens`. The columns therefore hold `input_tokens − cached_input_tokens`
as `input_tokens`, `cached_input_tokens` as `cache_read_tokens`, and
`cache_write_tokens` as `null`.

**Job state.** The Codex plugin keeps recent jobs in
`~/.claude/plugins/data/codex-openai-codex/state/<repo>-<hash>/state.json` and
`jobs/<job-id>.json`: `threadId`, `sessionId` (the launching Claude session)
and `status`. While a job is still listed, it gives the run's `parent_run_id`
and `outcome`. The plugin prunes old jobs, so later runs have no parent.

**Retention:** Codex does not state how long rollouts are kept.

## Both

- A counter nobody reported is `null`, never 0. `coverage` is `complete` when
  every request reported input and output, `partial` when some didn't, and
  `missing` when no usage was found.
- Token columns are per provider. Never add Claude and Codex counts: the units
  and quotas differ.
