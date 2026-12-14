# task

A workflow for defining, planning, implementing and reviewing AI-assisted changes in one task file in `tasks/`. A review writes its findings to a review document; the review-fixes phase addresses them and records the outcome of each finding.

| Command | What it does | Writes | Stops after |
| --- | --- | --- | --- |
| `/task:definition` | Selects the project’s task template and turns the request into verifiable criteria. | Definition fields in the selected template | A readiness report |
| `/task:investigation` | Traces criteria to code and tests and identifies decisions and verification gaps. | Investigation or planning fields in the selected template | A plan sized to the task |
| `/task:implementation` | Implements one authorized step (or a one-cycle task), writes its tests, runs the required checks and updates the task record. | Code, tests, and the implementation parts of the task file | One step |
| `/task:review` | Reviews one step's changes, or the whole task in `final` mode, against its criteria, scope, decisions, record and the project's rules. | One review document in `reviews/` | A findings report and a verdict |
| `/task:review-fixes` | Verifies review findings, fixes valid findings within the task's scope, and reruns the affected checks. | Code, tests, and finding dispositions in the task file | A report covering each finding |

## Usage

```text
/task:definition Customers can't scan again after an unknown barcode
/task:investigation tasks/unknown-barcode.md
/task:implementation tasks/unknown-barcode.md step 1
/task:implementation tasks/unknown-barcode.md one cycle
/task:review tasks/unknown-barcode.md step 1
/task:review tasks/unknown-barcode.md final
/task:review-fixes tasks/unknown-barcode.md reviews/unknown-barcode-step-1.md
```

`/task:definition` also accepts a fuller brief; the template is at the end of its skill.

## What the repository must have

The skills follow the project's own rules instead of repeating them:

- `AGENTS.md`
- `docs/AI_WORKFLOW.md` ("Define a task", "Plan implementation steps")
- The task templates named by the project workflow
- `docs/TESTING.md`, `CODE_GUIDELINES.md` (at the root or in `docs/`)
- Optional: `docs/PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `docs/FEATURE_IMPLEMENTATION.md`, `docs/BACKEND_CONTRACTS.md`

## Reviews

`/task:review` works best in a fresh session or a subagent, so the reviewer hasn't seen the implementation conversation. `/task:review-fixes` accepts any review document, so findings can also come from a project review skill, another tool or a person.

`/task:review tasks/<task>.md final` is the final scope and diff review: it checks every criterion against its evidence and the Definition of Done, and reports gaps as findings.
