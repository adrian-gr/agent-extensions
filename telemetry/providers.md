# Provider usage: what each source reports

This note says what the usage counters mean, where they come from and what is
not known yet. `telemetry.mjs usage` reads these sources. It stores counters
as the provider reports them and never adds counters that may overlap.

Checked on 2026-12-17 against Claude Code 2.1.347 (its hook types, and the
request files of real sessions in step 8) and Codex CLI 0.169.0 (`codex
--version`; its session logs of the same day).

## Claude Code

**Source.** The `codex-collaborator` plugin's telemetry module records one file
per model request from the `turn.step` hook, while collection is on
(`~/.claude/telemetry/sessions/` exists; see [README](README.md#claude-usage)).
A file holds the session, the agent (`main` or the subagent's ID), `turnId`,
`index`, model, effort and the request's `usage`. It holds no prompt, answer or
tool content.

Claude Code's own transcript, `~/.claude/projects/<encoded-cwd>/<session-id>.jsonl`
with subagents under `<session-id>/subagents/`, holds the same counters per
assistant message. The importer does not read it: it holds message content.
Step 1 compared the two (counter fields and message IDs only) and they matched.

**Retention.** Request files stay until you run `prune` or `disable` (DEC-5).
How long Claude Code keeps its own transcripts is **unknown**: not verified.

**Key.** One Claude session (`claude:<session-id>`), the ID the transcript file
is named after. Its rows are the main loop and each subagent. A subagent's
requests carry its agent ID and count in its row only.

| Counter | Meaning (engine type comments) |
|---|---|
| `input_tokens` | Uncached input: the part of the prompt neither read from nor written to the prompt cache. Cached input is **not** inside it. |
| `cache_read_input_tokens` | Input the prompt cache served. Separate from `input_tokens`. |
| `cache_creation_input_tokens` | Input the request wrote to the prompt cache. Separate from both above. |
| `ephemeral_5m_input_tokens`, `ephemeral_1h_input_tokens` | The parts of `cache_creation_input_tokens` written for five minutes and for one hour. Present together or not at all, and never summing past `cache_creation_input_tokens`. Do not add them to it. |
| `output_tokens` | Tokens generated. |

- A request whose `usage` was `null` (no response, or none reported) is counted
  in `requests_without_usage` and adds no tokens. A counter no request
  reported is `null` with reason `not_reported`, not 0.
- `coverage` is always `unverified`: a write that failed without leaving a file
  cannot be detected afterwards.
- A session folder that can't be listed, or a request file in it that can't be
  read, makes the whole key `unreadable`. A file that reads but isn't a valid
  request is skipped and counted as invalid.
- Effort is a level (`low` to `max`) or a number, as the engine allows.

## Codex CLI

**Source.** The session log `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<thread-id>.jsonl`
(`$CODEX_HOME` when set). The thread ID is the one the companion prints as
`Thread ready (<id>)`, also for background jobs.

| Record | Used for |
|---|---|
| `session_meta.payload.id` | Must equal the thread ID in the file name, else `id_mismatch`. |
| `turn_context.payload.model`, `.effort` | The ordered `(model, effort)` pairs. A model must be listed in `$CODEX_HOME/models_cache.json`. |
| `event_msg` with `payload.type: token_count` | `info.total_token_usage` is **cumulative** for the thread: the last one is the total. `last_token_usage` is the latest request and is not summed. |

Counters kept: `input_tokens`, `cached_input_tokens`, `cache_write_input_tokens`,
`output_tokens`, `reasoning_output_tokens`, `total_tokens`.

- **Unknown:** whether `cached_input_tokens` lies inside `input_tokens`, and
  `reasoning_output_tokens` inside `output_tokens`. `coverage` is `unknown`
  until this is verified, and no counters are summed.
- Any other record type is skipped, never stored, and counted in the import
  summary as an unknown record type. `response_item` and `compacted` are known
  and hold no usage.
- Each lookup ends in usage or one reason: `not_found` (no file), `ambiguous`
  (more than one), `id_mismatch`, `unreadable`.
- **Retention:** Codex does not state how long session logs are kept. `Runs:`
  lines carry no date, so a missing log is always `not_found`, never
  `expired` (developer ruling, 2026-12-17).

## Both

- A model or effort outside the recognized values is stored as `null` with
  reason `unrecognized_value` (model) or `invalid_value` (effort). The
  counters are still kept.
- Only the latest snapshot per key counts in totals. A total over several keys
  sums each counter over distinct keys, so a session named by two runs counts
  once.
