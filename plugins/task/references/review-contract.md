# Review contract

What makes an audit, review or recheck count, and what happens to its findings.

## Read-only work

Reviewing authorizes reading and read-only checks only. Don't create or edit any file, commit, push or post on a pull request.

- Use `git --no-optional-locks status`, `git diff --no-ext-diff --no-textconv` (diff converters need temp files a read-only sandbox refuses), `git show`, `git log`, `git blame` and searches.
- Run existing analysis and tests, through the [Verify](execution.md#verify) entry point, only when the workspace matches the reviewed commit and their side effects fit the permissions. List any other check under Not checked.
- Looking up public official documentation is allowed. Never put private names, code or data in a query.
- Never run migrations, file-writing code generation, dependency installs, or anything against shared or remote environments.
- Record `git --no-optional-locks status --short -uall` and `git diff HEAD --no-ext-diff --no-textconv | git hash-object --stdin` before you start and compare them at the end. Report any difference and leave the affected evidence outstanding.

## Committed review

**Subject.** A review covers a pair of full commit IDs. Read code, callers, tests and checked-in rules at the Candidate (`git show <candidate>:<path>` or a matching checkout), and name the task-record revision you used.

| Mode | Base | Candidate |
|---|---|---|
| Step | The step's recorded Base | The latest recorded for the step, even when later steps exist |
| Final | The first step's Base | The latest recorded for the task |
| Recheck | `Reviewed:` of the fix entry | `Candidate:` of the fix entry. Equal when only the record changed |
| Work in progress | `HEAD` | The uncommitted work. Only on explicit request, and never satisfies a gate |

- A Base or Candidate the developer or launcher names wins. Count a `Review fixes` entry that changed the code as a newer Candidate.
- With no recorded Base, use the merge base with the pull request's base or the default branch, and say it is inferred.
- A later record-only or unrelated commit doesn't move the Candidate. When later commits change the task's code, spec or check inputs, a pinned Candidate stays pinned and you report the newer revision as outstanding; an unpinned one moves, and earlier evidence is stale.
- Uncommitted changes aren't part of the Candidate. List them under Not checked, and say whether they touch the task's files.

**Independence.** A required audit, review or recheck needs enforced read-only access, a fresh context, and the vendor that didn't write the reviewed work. A recheck also needs the original reviewer's vendor and model. Controlled review and recheck run at high effort. If any of this can't be established, the requirement stays outstanding.

**Gate.** Where a review is required, end it with `Review gate: satisfied | outstanding` and the reason. It is outstanding when evidence, coverage or dispositions are missing, or a confirmed Blocker, consequential dispute or open risk that could be a Blocker is unresolved. Missing evidence of behavior keeps its criterion open. Merge CI is a gate on the PR, so its absence from the task file is not a finding. An older review without this line needs the same evidence.

## Findings

Record only what you can demonstrate: an input or situation, what happens, and what should happen, tied to a criterion, a project rule or plainly wrong behavior. Re-read the lines to confirm the case can occur. No case, no finding: try to settle the doubt first, then report what stays open as the skill's return format says.

Grade by consequence, not by the rule or criterion a finding cites. Severity decides the recheck, never whether an unmet criterion gets fixed.

Then weigh how likely the case is with the project's real inputs and users, judged from its data, docs and task. A wrong result that needs an input nobody there is likely to use is `Minor`; say in Case why it is rare. Being rare never lowers data loss, a security risk, money or a pending decision implemented.

- `Blocker`: data loss, a security risk, wrong results in supported use, or a pending decision implemented.
- `Major`: an unmet criterion with a real but limited consequence, a required test that is missing or can't fail, exceeded scope, or a record that claims evidence it doesn't have.
- `Minor`: a gap that fails safely and visibly, wording that needs correcting, code that should be smaller or not exist, or a wrong result only in a rare case as above.

```markdown
### F-1 · Major · The scanner stays paused after a lookup error
- Location: `auto-store-clients/lib/screens/scan/scan_screen.dart:88` · `_onBarcode`
- Against: AC-2
- Case: When the lookup throws a network error instead of returning `ProductNotFound`, `_onBarcode` returns before `controller.start()`. The camera stays paused, and the customer can't scan again.
- Fix: Resume the scanner in a `finally` block in `_onBarcode`. One place, no new state.
- If skipped: A short network drop leaves the customer stuck on the scan screen until they leave it.
- Scope: In task scope
```

Number findings `F-1`, `F-2`, … and fill in every field. List findings about the code, tests and documentation first, then those about the lane, approvals and record, each group by severity. The order changes no severity or gate. Against is a criterion, a rule link or "behavior". Scope is `In task scope`, `Outside task scope` or `Needs decision`. Propose the smallest fix in the right place, preferably by removing code. Write plain, short sentences: no praise, style preferences or vague worries.

## Finding dispositions

Every finding keeps its ID and ends as one of:

- **Fixed**, with verification.
- **Disputed**, with evidence: a path and symbol, or output of a check you ran, including proof it was already fixed at the reviewed revision.
- **Deferred**, with an owner.

An unresolved finding gets no disposition: record its evidence and next action, and report `Decision needed` or `Blocked` when it stops the task. Older `Already fixed`, `Unclear` and `Blocked` entries stay readable and need the same evidence on recheck.

- A confirmed Blocker can't be deferred. A confirmed critical defect or mandatory security, legal or contractual breach blocks merge.
- At any severity, fix an unmet criterion or get a developer-approved revision on record.
- The recheck tests a dispute's evidence. The developer decides one that stays open after it and touches a criterion, behavior, data or security.
- An accepted trade-off is Deferred with the developer's approval in the Packet. Defer other non-blocking improvements with an owner, or drop them with the reason recorded against the ID.

## External review dispatch

For the session that launches an audit, review or recheck another agent will do. It doesn't review as well: before the result returns, it doesn't read the changed code or run review checks.

1. **Prepare.** Check that the work applies and its lane gate holds. Pin the subject. Record who wrote it and who reviews (vendor, model, effort).
2. **Dispatch** a fresh read-only context with the phase skill, its arguments, authorization, checkout, subject and required evidence. In Claude Code, `codex-collaborator` sends it to Codex; for Codex-written work, use a fresh Claude session or read-only subagent. Then wait.
3. **Accept.** Confirm the subject, reviewer, access and coverage. Read only the code each finding cites and reproduce that finding. Keep every finding and grade as returned; report one you can't reproduce with your evidence, for review fixes to dispose of.
4. **Close.** Save the document as [Who writes what](record.md#who-writes-what) says, in the project's review location, default `reviews/<task-slug>-<step-N|final|recheck>.md`, without overwriting an earlier one. When findings need action, recommend `/task:review-fixes` in a fresh session. An audit is folded into the plan instead.

If the route can't meet the independence rules, leave the requirement outstanding and report the blocker.

## Learning

Log material findings, escaped bugs and repeated corrections in the repository's findings log: the issue, lane, fix and the check that should have caught it, on one line. If there is no log, tell the developer. Review recurring classes weekly. Prevent them with a failing test or type first, then lint or CI, then a canonical example, and only then a line in `AGENTS.md`. Remove rules that no longer serve a purpose.
