# Prompt templates

Load when writing a stage prompt; read the envelope and the one template you need.
Adapt paths and section names to the repository. Codex prompts are the text passed to
`codex:codex-rescue`: flags first, then `<house prefix>` (omit if none), then the task,
then the envelope. Codex cannot read this skill, so always paste the envelope. Keep
prompts short and point at the task file; do not paste the conversation.

## Codex envelope (paste into every Codex prompt)

Fill `<phase fields>` from the table below. Write every path with forward slashes.

```text
Checkout: confirm the repository root is <C:/abs/path>, the branch is <branch> and
HEAD is <sha>; if any differs, stop and report without reading further.
Instructions: read the AGENTS.md and scoped instruction files that apply to the files
you touch.
Reads: start from the listed entry points; expand only for a concrete reason
(callers, failing build, scoped rules) and name it in the report. Use rg and ranged
reads; skip temp, cache and build directories. Filter test output to failures and
summary.
End with this report and nothing longer:
Outcome: done | partial | blocked
<phase fields>
Checks: <command> -> exit <code>, <pass/fail counts> | skipped: <reason> | none
Extra reads/edits beyond plan: <path> - <reason> | none
Deviations: <what and why> | none
Open questions / blockers: <items> | none
```

| Phase | `<phase fields>` |
|---|---|
| Investigation | `Findings: <fact> - <path:line>` · `Risks / unknowns: <items>` |
| Plan audit | `Verdict: APPROVED \| ISSUES \| NEEDS_CLARIFICATION` · `Findings: <severity> <path:line> - <evidence> - <fix>` |
| Implementation | `Files changed: <path> - <one-line intent>` |
| Correction | `Files changed: <path> - <intent>` · `Rejected findings: <id> - <reason>` |
| Review | `Findings: <severity> <path:line> - <evidence> - <impact> - <fix> \| none material` · `Coverage: <commits, staged, unstaged, untracked reviewed>` |
| Recovery | `Root cause: <fact or labelled hypothesis> - <evidence>` · `Smallest fix: <change>` · `Regression test: <test>` |

## Codex — investigation draft (read-only)

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Read-only: do not modify any files. Investigate <objective> for tasks/<task>.md.
Entry points: <paths:symbols>. Return affected files and symbols, callers, existing
patterns to reuse, relevant tests, risks and open questions. Facts only.
<envelope: Investigation>
```

## Claude — plan synthesis

Act as the planner for `tasks/<task>.md`. Using the developer definition and any
Codex investigation draft, write the plan in the investigation section per SKILL.md
§3.3. Verify draft claims you rely on; separate facts from assumptions; prefer the
simplest sufficient solution. Do not edit source or tests. Stop for approval.

## Codex — plan audit (read-only)

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Read-only: do not modify any files. Audit the plan in tasks/<task>.md#<section>
against the requirements and current code. Check for missing callers, untested
acceptance criteria, wrong assumptions, under-specified steps and over-engineering.
No praise.
<envelope: Plan audit>
```

## Codex — implementation

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Implement slice <n> of the approved plan in tasks/<task>.md (approved <date>,
revision <rev>, baseline <HEAD>). Mode: <mode> - <reason>. If the work turns out to
affect auth, money, data, a public contract, CI or the agent workflow beyond what
that mode assumes, stop and report before editing further. Validate the plan by targeted inspection, then
implement the simplest correct solution within scope, reusing existing patterns.
Preserve existing changes. Write or update the tests in the acceptance -> check map.
Run focused tests while iterating and <required checks> once at the end. Update
<docs/task sections> per repository rules. Stop and report before any material
deviation from the plan.
<envelope: Implementation>
```

## Claude — independent review of Codex-written code (fresh context)

Prompt for an `Agent` subagent (general-purpose; `model: "sonnet"` for Standard,
`"opus"` for Controlled), or a new session:

Review the task delta for `tasks/<task>.md` against baseline `<HEAD>` recorded in
`<baseline record>`: committed, staged, unstaged and untracked changes, excluding the
pre-existing developer edits listed there. Judge against requirements and repository
evidence, not only the plan; challenge wrong plan assumptions. Focus on correctness,
regressions, edge cases, security, architecture violations and missing tests. Report
findings only: severity, `path:line`, evidence, impact, proposed correction, and the
coverage you reviewed. Do not modify files.

## Codex — independent review of Claude-written code (read-only)

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Read-only: do not modify any files. Review the task delta for tasks/<task>.md:
commits in <baseline-HEAD>..HEAD, staged and unstaged changes, and untracked files
<paths>. Exclude pre-existing developer edits listed in <baseline evidence path>.
Judge against the requirements, not only the plan. No praise.
<envelope: Review>
```

## Codex — correction of confirmed findings

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Evaluate the approved findings in <review path> against the code and tasks/<task>.md.
Fix confirmed findings within the approved correction scope; explain rejected ones.
Rerun <relevant checks>. No unrelated refactoring.
<envelope: Correction>
```

## Recovery — read-only diagnosis (other vendor)

```text
--fresh --wait [--model <approved>] [--effort <approved>] <house prefix>
Read-only: do not modify any files. Diagnose the failure in <handoff path>: objective,
expected vs actual, evidence, previous attempts. Separate facts from hypotheses.
<envelope: Recovery>
```

After approval, implement the fix with the implementation template (`--fresh`), citing
the diagnosis path. Do not resume the read-only thread.

## Lightweight — single agent

Complete `tasks/<task>.md` (or the stated request) following repository rules.
Investigate only what is needed, implement the simplest correct solution, run required
checks, preserve existing changes, and report deviations or blockers.
