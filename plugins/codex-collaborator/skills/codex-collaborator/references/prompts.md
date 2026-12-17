# Prompt templates

Load when writing a stage prompt; read the envelope and the one template you need.
Adapt paths and section names to the repository. In a Codex template the first line is
the `task` command's flags (`codex-integration.md`, Invocation; add `--cwd` and
`--prompt-file`); the rest is the prompt file: `<house prefix>` (omit if none), then the
task, then the envelope. Supply the applicable shared sections when the executor cannot read the packaged contract. Fill every check placeholder (`<fast verify command | focused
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
End with this report. For review attach the compatible review document described in the review insert:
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
| Implementation | `Files changed: <path> - <one-line intent>` · `First verify: pass \| fail \| pending CI \| unknown at <actual sha> · <check/evidence> \| no Candidate` (the first required verify at the first Candidate, before any fix) |
| Correction | `Files changed: <path> - <intent>` · `Reviewed: <sha> · Candidate: <sha>` · `Dispositions: <each finding ID, canonical disposition and evidence or next action>` |
| Review | `Reviewed subject: <commits or snapshot>` · `Reviewer: <vendor, model/effort, context, access>` · `Coverage: <complete or partial + gaps>` · `Verdict: <mode-specific verdict>` · Attach the compatible review document with findings and evidence. |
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
that mode assumes, or a designated risk path that the approved scope doesn't cover, stop and report before editing further. Validate the plan by targeted inspection, then
implement within scope using the task phase's field and write rules. Capture and preserve the first required verify observation before a fix or retry.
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

## Review insert — either vendor

Supply the relevant [Committed review](workflow-contract.md#committed-review) rules and output schema. If available, use the repository's task review entrypoint in the selected read-only executor. Substitute the task path, requested mode, review inputs and resolved Base and Candidate. State the task-record snapshot. Read code at the pinned revision and Handoff and Packet last. Report the task and mode, subject, date, provenance, coverage, verdict and structured findings with stable IDs, evidence and checks. A task review returns the compatible document even when the task plugin is unavailable.

For a separate work-in-progress request, substitute the worktree, baseline, captured dirty snapshot and attributed paths. Report staged, unstaged and untracked coverage explicitly. Use the snapshot identity in place of Candidate. Missing scope or enforced access keeps any required review outstanding.

For Codex use `--fresh` without `--write` and append the Review envelope. For Claude pass the insert to the verified read-only fresh context. Pass no implementation conversation.

## Recheck of corrections

Use the same review insert with the original review document, exact Reviewed and Candidate from the fixes entry, and the original reviewer's vendor/model passed explicitly. Provide the [Finding dispositions](workflow-contract.md#finding-dispositions) rules. Check each outcome and the changed hunks, callers and tests. When the commits match, verify the record correction and dispositions. Do not broaden to a new full review without authorization.

## Codex — correction of confirmed findings

```text
--fresh --write [--model <approved>] [--effort <approved>]
<house prefix>
Evaluate every finding in <review path> against the code and task record. Use all six canonical dispositions supplied by the launcher. Keep the Reviewed and Candidate pair, preserve ownership and use the shared finding and write rules. A valid out-of-scope Blocker stays Blocked with an owner.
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
