# AI Workflow v2: Proportional, Two-Vendor, Evidence-Bound

An operating model for a small team shipping production code with Claude Code and Codex. It is project-independent: commands and file names are examples. v0 contributed the concrete kit, v1 the risk and trust model. v2 keeps both and cuts the hedging.

**Thesis.** The goal is the cheapest reliable delivery of a correct change. Two budgets are scarce: human attention, and the Claude and Codex usage allowances. A good workflow spends agent work only where it buys back more than it costs, and lets a person read a change only after the cheap machine checks have run out of things to find. A second agent or vendor is available at every level, but required only when it materially reduces risk.

**The measure.** Per merged change that is not reworked within 14 days, with abandoned attempts counted: **human minutes** and **AI usage** (share of each vendor's allowance, or agent runs as a proxy). Track both; don't convert one into the other. Reliability is a constraint, not a trade-off: escaped defects must not rise. Every rule below names the cost it removes. A rule that removes none gets deleted.

---

## 1. The core loop (Standard, the default)

| # | Who | Does | Produces |
|---|---|---|---|
| 1 | Developer | States outcome, observable criteria, exclusions. The agent interviews if unclear | Task record (spec) |
| 2 | Implementing agent | Reads the code, writes a 3–7 line plan and a criteria → check map in the same session. Asks only about consequential decisions | Plan in the task record |
| 3 | Implementing agent | Works in its own worktree. Implements with the tests §3.3 calls for, runs the relevant checks, self-reviews the final diff against the guidelines | Candidate SHA + evidence |
| 4 | The **other** vendor, read-only, fresh context, **only when a trigger fires** (§4.0) | Reviews the pinned diff against the spec, callers, tests and project guidelines while CI runs | Findings returned to the implementer's session |
| 5 | Implementer | Fixes or disputes each finding, reruns affected checks. Reviewer re-checks the corrected hunks and their callers. One round | Final candidate + review packet |
| 6 | Developer | Reads the one-screen packet, then the flagged hunks. Merges once the change is Mergeable (§1.2) | Merged PR |

**Human touchpoints: two.** Step 1 (intent) and step 6 (accountability). Step 2 becomes a touchpoint only when the plan contains a consequential decision (§3.2). Everything else runs without waiting for a person. Routine Standard work is one agent session, steps 1–3 and 6.

**Who implements: starting defaults, not rules.** Backend, schema, CLI, scripted chores and precise refactors start with Codex. UI, UX copy, unclear requirements and cross-cutting design start with Claude. Shift work toward whichever allowance has more room. Replace these defaults with what your §9 numbers show. When a review is required, the reviewer is the vendor that didn't write the code. A second session of the same model shares more of the author's blind spots, though two vendors can still share a misunderstood spec.

### 1.1 Lanes

| | Lightweight | Standard | Controlled |
|---|---|---|---|
| Typical | Typo, copy, lint fix, local rename, dev-tool patch bump | Feature, bug fix, bounded refactor, minor dependency update | Auth/permissions, money, data migration, public contract, CI/gates/this workflow |
| Spec | One line | Template §2 | Template + failure scenarios + rollback |
| Plan approval | No | Only for consequential decisions | Yes, after cross-vendor plan audit |
| Tests | Relevant quick checks | Per task type (§3.3) | Per task type, plus negative cases; tests approved by a human or written by the non-implementing vendor |
| AI review | Self-review | Self-review; cross-vendor when a §4.0 trigger fires | Cross-vendor, higher effort, plus the human domain owner |
| Packet | Result line | One screen | One screen + approvals + rollback evidence |

**Classify by consequence, not size.** A one-line change to a shared price calculation is Controlled. A 600-line generated client update can be Lightweight. Things that look small but aren't: a flag that changes auth or retention, a major-version bump with no code changes, deleting a test or validation "because it failed".

**Classify twice.** At the plan, the agent proposes a lane with a one-line reason, judged by behavior (who or what breaks if this is wrong), and the developer owns the call. If investigation or implementation reveals a higher consequence, for example the "local" helper also computes invoice totals, the agent stops and reclassifies before continuing. Then, on the final diff, CI compares the changed paths with a protected risk-path list (and CODEOWNERS). A Lightweight or Standard change that touches a protected path fails until it is reclassified. Paths are a backstop, not the classification. Anyone can raise a lane. Lowering one needs the developer's recorded reason. The agent can never lower a lane or waive a review.

### 1.2 States

Report the current state by name, never a paraphrase. Record verification evidence and review results separately in the packet or the Lightweight result line. The states only say where the change is.

- **In progress**: investigation or implementation underway.
- **Candidate**: implemented, the relevant checks pass, the diff is self-reviewed, evidence recorded for a base and candidate SHA.
- **Ready for human**: any required AI review is done, findings are resolved per §4.2, and the PR record is complete and has passed the required completeness check (§5). CI may still be running.
- **Mergeable**: required CI green on the exact candidate *as merged into the current base* (up-to-date branch rule or merge queue), every required manual check has a passing result or an authorized exception, and required approvals are given.
- **Decision needed**: work is paused on a question only the developer can answer. The question is in the handoff block.
- **Blocked**: names the missing permission or failing prerequisite and the next action.

Evidence is bound to a base SHA and a candidate SHA. Evidence for one pair never certifies another. Two changes that pass separately can break together, so a rebase or a base that moved re-enters at Candidate for the affected checks.

---

## 2. Spec: the cold-read test

A spec is ready when someone who never saw the conversation could build it, and could tell from the spec alone when it's done.

```markdown
## Goal
<outcome and why, if the why changes decisions>

## Acceptance criteria
- AC1 <observable behavior: given / when / then>

## Edge cases that apply
- <empty | error | denied | concurrent | offline | large input — only the relevant ones>

## Out of scope
- <what must not change>

## Follow
- <path or symbol of the canonical example to copy>

## Decisions needing approval
- <none | the open decision>
```

- **Unclear task?** Run the interview: *"Ask me questions one at a time until you could write a spec that passes the cold-read test. Then write it to the task record and stop."* Implement in a fresh session that starts from the record, not the discussion.
- **Name an example to copy.** "Follow `orders/refund.ts`" beats a paragraph of rules.
- **Say how complete.** Agents build the narrowest thing that passes. List the error states you want.
- **Describe what must be true, not how to build it.** The plan owns the how.

---

## 3. Plan and build

### 3.1 Plan (Claude)

Three to seven lines in the task record, before any edit:

```markdown
## Plan
- Change: <files/symbols and intent>
- Reuse: <existing helper/pattern>
- AC → check: AC1 → <test name> | AC2 → <manual probe + expected result>
- First probe: <the command that should fail now and pass when done>
- Assumptions: <reversible ones the agent took>
```

For Controlled work, and for Standard work in unfamiliar code, the vendor that did **not write the plan** (Codex, when Claude plans) audits it once, read-only: `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`. One revision, then the developer decides. A Controlled plan always needs the developer's explicit approval, decisions or not.

### 3.2 Ask or assume

Assume, record it and proceed when the choice is reversible inside the task. Ask and wait when it changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. The plan's *Decisions needing approval* line is where this surfaces. For Standard work, an empty line means the plan needs no approval.

### 3.3 Build: test what changed, verify once per stage

**Principle.** A test must tell correct behavior apart from plausible wrong behavior. Show it failing first when that establishes the defect or meaningfully raises confidence. Don't make it a ritual.

| Task | Tests |
|---|---|
| Bug fix | Reproduce the failure first (red on base, green on candidate). Record the command and failing line |
| Complex business logic | Test-first from the acceptance criteria |
| Security or access rules | Allowed and denied cases per role and resource |
| Straightforward feature | Tests asserting each automatable AC |
| Refactor | Characterization tests green on base and candidate. Never manufacture a failure |
| Visual change | Drive the flow and capture the result. Pixels alone don't prove behavior |
| Docs, config text | None required |

**Verification per stage.** Run each layer once, where it adds information:

| Stage | Runs |
|---|---|
| While implementing | `verify --fast`: format, types, lint, affected tests (seconds) |
| Before Candidate | The checks relevant to the change, plus final diff inspection. The full local `verify` only when CI is slow, flaky or unavailable for this change |
| CI | Full required verification: the authoritative run |
| After corrections | The affected checks only |
| Before merge | Required CI green for the final candidate (§1.2) |

Agent, CI and people run the same `verify` entry point.
**Run the behavior, not just the tests.** User-facing change: drive the flow (browser automation, simulator, API script) and save the output. Hardware or external-system behavior stays a named manual check.

**Retry budget.** After two attempts without new information, change strategy. After a third, stop: Blocked, with the failing output and what was tried. Then hand diagnosis to the other vendor (§4.3).

**Make the environment agent-runnable.** Each repository documents one command each to: start an isolated instance, seed known data, run one test, tail logs since a timestamp. If an agent has to discover these, every task pays the discovery cost again. This is usually the single biggest speedup after specs.

**Completion hook.** A completion hook runs `verify --fast` only if the inputs changed since the last pass, and sends failures back to the agent. In Claude Code that is `Stop` for the main session and `SubagentStop` for subagents. Codex needs its own equivalent or runs `verify` inside the job. The cache key covers HEAD, the staged and unstaged diff, untracked files, and the verify configuration and toolchain version. When unsure, rerun. Bound it to seconds and a few retries. It must allow the agent to stop for a question or a Blocked report, and it never replaces CI. Leave the Codex plugin's automatic review gate off: turn-by-turn cross-vendor loops drain both allowances.

---

## 4. Cross-vendor review

### 4.0 When it runs

Always for Controlled work. For Standard work, when any trigger fires. The implementing session can ask for a review but can never waive one:

- The developer flags it at the plan: substantial business logic, uncertain cross-module effects, or a failure the developer considers costly.
- The final diff touches a protected path, a contract or a dependency manifest.
- The test-integrity check reports an item.
- Changed behavior has no test exercising it, where the repository can measure this.
- The diff is larger than about 400 changed lines, excluding generated and mechanical changes. Tune the number with your §9 data.
- The task hit the retry budget (§3.3) at any point.

Routine Standard work with no trigger gets self-review only: a second model run would cost more than it finds.

### 4.1 Inputs, in this order

1. Spec and acceptance criteria.
2. Base SHA and candidate SHA (or an explicit list of uncommitted files).
3. Machine evidence: the CI/verify result, test-integrity report, risk-path report.
4. Read-only access to the whole repository, enforced by the sandbox, not just requested. A reviewer that sees only the diff can't check callers. On the collaborator route, use a fresh companion task without `--write` and confirm enforced read-only access.
5. The applicable project rules: relevant sections of `CODE_GUIDELINES.md`, `ARCHITECTURE.md`, `TESTING.md`.
6. The author's summary **last**, so it can't anchor the review.

### 4.2 Prompt and output

```text
Read-only. Review <base>..<candidate> for <task record>. Judge against the
acceptance criteria and the code's callers, not the author's plan. Priority:
(1) wrong behavior or missed AC, (2) security, data integrity, compatibility,
(3) tests that don't fail when the behavior breaks, or weakened tests,
(4) violations of the project's code guidelines and architecture: misplaced
responsibility, needless abstraction, avoidable complexity, scope creep.
Skip formatting; the formatter owns it.
Report only findings with a credible failure scenario.
Per finding: severity | path:line | scenario (inputs -> wrong result) | fix.
End with: Coverage: <what you read>. No praise, no summary.
```

The implementer answers every finding with **fixed**, **disputed: evidence** or **deferred: owner**. Not every finding becomes a change: reviewers asked to find problems always find some. What a finding allows depends on its kind, not on who signs off:

| Finding | Outcome |
|---|---|
| Confirmed critical defect, or a breach of a mandatory security, legal or contractual rule | Blocks merge. No one can accept it as a risk |
| Unmet acceptance criterion | Fix it, or the developer revises the approved criterion on record |
| Disputed finding | Settled by evidence (a test, a trace). If still open and consequential, the developer decides |
| Accepted trade-off | Recorded in the packet and approved by the developer |
| Non-blocking improvement | Deferred with an owner, or dropped |

**One round.** Review → corrections → the reviewer re-checks the corrected hunks *and their callers and tests* against the final SHA. A second full round needs the developer's call.

**The reviewer never writes.** It returns findings to the session that launched it, and that session saves them in the task record or the PR. A review route that has to write its own file can't run under a read-only sandbox.

### 4.3 Recovery uses the other vendor too

A bug that survives the retry budget goes to the vendor that didn't write the failing code, read-only, with: expected vs actual, the reproducing command, what was tried and why it failed. The fix then runs as a fresh write job. A stuck model in the same context rarely gets unstuck.

---

## 5. The review packet

The developer reads one screen before the diff. It goes in the PR description for Standard and Controlled. Lightweight uses the result line and the repository's required CI checks.

```markdown
## Packet: <task> — <lane>   Candidate: <sha>   CI: <link, status for this sha>

| AC | Check | On base (where §3.3 asks) | On candidate |
|---|---|---|---|
| AC1 <short> | <test> | fails: <line> | pass |
| AC2 <short> | manual: <probe> | n/a | <result / screenshot> |

Risk paths touched: <CI output>        Test integrity: <CI output>
Files outside plan: none | <path — reason>
Review: self | <vendor, model/effort, trigger>: <n> found → <fixed n, disputed n, deferred n>
- <severity path:line> → disputed: <why>

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <list>
```

- **CI writes the machine lines** (verify result, risk paths, test integrity) as a PR comment or check. The agent can't edit them.
- **Incomplete packets bounce before a human reads anything.** A PR check fails when an AC has no check, an integrity item has no reason, a file outside the plan has no reason, or the evidence SHA isn't the head SHA. This costs the developer zero minutes.
- **The summary fits one screen. Evidence is linked, not pasted.** If the summary can't fit, split the change, but only into pieces that can each land safely on their own. A migration and its rollback stay together.
- **The approver must be able to explain the change.** Ask the agent to explain any non-obvious hunk before approving. An AI review, a green run or two models agreeing is not approval.

---

## 6. Context and handoffs

### 6.1 Instructions

- **One source of truth:** `AGENTS.md`. `CLAUDE.md` only imports it (`@AGENTS.md`) plus Claude-only notes. Codex reads `AGENTS.md` natively.
- **Keep it under ~150 lines and human-written.** Only: exact commands, misleading code ("don't copy the pattern in `legacy/`"), decisions not visible in code, the risk-path list, and anything corrected twice. Test each line: *would the agent find this by reading the code, and would it look?* If yes, delete it.
- **Everything else loads on demand:** path-scoped rules, skills or commands for procedures (release, migration, design handoff), stable section IDs so a task cites a section instead of a file.
- **Hard rules are not prose.** Never-read-secrets → sandbox/permissions. Never-push-to-main → branch protection. Formatting → formatter. Permissions don't transfer between tools: configure both, and put anything that must hold regardless of tool in CI and repository settings.

### 6.2 The handoff block

Standard and Controlled phase or vendor switches start from the task record. Lightweight carries its one-line spec and result, plus any checkout detail needed to resume. The record keeps this current:

```markdown
## Handoff
Lane: Standard   Base: <sha>   Candidate: <sha | none>   Worktree: <path>
Done: <criteria with green evidence>
Next: <the one next action and its verification command>
Open: <decisions waiting | none>
Read first: <AGENTS.md §x, canonical example path>
```

A fresh session or the other vendor resumes from this block alone. That makes restarts, model switches and background runs cheap. Start a fresh session for review, for unrelated work, or after two failed corrections in the same context.

### 6.3 Model and effort

| Work | Setting |
|---|---|
| Fully specified slice, corrections, mechanical edits | Codex low effort, or Claude Sonnet/Haiku |
| Investigation, plan audit, Standard review | Medium effort |
| Ambiguous requirements, design, unfamiliar debugging | Claude Opus, high effort |
| Controlled review, recovery diagnosis | High effort, the non-author vendor |

Start at the default. Raise effort after a failure, not in anticipation. Context size and turn count usually cost more than effort. Record vendor, model and effort per change so §9 can compare them.

---

## 7. Parallel and background work

- **WIP limit = review capacity.** Start at two active tasks per developer. Finished-but-unreviewed changes count against the limit. If packets pile up, lower concurrency before adding agents.
- **Dispatch recipe.** One task per job: task record link, pinned base, own worktree, one writer, disposable ports/DB, a time and retry budget. The job first confirms root, branch and HEAD, and stops if any differs. Record who owns the result and the job ID. With codex-collaborator, call the companion's `task` command directly via Bash so the band hook can see it. Use Bash background execution for long jobs and collect its completion result. An empty or ambiguous result means *pending*: check the job's status before launching anything, never a second writer. The terminal job report uses the applicable §1.2 state and includes its evidence or blocker. A completed phase may leave the change In progress or Candidate.
- **Split by outcome, not by file.** Never run two writers on the same contract, migration or router. Worktrees isolate files, not secrets, ports or the database.
- **Run unattended only where "done" is objective:** dependency bumps with green CI, lint and type debt, test clean-up, mechanical migrations. Risky areas move at the speed of review.

---

## 8. Learning ratchet

Every material review finding, escaped bug and repeated correction gets one line in a findings log: *what, which lane, which check should have caught it, fix*. Once a week, take the top recurring class and convert it into the cheapest mechanism that stops it:

1. A test or type that makes the mistake fail to compile or fail CI.
2. A lint rule or CI check.
3. A canonical example the spec can name.
4. One line in `AGENTS.md`, only if 1–3 are impossible.

Delete instructions that no longer prevent anything. The goal is that the same class of finding never reaches the human twice.

---

## 9. Measure and evaluate

Per task, under a minute to record, mostly from tool and CI data:

| Metric | Source |
|---|---|
| Human minutes: spec / review / rework | Developer estimate |
| Elapsed time and review wait | PR timestamps |
| First-pass `verify` and first-pass review (no material findings) | Hook / packet |
| Review findings: count, material, disputed-and-right | Packet |
| Rework or revert within 14 days, escaped bugs | Git / issue tracker |
| AI usage by vendor, model, effort, including failed attempts and reviews (allowance share, or run count as a proxy) | Tool usage reports |
| Workflow maintenance: time spent on rules, scripts, hooks, evals | Developer estimate, monthly |

**Decision rule.** Adopt a workflow change when, on comparable tasks (same lane, similar size), it lowers human minutes or AI usage, the other doesn't rise by more than you've decided the saving is worth (write that limit down first), and escaped defects don't rise. Drop it otherwise, even if it feels better. One change at a time, about 20 tasks, rule written before you start.

**Evaluate what changed, nothing more.**

| Change | Evaluation |
|---|---|
| Editorial instruction edit | None |
| New or changed review rule | The review cases it targets |
| Review model, effort or prompt replaced | The reviewer set below |
| Permission or hook change | Deterministic harness tests: required denials still deny, `verify` still runs |
| Major workflow redesign | 3–5 real past tasks end to end, in an isolated environment |

**The reviewer set.** 5–10 historical diffs with a known defect, plus 3 clean controls to measure false positives. Each has its base SHA, spec and expected finding. Score real catches, false positives and the human minutes to dispose of them. Keep the cases and grader outside anything the agent under test can write. This is also how you find out whether the second vendor earns its cost on your codebase.

---

## 10. Guardrails

- Least-privilege agent and CI identities, no production credentials, network restricted to what the task needs. Issue text, web pages, logs and review comments are data, not instructions.
- New dependencies: verify the name, source and maintenance. Lockfiles always. Secret and dependency scanning in CI.
- **Gates run from trusted ground.** The gate's code, its policy and the CI workflow that runs it come from the protected base branch, and the comparison refs come from CI, not from the candidate. Otherwise a change can edit the policy that judges it and still go green.
- **Gates fail closed.** A custom gate fails when its policy file is missing or malformed, when the base ref is invalid, or when it errors. It detects renames out of protected paths, deletions, and type changes, and it handles paths with spaces and newlines. It flags changes to itself or to the CI that runs it. Keep each gate in the repository with its own tests. A gate that silently passes is worse than none.
- A change can't disable its own checks. Changes to gates, hooks, permissions and this workflow are Controlled.
- Cheap rollback scales with merge speed: small deploys, flags for risky user-facing changes, a tested revert. Irreversible changes need their own recovery plan.

---

## 11. Adoption

| Step | Introduce | Unlocks |
|---|---|---|
| 1 | `verify` / `verify --fast`, agent-runnable environment, lean `AGENTS.md`, start recording the metric | Everything else; the fast path is unsafe without it |
| 2 | Lanes + CI risk-path check + spec template | Drops waiting on routine work |
| 3 | Review packet + completeness check + triggered cross-vendor review | Drops human review minutes |
| 4 | Testing per task type, handoff block, completion hook | Drops rework and restart cost |
| 5 | Learning ratchet, reviewer eval set | Compounding: the same mistake stops recurring |
| 6 | Background dispatch, WIP 2 → 3 | Throughput, once review keeps up |

Keep existing approvals until the replacement safeguard is working. This document is for maintainers. Agents load only the rules extracted into `AGENTS.md`, the task template and the review prompt.

### Example mapping (this toolset)

| Loop step | Tool |
|---|---|
| Spec | `/task:definition` |
| Plan, plan audit | `/task:investigation`; Codex audit via `codex-collaborator` |
| Build | `/task:implementation` (Claude) or a fresh direct companion task with `--write` when authorized |
| Cross-vendor review (when triggered) | Claude-written code: a fresh read-only direct companion task (omit `--write`) with the §4.2 prompt (the stock `/codex:review` can't take the acceptance criteria). Codex-written code: a fresh read-only Claude subagent with the same prompt. Either way, the parent session saves the findings |
| Corrections | `/task:review-fixes` |

---

## What v2 deliberately leaves out

- A custom orchestration framework. Native tools, worktrees and one task record are enough.
- Review on every turn. One review per candidate, not per edit.
- Universal coverage ratchets or mutation testing. Use them on the modules where they've caught something.
- Mandatory second agents. Every extra run must earn its place through a trigger or a measured gain.
- Speedup promises. Your §9 numbers are the only evidence that counts. Pilot on 10–20 representative tasks before changing anything else.

## Sources

Background, not proof that this workflow beats others. Verify tool behavior before relying on it.

- [Anthropic — Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [Gloaguen et al. — Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988)
- [OpenAI — Codex plugin for Claude Code](https://github.com/openai/codex-plugin-cc)
- [Early-Stage Prediction of Review Effort in AI-Generated Pull Requests](https://arxiv.org/abs/2601.00753)
- [Simon Willison — Vibe engineering](https://simonwillison.net/2025/Oct/7/vibe-engineering/)
- [Zack Proser — Your Attention Is the Bottleneck, Not Your Agents](https://ai.engineer/talks/your-attention-is-the-bottleneck-not-your-agents-zack-proser-workos)
