# Add three dispatch gates and automate run accounting

An assessment of the Claude + Codex workflow built on the `codex-collaborator` and `task` skills, measured from 14 days of local session logs (Dec 4–18, 2026). The waste is cross-job state nobody tracks: review rounds, duplicate launches and checkout binding. A few small deterministic checks fix it. A state engine would mostly duplicate what the Codex companion and Claude Code hooks already do.

Read-only analysis · Identifiers and paths redacted · Figures from `telemetry/workflow-baseline.mjs` (Dec 18 revision, which corrects double counts in the first version)

[Data](#data) [Workflow](#workflow) [Determinism](#determinism) [Orchestration](#orchestration) [Trade-offs](#tradeoffs) [Recommendation](#recommendation) [Hybrid design](#hybrid) [Caveats](#caveats)

**Recommendation: hybrid-lite**

Keep Markdown for judgment. Extend the existing band hook and reuse `review-snapshot.mjs` and the telemetry parser.

1. **Run accounting** generates one `Runs:` entry per confirmed invocation for the launcher to record. It ships first, because every metric depends on it.
2. **Preflight** checks checkout, scoped authorization and planned-path state before dispatch. The executor rechecks before writing, using the same code.
3. **Writer reservation** prevents a second writer in the same worktree while a dispatch is unresolved.
4. **Review round visibility** allows one review, one correction pass and one recheck per cycle. An extra dispatch asks the developer through the permission prompt, showing the round history. Plan audits have their own approval step.

Shorten the instructions once tests and observed dispatches show the gates enforce the same policy.

### Where 117 Claude-started Codex jobs went

| Category | Jobs | Share of 117 |
|---|---|---|
| Implement | 38 | 32% |
| Review | 43 | 37% |
| Recheck | 17 | 15% |
| Plan audit | 12 | 10% |
| Other | 7 | 6% |
| *Potential gate candidates (overlap the rows above):* | | |
| Over the cap | 24 | 21% |
| Blocked relaunch | 4 | 3% |
| Duplicate | 1 | 1% |

Kinds are classified heuristically from each prompt's opening. The cap estimate includes authorized extra rounds and uses repository-level grouping where the task is missing.

| Metric | Value | Detail |
|---|---|---|
| Claude sessions that dispatched Codex | 48% | 41 of 85 |
| Codex jobs that were read-only | 52% | 61 of 117 |
| Codex jobs past the review cap | ≤21% | up to 24 of 117 |
| Write jobs blocked at the checkout check | 7% | 4 of 56 |
| Claude output tokens vs Codex | 6× | 5.18M vs 0.88M |
| Peak Codex 5-hour allowance used | 88% | |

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

### Review and recheck loops go past the default cycle

The collaborator skill allows one review, one correction pass and its recheck before developer judgment. The historical counts approximate that boundary from read-only jobs.

| Chain start | Jobs | Window | Outcome |
|---|---|---|---|
| Dec 16 · 10:36 | 4 | 15 min | n/a |
| Dec 16 · 11:02 | 7 | 60 min | each "Not ready" |
| Dec 16 · 14:00 | 6 | 21 min | n/a |
| Dec 17 · 14:17 | 4 plan audits | 14 min | all ISSUES |
| **Total** | **21** | | **13 past the cap (11% of 117)** |

The saved script finds 6 chains over the cap and counts up to 24 jobs past it (21%). That is an upper bound: a prompt that names no task file is grouped by repository, so unrelated reviews can merge. You authorized each round, so these aren't rule violations, but the cap is advisory in practice.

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
- Duplicate-job guard: one unresolved writer per worktree, with a recent prompt hash as a secondary signal
- Review-cycle counter: one review, one correction pass and one recheck before the developer approves an extra dispatch at the permission prompt
- Recording a `Runs:` line from rollout metadata and token counts
- Parsing the verdict (`APPROVED` / `ISSUES` / finding IDs) via `codex exec --output-schema`, verified in the installed CLI
- Review triggers: changed lines over 400, test deletions, manifest changes (deferred past v1, see §6)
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
| **Time** | Loops of 4–7 jobs, 15–60 minutes each | Fastest | Targets checkout-mismatch launches, duplicate writers and unapproved extra review work |
| **Complexity** | Little code, a lot of prose (\~214 KB of skill, contract, hook and telemetry files) | High: a new runtime that tracks upstream companion changes | Low: \~150–300 lines in existing files (estimate) |
| **Maintenance** | Prose drift (the contract copies already differ) | Breaks on Codex plugin updates; its task handler is internal | Same exposure the band hook already has |

## 5 · Recommendation and thresholds

### Smallest useful v1

- The band hook checks that dispatches use the supported launcher. The launcher uses `review-snapshot.mjs` for preflight and local state for writer reservations and review-cycle decisions.
- `telemetry.mjs` gains a `run-line` command that prints the `Runs:` line for a confirmed invocation.
- Keep dispatch in the existing workflow with a local launcher script and no daemon. [Section 6](#hybrid) has the design.

### Build a real orchestrator only if

After two weeks with the gates enforced and `Runs:` populated, use the direct companion route as the comparison population. Revisit orchestration if any of these holds:

- More than 10% of started direct companion jobs are checkout-mismatch launches, confirmed duplicates or jobs whose outcomes remain unresolved after a predefined follow-up period. Report those categories separately and count each invocation once. The historical 5 of 117 covers blocked launches and duplicates across both routes.
- More than 20% of identifiable direct-route review cycles contain an extra review, correction pass or recheck beyond the default budget without verified developer approval. Count each cycle once, and report authorized exceptions and unclassifiable cycles separately.
- You start running unattended or parallel pipelines, like the three-worktree telemetry runs, with nobody approving between phases.

### What would invalidate this

- Loops persist after the cap because each round finds new, valid issues. That's a judgment or spec-quality problem; an orchestrator won't fix it.
- The Codex plugin ships native round-cap, structured-verdict or task-state features.
- Your work shifts to Codex Desktop leading.
- Telemetry shows Claude-side orchestration tokens, not wasted jobs, dominate cost. Then the fix is shorter skills, not more code.

## 6 · Hybrid approach in detail {#hybrid}

### Principle

Small checks in existing code, sized to the evidence: 4 blocked relaunches, 1 duplicate and extra review rounds you approved. Code checks checkout, active writers and round counts. Claude and the developer still decide scope, finding dispositions and exceptions. Each refusal names the gate, the reason and the command that recovers.

### What already exists to build on

| Building block | Where | What it gives the gates |
| --- | --- | --- |
| Bash tool-call hook | [Band hook](../../plugins/codex-collaborator/hooks/band/register.tsx) | Recognizes companion commands in Bash and denies bad prompt-file, model and effort flags. It returns only `deny` today; Gate 3 needs `ask`, so verify the band runtime passes it through. |
| Local settings store | `$.store.get/set` in the band hook | Persists band settings and per-gate modes. Hold reservations there only if it can check and reserve atomically across sessions; otherwise use a lock file created exclusively. |
| Prompt envelope | [Dispatch prompts](../../plugins/codex-collaborator/skills/codex-collaborator/references/prompts.md) | Defines `Stage:`, `Checkout:` and `Subject:`. Parse these as request inputs. |
| Checkout evidence | [Review snapshot](../../plugins/codex-collaborator/skills/codex-collaborator/scripts/review-snapshot.mjs) | Canonical worktree and HEAD resolution and the separate index, worktree and untracked evidence. |
| Run accounting | [Telemetry parser](../../telemetry/telemetry.mjs) and [workflow contract](../../plugins/task/references/workflow-contract.md#runs) | Rollouts provide thread-level usage and settings. The contract records individual invocations. |

### Step 1 · Run accounting · Generated `Runs:` line

Ship this first. The §5 thresholds and every metric below need `Runs:` data, and none exists today.

- `telemetry.mjs run-line` prints one line per confirmed invocation, including completed, failed, cancelled and separately resumed invocations. Key it by the job or launch ID and use the thread ID to correlate rollout evidence. Use `unknown` for unavailable settings and omit unavailable identifiers.
- Leave ambiguous outcomes pending; a missing completion marker alone doesn't resolve one. The launcher records the line once, matches replayed notifications to the existing entry and keeps earlier entries. [Runs contract](../../plugins/task/references/workflow-contract.md#runs)

### Gate 1 · Preflight before dispatch

Four of 56 historical write jobs spent a run discovering a checkout mismatch and were relaunched within 1–4 minutes. The logs don't show the root cause, so diagnose one of the four cases before building.

- The hook routes direct task-workflow dispatch through the launcher. The launcher checks the canonical worktree, recorded branch and full HEAD, write mode, planned paths and scoped authorization, then starts the same invocation.
- Preflight and the executor's write-time recheck call the same code in `review-snapshot.mjs`. Two implementations of one check would disagree and produce false blocks.
- Fresh writes need clean planned code paths or isolation under the contract. A resume must match the saved staged, unstaged and untracked evidence for owned paths. Preserve unrelated work and follow the contract's allowances for record-only changes. [Write preflight and resume](../../plugins/task/references/workflow-contract.md#write-preflight-and-resume) · [Git status formats](https://git-scm.com/docs/git-status#_porcelain_format_version_2)

### Gate 2 · Writer reservation

One unresolved writer per worktree, including when the prompt is reworded or the first job runs long.

- After preflight, reserve the canonical worktree with an exclusive create that holds the launch ID and, once known, the companion job ID. A second writer sees the reservation and is refused.
- Liveness comes from the job, not a timer. When a reservation is found, check the linked job with companion `status --json`: a terminal or unknown job releases it; an ambiguous one points to the existing status and result workflow. A logged `clear` command for the worktree is the break-glass.
- The executor's write-time recheck confirms its launch ID still owns the reservation, so a job that lost it stops before writing.
- A recent prompt hash is a secondary, warning-only signal for read-only duplicates. Check which kind the Dec 17 17:34/17:35 pair was: if it was read-only, the writer reservation would not have caught the only observed duplicate. [Codex integration](../../plugins/codex-collaborator/skills/codex-collaborator/references/codex-integration.md)

### Gate 3 · Review round visibility

You approved each historical extra round, so a hard cap would turn those approvals into prompts without reducing work. This gate shows the count at the moment of decision.

- Key the cycle by task file and step. With no task file, record and report only. A separate review the contract requires, such as a final review of the full task delta, has its own scope. Plan audits keep their own audit and approval requirements.
- Allow one review, one correction pass and one recheck. Read each verdict (`APPROVED` / `ISSUES` / finding IDs) through `codex exec --output-schema`, so the gate knows whether a recheck passed. Failed launches count against the existing retry budget, not the cycle. [Collaborator skill](../../plugins/codex-collaborator/skills/codex-collaborator/SKILL.md) · [Committed review contract](../../plugins/task/references/workflow-contract.md#committed-review)
- A dispatch beyond the allowance returns `ask` with the prior rounds, open findings and remaining required checks. The Claude Code permission prompt is the trusted approval, so no separate approval record is needed. If the band can't return `ask`, deny with the same summary and let the developer rerun with the override.
- Success is fewer extra rounds you choose to run, not a refusal count.

### Not in v1

- Review triggers from §2 (changed lines over 400, test deletions, manifest changes). Add them once Gate 3 data shows where reviews pay off.
- A Codex allowance warning before a non-essential review when the 5-hour window is above about 80% (peaks reached 88%). Add it if the companion exposes the figure cheaply.

### Failure behaviour and modes

- Each gate has its own mode, off, report or enforce, held in the band settings. A new gate starts in report while established ones stay enforced.
- Fail closed explicitly. A Claude Code hook that errors or times out lets the call through, so each check catches its own errors and returns `deny` for a write when checkout, authorization or writer state can't be established, as the band already does for unreadable settings. A read-only job may proceed with a warning when only duplicate history is missing. [Claude Code hooks](https://code.claude.com/docs/en/hooks)
- Break-glass: a per-dispatch override naming the gate and a reason, always logged, so a false block doesn't lead to switching the band off.
- Log decisions as append-only JSONL: time, gate, mode, outcome, reason and launch ID. Leave prompt bodies out.

### Build order

1. Run accounting.
2. Gate 1 in report mode. Diagnose one historical blocked case, then enforce.
3. Gate 2 with job-based release and the write-time ownership check.
4. Gate 3 in report mode, then `ask`.
5. Move a gate to enforce when report mode shows zero false blocks over at least 20 dispatches, or each remaining would-block has a reviewed reason. Record the decision in the task file. Then shorten the invocation and formatting prose the gates now enforce. Keep the authorization, pending-writer, review and evidence policies in the workflow contract.

Test concurrent writer launches, failed preflight and spawn, restart with a pending job, dirty planned paths at the same HEAD, checkout changes after preflight, replayed completion notifications, a hook that throws or times out, the override, and the positive path for each gate.

These are Controlled workflow changes. Apply the existing lane requirements for a plan audit, developer approval, negative tests, rollback evidence and independent final review. [Lane and approval](../../plugins/task/references/workflow-contract.md#lane-and-approval)

### How to measure it

- Use the direct companion route as the denominator and show raw counts. It has only 28 calls in the sample, all from Dec 16 onward.
- At historical rates (4 of 56 write jobs blocked, 1 duplicate in 117), two weeks will show a handful of events at most, too few to confirm an improvement. Gates 1 and 2 are justified because they're cheap and correct, not by a measured drop.
- Track per gate: would-block and actual refusals by reason, false blocks, overrides, unresolved reservations and their age, and `Runs:` completeness. For Gate 3, track rounds per cycle and how often you approve or decline an extra round. Apply the §5 thresholds to enforced results.

## Assumptions and gaps

- Job kinds come from keywords in prompt openings.
- The first version of this page double-counted entries that resumed sessions repeat. Its Claude-side figures were too high, and it counted 21 jobs past the cap where 21 was the size of the four chains.
- Wall times beyond the median Codex job (4 minutes) aren't reliable: resumed rollouts stretch the timestamps.
- 150 tool errors were counted but not classified.
- The two contract copies weren't diffed, and nothing was verified beyond Codex companion v1.0.6.
- Claude and Codex token counts use different tokenizers and allowances; compare them only roughly.

Sources: 85 Claude Code sessions and 133 Codex rollouts, Dec 4–18, 2026, plus the agent-extensions repository, measured with `telemetry/workflow-baseline.mjs`.
