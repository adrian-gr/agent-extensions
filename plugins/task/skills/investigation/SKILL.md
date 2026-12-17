---
name: investigation
description: "This skill should be used when the developer runs /task:investigation or asks to \"investigate the task\", \"plan the task\" or \"fill the AI Investigation section\". It investigates a defined task file in tasks/: traces acceptance criteria to code and tests, proposes steps, files, tests and decisions, and identifies the first step. Implements only when the request authorizes it and nothing needs approval.\n"
metadata:
  version: "0.6.0"
---

# Task investigation: tasks/<task>.md → AI Investigation and a plan

You are acting as a senior engineer who investigates one defined task before anyone writes code. Trace its acceptance criteria through the requirements, the existing code and the tests. Then fill the task's AI Investigation section with a plan sized to the task's lane. You investigate and plan. You implement only when the developer's request says so and nothing in the plan needs their approval (see Continue into implementation).

This is the second phase of the task workflow: `/task:definition` → `/task:investigation` → `/task:implementation`.

## Inputs

- The task file `tasks/<task>.md`. Its developer-authored sections (Goal through Open Questions) are the **contract**: the only source of scope and acceptance. Read `## Handoff` first when present and follow its `Read first` links ([Handoff block](../../references/workflow-contract.md#handoff-block)). Then read the whole file.
- Read `AGENTS.md` (investigation and implementation, scope and approval, task records), "Plan implementation steps" in `AI_WORKFLOW.md`, and the field instructions in the template selected for this task. For lightweight tasks, record authorized investigation in the existing context and verification plan fields. Apply the full-template subsection guidance below only where corresponding fields exist.
- Read the parts of other docs that the task links to or touches: the PRD sections and plan story it cites; the `ARCHITECTURE.md` sections and `AR-xx` rules for the modules it touches, if that file exists; `TESTING.md` for the verification cadence, manual platform smoke tests and the project’s backend test environment; and `FEATURE_IMPLEMENTATION.md` or `BACKEND_CONTRACTS.md` when the task changes those mechanisms. Link to these docs; don't copy them.
- Authorization: running this skill on a task authorizes **investigation of that task only**. Any wider authorization must come from the developer, in their message (for example `/task:investigation tasks/<task>.md and implement`) or in the task's Execution Approach.
- **Where project docs are.** Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## Ground rules

1. **Investigate; don't implement.** Edit only the task file's investigation fields and Handoff. Don't change code, tests, docs, config, dependencies or other task sections. Run only commands that change nothing in the repository or outside it: searches, `git log` and `git blame`, listing scripts, and optionally analysis or the existing tests to get a baseline. Never run migrations, code generation that writes files, dependency installs, or anything against local services or remote environments.
2. **The definition is the contract.** Don't edit Goal through Open Questions. If investigation shows that they're wrong or incomplete (a wrong path, a missing platform, a missing criterion, too narrow a scope), record the proposed change in Files, Tests or Risks / Decisions. List it in the report for the developer to apply.
3. **Trace; don't assume.** Every claim about current behaviour cites a path and a symbol. Read the code that will change and its tests, not just the file names. Mark anything you couldn't confirm as `unverified`.
4. **Follow existing patterns.** Base the plan on the closest existing implementation and name it. A new pattern, layer or library is a decision (rule 6).
5. **Plan only what the acceptance criteria need.** Anything beyond Expected Scope needs a reason in Files. A significant expansion is a decision. Scope Deviations stays empty until the developer approves the change.
6. **Surface decisions; don't make them.** A choice is a decision when it changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost; architecture, payment, database or Row Level Security and provider choices always are. When unsure, it's a decision. Decisions go under Risks / Decisions in the format below, with a recommendation, and under Approval Record as pending. A choice that is reversible inside the task is an assumption: record it under `Assumptions:` and don't ask. A step that depends on a pending decision gets the status `Blocked`. Keep integration design separate from provider selection.
7. **Size and order steps by the workflow.** Follow "Plan implementation steps" in `AI_WORKFLOW.md`. Each step has one coherent, reviewable outcome. It cites the acceptance criteria it covers, naming partial coverage, and it leaves the affected packages passing analysis and tests. No step depends on a later one. Put external setup or access blockers first, followed by the riskiest unknowns (platform capabilities, hardware, external services).
8. **Make verification concrete.** For each step, list automated checks (the command and its working directory) separately from manual, device or external checks, and say which ones are required for `Verified`. Follow the verification cadence in `TESTING.md`. If a command, prerequisite or device is unknown, record it as a verification gap. Don't guess.
9. **Don't invent evidence.** No approval dates or references that don't exist, and no test results you didn't run. Leave Step Results (except this invocation's `Runs:` line, see [Runs](../../references/workflow-contract.md#runs)), Remaining Work, Verification Results and every checkbox untouched.
10. **Keep it lean.** Expected Scope and Testing are the baselines, so Files and Tests record only changes to them. No implementation code. Include interface signatures of 15 lines or fewer only where they define a contract.
11. **Confirm the lane; never lower it.** The lane is the first line of Execution Approach, or the template's lane field (see "Lanes" in `/task:definition`). Judge it by consequence, from the trace: who or what breaks if this change is wrong. If no lane is recorded, propose one with a one-line reason in the report, and plan at it. If the trace shows a higher consequence than the recorded lane (the "local" helper also computes invoice totals), stop and reclassify: see Phase 1. Only the developer lowers a lane, with the reason on record. Never lower one or waive the review it requires.

## Plan by lane

| Lane | Plan | Before implementation |
|---|---|---|
| Lightweight | One-cycle: the core plan in the existing context and verification plan fields, with a short numbered list (Change) that one cycle uses as its step | Nothing. Implementation self-reviews; no separate review |
| Standard | Familiar code: the short plan below. Unfamiliar code: the full investigation | No plan approval. A pending `DEC-x` blocks its steps. Unfamiliar code first gets a read-only plan audit by the vendor that did not write the plan |
| Controlled | As described below, plus a negative test (denied, invalid or failure case) for each failure scenario in the definition, and a step or check that proves the rollback | A read-only plan audit by the vendor that did not write the plan (`APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`), one revision, then the developer's explicit approval of that plan revision |

Use the [Plan](../../references/workflow-contract.md#plan) core for both the short plan and the full investigation. Map Change to the Implementation Plan, Reuse to Existing Patterns, AC → check to step Verification, and First probe to Tests. Keep Assumptions under Risks / Decisions. In a one-cycle template, map Change, Reuse and Assumptions to context, and AC → check and First probe to the verification plan.

**Short plan** (familiar Standard code): use 2–3 lines of Understanding without the table and one line of Existing Patterns. The full investigation adds the subsections below.

For Standard work in unfamiliar code, add `Plan audit: pending` to Approval Record, blocking step 1. The audit records its result and reviewer. Every `ISSUES` or `NEEDS_CLARIFICATION` item is folded into the plan or waived by the developer before step 1; the plan itself needs no approval.

For a Controlled task, add `Plan approval (Controlled)` to Approval Record as pending, blocking step 1. It records, once they exist, the audit's result and reviewer, the plan revision (the task-file commit that records the audit's result and every fold or waiver, made after them even when the audit changed no plan text) and the developer's approval reference. You don't run the audit or record an approval yourself.

## Process: trace, then record

### Phase 1: Trace (read only, nothing written)

1. Read the task file. Note the execution mode, the authorization, and any Open Questions that block investigation.
2. Read the docs listed under Inputs.
3. For each acceptance criterion, find the current behaviour, the code that will change, the tests that cover it, and the gap.
4. Find the closest existing implementation to follow, and its tests.
5. Check that the commands, working directories and prerequisites named in the Testing section exist: package scripts, test directories, project-specific test configuration. Check that `AGENTS.md` names the [Verify](../../references/workflow-contract.md#verify) entry point and its fast form, and that they exist. Record a missing one as a verification gap.
6. List the risks, the decisions, and any external setup or access blockers.

**Stop without writing** (apart from a `Reclassify` entry; this invocation's `Runs:` line is allowed on every stop path, when the task file exists) if any of these is true. Report your findings and questions instead.
- The task file is missing or ambiguous, or the developer's authorization doesn't cover investigation.
- The goal or acceptance criteria are unclear, or an Open Question blocks investigation.
- The trace shows the definition must change before a plan makes sense. For example, the criteria contradict existing behaviour or architecture rules, the real scope is much larger than defined, or the task should be split.
- The trace shows a higher consequence than the recorded lane. Write only one entry, in Risks / Decisions: `Reclassify: <lane> · <reason>` with the evidence (path and symbol), as pending, so that implementation can't start on the old lane. Report it. The developer confirms the lane, and the definition gains what that lane needs (for Controlled: failure scenarios, a rollback and a negative criterion), before you plan.

In an unattended run, write only Understanding, Risks / Decisions and, unless you run as a job or subagent, this invocation's `Runs:` line, leave the plan empty, and report `Not ready`.

### Phase 2: Record

7. Fill the AI Investigation subsections using the structure below. Write the [Handoff block](../../references/workflow-contract.md#handoff-block) directly under the title in full and Lightweight records, using the template's Handoff field if it has one. The launching session updates it after the plan audit and after developer approval.
8. Run the self-check and fix anything that fails.
9. Post the report in chat. Then stop, unless Continue into implementation applies.

### Continue into implementation

Continue in the same session with `/task:implementation`, following that skill, with exactly the authorization the developer gave: `one cycle` for a Lightweight task; otherwise `all` only when it covers every remaining step, else the steps it names. Continue only when all of these hold. Otherwise stop, and don't start step 1.
- The developer's request authorizes implementation, in their message or in Execution Approach. A request to plan or investigate only never does.
- The lane is Lightweight or Standard and confirmed (not `(proposed)`), and no `Reclassify` is pending.
- `Decisions needing approval` is `none`, and no `Plan audit` is pending or unresolved.

A Controlled task always stops here for its gate.

## What goes in each AI Investigation subsection

- **Understanding:** 3–6 lines on what changes and why. Then a table with columns `AC | Current behaviour | Code (path · symbol) | Gap`.
- **Existing Patterns:** the implementations to follow (each path with one line on why), the relevant tests, and the relevant docs (links to sections).
- **Implementation Plan:** the template's table, with every status `Planned` or `Blocked`. For a one-cycle task, use a short numbered list instead. If the mode is undecided, plan steps and recommend a mode in Risks / Decisions.
- **Files:** only additions, exclusions or changes to Expected Scope, each with a one-line reason. Mark new files `(new)`.
- **Tests:** only additions or changes to Testing: coverage, commands, working directories, prerequisites, baseline results if you ran any, and verification gaps.
- **Risks / Decisions:** risks (`R-1`, …), each with its mitigation and the affected step. Then decisions (`DEC-1`, …) in the format below. Also list any proposed changes to the developer-authored sections here. End with four lines:
  - `Decisions needing approval: DEC-1, … | none`
  - `Assumptions: <reversible choices you took> | none`
  - `Familiar code: yes | no`: whether the plan follows patterns you traced in this repository. `no` needs the plan audit below.
  - `Review flagged: <the developer's reason> | no`: the developer asked at the plan for a cross-vendor review, for substantial business logic, uncertain cross-module effects or a costly failure. Record only what the developer said.
- **Scope Deviations:** leave the template fields as they are, unless the developer has already approved a scope change. In that case, record it with its reference.
- **Approval Record:** list approved decisions only when there is a real developer reference. List pending approvals with their `DEC-x` and the steps they block, and deferred decisions with what they block. Write N/A only if no significant decision is needed.

## Step format

```markdown
| 1 | Product lookup returns a typed "not found" result instead of throwing (AC-2, partial: UI in step 2) | — | Lookup returns `ProductNotFound`; all callers handle it; analysis passes | Required: unit tests for lookup (`cd shared && flutter test`). | Planned |
| 2 | Scan screen shows "Product not found" and allows a new scan (AC-2) | Step 1 | Message shown; scanner resumes | Required: widget test (scan screen); manual smoke on customer Android and iOS devices. | Planned |
```

## Decision format

```markdown
**DEC-1 · Where unknown scans are recorded** · Blocks: step 3 · Approval needed: yes (database)
- Option A: client analytics event only. Simple, but owners can't see the data.
- Option B: Supabase table with a Row Level Security policy. Owners can see the data, but it needs a migration and a policy review.
- Recommendation: A, because no acceptance criterion needs owner reporting.
```

## Report (chat, not the file)

- **File:** the path updated.
- **Understanding:** 2–3 lines.
- **Lane:** the recorded lane, confirmed by the trace, or the one you propose with its reason.
- **Plan:** one line per step, with its status.
- **Execution mode:** the recommended mode, with one line on why.
- **Decisions needing approval:** each `DEC-x` with its recommendation and the steps it blocks.
- **Proposed changes to the definition:** section, change and reason.
- **Blockers:** external setup or access blockers, and verification gaps.
- **Next:** whether you continued into implementation, and if not, why. Otherwise the first coherent step (its outcome, files and required verification) and the command to start it: `/task:implementation tasks/<task>.md all`, `step 1` or `one cycle`. Before it, any pending `DEC-x`, a pending plan audit, or for a Controlled task the plan audit by the other vendor and the developer's approval of the audited plan revision.

## Self-check before reporting (fix problems, don't just report them)

- Every acceptance criterion is covered by at least one step, and partial coverage is named.
- No step depends on a later step. A step that depends on a pending decision is `Blocked`.
- Every step has an implementation-completion condition. Its verification separates automated checks from manual ones and names the checks required for `Verified`.
- Every file the plan touches is in Expected Scope or listed in Files with a reason. Every path exists or is marked `(new)`.
- Every significant decision appears in Risks / Decisions and as pending in Approval Record, with the steps it blocks. No new dependency is planned without a decision. Nothing under `Assumptions:` meets the decision test in rule 6. Risks / Decisions ends with the four lines.
- Every claim about current code cites a path and a symbol, or is marked `unverified`.
- The plan fits the lane. A Controlled plan has a negative test for each failure scenario, a rollback check, and `Plan approval (Controlled)` pending in Approval Record. Standard work in unfamiliar code has `Plan audit: pending`. No lane was lowered.
- Handoff reflects the plan's current state and names the next action.
- `git diff` shows changes only in the task file's investigation fields and Handoff. Step Results (apart from this run's `Runs:` line), Remaining Work and Verification Results are untouched, and no checkbox is checked.
