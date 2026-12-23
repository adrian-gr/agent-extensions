---
name: setup
description: "Prepare a repository for the task workflow: task template, reviews folder, and the verify command and commit rule in AGENTS.md. Use for /task:setup, once per repository."
disable-model-invocation: true
metadata:
  version: "0.1.0"
---

# Set up a repository

Close the gaps that would make the task skills stop, ask or guess. Keep the project's own rules and wording, and add only what is missing.

1. Read `AGENTS.md`, any `AI_WORKFLOW.md`, `TESTING.md`, `CODE_GUIDELINES.md`, the templates in `tasks/` and the CI configuration.
2. Report each item below as present, missing or conflicting, with the exact change you propose:

| Item | Needed because | Proposal |
|---|---|---|
| `tasks/TASK_TEMPLATE.md` | The phases write to its fields | Copy [the template](assets/TASK_TEMPLATE.md), or add what the project's own lacks, copied whole from it: the Handoff block, Execution Approach, `Familiar code:`, `Review flagged:`, Approval Record, Step Results, Verification Results, Remaining Work |
| Verify command | Agents, people and CI must run the same checks | Name the full and fast forms in `AGENTS.md`. If no script exists, propose one that wraps the commands in `TESTING.md` and CI. Never invent a check |
| Commit rule | A rule that reserves commits makes every step stop and ask | "Running a `/task:` implementation or review-fixes phase is the developer's request for its local, scoped commits. Pushing and merging stay with the developer." |
| Risk paths | They decide which work is Controlled | List them in `AGENTS.md`, taken from the developer: auth, payments, migrations, CI, hardware and similar |
| `reviews/` | Saved reviews need one home | Name the folder in `AGENTS.md` |
| `TESTING.md`, `CODE_GUIDELINES.md` | Tests and conventions come from them | If missing, name the gap. Don't write them here |

3. Ask the developer which changes to apply. The commit rule and risk paths change what agents may do, so each needs an explicit yes.
4. Apply the approved ones, show the diff and leave it uncommitted unless asked. Don't touch existing task files.
5. Report what is still missing and the first command: `/task:definition <description>`.
