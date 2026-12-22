---
name: codex-collaborator
description: >
  Coordinate Claude and Codex through the official Codex plugin. Use for an
  explicit Codex handoff, cross-vendor review, second opinion, or collaborative
  planning request, or when the developer asks which model, vendor or effort to
  use for a task, step or session in Claude Code or Codex (not for an app's API
  calls). For recorded tasks, delegate the requested task phase.
---

# AI Collaborator (Claude + Codex)

Claude leads product and visual decisions, planning and acceptance. Codex can
investigate, audit a plan, implement, test or diagnose within its assigned scope.
Read repository instructions first. The main Claude session owns dispatch and
receives the result. Use [Codex integration](references/codex-integration.md)
for readiness, direct Bash dispatch and job handling.

## Model recommendation

When the developer asks which model, vendor or effort to use, answer from
[Recommend a model](references/models.md#recommend-a-model) and stop. Read only
the task record or request it needs. Don't start the step, dispatch a job or
change a setting: the developer chooses.

## Recorded task

1. Identify the requested phase, task path, existing authorization and review
   mode or step. Use the repository's phase entrypoint or the corresponding
   `task` skill (definition, investigation, implementation, review or review
   fixes). The phase owns lanes, approval, retry, verification, record fields
   and closure rules. Read the applicable launcher instructions before dispatch.
   If the band floor or observed risk exceeds the recorded lane, return to the
   task workflow for reclassification before writes. When the entrypoint is
   unavailable, report the missing prerequisite and leave the phase pending.
2. Run the phase once in the authorized executor. If the task phase is already
   active in the launcher, continue that invocation and dispatch only its
   requested worker. Otherwise invoke its entrypoint directly when available
   in the authorized executor. For an external Codex job, pass the
   actual phase instructions and their required references by readable path,
   or include the relevant instructions when the executor cannot read those
   paths. Include the task path, phase arguments, checkout, approved scope,
   applicable gates and expected result in the [dispatch prompt](references/prompts.md).
   The worker executes that phase and returns evidence to the launcher. Keep
   any further dispatch with the main session and within the task's authorization.
3. Apply the phase's launcher instructions for accepting evidence, saving an
   authorized review, updating the task record and handling a retry or recheck.

## Standalone request

Use a transient handoff with objective, scope, checkout, approval, checks and
outcome. For planning, clarify consequential decisions and map the requested
behavior to checks. Keep source and tests read-only until implementation is
authorized. For design work, Claude specifies the screen and interaction
using the [UI handoff](references/prompts.md#ui-handoff) for a delegated slice.

Honor repository gates and the selected band mode as a floor. If the work needs
a durable task, approval or review record, use the repository's phase entrypoint
or ask where to record the required evidence. Obtain renewed authorization when
the approved scope, plan or checkout changes materially.

For review or diagnosis, use a fresh, enforceably read-only context. For
independent review, use the vendor that did not write the reviewed code. Pin the
committed subject or capture the explicitly requested [work-in-progress snapshot](references/evidence.md#review-snapshot).
Report the findings, coverage and gaps. Leave any required gate outstanding
when the route cannot establish the required provenance, permissions or model.

## Dispatch and return

- Use [model and effort](references/models.md) to resolve the eligible route.
  A recheck uses the original reviewer's recorded model and the required effort.
- Before a write job, confirm authorization, checkout, HEAD and approved scope.
  Capture a [baseline](references/evidence.md#baseline-before-dispatch-or-review),
  preserve existing edits and keep one writer per checkout.
- Use one phase per job, passing only the approved instructions and artifacts
  needed to execute it. Keep the house prefix if the repository or developer
  specifies one. Use the [dispatch prompts](references/prompts.md) for the envelope
  and applicable stage insert.
- For a review job, accept the result as [Review jobs](references/evidence.md#review-jobs)
  says. For any other job, check the returned report against [repository evidence](references/evidence.md#verification-after-the-job).
  Attribute checks to the actual subject and require observed commands and
  results. Report gaps and conflicts. For UI work, report rendered fidelity,
  observed behavior and code-review evidence separately.
- An empty or ambiguous result is pending. Resolve the job's identity and
  outcome before retrying. On failure, inspect partial changes and preserve
  evidence. Apply the phase's retry budget or the repository's standalone
  rules. Before a write following read-only diagnosis, obtain write
  authorization and start a fresh job.
