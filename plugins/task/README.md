# task

A workflow for defining, planning, implementing and reviewing AI-assisted changes in one task file in `tasks/`. A review returns its findings as a review document, which whoever launched the review saves. The review-fixes phase addresses them and records the outcome of each finding.

| Command | What it does | Writes | Stops after |
| --- | --- | --- | --- |
| `/task:definition` | Selects the project’s task template and turns the request into verifiable criteria. | Definition fields in the selected template | A readiness report |
| `/task:investigation` | Traces criteria to code and tests and identifies decisions and verification gaps. With `and implement`, goes on to implement a Lightweight or Standard task when nothing needs approval. | Investigation or planning fields and Handoff in the selected template | A plan sized to the task, or after implementation when it continues |
| `/task:implementation` | Implements one authorized step, all remaining steps (`all`) or a one-cycle task, writes its tests, runs the required checks and updates the task record. | Code, tests, and the implementation parts of the task file, as two local commits per step on the task branch | One step, or with `all` the last step or the first stop |
| `/task:review` | Reviews one step's changes, or the whole task in `final` mode, against its criteria, scope, decisions, record and the project's rules. | Nothing: it returns one review document to save in `reviews/` | A findings report and a verdict |
| `/task:review-fixes` | Verifies review findings, fixes valid findings within the task's scope, and reruns the affected checks. | Code, tests, and finding dispositions in the task file, as two local commits | A report covering each finding |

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

`/task:definition` also accepts a fuller brief; the template is at the end of its skill.

## Lanes

`/task:definition` records a lane, by consequence: Lightweight, Standard or Controlled. The other phases follow it. Lightweight runs as one cycle with self-review and no separate review. Controlled needs a plan audit by the other vendor and the developer's approval of that plan revision before implementation, a high-effort review by the vendor that didn't write the code, and an independent `recheck` of any fixes before closing. Any phase stops when it finds a higher consequence than the lane. Only the developer lowers a lane.

A Standard plan needs the developer's approval only for a decision that changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. After the last step, the implementer's self-review checks the review triggers (a developer flag, an internal contract or dependency manifest, a weakened test, untested behavior, a large diff, the retry budget) and records them. A trigger requires `/task:review final` by the other vendor. With none, the self-review is the review. A review is one round: the fixes, then a `recheck` by the original reviewer's vendor.

## What the repository must have

The skills follow the project's own rules instead of repeating them:

- `AGENTS.md`
- `AI_WORKFLOW.md` ("Define a task", "Plan implementation steps")
- The task templates named by the project workflow
- `TESTING.md`, `CODE_GUIDELINES.md`
- A verify entry point, full and fast (for example `verify` and `verify --fast`), named in `AGENTS.md`. Without one, the skills use the commands in `TESTING.md` and record the gap. See [Verify](references/workflow-contract.md#verify)
- Optional: `PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `FEATURE_IMPLEMENTATION.md`, `BACKEND_CONTRACTS.md`

Each doc is found at the path `AGENTS.md` gives for it, else at the root, else in `docs/`; when both hold a copy, the skill asks which one counts. When a skill needs the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## Reviews

Step reviews run only when the developer asks. `/task:review` works best in a fresh session or a subagent, so the reviewer hasn't seen the implementation conversation. It writes no files, so it also runs as a read-only subagent or a read-only Codex job. The session that launched it saves the returned document. It appends the review run to `Runs:`. After `final` or `recheck`, it updates Handoff and the Packet's `Review:` and `Usage:` lines.

Evidence is tied to commits. Each step, and each round of review fixes, ends in two local commits on the task branch: a code commit, whose SHA is the step's `Candidate`, and a record commit that changes only the task file. Nothing is pushed. Every check names the commit it ran at. A review compares the recorded `Base` and `Candidate` and treats results recorded at another commit as stale. Commits that change only the task file or `reviews/` don't count as changes.

`/task:review-fixes` accepts any review document, so findings can also come from a project review skill, another tool or a person.

`/task:review tasks/<task>.md final` is the final scope and diff review: it checks every criterion against its evidence and the Definition of Done, and reports gaps as findings.

## Workflow scenarios

Use the [workflow contract](references/workflow-contract.md) with the selected task template.

- **Retry limit.** Resume implementation with two attempts at the same Phase 2 failure and no new information. Change strategy. If the third attempt fails, expect `Blocked`, an attempt history in Step Results and a read-only diagnosis handoff to the other vendor. Run the same case for the review-fixes recommit-and-rerun loop. Neither case runs a fourth attempt. The retry-budget review trigger remains on record.
- **Cold resume.** Give a fresh session the task path. It reads `## Handoff` and its links first, confirms checkout and authorization, and finds the next action and check without chat history.
- **New Candidate after fixes.** Begin with a Packet for the final Candidate. Review fixes produce a new Candidate and update the Packet, linking current evidence and marking stale lines. The read-only recheck reads it. The launcher fills `Review:` and gives one PR-ready rendering at closure.
- **Docs-only plan.** A plan for a prose change passes with `First probe: n/a: <reason>`.
- **Controlled gate.** With an approval for a revision before the audit, implementation stays blocked until the developer explicitly approves the audited revision.
