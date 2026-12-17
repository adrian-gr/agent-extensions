---
name: codex-collaborator
description: >
  Claude–Codex workflow via the official Codex plugin: Claude plans and accepts;
  Codex investigates, implements, tests and reviews Claude's code. Use to plan or
  hand off work to Codex, get a cross-model review or second opinion on a stuck
  bug, or prepare a design-to-code handoff. Not for small edits unless
  delegation is requested.
---

# AI Collaborator (Claude + Codex)

Claude decides **what** changes, **where** and **why**, and accepts the result. Codex
does the token-heavy repository work. The vendor that did not write the code reviews
or debugs it. The approved task artifact is the contract; repository state and test
output are the evidence. Optimize correct work per unit of combined allowance, not
the number of handoffs.

## 0. Defer to the repository

1. Read applicable agent instructions (`AGENTS.md`, `CLAUDE.md`, scoped files) and the
   workflow docs they route to. Repository rules on task layout, approvals, scope, Git,
   testing and reporting win. This skill fills gaps; it never grants permissions.
2. When both `CLAUDE.md` and `AGENTS.md` exist, keep shared rules consistent. Do not
   add a `CLAUDE.md` when Claude already loads `AGENTS.md`.
3. Use the repository's task location and section names; without one, agree on a
   minimal handoff file. For repository documentation setup, use the `docstail` skill.
   When resuming or starting investigation, implementation, correction or recovery with an existing record, read `## Handoff` first and follow its `Read first` links ([Handoff block](references/workflow-contract.md#handoff-block)).
4. If developer memory or repository rules require a standing instruction in every
   Codex prompt (e.g. `Use /ponytail`), put it in the `<house prefix>` slot.
5. Load references when their trigger applies:
   - `references/models.md` — before the first Codex dispatch of a session, after a
     Codex config change, or when choosing a model or effort.
   - `references/codex-integration.md` — before any Codex dispatch or job handling.
   - `references/prompts.md` — when writing a stage prompt (the envelope plus the one
     template needed).
   - `references/evidence.md` — before write-capable dispatch, at verification, and
     for any review.
   - `references/visual-design.md` — UI work beyond a minor tweak.
   - `references/evals.md` — only when changing this skill.

## 1. Choose phase, mode and lead

Decide in this order:

1. **Requested phase.** A request to plan, diagnose or review stays in that phase and
   does not authorize implementation. Do not add phases to approved or review-only
   work. If Controlled work lacks required evidence, report the gap instead of adding a
   phase.
2. **Mode (the workflow's lane) by consequence, not size.** Ask who or what breaks if
   the change is wrong. A one-line change to a shared price calculation is Controlled.
   A large generated or mechanical update can be Lightweight.

   | Mode | Use for | Flow |
   |---|---|---|
   | Lightweight | Typo, copy, lint fix, local rename, dev-tool patch bump, simple UI tweak, routine tests or docs | Claude end to end. If the developer asks for Codex: one Codex job, then Claude verifies |
   | Standard | Feature, bug fix, bounded refactor, minor dependency update | [Codex investigation] → Claude plan → [Codex plan audit: unfamiliar code] → [approval: consequential decision only] → Codex implements, tests, records → Claude verifies → [cross-vendor review: §6.2 trigger] |
   | Controlled | Auth or permissions, money, data migration or integrity, public contract, CI, gates, hooks or the agent workflow, hardware control, architecture or high-impact refactor | Standard + failure scenarios and rollback in the plan + required plan audit + explicit plan approval + negative tests (denied, invalid, failure) written or approved by the vendor that didn't implement, or by the developer + required cross-vendor review at high effort + the domain owner named for approval + one correction pass |

   **Classify twice.** Propose the mode with a one-line consequence reason when stating
   it below. If investigation or implementation shows a higher consequence (the
   "local" helper also computes invoice totals), stop and reclassify before continuing.
   Anyone can raise a mode. Only the developer can lower one, with the reason recorded.
   Never lower a mode or waive the review it requires on your own. Small-looking changes
   that aren't small: a flag that changes auth or retention, a major-version bump with
   no code changes, deleting a test or validation "because it failed".

3. **Lead by task shape.** Backend, schema, SQL, server functions, CLI/controller code,
   scripted chores: Codex implements, Claude keeps the plan short. UI screens, visual
   design, UX copy: Claude designs and specifies, Codex implements, Claude reviews the
   render. Unclear requirements or product trade-offs: Claude plans, Codex audits.
4. **Repository gates** apply on top of all of the above.

State phase, mode (with its reason) and lead in one line. Model limits, including a
developer ban, are in `references/models.md`. Otherwise honor explicit developer
choices of agent, model and phase. A `Band settings` section at the end of this skill
holds such choices (mode, Codex model, effort) when the developer set them; Auto means
choose the mode as above. The band hook rewrites each rescue dispatch's leading
flags: its model, unless the prompt names a `--model`; the higher of its effort and the
prompt's. Record those effective values in `Runs:`, not the flags you wrote. A band or
task mode is a floor, not a ceiling: if the consequence calls for a higher mode, say
so before starting and work at the higher one. Work at a lower mode only after the developer records the reason.

## 2. Ownership and usage

| Owner | Stages |
|---|---|
| Claude | Requirements, acceptance criteria, product and visual decisions, plan synthesis, developer conversation, verification |
| Codex | Investigation drafts, plan audit, implementation, tests, failure triage, doc and task-record updates (same job) |
| Vendor that did not write the code | Independent review, recovery diagnosis |

Aim for roughly even use of both allowances, judged by share of each allowance, not
raw tokens. Claude cannot see Codex usage; use developer-reported usage as a
tie-breaker when choosing leads across tasks. Each dispatch also costs Claude tokens
for the plugin's wrapper subagent, so prefer fewer, coherent Codex jobs. Never
duplicate work to reach a ratio.

## 3. Plan (Claude, Codex-assisted)

1. Confirm objective, scope and acceptance criteria. Raise missing material
   requirements; record reasonable non-material assumptions.
2. For Standard/Controlled work in an unfamiliar or wide area, delegate a read-only
   investigation draft to Codex. Skip it when Claude already has the context or the
   change is narrow.
3. Record the [Plan](references/workflow-contract.md#plan) core in the investigation section.
   Preserve developer-authored sections. For Controlled and unfamiliar Standard,
   use these eight sections alongside the core. Map Change to Change scope, Reuse
   to Solution design, and AC → check to the check map. Keep First probe in that
   map and Assumptions under Risks and decisions:
   - **Problem and evidence** — expected vs actual, root cause; facts vs assumptions.
   - **Baseline** — branch, HEAD, relevant working-tree state.
   - **Entry points** — paths and symbols where work starts.
   - **Change scope** — files to create/modify/remove, intent and rationale.
   - **Solution design** — patterns to reuse, constraints, order, coherent slices.
   - **Acceptance → check map** — each criterion with its test, command or manual check.
   - **Risks and decisions** — open decisions and scope boundaries.
   - **Codex model/effort** — only when needed, per `references/models.md`.
   Write Handoff under the task title or in its template field. The launching
   session updates it after the audit and after developer approval.
4. Prefer paths, symbols and intent over pasted code. Do not edit source or tests
   during planning.
5. Plan audit: required for Controlled and for Standard in unfamiliar code, optional
   otherwise. One read-only Codex pass
   returns `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`. Fold valid issues into the
   plan. Unresolved material issues block dispatch until resolved or waived by the
   developer. No more than one revision unless the developer asks.
6. Stop for explicit developer approval only when the mode is Controlled or the plan
   has a consequential decision: one that changes user-visible behavior, data, a
   public contract, security, a dependency or meaningful cost (when unsure, it is
   one). Record reversible choices as assumptions and go on. Without an approval stop,
   the developer's request to implement is the authorization; a request to plan or
   investigate is not. Record next to the plan: the approval or authorization (date
   and the developer's words), plan revision (task-file commit; for Controlled, the commit that records the audit's
   result and every fold or waiver, made even when the audit changed no plan text),
   checkout path, HEAD and relevant pre-existing changes. Silence or permission to
   investigate is not approval. Reuse
   an approval when the intended checkout, authorized scope, target contracts and completion criteria still match, except for Controlled: an approval given before the commit that records the audit's result and every fold or waiver never carries over to it; that commit needs its own explicit approval. Inspect intervening changes and record an updated baseline for immaterial differences such as unrelated edits. Renew approval when a change invalidates the authorized plan.

## 4. Delegate implementation (after approval or authorization)

1. Never dispatch write-capable work without authorization. Delegating Lightweight
   work needs an explicit developer request.
2. Immediately before dispatch, recheck plan revision, checkout, HEAD and working tree
   against the approval or authorization record (§3.6). Check the planned paths
   against the repository's risk-path list and CODEOWNERS; a match in Lightweight or Standard work
   means reclassify (§1) before dispatch. On a material difference, explain it and obtain
   renewed approval.
3. Capture the baseline per `references/evidence.md`.
4. Dispatch per `references/codex-integration.md` using the envelope in
   `references/prompts.md`. Codex implements one coherent slice, runs the fast form of
   [Verify](references/workflow-contract.md#verify) while iterating and the required checks once at the end, updates docs and task
   records, and stops on a checkout mismatch or material plan error. Update Handoff
   with the result, including on `Blocked`, and append one `Runs:` line for the job when it ends, however it ends ([Runs](references/workflow-contract.md#runs)),
   with the effective model and effort and, for implementation, the report's first
   verify result (`unknown` when the report is lost or lacks it). Before dispatch, resolve the commands from
   [Verify](references/workflow-contract.md#verify), fill the prompt's check placeholders with them, and record
   `Verify: none named` yourself when the repository names none. Pass any prior attempts per §7.
5. The planned file list is the expected change surface. Codex may add narrowly
   related mechanical edits and local tests with stated rationale. Ask before
   expanding requirements, public contracts, dependencies, schema, architecture or
   security policy. Honor strict repository allowlists. No unrelated refactoring.
6. One writer per checkout, developer included; no duplicate jobs. An empty or
   ambiguous dispatch result means pending, not failed: check for the job (or ask the
   developer to run `/codex:status`) before any retry. On failure, cancellation or a
   usage limit, inspect partial changes, preserve the handoff and report the blocker.
   Retry only when authorized and safe; never silently switch agents.

## 5. Verify (Claude)

1. Check the Codex report against repository evidence (`references/evidence.md`).
   Report attribution uncertainty instead of claiming unattributable changes.
2. Compare the changes with the acceptance → check map, approved scope and repository
   rules. Accept a reported check only when its command and exit status are present
   and consistent; a report without them counts as missing evidence. Rerun focused
   checks, through [Verify](references/workflow-contract.md#verify), when evidence is missing, stale or risk warrants it. Passing tests do not
   prove visual fidelity. Mechanical verification may run in an `Agent` subagent with
   `model: "sonnet"`. Check the final diff's paths, dispatched or not, against the
   repository's risk-path list and CODEOWNERS; a match in Lightweight or Standard work
   means reclassify (§1) before acceptance.
3. Give the consolidated result or the Packet before asking for acceptance.
   Lightweight, and Standard with no §6.2 trigger → developer acceptance. Controlled,
   and Standard with a fired trigger → §6 first. At closure, write the
   [Packet](references/workflow-contract.md#packet) from the plan record, with
   `Usage:` computed from `Runs:` (Claude stages included), and give one PR-ready
   rendering. Where §6 applies, do this after review and any recheck.
   For blocked work, report the blocker and next action.

## 6. Independent review

1. The reviewer is the vendor that did not write the code:
   - Claude-written code → Codex read-only review
     (`references/codex-integration.md`, "Reviews by Codex").
   - Codex-written code → fresh-context Claude review: an `Agent` subagent without
     edit tools (for example `Plan`; `model: "sonnet"` for Standard, `"opus"` for
     Controlled), with `git status` captured before and after, given
     only the task path, the baseline record and the review template from
     `references/prompts.md`, with no conversation history. Use a new session
     instead if the developer prefers.
   Disclose any same-vendor or same-context review as not independent.
2. Required for Controlled. For Standard, required when a trigger fires on the final
   diff, and on the developer's request. Record the check as `Review triggers:
   <trigger · evidence> | none`. Triggers: the developer flagged it at the plan
   (substantial business logic, uncertain cross-module effects, a costly failure); the
   diff changes an internal contract or a dependency manifest; a test was weakened,
   skipped or deleted; changed behavior has no test exercising it, where the
   repository can measure this; more than about 400 changed lines, excluding generated
   and mechanical changes; the task hit the retry budget (§7). Evidence that can't be
   obtained counts as fired. Auth, money, data, a public contract, CI or the workflow,
   or a path on the repository's risk-path list or CODEOWNERS, is not a trigger but a
   higher consequence: reclassify (§1) before evaluating triggers. With no trigger,
   Claude's verification (§5) is the review. A required review that is unavailable,
   or that ran without the independence of §6.1 and enforced read-only access, stays
   outstanding: no acceptance until it and, after findings, its recheck pass.
3. Review the actual delta (committed, staged, unstaged and untracked) against the
   requirements, not only the plan. Findings only, no praise. The reviewer edits
   nothing; the main session saves findings in the repository's review location when
   authorized, otherwise keeps them in its report. Record review coverage as
   requested, completed or unavailable, the reviewer's vendor, effective model
   (`references/models.md` rule 3) and effort, the reviewed snapshot
   (`references/evidence.md`, Review snapshot), and record when nothing material was found.
   The launching session updates Handoff, appends each review and recheck run to
   `Runs:`, and records the result for the Packet's `Review:` and `Usage:` after the
   review and after the recheck.
4. Corrections need no approval step. The implementer answers each finding `fixed`,
   `disputed: <evidence>` or `deferred: <owner>`; a confirmed blocker is never
   deferred. When Codex implemented, that is one fresh correction job. Pass the
   attempt history per §7. Before the recheck, update Handoff, append the correction run to `Runs:`, and
   write the [Packet](references/workflow-contract.md#packet) for the corrected
   Candidate.
   Check the correction's paths as in §5.2. A match in Lightweight or Standard
   work means reclassify (§1). The original
   reviewer's vendor and model (passed explicitly) then rechecks the corrected hunks, their callers and tests at the
   final SHA, in a fresh context. The developer decides only disputes that stay open
   and consequential after the recheck, accepted trade-offs and a second full round.
5. Limit: one review and one correction pass, then developer judgment. Do not claim
   readiness while blocking findings remain open, or when the current snapshot differs
   from the one the last review or recheck recorded.
6. Controlled closure needs, in the result: who wrote or approved the negative tests
   (the vendor that didn't implement, or the developer), the cross-vendor review at
   high effort, the rollback evidence, and the named domain owner's approval or the
   request still waiting for it. Do not report a Controlled change ready without them.

## 7. Recovery

Apply the [Retry budget](references/workflow-contract.md#retry-budget) in implementation, verification,
correction and on resume. Read prior attempts from the plan record before retrying.
Record attempts in the job report and plan record. Contradictory evidence or a
blocker needing a different approach can also go to read-only diagnosis.

1. Hand read-only diagnosis to the vendor that did not write the failing code; for
   mixed authorship or non-code failures (dependency, fixture, environment), to the
   vendor that did not make the last attempt. Use the recovery prompt in
   `references/prompts.md` with the recorded attempt history. Update Handoff with
   the diagnosis as the next action when the work is `Blocked`.
2. After approval of the diagnosed fix, start a fresh write-capable job; never resume
   the read-only thread. If the plan is stale or wrong, return the discrepancy to §3.
3. When an agent repeats the same mistake, propose a one-line rule for `AGENTS.md`
   (or `CLAUDE.md`) to the developer.

## Guardrails

- One phase per Codex job. Fast [Verify](references/workflow-contract.md#verify) reruns inside an implementation job are
  expected; the required checks run once at the end.
- Use the smallest sufficient workflow; add no artifacts, tests or process solely for
  this skill.
- Preserve existing changes. Do not commit, push, stage, stash, reset, switch branches
  or change plugin settings without authorization.
- After every Codex job, completed, failed or cancelled, and every investigation,
  plan audit and diagnosis, append one `Runs:` line when it ends, however it ends ([Runs](references/workflow-contract.md#runs)). Only this,
  the developer's session, writes `Runs:`; tell Codex jobs to leave it alone.
- Hand off files and paths, not conversations. Write paths with forward slashes. Keep
  secrets out of handoffs and persistent artifacts.
- Report only checks that actually ran; mark the rest unverified.
