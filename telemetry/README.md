# Workflow telemetry (Phase 1)

A local, offline tool that turns task records into a machine-readable event log. It covers Phase 1 of the [telemetry design](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md). Task files stay the human-readable source. The log is derived from them, and you never edit it by hand.

## What it records

One JSON object per line. Every event has `schema_version`, `event_id`, `timestamp`, `event_type`, `project` and `task_id`.

| Event | Source | Extra fields |
|---|---|---|
| `run_recorded` | Each line of a `Runs:` block ([format](../plugins/task/references/workflow-contract.md#runs)) | `stage`, `vendor`, `model`, `effort`, `outcome`, `evidence_ref`, `usage_source` (always `none` in Phase 1) |
| `first_pass_recorded` | The Packet `First pass:` values ([format](../plugins/task/references/workflow-contract.md#packet)) | `first_pass_verify`, `first_pass_review` |
| `finding_recorded` | The `finding` command | `finding_id`, `lane`, `phase`, `category`, `severity`, `problem`, `disposition` |
| `finding_updated` | The `finding --id` command | `finding_id`, and `disposition` or `root_cause` with `root_cause_status` |

- Values that are `unknown` or absent are stored as `null`, never `0`.
- No token or cost figures are recorded yet.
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

## Tests

```sh
node --test "tests/telemetry/*.test.mjs"
```

## Not yet covered

The following are left for later phases: reading Claude Code or Codex session usage, automatic collection from hooks, safety for concurrent writers, and reports. The design's §9 rollout lists them.
