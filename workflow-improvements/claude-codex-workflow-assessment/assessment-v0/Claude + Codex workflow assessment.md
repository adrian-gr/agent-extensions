# Add four gates to the hook you already have. Don't build an orchestrator yet.

An assessment of the Claude + Codex workflow built on the `codex-collaborator` and `task` skills, measured from 14 days of local session logs (Dec 4–18, 2026). The waste is cross-job state nobody tracks: review rounds, duplicate launches and checkout binding. A few small deterministic checks fix it. A state engine would mostly duplicate what the Codex companion and Claude Code hooks already do.

Read-only analysis · Identifiers and paths redacted · Figures from `telemetry/workflow-baseline.mjs` (Dec 18 revision, which corrects double counts in the first version)

[Data](#data) [Workflow](#workflow) [Determinism](#determinism) [Orchestration](#orchestration) [Trade-offs](#tradeoffs) [Recommendation](#recommendation) [Hybrid design](#hybrid) [Caveats](#caveats)

**Recommendation: hybrid-lite**

Keep Markdown for judgment. Move four checks into code, extending the existing band hook and `review-snapshot.mjs`:

1. **Preflight:** check checkout and HEAD before dispatch, not inside a Codex job.
2. **Duplicate guard:** refuse a dispatch whose prompt hash or subject matches a recent one.
3. **Round cap:** count review rounds per subject; a fourth round needs an explicit override.
4. **Automatic `Runs:` line:** append it from rollout metadata so telemetry gets data.

Then delete the prose these gates replace.

### Where 117 Claude-started Codex jobs went

Review 43

Recheck 17

Implement 38

Plan audit 12

Other 7

Over the cap 24

Blocked relaunch 4

Duplicate 1

Kinds are classified heuristically from each prompt's opening. Red bars are jobs a deterministic gate could have prevented or capped; they overlap with the kinds above them.

48%

of Claude sessions dispatched Codex (41 of 85)

52%

of Codex jobs were read-only (61 of 117)

≤21%

of Codex jobs ran past the review cap (up to 24 of 117)

7%

of write jobs blocked at the checkout check (4 of 56)

6×

Claude output tokens vs Codex (5.18M vs 0.88M)

88%

peak Codex 5-hour allowance used

## Data and scope

| Source | What was sampled | Size |
| --- | --- | --- |
| Claude Code transcripts | Main sessions active since 2026-12-04 | **85 sessions**; 5,193 unique main-thread responses; 674 subagent responses; \~1,033 user prompts (counted heuristically) |
| Codex rollouts | Rollouts started since 2026-12-04 | **133 rollouts**: 117 started by Claude Code, 16 by Codex Desktop |
| Repository | `codex-collaborator` skill, hooks and references; `task` plugin and contract; `telemetry/` | Read in full or grepped |
| Missing | Telemetry event log (never created); `Runs:` lines in other projects' task files; Claude allowance percentages | 0 of 77 task files outside this repo have `Runs:` |

The whole 14-day window was sampled rather than the 15 most recent sessions, since parsing it all was cheap. Sessions are dated by their first timestamp and token usage by each response's own timestamp, so older entries in long-lived files don't count. Resumed sessions repeat earlier entries in their log files; each tool call and response is counted once. Rerun with `node telemetry/workflow-baseline.mjs --since 2026-12-04 --until 2026-12-19 --chains`.

## 1 · Current workflow

### Verified patterns

- **Delegation is the norm.** 41 of 85 Claude sessions (48%) dispatched Codex. Codex jobs by project: agent-extensions 58, talk-book-app 37, auto-store 21, brew-coffee-app 1.
- **About half the Codex work improves the workflow itself.** 58 of 117 Claude-started jobs ran on the agent-extensions repo.
- **Most Codex jobs are verification, not implementation.** 61 of 117 ran in a read-only sandbox and 56 could write. By prompt opening: review 43, recheck 17, plan audit 12, implement 38, other 7.
- **The dispatch route changed mid-window.** Claude made 108 `codex:codex-rescue` subagent calls, a route the skill now forbids. The 28 direct companion calls appear only from the afternoon of Dec 16, after the "Fix codex dispatch" commit. Of those 28: 4 used `--write`, 1 `--resume-last`, 19 ran in the background, 11 passed `--effort`, 8 passed `--model`.
- **The band hook caught a mistake the prose didn't prevent.** It refused 4 dispatches, all for a missing `--prompt-file`.

### Review and recheck loops go past the contract's own cap

The contract allows one review, one correction pass and its recheck. Each square is one Codex job; red squares are past that cap.

Dec 16 · 10:36

4 jobs in 15 min

Dec 16 · 11:02

7 jobs in 60 min, each “Not ready”

Dec 16 · 14:00

6 jobs in 21 min

Dec 17 · 14:17

4 plan audits in 14 min, all ISSUES

These four chains hold 21 jobs, 13 of them past the cap (11% of 117). The saved script finds 6 chains over the cap and counts up to 24 jobs past it (21%). That is an upper bound: a prompt that names no task file is grouped by repository, so unrelated reviews can merge. You authorized each round, so these aren't rule violations, but the cap is advisory in practice.

### Other bottlenecks

- **Deterministic failures cost a whole Codex job each.** Four write jobs (Dec 14 10:36, 11:32, 13:13; Dec 15 17:08) returned "blocked, files changed: none" at their checkout check and were relaunched 1–4 minutes later: 4 of 56 write jobs (7%). The logs don't show the root cause; path or subdirectory normalization is a guess.
- **Duplicate launches.** One exact duplicate: Dec 17 17:34 and 17:35 used identical prompts. On Dec 16 a 14:00 job ended "I'll verify the checkout first…" with no verdict and was relaunched at 14:04 with a slightly different prompt, which the script doesn't count.
- **Claude, not Codex, produces most of the tokens.** Claude output: 4.49M main thread + 0.69M subagents. Codex output for Claude-started jobs: 0.88M, plus 0.17M reasoning. Codex input: 146.8M, 95% cached; the median job read 666k input tokens. This contradicts the skill's premise that "Codex does the token-heavy repository work". Different tokenizers and allowances make the ratio only a rough guide.
- **Codex allowance pressure.** Peaks of 88% of the 5-hour window and 87% of the weekly window. No Claude allowance data was found.

### Inconsistencies

- The model reference bans GPT Astra, yet 3 Codex Desktop sessions on Dec 11 used it. You started those directly, not through the skill.
- The two `workflow-contract.md` copies differ, though one says it is generated from the other. The diff wasn't inspected.
- Telemetry Phases 1–2 exist, but almost no `Runs:` lines exist to feed them.

### Skill and context overhead

- measured 49 Read calls of skill or reference files, about 357k characters.
- not measured Text the Skill tool injects directly.
- estimate At about 4 characters per token: a full collaborator load is \~52 KB (\~13k tokens); `task:implementation` plus its contract is \~43 KB (\~11k tokens). Codex prompts have a median of \~6k characters including AGENTS.md (2.2k–6.5k interquartile).

### Strengths

- Cross-vendor review finds real issues: audits returned `ISSUES` with High or Blocker findings in three projects.
- Sandboxes match job roles: read-only for review, workspace-write for implementation.
- The band hook works as a deterministic gate, and background Bash with exit notifications avoids polling.
- The stop-time review gate stays off, which is correct.

## 2 · Determinism split

### Can become code or a gate

- Checkout, HEAD and dirty-path binding before dispatch
- Prompt-file, model and effort flags (already in the band hook)
- Duplicate-job guard: same prompt hash or subject within N minutes
- Round counter per review subject, refusing past the cap unless overridden
- Recording a `Runs:` line from rollout metadata and token counts
- Parsing the verdict (`APPROVED` / `ISSUES` / finding IDs) via `codex exec --output-schema`, verified in the installed CLI
- Review triggers: changed lines over 400, test deletions, manifest changes
- Resolving Base and Candidate, and the review snapshot (`review-snapshot.mjs` already exists)

### Genuinely needs model judgment

- Scope, acceptance criteria and lane classification
- Plan synthesis and decisions
- Judging whether a finding is valid and how to dispose of it
- Code review and plan audit themselves
- Recovery diagnosis
- UI and render fidelity
- Whether to waive or stop a loop

## 3 · Should a CLI or state engine coordinate the two?

Existing tools already cover most of what an orchestrator would add:

| Need | Already provided by |
| --- | --- |
| Job lifecycle | Companion `status` / `result` / `cancel`, plus `--json` |
| Notification | Background Bash exit notifications |
| Permissions | Codex sandbox and Claude Code hooks |
| Thread continuity | `--resume-last` and `codex exec resume` |
| Structured output | `codex exec --output-schema` |
| Pre-dispatch policy | The PreToolUse band hook |
| **Cross-job state** | **Nothing.** Subject under review, round count, prior prompt hashes and bound checkout aren't held anywhere. |

That one gap explains the loops, the blocked relaunches and the duplicates, and it's small. A file keyed by task or subject, read by the existing hook, fills it. A separate state engine would duplicate the companion's job tracking and add a second source of truth next to the task files.

## 4 · Trade-offs

|  | Markdown (current) | Fully programmatic | Hybrid |
| --- | --- | --- | --- |
| **Reliability** | Rules get skipped: 4 prompt-file denials; loops past the cap | High for deterministic steps; brittle when it must judge | High where measured failures occurred |
| **Tokens** | \~11–13k tokens of skill text per load (estimate), re-read every session | Lowest per run | Can shrink the prose once gates replace it |
| **Time** | Loops of 4–7 jobs, 15–60 minutes each | Fastest | Cuts blocked, duplicate and over-cap jobs (up to \~25%: 24 over the cap plus 5 wasted, of 117) |
| **Complexity** | Little code, a lot of prose (\~214 KB of skill, contract, hook and telemetry files) | High: a new runtime that tracks upstream companion changes | Low: \~150–300 lines in existing files (estimate) |
| **Maintenance** | Prose drift (the contract copies already differ) | Breaks on Codex plugin updates; its task handler is internal | Same exposure the band hook already has |

## 5 · Recommendation and thresholds

### Smallest useful v1

- The existing band hook keeps a short job history in its plugin store and enforces the duplicate guard and round cap from it.
- `review-snapshot.mjs` gains a `preflight` subcommand that the dispatch command must run first.
- `telemetry.mjs` gains a `run-line` command that prints the `Runs:` line for a finished Codex thread.
- No daemon and no new CLI. [Section 6](#hybrid) has the design.

### Build a real orchestrator only if

After 2 weeks with these gates live and `Runs:` populated, any of these holds:

- More than 10% of Codex jobs are still wasted (blocked, duplicate or ambiguous). Today blocked plus duplicate is 5 of 117 (4%).
- More than 20% of reviewed tasks still exceed 3 rounds.
- You start running unattended or parallel pipelines, like the three-worktree telemetry runs, with nobody approving between phases.

### What would invalidate this

- Loops persist after the cap because each round finds new, valid issues. That's a judgment or spec-quality problem; an orchestrator won't fix it.
- The Codex plugin ships native round-cap, structured-verdict or task-state features.
- Your work shifts to Codex Desktop leading.
- Telemetry shows Claude-side orchestration tokens, not wasted jobs, dominate cost. Then the fix is shorter skills, not more code.

## 6 · Hybrid approach in detail {#hybrid}

### Principle

Code decides only what a log or Git can prove: which checkout and HEAD a job runs on, whether the same prompt was just sent, how many review rounds a subject has had, and what a finished job's `Runs:` line says. Everything else stays in Markdown and with Claude. A gate refuses a call and says why; it never edits a call or chooses for anyone. A refused job can always go ahead with an explicit override line, which the developer's words authorize.

### What already exists to build on

These are verified in the repository at commit `106a93f`:

| Building block | Where | What it gives the gates |
| --- | --- | --- |
| `tool.call` hook on Bash companion calls | `hooks/band/register.tsx` (`bandGap`, `isCompanion`) | The one point every Codex dispatch passes. It already refuses calls without `--prompt-file` or the band's model and effort. |
| Plugin store | `$.store.get/set` in the same file | State that survives sessions: the band restores its saved settings from it at `session.start`. |
| File reads | `$.fs.read` (used for `models_cache.json`) | The hook can read the `--prompt-file` the call names. |
| Prompt envelope | `references/prompts.md` | Every dispatch already starts with `Stage:`, `Checkout:` (root, branch, HEAD) and `Subject:` lines. The gates parse those instead of guessing. |
| Checkout identity | `scripts/review-snapshot.mjs` | Resolves the worktree root and HEAD with Git, and rejects a path that isn't the recorded root. |
| Rollout parsing | `telemetry/telemetry.mjs` (`usage`) | Already reads Codex rollouts and their `token_count` totals by thread. |
| `Runs:` format | `plugins/task/references/workflow-contract.md#runs` | `- <stage> · <vendor> <model>/<effort> · <outcome> · codex thread <uuid>` |

### Gate 1 · Preflight before dispatch

**Problem it removes:** 4 of 56 write jobs used a whole Codex run to discover a checkout mismatch, then were relaunched within 1–4 minutes.

- **Code:** `node review-snapshot.mjs preflight --cwd <root> --head <sha> [--branch <name>] [--paths <planned paths>]`. It resolves the root with Git, compares HEAD and the branch with the values given, and lists dirty planned paths. It prints one line of JSON and exits non-zero on any mismatch.
- **Enforcement:** the hook requires a companion `task` command to begin with `node …review-snapshot.mjs preflight … &&`, with the same `--cwd`. The shell then never starts Codex on a mismatch. The hook only reads the command text, so it needs no Git access of its own.
- **Values:** Claude copies `--head` and `--branch` from the envelope's `Checkout:` line, which already holds them. The hook can check that the two agree by reading the prompt file.
- **Override:** none needed. A mismatch is a fact to resolve, not a judgment call.

### Gate 2 · Duplicate guard

**Problem it removes:** an identical prompt sent twice in a minute, and relaunches while a job's outcome was still unclear. The integration reference already says an empty result means pending, not failed, but nothing enforces it.

- **State:** on each allowed dispatch the hook stores `{ hash of the prompt file, cwd, time }` in its plugin store, and drops entries older than 24 hours.
- **Rule:** refuse a dispatch whose prompt hash and `--cwd` match an entry from the last 10 minutes. The message tells Claude to check `/codex:status` first.
- **Override:** a line `Retry: <reason>` in the prompt file, for a job that is known to have failed. The reason goes into the `Runs:` record.

### Gate 3 · Round cap per subject

**Problem it removes:** review, recheck and audit chains of 4–9 jobs, where the contract allows a review and one recheck before developer judgment. Today that's up to 24 jobs past the cap (21%).

- **State:** for each read-only dispatch (no `--write`) with `Stage:` review, recheck or plan audit, the hook stores `{ subject, stage, time }`. The subject is the `Subject:` line's task or plan path.
- **Rule:** the third read-only job on the same subject within 24 hours is refused. Write jobs (corrections) don't count and don't reset the count.
- **Override:** a line `Override: developer "<their words>", <date>` in the prompt file. The hook checks that the line is present and that the quoted words are non-empty, not who wrote them. That makes going past the cap a deliberate, recorded decision rather than a drift. The developer still decides.
- **Side effect:** the same `Stage:` and `Subject:` lines make the baseline script's chain grouping exact instead of an upper bound.

### Gate 4 · Generated `Runs:` line

**Problem it removes:** 0 of 77 task files outside this repository have `Runs:` lines, so the telemetry pipeline has no data.

- **Code:** `node telemetry/telemetry.mjs run-line --thread <uuid>` finds the rollout for that thread (the companion prints `Thread ready (<uuid>)`). It reads the stage from the prompt's `Stage:` line, the model and effort from `turn_context`, and the outcome from the final report's `Outcome:` line or the absence of `task_complete`. It prints the line in the contract's format.
- **Who writes it:** Claude, the launcher, pastes the printed line into the task file. The contract keeps that duty with the launcher, and no hook writes task files.
- **Unknown values:** a field the rollout doesn't show is left out, never guessed, as the contract requires.

### Prose to delete once the gates are live

Each rule below becomes a one-line pointer to the gate, or disappears:

- `codex-integration.md` §Invocation steps 2–3: how to write the prompt file and which flags to pass. The hook's refusal message carries the fix.
- `codex-integration.md` §Job lifecycle 1: "an empty or ambiguous dispatch result is pending … never launch another writer". Gate 2.
- SKILL §4.2 and §3.6: rechecking checkout, HEAD and planned paths against the approval record. Gate 1.
- SKILL §6.5: "Limit to one review, one correction pass and its recheck". Gate 3.
- The `Runs:` composition guidance in the contract, down to "paste the output of `run-line`". Gate 4.

This doesn't change the contract's meaning, only who enforces it. Measure the effect on skill text read per session with the baseline script.

### Failure behaviour

- If the hook can't read its store or the prompt file, gates 2 and 3 let the call through and log a debug line. A broken gate shouldn't stop all Codex work. The band's existing check stays fail-closed, as it is today.
- Preflight failing is the gate working: it means "stop", by design.
- All state is local and holds only hashes, subjects and times: no prompt text.

### Build order and size

| Step | Change | Estimated size |
| --- | --- | --- |
| 1 | `preflight` subcommand plus tests | ~60 lines |
| 2 | Hook: require preflight; duplicate guard; round cap; tests in `register.test.ts` | ~120 lines |
| 3 | `run-line` command plus a fixture test | ~50 lines |
| 4 | Delete the replaced prose from the skill, references and contract | Net reduction |
| 5 | Measure for 2 weeks with `workflow-baseline.mjs` | None |

Steps 1–3 are independent of each other. All are edits to Controlled paths (hooks, agent workflows), so they follow the Controlled lane: plan audit, negative tests by the other vendor, and an independent final review.

### How to measure it

- Use the committed script (`106a93f`) on a "before" window ending 2026-12-18 and an "after" window of the same length, starting once all gates are live.
- If the script changes to read `Stage:` and `Subject:` lines, run the new version on both windows, so before and after share one method.
- Also count gate refusals and overrides. Frequent overrides of the round cap mean the cap of two is wrong for your work, not that the loops are fixed.

## Assumptions and gaps

- Job kinds come from keywords in prompt openings.
- The first version of this page double-counted entries that resumed sessions repeat. Its Claude-side figures were too high, and it counted 21 jobs past the cap where 21 was the size of the four chains.
- Wall times beyond the median Codex job (4 minutes) aren't reliable: resumed rollouts stretch the timestamps.
- 150 tool errors were counted but not classified.
- The two contract copies weren't diffed, and nothing was verified beyond Codex companion v1.0.6.
- Claude and Codex token counts use different tokenizers and allowances; compare them only roughly.

Sources: 85 Claude Code sessions and 133 Codex rollouts, Dec 4–18, 2026, plus the agent-extensions repository, measured with `telemetry/workflow-baseline.mjs`.