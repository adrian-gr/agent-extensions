# task

A workflow for defining, planning, implementing and reviewing AI-assisted changes in one task file in `tasks/`. A review returns its findings as a review document, which whoever launched the review saves. The review-fixes phase addresses them and records the outcome of each finding.

| Command | What it does | Writes | Stops after |
| --- | --- | --- | --- |
| `/task:definition` | Selects the project’s task template and turns the request into verifiable criteria. | Definition fields in the selected template | A task-state report |
| `/task:investigation` | Traces criteria to code and tests and identifies decisions and verification gaps. With `and implement`, goes on to implement a Lightweight or Standard task when nothing needs approval. | Investigation or planning fields and Handoff in the selected template | A plan sized to the task, or after implementation when it continues |
| `/task:implementation` | Implements one authorized step, all remaining steps (`all`) or a one-cycle task, writes its tests, runs the required checks and updates the task record. | Code, tests, and the implementation parts of the task file, as one scoped Lightweight commit or separate code and record commits per step | One step, or with `all` the last step or the first stop |
| `/task:review` | Reviews one step's changes, or the whole task in `final` mode, against its criteria, scope, decisions, record and the project's rules. | Nothing: it returns one review document to save in `reviews/` | Findings, coverage and review gate evidence |
| `/task:review-fixes` | Verifies review findings, fixes valid findings within the task's scope, and reruns the affected checks. | Code, tests, and finding dispositions in the task file, using the applicable lane's commit rules | A report covering each finding |

## Usage

```text
/task:definition Customers can't scan again after an unknown barcode
/task:investigation tasks/unknown-barcode.md
/task:investigation tasks/unknown-barcode.md and implement
/task:implementation tasks/unknown-barcode.md all
/task:implementation tasks/unknown-barcode.md step 1
/task:implementation tasks/unknown-barcode.md one cycle
/task:review tasks/unknown-barcode.md step 1
/task:review tasks/unknown-barcode.md final
/task:review tasks/unknown-barcode.md recheck reviews/unknown-barcode-final.md
/task:review-fixes tasks/unknown-barcode.md reviews/unknown-barcode-step-1.md
```

`/task:definition` also accepts a fuller brief; see the optional brief below.

## Lanes

`/task:definition` records a lane, by consequence: Lightweight, Standard or Controlled. The other phases follow it. Lightweight runs as one cycle with a one-line spec and result, relevant quick checks and self-review. It skips the full record, Handoff and Packet by default. A separate review runs on request. Controlled needs a plan audit by the other vendor and the developer's approval of that plan revision before implementation, [negative tests](references/workflow-contract.md#negative-tests) written by the vendor that doesn't implement the step, a high-effort review by the vendor that didn't write the code, and an independent `recheck` of fixes to any `Blocker`, `Major` or disputed finding before closing; the author self-checks `Minor` or record-only fixes. Any phase stops when it finds a higher consequence than the lane. Only the developer lowers a lane.

Standard approval and review triggers, risk-path/CODEOWNERS semantics and Controlled revision rules are defined in [Lane and approval](references/workflow-contract.md#lane-and-approval).

## What the repository must have

The skills follow the project's own rules instead of repeating them:

- `AGENTS.md`
- `AI_WORKFLOW.md` ("Define a task", "Plan implementation steps")
- The task templates named by the project workflow
- `TESTING.md`, `CODE_GUIDELINES.md`
- A verify entry point with full and fast forms, named in `AGENTS.md`. See [Verify cadence and fallbacks](references/execution.md#verify).
- Optional: `PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `FEATURE_IMPLEMENTATION.md`, `BACKEND_CONTRACTS.md`

See [Where project docs are](references/workflow-contract.md#project-docs).

## Reviews

Step reviews run only when the developer asks. `/task:review` works best in a fresh session or a subagent, so the reviewer hasn't seen the implementation conversation. It writes no files, so it also runs as a read-only subagent or a read-only Codex job. The session that launched it [doesn't review as well](references/review-contract.md#external-review-dispatch): it reproduces the returned findings and saves the document. When findings need action, run `/task:review-fixes` in a fresh session; it commits the review with the record of its fixes. Otherwise the launcher updates Handoff and Packet and commits them with the review.

Severity follows the consequence of a finding. It decides whether fixes need an independent recheck, not whether an unmet criterion gets fixed.

Evidence is tied to its subject. Standard and Controlled changes use a Candidate commit and a separate task record commit. Record-only changes keep the Candidate. See [Committed review](references/review-contract.md#committed-review) for revision selection and [Verify](references/execution.md#verify) for check applicability. Hosted CI results stay on the PR, so a task reaches Mergeable without another commit.

`/task:review-fixes` accepts any review document, so findings can also come from a project review skill, another tool or a person.

`/task:review tasks/<task>.md final` is the final scope and diff review: it checks every criterion against its evidence and the Definition of Done, and reports gaps as findings.

## Workflow scenarios

Use the [workflow contract](references/workflow-contract.md) with the selected task template.

- **Retry limit.** Resume implementation with two attempts at the same Phase 2 failure and no new information. Change strategy. If the third attempt fails, expect `Blocked`, an attempt history in Step Results and a read-only diagnosis handoff to the other vendor. Run the same case for the review-fixes recommit-and-rerun loop. Neither case runs a fourth attempt. The retry-budget review trigger remains on record.
- **Lightweight typo.** Give the one-line spec and authorize one cycle. Expect one scoped commit, a quick check and a one-line result. If the changed path is a risk gate, stop and reclassify.
- **Cold resume.** Give a fresh session the task path. It reads `## Handoff` and its links first, confirms checkout and authorization, and finds the next action and check without chat history.
- **New Candidate after fixes.** Begin with a Packet for the final Candidate. Review fixes produce a new Candidate and update the Packet, linking current evidence and marking stale lines. The read-only recheck reads it. The launcher fills `Review:` and gives one PR-ready rendering at closure.
- **Docs-only plan.** A plan for a prose change passes with `First probe: n/a: <reason>`.
- **Negative tests.** In a Controlled step with a failure scenario, expect the other vendor to write the planned cases and derive more from the criteria. With that vendor unavailable, expect the developer's approval and the reason on record. Without the reason, the review reports a `Major` finding.
- **Launcher.** Delegate a final review. Expect no reading of the changed code before the result returns, and only the cited code after it.
- **Controlled gate.** With an approval for a revision before the audit, implementation stays blocked until the developer explicitly approves the audited revision.

## Optional developer brief


The developer can start with a single sentence. For a fuller start, they can paste this brief. Any field may be `unknown`. Unknown fields become questions, never guesses.

```markdown
Task file: tasks/<task-slug>.md (or "propose one")
Problem or desired outcome:
Who is affected:
PRD sections / plan story:
Platforms:
Packages likely affected:
What "done" looks like:
Constraints / must not change:
Out of scope:
Known relevant code:
Dependencies (reuse / new):
Testing and smoke devices:
Known edge cases:
Decisions made / still open:
Execution preference and authorization:
```
