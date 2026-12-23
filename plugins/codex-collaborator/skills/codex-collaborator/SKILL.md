---
name: codex-collaborator
description: "Send one job to Codex through the official Codex plugin and accept its result: implement a step, write negative tests, audit a plan, review, recheck, diagnose or give a second opinion. Use when the developer asks for Codex or a task phase needs the other vendor. For which model to use, see model-advice."
---

# Send a job to Codex

Claude leads product and visual decisions, planning and acceptance. Codex does the one job it is given. Codex implements only when the developer or the task's `Implementer:` field says so; turning the band on doesn't assign it work.

The main Claude session dispatches and receives the result. A subagent that needs Codex returns the request to it.

## 1. Settle the job

**A recorded task.** The phase skill (`/task:audit`, `implementation`, `review`, `recheck`, `review-fixes`, or the repository's own) owns lanes, approval, retries, record fields and closure. Read its launcher or executor instructions, then dispatch only the job it asks for, once.

- If the phase isn't already running here, start it. If neither the repository nor an installed plugin has it, report that and leave the phase pending.
- If the band's mode or the observed risk is higher than the recorded lane, return to the task workflow to reclassify before any write.

**A standalone request.** Keep a transient handoff in chat: objective, scope, checkout, approval, checks and outcome.

- Clarify consequential decisions and map the wanted behavior to checks first. Source and tests stay read-only until the developer authorizes implementation, and again after a material change to scope, plan or checkout.
- The band's mode and repository gates apply as a floor. If a gate needs a durable record, use the repository's phase or ask where to keep it.

**A review** goes to the vendor that didn't write the code. For Codex-written code, that is a fresh, read-only Claude context, not Codex.

## 2. Prepare

1. Check [readiness](references/codex-integration.md#readiness), and resolve the [model and effort](references/models.md).
2. Capture the [baseline](references/evidence.md#baseline-before-dispatch-or-review). Preserve existing edits, and keep one writer per checkout.
3. For a review, pin the commits, or capture a [snapshot](references/evidence.md#review-snapshot) for explicitly requested work in progress.
4. Write the prompt: the [envelope and one stage insert](references/prompts.md). Pass the phase skill and its references by readable path, or include the parts Codex can't read. Add the house prefix if one is configured.

## 3. Dispatch

Run the [companion command](references/codex-integration.md#invocation) from the main session: one phase per job, `--fresh` for new work and required reviews, `--write` only for authorized writes. Never resume a read-only thread to write.

## 4. Accept

1. Compare the report with [repository evidence](references/evidence.md#verification-after-the-job), or for a review with [Review jobs](references/evidence.md#review-jobs). Count only checks with an observed command, result and subject. For UI work, report rendered fidelity, behavior and code review separately.
2. An empty or ambiguous result is pending: resolve the job's [identity and outcome](references/codex-integration.md#job-lifecycle) before any retry. On failure, inspect partial changes and keep the evidence.
3. Return to the phase's rules for saving, recording, retries and rechecks. A write after a read-only diagnosis needs write authorization and a fresh job.
4. Report the outcome, gaps and conflicts. If the route couldn't establish the required vendor, permissions or model, the gate stays outstanding.
