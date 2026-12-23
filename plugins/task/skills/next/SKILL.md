---
name: next
description: "Say where a task in tasks/ stands and which single command comes next. Use for /task:next, \"what's next?\", \"what is left on this task?\", or when resuming a task or handing it to a colleague or fresh session. Read-only."
metadata:
  version: "0.1.0"
---

# Find the next action

Answer in a few lines where the task stands, what is missing and what to run. Change nothing and don't start the phase.

1. Find the task: the path in the message, else the file in `tasks/` that matches the branch. If several match, list them and ask. If none does, take the first row below.
2. Read Handoff, step statuses, Risks / Decisions, Approval Record and Remaining Work, then the lines the table needs. Check `git status --short --branch`, commits since the recorded Candidate, and any saved review of the task.
3. Take the first row that applies.

| Situation | Next |
|---|---|
| No task file | `/task:definition <description>`, or `/task:implementation <one-line spec> one cycle` for a typo-sized change |
| Uncommitted or unrecorded work, or Handoff disagrees with the repository | Name it. Resume or record that work first |
| A pending `DEC-x`, reclassification or unconfirmed lane blocks everything | The developer's decision, with the recorded recommendation |
| No plan | `/task:investigation tasks/<task>.md` |
| [Audit](../../references/lanes.md#plan-audit) required and missing | `/task:audit tasks/<task>.md` |
| Controlled, and the audited plan isn't approved | The developer approves its commit, by SHA |
| A saved review or recheck has unresolved findings | `/task:review-fixes tasks/<task>.md <review>` |
| Fixes need an independent [recheck](../../references/lanes.md#recheck) | `/task:recheck tasks/<task>.md <review>` |
| A step is `Blocked` | What unblocks it, and any independent step that can run |
| Steps remain | `/task:implementation tasks/<task>.md all`, or `step N` for a large or risky one |
| [Final review](../../references/lanes.md#review-triggers) required and missing | `/task:review tasks/<task>.md final`, by the vendor that didn't write the code |
| Manual checks pending | Each check with its owner and device |
| None of these | Close: the Packet is the PR description. Read CI on the PR |

Reply with the [state](../../references/record.md#states), what is done and open in one line each, and the next command with its reason. Say whether to start a fresh session: yes for a new phase, no between steps of `all`. The command and the task file are the whole handoff; don't write a separate one. If the developer asks which model to use, `model-advice` answers when it is installed.
