# Workflow contract

The task plugin ships the canonical copy. Copy it into codex-collaborator after an edit.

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

### For the human
- Decisions the spec didn't cover: <list>
- Hunks to read first: <path:lines — why>
- Manual checks left: <checks and owners>
```

Where CI exists, use its verify result, risk paths and test integrity output for
the machine lines. Link to it and report stale CI against its actual SHA.
After a new Candidate, link evidence that applies to it and mark the rest stale.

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
