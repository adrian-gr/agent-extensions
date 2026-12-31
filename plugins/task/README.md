# task

Take a change from a rough idea to a reviewed pull request, with one task file as the only shared memory. Each step is a short session that reads the file, does one job and says what to run next.

```text
/plugin install task --marketplace adrian-gr/agent-extensions
/task:setup
```

Run `/task:setup` once per repository. It adds the task template and proposes the few `AGENTS.md` lines the skills depend on.

## The flow

```text
/task:definition Customers can't scan again after an unknown barcode
/task:investigation tasks/unknown-barcode.md
/task:audit tasks/unknown-barcode.md                                       only if the lane needs it
/task:implementation tasks/unknown-barcode.md all
/task:review tasks/unknown-barcode.md final                                only if the lane needs it
/task:review-fixes tasks/unknown-barcode.md reviews/unknown-barcode-final.md
/task:recheck tasks/unknown-barcode.md reviews/unknown-barcode-final.md    only for serious findings
```

Lost? `/task:next tasks/unknown-barcode.md` says where the task stands and which command comes next.

| Skill | Its one job | Writes |
|---|---|---|
| `setup` | Prepare a repository | Template and approved `AGENTS.md` lines |
| `definition` | Turn a request into verifiable criteria | Task file: definition |
| `investigation` | Trace the code and plan the steps. Add `and implement` to continue when nothing needs approval | Task file: plan |
| `audit` | Challenge the plan before code exists | Nothing |
| `implementation` | Build one step, `all` steps or `one cycle` | Code, tests, results, local commits |
| `review` | Find defects in a step, a task or a branch | Nothing |
| `review-fixes` | Verify and fix findings from any reviewer | Code, tests, dispositions, local commits |
| `recheck` | Confirm the fixes | Nothing |
| `next` | Say what comes next | Nothing |

Audits, reviews and rechecks return a document. The session that asked for it saves it.

## How much process

The lane follows the consequence of a mistake, not the size of the change. `definition` proposes it, you confirm it, and only you can lower it.

| Lane | Example | What you run |
|---|---|---|
| **Lightweight** | Typo, local rename | `/task:implementation Fix the typo in the README one cycle` |
| **Standard** | Bounded feature, ordinary bug, refactor | Definition, investigation, implementation. An audit for unfamiliar code, a review when a [trigger](references/lanes.md#review-triggers) fires |
| **Controlled** | Auth, money, migrations, CI, hardware | Everything: audit, your approval of the audited plan, [negative tests](references/lanes.md#negative-tests) by the other vendor, a high-effort final review and a recheck of serious fixes |

Audits and required reviews go to the vendor that didn't do the work, so Standard work with a trigger and all Controlled work need both Claude and Codex. In Claude Code, [`codex-collaborator`](https://github.com/adrian-gr/agent-extensions/tree/main/plugins/codex-collaborator) runs the Codex side. Without a second vendor those requirements stay outstanding, and the task says so.

## Keeping it cheap

Most of the cost is context that every request sends again, so:

- **Start a fresh session for each phase.** The task file carries everything over. Use `all` to run the remaining steps in one session.
- **Stay in the workflow for follow-ups.** Ask `/task:next` instead of continuing an old chat.
- **Plan 2–4 steps, not ten.** Each step costs a commit pair, a record update and often a session.
- **Match the model to the step.** `model-advice`, in the `codex-collaborator` plugin, recommends one. Settled, familiar steps rarely need the largest.
- **Don't add reviews the lane doesn't ask for,** and don't run a second full round. One review and a recheck is the limit without your decision.
- **Turn off connectors and plugins** that coding sessions don't use. They load into every session.

## Without a task file

The task skills already look ahead before coding and question the result in review. For a change that has no task file, the [`engineering`](https://github.com/adrian-gr/agent-extensions/tree/main/plugins/engineering) plugin does this on its own: `proactive` while you build, `code-check` afterwards. Don't add them to a task phase; they repeat its rules and satisfy no task gate.

## For a team

- Put the task file on the task's branch, so whoever picks it up needs only the branch and `/task:next`.
- To review a colleague's branch: `/task:review <branch>`. It finds the task file, or uses the pull request description when there is none.
- To act on a colleague's review: `/task:review-fixes tasks/<task>.md <file>`. Any format works. Add `triage only` to see which findings hold before fixing any.
- To check whether findings were fixed: `/task:recheck tasks/<task>.md <file>`.

## What the repository provides

The skills follow the project's own rules. `/task:setup` checks for these:

- `AGENTS.md`, naming the [verify command](references/execution.md#verify) in full and fast forms, the commit rule, risk paths and where reviews go
- `tasks/TASK_TEMPLATE.md` ([default](skills/setup/assets/TASK_TEMPLATE.md))
- `TESTING.md` and `CODE_GUIDELINES.md`
- Optional: `AI_WORKFLOW.md`, `PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `FEATURE_IMPLEMENTATION.md`, `BACKEND_CONTRACTS.md` ([where they are looked for](references/record.md#project-docs))

## Rules in detail

| File | Answers |
|---|---|
| [lanes.md](references/lanes.md) | Which lane? Who decides? When are audit, approval, review and recheck required? |
| [record.md](references/record.md) | What goes in the task file, who writes it and what do the states mean? |
| [execution.md](references/execution.md) | How is code changed, committed, verified and retried? |
| [review-contract.md](references/review-contract.md) | What makes a review count, and what happens to its findings? |

## Optional brief

One sentence is enough to start `/task:definition`. For a fuller start, paste this. `unknown` is a fine answer: it becomes a question, never a guess.

```markdown
Task file: tasks/<task-slug>.md (or "propose one")
Problem or desired outcome:
Who is affected:
PRD sections / plan story:
Platforms and packages:
What "done" looks like:
Constraints / must not change:
Out of scope:
Known relevant code:
Dependencies (reuse / new):
Testing, smoke devices and known edge cases:
Decisions made / still open:
Execution preference and authorization:
```
