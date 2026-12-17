# Prompt templates

Load when writing a stage prompt; read the envelope and the one template you need.
Adapt paths and section names to the repository. In a Codex template the first line is
the `task` command's flags (`codex-integration.md`, Invocation; add `--cwd` and
`--prompt-file`); the rest is the prompt file: `<house prefix>` (omit if none), then the
task, then the envelope. Fill every check placeholder (`<fast verify command | focused
tests>`, `<required checks>`, `<affected checks>`) from
[Verify](workflow-contract.md#verify) before sending, in Lightweight work too, as
SKILL.md §4.4 says; never leave the choice to the agent. Codex cannot read this skill, so always paste the envelope. In
implementation, correction and recovery prompts, fill the retry fields from
[Retry budget](workflow-contract.md#retry-budget) and the plan record. Paste the
rule for write jobs so they can apply it. Keep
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
Leave the task record's `Runs:` list alone; the launcher writes it.
```

| Phase | `<phase fields>` |
|---|---|
| Investigation | `Findings: <fact> - <path:line>` · `Risks / unknowns: <items>` |
| Plan audit | `Verdict: APPROVED \| ISSUES \| NEEDS_CLARIFICATION` · `Findings: <severity> <path:line> - <evidence> - <fix>` |
| Implementation | `Files changed: <path> - <one-line intent>` · `First verify: pass \| fail \| pending CI at <sha> \| no Candidate` (the first required verify at the first Candidate, before any fix) |
| Correction | `Files changed: <path> - <intent>` · `Dispositions: <id> - fixed \| disputed: <evidence> \| deferred: <owner>` |
| Review | `Verdict: <ready \| not ready> \| partial: <what wasn't covered>` · `Findings: <severity> <path:line> - <evidence> - <impact> - <fix> \| none material` · `Coverage: <commits, staged, unstaged, untracked reviewed>` |
| Recovery | `Root cause: <fact or labelled hypothesis> - <evidence>` · `Smallest fix: <change>` · `Regression test: <test>` |

## Codex — investigation draft (read-only)

```text
--fresh [--model <approved>] [--effort <approved>]
<house prefix>
Read-only: do not modify any files. Investigate <objective> for tasks/<task>.md.
Entry points: <paths:symbols>. Return affected files and symbols, callers, existing
patterns to reuse, relevant tests, risks and open questions. Facts only.
Handoff: read ## Handoff first in the task record when present. Follow its Read first
links and confirm scope and approval from the record.
<envelope: Investigation>
```

## Claude — plan synthesis

Act as the planner for `tasks/<task>.md`. Using the developer definition and any
Codex investigation draft, write the plan in the investigation section per SKILL.md
§3.3 and [Plan](workflow-contract.md#plan). Verify draft claims you rely on;
separate facts from assumptions; prefer the
simplest sufficient solution. Do not edit source or tests. Stop for approval only when
the mode is Controlled or the plan has a consequential decision (SKILL.md §3.6).

## Codex — plan audit (read-only)

```text
--fresh [--model <approved>] [--effort <approved>]
<house prefix>
Read-only: do not modify any files. Audit the plan in tasks/<task>.md#<section>
against the requirements and current code. Check for missing callers, untested
acceptance criteria, wrong assumptions, under-specified steps and over-engineering.
Take Base, Candidate and Worktree from the record. Read Handoff and Packet last,
after the spec, diff and evidence, as author claims to verify.
No praise.
<envelope: Plan audit>
```

## Codex — implementation

```text
--fresh --write [--model <approved>] [--effort <approved>]
<house prefix>
Implement slice <n> of the plan in tasks/<task>.md (authorized <date>: <approval or
request>, revision <rev>, baseline <HEAD>). Mode: <mode> - <reason>. If the work turns out to
affect auth, money, data, a public contract, CI or the agent workflow beyond what
that mode assumes, or a path on the repository's risk-path list or CODEOWNERS that an
approved Controlled scope doesn't cover, stop and report before editing further. Validate the plan by targeted inspection, then
implement the simplest correct solution within scope, reusing existing patterns.
Preserve existing changes. Write or update the tests in the acceptance -> check map.
Retry budget: <rule from contract>
Prior attempts: <plan record entries for the same failure | none>
Apply the budget before retrying. Include new attempts and any Blocked handoff in
the task record and report.
Run <fast verify command | focused tests> while iterating and <required checks> once at the end. Update
<docs/task sections> per repository rules. Stop and report before any material
deviation from the plan.
Handoff: read ## Handoff first in the task record when present. Follow its Read first
links and confirm scope and approval from the record.
<envelope: Implementation>
```

## Claude — independent review of Codex-written code (fresh context)

Prompt for an `Agent` subagent without edit tools (for example `Plan`, per SKILL.md
§6.1, with `git status` captured before and after; `model: "sonnet"` for Standard,
`"opus"` for Controlled), or a new session:

Review the task delta for `tasks/<task>.md` against baseline `<HEAD>` recorded in
`<baseline record>`: committed, staged, unstaged and untracked changes, excluding the
pre-existing developer edits listed there. Judge against requirements and repository
evidence, not only the plan; challenge wrong plan assumptions. Focus on correctness,
regressions, edge cases, security, architecture violations and missing tests. Report
findings only: severity, `path:line`, evidence, impact, proposed correction. End with
`Verdict: ready | not ready | partial: <what wasn't covered>` and the coverage you
reviewed. Do not modify files. <review priority>

## Codex — independent review of Claude-written code (read-only)

```text
--fresh [--model <approved>] [--effort <approved>]
<house prefix>
Read-only: do not modify any files. Review the task delta for tasks/<task>.md:
commits in <baseline-HEAD>..HEAD, staged and unstaged changes, and untracked files
<paths>. Exclude pre-existing developer edits listed in <baseline evidence path>.
Judge against the requirements, not only the plan. No praise. <review priority>
Take Base, Candidate and Worktree from the record. Read Handoff and Packet last,
after the spec, diff and evidence, as author claims to verify.
<envelope: Review>
```

`<review priority>` (both review templates and the recheck): Priority: (1) wrong
behavior or a missed acceptance criterion, (2) security, data integrity, compatibility,
(3) tests that don't fail when the behavior breaks, or weakened tests, (4) violations
of the project's guidelines and architecture: misplaced responsibility, needless
abstraction, avoidable complexity, scope creep. Skip formatting. Report only findings
with a credible failure scenario (inputs -> wrong result).

## Recheck of corrections (read-only, the original reviewer's vendor)

Use the original review's model, passed explicitly. For Codex, with the flags below
(`--model` set); for Claude, the same text in a fresh-context `Agent` subagent launched
as in the Claude review template (no edit tools, `model` set, `git status` before and
after).

```text
--fresh --model <original review's model> [--effort <approved>]
<house prefix>
Read-only: do not modify any files. Take Base, Candidate and Worktree from the record.
Recheck the corrections for <review path> in
tasks/<task>.md: <reviewed SHA>..<final SHA>, plus the uncommitted correction files
<paths> when the corrections aren't committed. For each finding, check its disposition:
fixed is resolved, and for a behavior fix its test would fail without it (a
record-only fix: recompute the record); disputed evidence holds;
deferred has an owner and is not a confirmed blocker. Then review the corrected hunks,
their callers and tests for new defects. Read Handoff and the refreshed Packet last,
after the spec, diff and evidence, as author claims to verify. Nothing else. <review priority>
<envelope: Review>
```

## Codex — correction of confirmed findings

```text
--fresh --write [--model <approved>] [--effort <approved>]
<house prefix>
Evaluate every finding in <review path> against the code and tasks/<task>.md. Answer
each as fixed, disputed: <evidence> or deferred: <owner>; a confirmed blocker is never
deferred. Fix within the task's scope.
Run <fast verify command | focused tests> while fixing and rerun <affected checks>. No unrelated refactoring.
Retry budget: <rule from contract>
Prior attempts: <plan record entries for the same failure | none>
Apply the budget before retrying. Include new attempts and any Blocked handoff in
the task record and report.
Handoff: read ## Handoff first in the task record when present. Follow its Read first
links and confirm scope and approval from the record.
<envelope: Correction>
```

## Recovery — read-only diagnosis (other vendor)

```text
--fresh [--model <approved>] [--effort <approved>]
<house prefix>
Read-only: do not modify any files. Diagnose the failure in <handoff path>.
Retry budget status: <failure, count and stop reason>
Objective and constraints: <current state, files and symbols>
Reproducer and evidence: <command or steps, expected vs actual, output link>
Prior attempts: <what each tried and why it failed>
Separate facts from hypotheses.
Handoff: read ## Handoff first in the task record when present. Follow its Read first
links and confirm scope and approval from the record.
<envelope: Recovery>
```

After approval, implement the fix with the implementation template (`--fresh`), citing
the diagnosis path. Do not resume the read-only thread.

## Lightweight — single agent

Complete `tasks/<task>.md` (or the stated request) following repository rules.
Investigate only what is needed, implement the simplest correct solution, run <fast verify command | focused tests>
while iterating and the required checks, preserve existing changes, and report deviations or blockers.
