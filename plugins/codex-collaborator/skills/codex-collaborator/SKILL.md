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

**Launch every Codex job from the main Claude session via Bash.** Follow
[Codex integration](references/codex-integration.md#invocation) before dispatch.
Use Bash background execution for long jobs.

## 0. Defer to the repository

1. Read applicable agent instructions (`AGENTS.md`, `CLAUDE.md`, scoped files) and the
   workflow docs they route to. Repository rules on task layout, approvals, scope, Git,
   testing and reporting win. This skill fills gaps; it never grants permissions.
2. Keep shared instructions in `AGENTS.md`. Where needed, `CLAUDE.md` imports it and adds only Claude-specific notes.
3. Use the repository's task location and section names; without one, agree on a
   minimal handoff file. Use [Task phases](references/workflow-contract.md#task-phases) for ownership and the standalone handoff. If the task phase entrypoint is available, use it for the requested phase in the authorized executor. Otherwise supply the applicable shared sections and template fields to that executor. Do not launch the same phase twice.
   Load only the applicable shared sections and follow the [Handoff block](references/workflow-contract.md#handoff-block) read order where it applies.
4. If developer memory or repository rules require a standing instruction in every
   Codex prompt (e.g. `Use /ponytail`), put it in the `<house prefix>` slot.
5. Load references when their trigger applies:
   - `references/models.md` — before the first Codex dispatch of a session, after a
     Codex config change, or when choosing a model or effort.
   - `references/codex-integration.md` — before any Codex dispatch or job handling.
   - `references/prompts.md` — read the envelope and one stage insert by heading when composing an eligible dispatch.
   - `references/evidence.md` — before write-capable dispatch, at verification, and
     for any review.

## 1. Choose phase, mode and lead

Decide in this order:

1. **Requested phase.** A request to plan, diagnose or review stays in that phase and
   does not authorize implementation. Do not add phases to approved or review-only
   work. If Controlled work lacks required evidence, report the gap instead of adding a
   phase.
2. **Mode.** Use the recorded task lane and [Lane and approval](references/workflow-contract.md#lane-and-approval). For standalone work classify by the same policy. Honor an explicitly selected band floor. On higher consequence stop, record the evidence and reclassify before continuing.

3. **Lead by task shape.** Backend, schema, SQL, server functions, CLI/controller code,
   scripted chores: Codex implements, Claude keeps the plan short. UI screens, visual
   design, UX copy: Claude designs and specifies, Codex implements, Claude reviews the
   render. Unclear requirements or product trade-offs: Claude plans, Codex audits.
4. **Repository gates** apply on top of all of the above.

State the phase, lane and lead in one line. Apply [Model and effort](references/models.md) before an eligible dispatch. The band lane is a floor, and current band settings apply to the direct companion route as documented there. A changed setting or denied call requires rechecking route eligibility before a retry.

## 2. Ownership and usage

| Owner | Stages |
|---|---|
| Claude | Requirements, acceptance criteria, product and visual decisions, plan synthesis, developer conversation, verification |
| Codex | Investigation drafts, plan audit, implementation, tests, failure triage, doc and task-record updates (same job) |
| Vendor that did not write the code | Independent review, recovery diagnosis |

When either vendor is suitable, shift work toward the allowance with more
room. Use developer-reported usage when direct data is unavailable. Each
dispatch costs Claude tokens for the prompt and result, so prefer fewer
coherent jobs.

## 3. Plan (Claude, Codex-assisted)

1. Confirm objective, scope and acceptance criteria. Raise missing material
   requirements; record reasonable non-material assumptions.
2. For Standard/Controlled work in an unfamiliar or wide area, delegate a read-only
   investigation draft to Codex. Skip it when Claude already has the context or the
   change is narrow.
3. Record the [Plan](references/workflow-contract.md#plan) using the lane’s [Task phases](references/workflow-contract.md#task-phases) record. Preserve developer-owned fields.
4. Keep planning read-only for source and tests.
5. Apply the audit and decision gates in [Lane and approval](references/workflow-contract.md#lane-and-approval).
6. Bind the authorization and approved plan revision to the checkout, HEAD, scope and observed existing changes. Recheck that binding before dispatch. Record the developer's instruction and date. A material change requires renewed authorization or approval under the shared policy.

## 4. Delegate implementation (after approval or authorization)

1. Never dispatch write-capable work without authorization. Delegating Lightweight
   work needs an explicit developer request.
2. Immediately before dispatch, recheck plan revision, checkout, HEAD and working tree
   against the approval or authorization record (§3.6). Check the planned paths
   using [Lane and approval](references/workflow-contract.md#lane-and-approval) and apply [Write preflight and resume](references/workflow-contract.md#write-preflight-and-resume) for task records. On a material difference, explain it and obtain
   renewed approval.
3. Capture the baseline per `references/evidence.md`.
4. Dispatch per `references/codex-integration.md` using the envelope in
   `references/prompts.md`. Codex implements one coherent slice, follows
   [Verify](references/workflow-contract.md#verify), updates docs and task records,
   and stops on a checkout mismatch or material plan error. Record the [state](references/workflow-contract.md#states) and evidence. For Standard and Controlled, update Handoff and use [Runs](references/workflow-contract.md#runs) where tool usage history needs a fallback.
   Before dispatch, resolve the commands from
   [Verify](references/workflow-contract.md#verify), fill the prompt's check placeholders with them, and record
   `Verify: none named` yourself when the repository names none. Pass any prior attempts per §7.
   Read the [UI handoff](references/prompts.md#ui-handoff) subsection of Implementation
   only when delegating UI work beyond a minor tweak.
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
   checks, through [Verify](references/workflow-contract.md#verify), when evidence is missing, stale or risk warrants it. For UI acceptance, report render fidelity, observed behavior and any required code-review evidence separately. Mark fidelity unverified when the render cannot be inspected.
   Claude-only mechanical verification may run in an `Agent` subagent with
   `model: "sonnet"`. It returns its own checks to the main session. Check the final diff's paths, dispatched or not, against the
   repository-designated risk gates in [Lane and approval](references/workflow-contract.md#lane-and-approval) before acceptance.
3. Give Lightweight its result line. For Standard and Controlled, give the
   [Packet](references/workflow-contract.md#packet) before requesting acceptance.
   Run §6 first when review is required. Report the task's current
   [state](references/workflow-contract.md#states) with evidence and the next
   action if it is waiting or blocked.

## 6. Independent review

1. Route review to the vendor that did not author the reviewed code. Use the Codex read-only route for Claude-written code. For Codex-written code, use a fresh Claude context whose permissions enforce read-only access. A tool list that omits an editor is insufficient if other tools can write. Keep required review outstanding if the host cannot establish provenance, enforce access, or satisfy the model/effort requirements in the [Committed review](references/workflow-contract.md#committed-review) contract.
2. Use [Review triggers](references/workflow-contract.md#review-triggers) and honor an explicit review request. With no required review, Claude verifies the authorized work under §5. A required review with corrections needs the independent recheck before closure.
3. For task review, pin the committed subject and use the shared review document. For explicitly requested dirty work, capture and compare its separate [snapshot](references/evidence.md#review-snapshot). Do not apply a dirty review result to a committed Candidate. Independent review receives the necessary artifacts, without the implementation conversation. The launcher saves the authorized document and updates Handoff and Packet for Standard and Controlled using verified coverage and gate evidence. Use Runs only as the usage fallback. Record material findings under [Learning](references/workflow-contract.md#learning).
4. Corrections need write authorization and must satisfy the applicable task gates. Apply [Finding dispositions](references/workflow-contract.md#finding-dispositions) and the shared write, retry and verification rules. Pass the original review and attempt history. For recheck pin Reviewed and Candidate, even when equal for a record-only fix. Use the original reviewer's model explicitly and a fresh context. Check for higher consequence after the correction.
5. Limit to one review, one correction pass and its recheck before developer judgment. Controlled closure keeps the negative-test, rollback and domain-owner evidence required by the shared contract. A missing gate stays outstanding.

## 7. Recovery

Apply the [Retry budget](references/workflow-contract.md#retry-budget) in implementation, verification,
correction and on resume. Record attempts in the job report and plan record. Contradictory evidence or a
blocker needing a different approach can also go to read-only diagnosis.

1. Hand read-only diagnosis to the vendor that did not write the failing code; for
   mixed authorship or non-code failures (dependency, fixture, environment), to the
   vendor that did not make the last attempt. Use the recovery prompt in
   `references/prompts.md` with the recorded attempt history. Update Handoff with
   the diagnosis as the next action when the work is `Blocked`.
2. After approval of the diagnosed fix, start a fresh write-capable job; never resume
   the read-only thread. If the plan is stale or wrong, return the discrepancy to §3.
3. Record repeated corrections under [Learning](references/workflow-contract.md#learning) and propose the first effective prevention in that order.

## Guardrails

- One phase per Codex job. Follow [Verify](references/workflow-contract.md#verify) within the job.
- Use the smallest sufficient workflow; add no artifacts, tests or process solely for
  this skill.
- Preserve existing changes. Do not commit, push, stage, stash, reset, switch branches
  or change plugin settings without authorization.
- Hand off files and paths, not conversations. Write paths with forward slashes. Keep
  secrets out of handoffs and persistent artifacts.
- Report only checks that actually ran; mark the rest unverified.
