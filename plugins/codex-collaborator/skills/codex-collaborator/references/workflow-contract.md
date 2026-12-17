# Workflow contract

The task plugin ships the canonical copy. Copy it into codex-collaborator after an edit.

## Project docs

Find each doc named here at the path `AGENTS.md` gives for it, else at the repository root, else in `docs/`. If both hold a copy, ask which one counts. When you need the PRD, it is the file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root; only without that line is it found like the other docs (default `PRODUCT_REQUIREMENTS.md`).

## Plan

Record this core in the task before implementation. Use the plugin's template mapping.

- Change: files or symbols and intent.
- Reuse: the existing pattern or helper.
- AC → check: each criterion and the test, command or manual probe that proves it.
- First probe: the first check and its expected result.
- Assumptions: reversible choices, or `none`.

| Task type | First probe |
|---|---|
| Bug fix | Reproducer red on Base and green on Candidate. Record the command and failing line. |
| Refactor | Characterization tests green on Base and Candidate. |
| Access rule | Allow and deny cases for the affected roles and resources. |
| Docs or prose | `n/a: <reason>` |
| Other | Start with the check that proves the riskiest criterion. |

Controlled and unfamiliar Standard work add the plugin's full investigation fields.

## Verify

`AGENTS.md` names the repository's verify entry point in two forms: full (for
example `verify`) and fast (`verify --fast`: format, types, lint, affected tests).
Agents, people and CI run the same entry point. CI's full run is the
authoritative one.

| Stage | Run |
|---|---|
| While implementing or fixing | The fast form |
| Before Candidate | The checks relevant to the change, plus a final diff inspection. The full form only when CI is slow, flaky or unavailable for this change |
| After corrections | The affected checks |
| Before merge | Required CI green on the exact Candidate |

Targeted probes, such as a baseline or a reproducer red on Base, stay targeted.
Without a fast form, use the affected tests `TESTING.md` names. Without any entry
point, use the commands `TESTING.md` names and record `Verify: none named` in
Remaining Work as a gap for the developer. Never invent a command.

## Handoff block

Read this block first for definition resume, investigation, implementation,
correction and recovery. Follow its `Read first` links, then confirm checkout and
authorization from the record. For review, plan audit and recheck:
Take Base, Candidate and Worktree from the record. Read Handoff and Packet last,
after the spec, diff and evidence, as author claims to verify.
If Handoff disagrees with the record, the record wins; report the stale block.
Keep it under the task title or in the template's Handoff field.

```markdown
## Handoff
Lane: <lane>   Base: <sha | none>   Candidate: <sha | none>   Worktree: <path>
Done: <criteria with linked evidence>
Next: <one next action and its verification command>
Open: <pending decisions or blockers | none>
Read first: <instruction sections and canonical example paths>
```

Summarize and link Remaining Work from `Next` and `Open` when it exists. Keep
the details there.

## Packet

Use one screen for the PR description. Link evidence. Candidate is the verified
code commit. Add PR head only in the PR-ready rendering at closure, if it differs.

```markdown
## Packet: <task> — <lane>
Candidate: <sha>
CI: none | pending | stale (<sha>) | <status>

| AC | Check | On Base (where needed) | On Candidate |
|---|---|---|---|
| <criterion> | <test or probe> | <result or n/a> | <result and evidence link> |

Risk paths touched: <CI output | local evidence link | none>
Test integrity: <CI output | local evidence link | none>
Files outside plan: none | <path — reason>
Review triggers: <trigger · evidence> | none
Review: pending | self | <vendor, model/effort, verdict and evidence link>
- <finding> → <the plugin's recorded disposition>
Usage: <vendor model/effort × runs>, … · First pass: verify <yes | no | pending | unavailable>, review <yes | no | n/a> · Human minutes: spec <n> / review <n> / rework <n> | not recorded

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <checks and owners>
```

Where CI exists, use its verify result, risk paths and test integrity output for
the machine lines. Link to it and report stale CI against its actual SHA.
After a new Candidate, link evidence that applies to it and mark the rest stale.

Recompute `Usage:` from [Runs](#runs) whenever you write or refresh the Packet.
First-pass verify is `yes` when the first required verify at the first Candidate
passed, `pending` while CI has no result for that SHA yet, and `unavailable` when
CI never ran for it. First-pass review is `yes` when the first review had a
verdict, full coverage and no Blocker or Major finding (read from its `Runs:`
line), `no` otherwise, `n/a` with no review. Human minutes are only what the developer states;
never estimate them. Elapsed time, review wait, rework within 14 days and escaped
defects come from PR and tracker data, not the Packet.

## Runs

The `Runs:` list at the end of Step Results counts agent runs: investigation,
plan audit, implementation, review fixes, review (step reviews included),
recheck and diagnosis. Failed, cancelled and resumed runs count.

```markdown
Runs:
- <stage> · <vendor> <model>/<effort> · <outcome>[ · first verify <pass | fail | pending CI | unknown> at <sha>]
```

Only the developer's session writes this list: the session the developer talks
to, not a subagent or a Codex job. It appends one line per skill invocation it
runs itself (`all` is one invocation) and one per job or subagent it dispatches,
when that invocation or job ends, however it ends. A skill running as a job or
subagent leaves `Runs:` alone and reports its outcome and first verify result
instead. The list is append-only: never rewrite or drop a line.

Model and effort are the effective settings at dispatch: the flags passed, else
the configured default, else `unknown`. Never guess them.

An implementation run that reaches its first Candidate records that Candidate's
first required verify result, before any fix. First-pass verify reads the first
such line, so a later fix or refresh can't change it. At each Packet refresh, a
`pending CI` line reads CI's result for that SHA. When the launcher can't recover
the first result, it records `first verify unknown`, which counts as `unavailable`,
never `yes`. A review or recheck run's
outcome is its verdict and its count of Blocker and Major findings; a review that
returned no verdict, or covered only part of the delta, is `partial`.

## Retry budget

An attempt is a change made to fix an unexpected failure, then a rerun. The
expected red of the First probe or a new test does not count. Count attempts at
the same failure across retry loops and resumes. Read the
prior attempts before retrying. Record the command or reproducer, expected
and actual results, what changed and why the attempt failed.

After two attempts without new information, change strategy. Count the third failure only after the
strategy change, then stop as `Blocked`. Keep the retry-budget evidence for `Review triggers`.
Hand the reproducer, expected vs actual and prior attempts with their outcomes
to the other vendor for read-only diagnosis. Any fresh write job after diagnosis
needs the existing authorization. Keep the attempt history.
