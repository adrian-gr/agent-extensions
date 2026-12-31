# Workflow telemetry

Measures what the Claude + Codex workflow costs and what goes wrong, following the [telemetry design](../workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md).

Nothing is recorded during the work: skills and task files carry no run records. `telemetry.mjs` derives one row per agent run from logs Claude Code and Codex already keep ([sources](providers.md)) and stores the rows in a directory you choose, outside any repository.

## Setup

Once, pick a directory outside any repository. The tool creates it so that only you can read it:

```sh
node telemetry/telemetry.mjs config --dir ~/agent-telemetry
```

On Windows PowerShell, write `$HOME\agent-telemetry`: PowerShell doesn't expand `~` for `node`. The setting is saved in `~/.agent-telemetry.json`. `config` alone prints it.

## Commands

```sh
node telemetry/telemetry.mjs collect
node telemetry/telemetry.mjs import tasks/<task>.md [tasks/<task>.md ...]
node telemetry/telemetry.mjs report [--task tasks/<task>.md] [--since 2026-12-01] [--until 2026-12-20] [--by <column>]
node telemetry/telemetry.mjs export [--out <dir>]
node telemetry/telemetry.mjs finding --task tasks/<task>.md --phase review --category verification \
  --severity major --problem "Short description" --disposition open [--found-by codex] [--project <name>]
node telemetry/telemetry.mjs finding --id <finding-id> --disposition fixed
node telemetry/telemetry.mjs finding --id <finding-id> --root-cause "Short cause" --root-cause-status confirmed
```

- **`collect`** reads all the logs and appends new or changed runs to `runs.jsonl`. Running it again adds nothing. A session that grew since is appended again, and the latest row per `run_id` wins, but a value once stored is never replaced by an empty one: a Codex run keeps its parent and outcome after the plugin prunes its job list, and a run keeps its lane after its task file moves. A request a resumed session repeats counts for the session that started first. Run it after a task, or weekly: Claude Code deletes transcripts after `cleanupPeriodDays` (30 by default; set it higher in `~/.claude/settings.json`).
- **`import`** reads a completed task's Packet (`Candidate:`, `First pass:` and `Human minutes:`) into `tasks.jsonl`, one row per task. Importing again adds nothing unless the values changed; the latest row wins. In `Human minutes:`, write the parts you know (`review 120`, or `spec 10 / review 5 / rework 0`): a part left out stays empty, and a value in any other form, such as a bare `120`, is skipped with a warning. A task without a Packet is skipped, so `import tasks/*.md` works. Run it from the project, or give paths in its `tasks/` folder.
- **`report`** prints Markdown tables: by task, by phase (with each phase's share of the vendor's output), by model and effort, repeated runs, completed tasks, and findings. Every table has run counts, how many runs have complete usage, and medians. `--by workflow_version` compares plugin versions for a before/after experiment; a pair of date windows does the same for changes outside the plugins.
- **`export`** writes `runs.csv`, `findings.csv` and `tasks.csv`, one row per run, finding or task with the columns below, for a spreadsheet, pandas or an AI analysis session.
- **`finding`** records a review finding or workflow problem in `findings.jsonl`. Updates append a row with the same `finding_id`.

## Run columns

| Column | Meaning |
|---|---|
| `run_id` | `claude:<session>:<n>` for the n-th skill invocation, `claude:<session>:main` for work no skill made, `claude:<session>:agent-<id>` for a subagent, `codex:<thread>` for a Codex job |
| `parent_run_id` | The run that started this one: a subagent's skill run, or a Codex job's Claude run while job state still exists |
| `project` | Folder name of the working directory |
| `task_id`, `step` | Task file path and step (`step 2`, `all`, `final`, `recheck`) from the skill arguments or Codex prompt. Claude runs that name no task get the [session's task](#session-task) |
| `lane` | `Lane:` line of the task file, read at collect time |
| `phase`, `skill` | `definition`, `investigation`, `audit`, `implementation`, `review`, `review-fixes`, `recheck`, `next`, `setup`, `diagnosis`, `subagent`; the skill or agent type. Four `engineering` skills count under the matching [`task` phase](#engineering-phases) |
| `attempt` | n-th run of the same task, phase, step and vendor: values above 1 are retries or corrections. Computed by `report` and `export`. Empty for `codex-collaborator` runs, which continue the phase that called them |
| `workflow_version` | `<plugin>@<version>` of the skill that ran; a Codex job inherits its parent's |
| `claude_code_version`, `vendor`, `model`, `effort` | Settings that ran. Several models or efforts in one run are joined with `+` |
| `started_at`, `ended_at`, `duration_s` | First and last request; seconds between them |
| `outcome` | Codex: job status or `completed` / `aborted`. Claude: empty, as transcripts don't record one |
| `input_tokens`, `cache_read_tokens`, `cache_write_tokens`, `output_tokens`, `reasoning_tokens` | Non-overlapping counters ([meaning](providers.md)); `reasoning_tokens` is part of `output_tokens`. Never add Claude and Codex rows |
| `requests` | Model requests (Claude only) |
| `source`, `coverage` | `claude-transcript` or `codex-rollout`; `complete`, `partial` or `missing` usage |

Finding columns: `finding_id`, `recorded_at`, `project`, `task_id`, `phase`, `category` (`definition`, `investigation`, `implementation`, `verification`, `architecture-security`, `review`, `context-skills`, `orchestration`, `environment-tooling`), `severity` (`blocker`, `major`, `minor`, `nit`), `problem`, `found_by_vendor` (`claude`, `codex`, `human`), `disposition` (`open`, `fixed`, `disputed`, `deferred`), `root_cause`, `root_cause_status` (`hypothesis`, `confirmed`). Text fields are at most 200 characters: no secrets, code or transcript quotes.

Task columns: `project`, `task_id` (`tasks/<file>.md`), `lane`, `candidate`, `first_pass_verify` (`yes`, `no`, `pending`, `unavailable`), `first_pass_review` (`yes`, `no`, `n/a`), `spec_minutes`, `review_minutes`, `rework_minutes`, `imported_at`. The rest of the task file is never stored. `task` 0.13.0 changed how reviews grade severity, so don't compare `first_pass_review` rates directly across that version.

The **Completed tasks** table groups imported tasks by lane. `verify_yes` of `verify_known` is the first-pass verification rate over tasks that report `yes` or `no`; the same for review. `median_human_min` adds the minute values that are known. `median_claude_output` and `median_codex_output` are the output tokens of all the task's runs, whatever the window: a run joins a task by project and `task_id`, so work with no [session task](#session-task) is not counted. A task falls in a `--since`/`--until` window by its last run.

<a name="engineering-phases"></a>
**Engineering phases.** `engineering:define` counts as `definition`, `engineering:investigate` as `investigation`, `engineering:implement` as `implementation` and `engineering:code-check` as `review`, whatever their arguments say. They also count as task skills for the session's task below. `engineering:proactive`, like any other skill, only gets a phase guessed from its arguments. To compare the two workflows, group by `--by skill` or `--by workflow_version`.

<a name="session-task"></a>
**Session task.** Follow-up turns ("Save and fix") and a definition that creates its file name no task. They get the session's task when there is exactly one, from the first of these that names any:

1. the arguments of the session's skill runs
2. the session's first prompt, such as a pasted handoff
3. the `tasks/` files changed with Edit or Write, when a `task` skill or one of the four `engineering` skills above ran

With several tasks the runs stay without one. So does `main` when it includes requests from before the task work started, unless the first prompt named the task. Unrelated work later in the session counts for the task, so start it in a new session.

Unknown values are empty (`null`), never 0. Nothing else is stored: no prompts, skill arguments, transcripts or code.

## Reading the results

- **Most of the output sits in `main` runs:** work happens outside the `task` and `engineering` skills or in follow-up turns, so per-phase numbers miss it (phase `—`), even when it counts for a task. Start task work with the phase command.
- **High `cache_read` per run:** long sessions re-send their context with every request. Start a fresh session per task step.
- **Many runs with `attempt > 1`:** retries and corrections. Group findings by category to see what caused them.
- **Review and audit phases with a large share and no findings:** a candidate for a lighter review trigger, but a risk-triggered review can be worth it even when it finds nothing (design §5).

## Workflow baseline

`workflow-baseline.mjs` gives totals over a date window straight from the session logs, with no setup: Codex job kinds, review chains past the cap, blocked relaunches, duplicate prompts, and how Claude output splits into thinking, text and tool arguments. It reads only and prints counts.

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

## Not covered yet

CI and Git outcomes (design §4.3); Claude run outcomes; the app's own side calls. A Codex job whose job state was pruned has no parent run, though its task link remains.
