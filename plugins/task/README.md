# task

A three-phase workflow for AI-assisted changes. Each phase writes to its own part of one task file in `tasks/`, then stops and reports, so every phase can be reviewed before the next one starts.

| Command | What it does | Writes | Stops after |
| --- | --- | --- | --- |
| `/task:definition` | Turns your initial description into a task file from `tasks/TASK_TEMPLATE.md`. Asks clarifying questions first. | Goal through Open Questions | A readiness report |
| `/task:investigation` | Traces the acceptance criteria through the requirements, code and tests, and proposes a step plan with files, tests and decisions. | AI Investigation only | A plan and the first coherent step |
| `/task:implementation` | Implements one authorized step (or a one-cycle task), writes its tests, runs the required checks and updates the task record. | Code, tests, and the implementation parts of the task file | One step |

## Usage

```text
/task:definition Customers can't scan again after an unknown barcode
/task:investigation tasks/unknown-barcode.md
/task:implementation tasks/unknown-barcode.md step 1
/task:implementation tasks/unknown-barcode.md one cycle
```

`/task:definition` also accepts a fuller brief; the template is at the end of its skill.

## What the repository must have

The skills follow the project's own rules instead of repeating them:

- `AGENTS.md`
- `docs/AI_WORKFLOW.md` ("Define a task", "Plan implementation steps")
- `tasks/TASK_TEMPLATE.md` (and `TASK_TEMPLATE_LIGHT.md`)
- `docs/TESTING.md`, `CODE_GUIDELINES.md`
- Optional: `docs/PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `docs/FEATURE_IMPLEMENTATION.md`, `docs/BACKEND_CONTRACTS.md`

## Not included

Final scope and diff review and the Definition of Done are a separate phase. `/task:implementation` adds them to Remaining Work after the last step and does them only when the developer authorizes the final review.
