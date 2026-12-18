# Workflow telemetry (Phases 1 and 2)

A local, offline tool that turns task records into a machine-readable event log. It covers Phases 1 and 2 of the [telemetry design](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md). Task files stay the human-readable source. The log is derived from them, and you never edit it by hand.

## Use cases

This folder has two tools that answer different questions:

- **`workflow-baseline.mjs`** reads the Claude Code and Codex session logs already on your machine. It needs no setup and gives totals over a date window: how the workflow behaves and where tokens go.
- **`telemetry.mjs`** builds an event log from your task files. It gives you what no session log holds: which task a run belonged to, how it ended, what it cost on both sides, and what reviews found. It only knows what you record, so it is empty until you feed it.

| Question | Tool | What to do |
|---|---|---|
| Where are my Claude tokens going? | baseline | Run it over 14 days ([Workflow baseline](#workflow-baseline)). Read the `out:` split and `tool args by tool` rows. |
| Did a workflow change help? | baseline | Run it over a window of the same length before and after the change, and compare. |
| Which turn of a session was expensive? | `report` | Turn on [Claude usage](#claude-usage) first, then run `report` with the session ID shown beside each prompt. |
| What did a task cost in Claude and Codex? | `usage` | Name the `claude session` and `codex thread` in each `Runs:` line, then run `usage` on the task file. |
| What kind of problems do reviews catch, and why? | `finding` | Record each finding when it is decided, and add the root cause once it's known. |
| How often does the first pass succeed? | `import` | Fill the Packet `First pass:` values, then import the task file. |

### Reading the baseline

- **Thinking is the largest share of output:** use lower effort or a cheaper model for routine steps, such as dispatching, recording and applying agreed fixes.
- **Bash or Write lead the tool arguments:** Claude is writing long inline scripts, prompts or whole files. Prefer edits, and keep reusable scripts in files.
- **Per-session input is high:** every turn re-sends the whole context, so long sessions cost the most. Start a new session per task step, or compact at phase boundaries.
- **Many jobs past the review cap, blocked relaunches or duplicates:** Codex runs are being wasted. Run with `--chains` to see which review chains ran long.

The figures are estimates. Job kinds are guessed from each prompt's opening words, and the thinking split sizes visible text at about 4 characters per token. Look for large differences, not a few percent.

### Getting value from the event log

- **Record as you go.** Add the `Runs:` line when a run ends and the finding when its disposition is decided. Records written days later miss details, and a missing record leaves a gap no tool can fill.
- **Put identifiers in `Runs:` lines.** Without `claude session` or `codex thread`, `usage` can't attach token counts to the run.
- **Run `usage` soon after a task.** It snapshots the session logs, and Claude Code and Codex delete old logs over time. A snapshot taken before that keeps the numbers.
- **Keep findings short and categorized.** Use the fixed `--category` and `--severity` values, so findings can be counted across tasks. Write the root cause as a cause, not a symptom.
- **Collect Claude usage only while you need it.** Turn it on to investigate expensive turns, then `prune` or `disable`.

Count findings by category from the log:

```sh
node -e "const c={};for(const l of require('fs').readFileSync('telemetry/.local/events.jsonl','utf8').split('\n'))if(l){const e=JSON.parse(l);if(e.event_type==='finding_recorded')c[e.category]=(c[e.category]??0)+1}console.log(c)"
```

## What it records

One JSON object per line. Every event has `schema_version`, `event_id`, `timestamp`, `event_type`, `project` and `task_id`. Usage events (Phase 2) name their kind in `type` instead of `event_type`, and a `usage_recorded` event has no `task_id`, because one session or thread can serve several tasks.

| Event | Source | Extra fields |
|---|---|---|
| `run_recorded` | Each line of a `Runs:` block ([format](../plugins/task/references/workflow-contract.md#runs)) | `stage`, `vendor`, `model`, `effort`, `outcome`, `evidence_ref`, `usage_source` (always `none` in Phase 1) |
| `first_pass_recorded` | The Packet `First pass:` values ([format](../plugins/task/references/workflow-contract.md#packet)) | `first_pass_verify`, `first_pass_review` |
| `finding_recorded` | The `finding` command | `finding_id`, `lane`, `phase`, `category`, `severity`, `problem`, `disposition` |
| `finding_updated` | The `finding --id` command | `finding_id`, and `disposition` or `root_cause` with `root_cause_status` |
| `usage_link` | The `usage` command: one per identifier a run names | `run_event_id`, `key` (`claude:<session>` or `codex:<thread>`, or `null`), `agent`, `reason` (`no_identifier`, `invalid_identifier` or `null`) |
| `usage_recorded` | The `usage` command: a snapshot of one key | `key`, `previous_event_id`, `provider`, `rows` (Claude: one per agent), `totals`, `models`, `coverage`, `missing`, `reason` |

- Values that are `unknown` or absent are stored as `null`, never `0`.
- Token counts come only from the `usage` command, as each provider reports them ([what they mean](providers.md)). No cost figures are recorded.
- The Packet `Usage:` line is not imported, because it summarizes the same runs as `Runs:`.
- Nothing else is stored: no prompts, transcripts, code or environment values.

## Where the log lives

By default each repository keeps its own log at `telemetry/.local/events.jsonl` under its root: the root of the task file's repository for `import`, and of the working directory's for `finding`. The tool refuses to write there unless Git ignores that path, so add `telemetry/.local/` to the repository's `.gitignore` first. This repository ignores it in `telemetry/.gitignore`. Pass `--log <file>` to write somewhere else, and keep that location out of Git yourself.

## Commands

Run these from inside a Git repository.

```sh
node telemetry/telemetry.mjs import tasks/<task>.md [more task files] [--log <file>]
```

- The task ID is the file's path from its repository root, and the project is that repository's folder name.
- Importing the same file again adds nothing.
- A line that doesn't match the format is reported as `path:line: …` and skipped, and the other lines are still imported. An empty `-` bullet counts as such a line.
- Only the `First pass:` values on the `Usage:` line inside a `## Packet` section are imported.
- An evidence field that contains a URL, whether bare, a Markdown link or an `<…>` autolink, is stored as that URL's scheme, host and path only. Credentials, query strings, fragments and link text are dropped.
- Lines inside code fences (```` ``` ```` or `~~~`) are examples, not records, and are never imported.

```sh
node telemetry/telemetry.mjs finding --task tasks/<task>.md --lane standard --phase review \
  --category verification --severity major --problem "Short description" --disposition open
node telemetry/telemetry.mjs finding --id <finding-id> --disposition fixed
node telemetry/telemetry.mjs finding --id <finding-id> --root-cause "Short cause" --root-cause-status confirmed
```

| Option | Allowed values |
|---|---|
| `--lane` | `lightweight`, `standard`, `controlled` |
| `--category` | `definition`, `investigation`, `implementation`, `verification`, `architecture-security`, `review`, `context-skills`, `orchestration`, `environment-tooling` |
| `--severity` | `blocker`, `major`, `minor`, `nit` |
| `--disposition` | `open`, `fixed`, `disputed`, `deferred` |
| `--root-cause-status` | `hypothesis`, `confirmed` |

- `--problem` and `--root-cause` must not be blank and are limited to 200 characters. Keep them sanitized: no secrets, code or quotes from transcripts.
- A rejected finding writes nothing.
- Each later event for a finding is appended to the log, and earlier events are never changed.

### Usage

```sh
node telemetry/telemetry.mjs usage tasks/<task>.md [more task files] [--log <file>]
  [--sidecars <dir>] [--codex-sessions <dir>] [--codex-home <dir>]
```

`usage` first imports the files as `import` does, so it works on an empty log. Then it reads the provider identifiers at the start of each optional `Runs:` evidence field. The [task record format](../plugins/task/references/workflow-contract.md#runs) allows entries without identifiers. The [launcher integration](../plugins/codex-collaborator/skills/codex-collaborator/references/codex-integration.md#run-references) documents where to obtain the supported identifiers below.

- `codex thread <id>`: the Codex session log `~/.codex/sessions/**/rollout-*-<id>.jsonl` (`$CODEX_HOME` when set).
- `claude session <id>`, optionally `agent <agent-id>`: the request files the Claude module wrote for that session ([Claude usage](#claude-usage)).

Each run gets one `usage_link` per identifier, or one unkeyed link with a reason. Each named session or thread gets a `usage_recorded` snapshot when it differs from that key's latest one.

- A key is counted once, whatever number of runs or tasks name it. A key named by more than one link is *shared*; that is worked out from every link in the log, not stored.
- **The latest snapshot per key wins.** Superseded snapshots stay in the log as history and are excluded from totals. A key whose source disappears and comes back becomes current again.
- A counter nobody reported is `null` with a reason in `missing`, never `0`. A source that can't be used gives all counters `null` and one `reason`: `not_found`, `ambiguous`, `id_mismatch` or `unreadable`. A missing log may have expired: Codex states no retention, so that is `not_found` too.
- Identifiers are checked before use. One malformed identifier drops the run's whole evidence field, in `import` too.
- The log and its folder must be the owner's alone. `usage` refuses an existing log or log folder that others can read (`permissive_acl` on Windows, `permissive_mode` elsewhere), and warns about a request folder that others can read. A log folder the tool creates is made owner-only. `import` keeps its Phase 1 behavior and does not refuse.
- From JavaScript, `summarize(events)` gives the current snapshot per key and the total over distinct keys.

## Claude usage

Collection is off until you turn it on. While it is on, the Claude capture hook
packaged with `codex-collaborator` writes one small file per model request to
`~/.claude/telemetry/sessions/<session-id>/` with session, agent, turn, index,
model, effort and the request's token counts. It writes usage metadata only.
It also adds `telemetry: claude session <id>` to the prompt context so the
launcher can record the identifier. The telemetry CLI reads these files later.

```sh
node telemetry/telemetry.mjs enable                          # create the folder, owner-only
node telemetry/telemetry.mjs prune --older-than 30           # remove request files older than 30 days
node telemetry/telemetry.mjs disable                         # stop collecting and delete all request files
```

- `enable` makes the folder owner-only, which every file in it inherits. On Windows it removes inherited access and grants only you, SYSTEM and Administrators. Don't create the folder by hand.
- Nothing is pruned automatically. `prune` removes only request files and their leftover temporary files (`<session>/<hash>.json`, `<hash>.json.<suffix>.tmp`) older than the given days, and nothing else. It stops without removing anything if the folder holds a link.
- `enable`, `disable` and `prune` refuse a folder that is a link, or that sits under a link inside your home or temp folder.
- Claude usage is always `coverage: unverified`: a write that failed leaves no file, and nothing afterwards can tell. A failed write never changes the session; it adds one line to the debug log.
- Pass `--dir <dir>` to any of the three to use another folder.

### Per-turn report

```sh
node telemetry/telemetry.mjs report --session <session-id> [--sidecars <dir>]
```

Prints one row per turn of a session from its request files: requests, agents, input, output, cache read and cache write tokens, the peak context of one request, and the request (`agent#index`) with the largest cache write and the largest output. It reads only; nothing is written to the log. Use it to find where a turn spent tokens:

- Many requests in one turn: reads or checks that could have been batched or chained.
- A large `max_write`: a big file or skill entered the context at that request.
- A large `max_output`: generated text, such as a script that rewrote a file instead of an edit.

The [Context economy](../plugins/task/references/workflow-contract.md#context-economy) rules in the task workflow address these. To see which tool call a request index made, look at that session's transcript yourself; the report never reads transcripts.

## Workflow baseline

`workflow-baseline.mjs` measures the Claude + Codex workflow straight from the local session logs (`~/.claude/projects` and `~/.codex/sessions`), independent of the event log. Run it over the same length of window before and after a workflow change, so both numbers come from one method. It reads only and prints counts: no prompts, paths or identifiers.

```sh
node telemetry/workflow-baseline.mjs --since 2026-12-04 --until 2026-12-19 [--chains] [--json]
```

- **Codex jobs** are the rollouts Claude Code started. Their kind comes from keywords at the start of the prompt.
- **Jobs past review cap** counts read-only review, recheck and audit jobs beyond the second in one chain. A chain is jobs on one task or plan file, or on one checkout when the prompt names no file, no more than 30 minutes apart. Unrelated reviews in one repository can merge into one chain, so check them with `--chains`.
- **Blocked then relaunched** counts write jobs that ended `Outcome: blocked` with no files changed and were followed within 10 minutes by another job in the same checkout.
- **Duplicate prompts** counts identical prompts in one checkout within 10 minutes.
- **Claude output split** divides each response's `output_tokens` into thinking, visible text and tool-call arguments (by tool). Transcripts redact thinking, so visible blocks are sized at about 4 characters per token, and thinking gets whatever they can't explain. Treat it as an estimate.
- **Claude input** is fresh, cache-read and cache-write tokens summed over every request. Per-session quartiles show how they grow with turns and context size.

## Tests

```sh
node --test "tests/telemetry/*.test.mjs"
```

## Not yet covered

The following are left for later phases: which run launched a subagent or a Codex thread (usage is per session and per thread, never per run), Codex counter overlap (see [providers](providers.md)), safety for concurrent writers of the derived log, and reports. The design's §9 rollout lists them.
