# Review contract

Committed review, finding dispositions and learning. Part of the [workflow contract](workflow-contract.md); load only the sections the current phase links or needs.

## Committed review

**Subject.** Resolve Base and Candidate to full commit IDs once.

- **Step:** the recorded pair, even when later steps exist.
- **Final:** the first step's Base through the latest task Candidate. If further changes affect its code, spec or verification inputs, identify the newly reviewed revision and mark earlier evidence stale as applicable.
- **Recheck:** the fix entry's Reviewed and Candidate pair for the original review. A record-only fix keeps the same code revision; recheck dispositions and changed record evidence even with an empty code diff.
- **Work in progress:** only when explicitly requested. It has its own identity and cannot satisfy a committed review gate.

Use an explicitly identified task-record snapshot for record and authorization fields. Read source, callers, tests and applicable checked-in rules at the pinned revision (`git show <candidate>:<path>` or an equivalent matching checkout). Record starting and ending checkout state. Optional checks require a matching workspace, predictable side effects compatible with its permissions and evidence attributable to the reviewed revision.

**Independence.** Required review and recheck must use enforced read-only access, a fresh context and the vendor other than the author of the reviewed code. Recheck also uses the original reviewer's vendor and model. Controlled review and recheck run at high effort. If these conditions cannot be established, the required review remains outstanding.

**Record** the task and mode, pinned subject and task-record snapshot, reviewer vendor/model/effort, fresh context and enforced access, coverage, findings, checks and gaps. Give each finding a stable `F-x` ID, severity, path and line, criterion or rule, concrete failure and smallest fix. Review in this order: behavior and criteria, security and integrity, test strength, then project rules and complexity. Ignore formatting and report only credible failures.

**Gate.** End with `Coverage:` and, where the gate applies, `Review gate: satisfied | outstanding` with reasons. It is outstanding when evidence, required coverage or dispositions are missing. Final and final recheck assess every required criterion and Definition of Done check. Missing evidence of behavior keeps any affected criterion open. Merge CI is a gate on the PR, so its absence from the task record is not a finding. Legacy verdicts still require the same gate evidence.

<a name="codex-dispatch-from-claude-code"></a>

### External review dispatch

The launching session owns external dispatch. Use the authorized host
integration for command, model and permission details. Pass the selected task
phase, its authorization, checkout, review subject and required evidence. A
worker returns its result to the launcher. If the route cannot satisfy the
review requirements above, leave the review outstanding and report the blocker.

The launcher doesn't review as well. This holds for step, final, recheck and
work-in-progress reviews. Before the result returns, it doesn't read the changed
code or run review checks. Afterwards it reads only the code each finding cites
and reproduces that finding. It keeps every finding and grade as returned, and
reports one it can't reproduce with its evidence, for review fixes to dispose of.

## Finding dispositions

Keep each ID. Record **Fixed** with verification, **Disputed** with evidence
(including proof it was already fixed at the reviewed revision), or **Deferred**
with an owner. For an unresolved item, record its evidence or next action and
report `Decision needed` or `Blocked` when it stops the task. Legacy
`Already fixed`, `Unclear` and `Blocked` entries remain readable and require
the same evidence or next action on recheck.

- A confirmed critical defect or mandatory security, legal or contractual breach
  blocks merge. A confirmed Blocker cannot be deferred.
- At any severity, fix an unmet criterion or obtain a developer-approved revision on record.
- Resolve disputes with evidence. The developer decides consequential disputes
  that remain open after recheck.
- Record an accepted trade-off as Deferred with the developer's approval in the
  Packet. Defer other non-blocking improvements with an owner or drop them with
  the reason recorded against the ID.

## Learning

Use the repository's findings log for material findings, escaped bugs and
repeated corrections. One line records the issue, lane, check that should have
caught it and fix. If no log exists, flag the gap to the developer. Review
recurring classes weekly. Prefer a failing test or type, then lint or CI,
then a canonical example. Add a line to `AGENTS.md` only if those cannot
prevent the recurrence. Remove rules that no longer serve a purpose.

