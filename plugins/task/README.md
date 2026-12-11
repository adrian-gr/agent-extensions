# task

A workflow for defining, planning and implementing AI-assisted changes in one task file in `tasks/`. After implementation, an optional review-fixes phase addresses findings from a review document and records the outcome of each finding.

| Command | What it does | Writes | Stops after |
| --- | --- | --- | --- |
| `/task:definition` | Selects the project’s task template and turns the request into verifiable criteria. | Definition fields in the selected template | A readiness report |
| `/task:investigation` | Traces criteria to code and tests and identifies decisions and verification gaps. | Investigation or planning fields in the selected template | A plan sized to the task |
| `/task:implementation` | Implements one authorized step (or a one-cycle task), writes its tests, runs the required checks and updates the task record. | Code, tests, and the implementation parts of the task file | One step |
| `/task:review-fixes` | Verifies review findings, fixes valid findings within the task's scope, and reruns the affected checks. | Code, tests, and finding dispositions in the task file | A report covering each finding |

## Usage

```text
/task:definition Customers can't scan again after an unknown barcode
/task:investigation tasks/unknown-barcode.md
/task:implementation tasks/unknown-barcode.md step 1
/task:implementation tasks/unknown-barcode.md one cycle
/task:review-fixes tasks/unknown-barcode.md reviews/unknown-barcode.md
```

`/task:definition` also accepts a fuller brief; the template is at the end of its skill.

## What the repository must have

The skills follow the project's own rules instead of repeating them:

- `AGENTS.md`
- `docs/AI_WORKFLOW.md` ("Define a task", "Plan implementation steps")
- The task templates named by the project workflow
- `docs/TESTING.md`, `CODE_GUIDELINES.md`
- Optional: `docs/PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `docs/FEATURE_IMPLEMENTATION.md`, `docs/BACKEND_CONTRACTS.md`

## Not included

Final scope and diff review and the Definition of Done are a separate phase. `/task:implementation` adds them to Remaining Work after the last step and does them only when the developer authorizes the final review.
