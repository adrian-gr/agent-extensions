# X7: one shared reference for plan, handoff block, packet and retry budget

Lane: Controlled · changes the agent workflow (task and codex-collaborator skills) (proposed)
Baseline: branch `workflow-improvement`, HEAD `844cf8c`, clean tree apart from this file.
Revision: 2 (folds the Codex plan audit of revision 1: verdict `ISSUES`, 8 findings, all folded; see Review record).
Source: `skills-review-v2.md` §1 (X5, retry budget) and §9 item 7; v2 §3.1, §3.3, §4.3, §5, §6.2.

## Where each piece is defined today

| Piece (v2) | task | codex-collaborator | milestone-planning, architecture |
|---|---|---|---|
| Plan (§3.1) | investigation "Plan by lane" + "Short plan" mapped onto the template's fields; `Assumptions` line (`:93`); full investigation for Controlled/unfamiliar | SKILL §3.3: an 8-section plan for every lane, no First probe; `prompts.md` "plan synthesis" points at §3.3 | none |
| Handoff block (§6.2) | none. Pieces: Step Results `Base · Candidate`, Remaining Work | none. Pieces: the envelope's Checkout line and `evidence.md:6` checkout evidence (dispatch checks, they stay); §7.1 "compact handoff"; `prompts.md:148` recovery prompt | none |
| Packet (§5) | none. Closest: implementation chat Report, review `final` verdict | none. Closest: §5.3 "one consolidated result" | none |
| Retry budget (§3.3, §4.3) | implementation `:120`, inline in the trigger list only. Retry loops with no budget: Phase 2 failures, after a Candidate commit (`:65`), verification-only resume (`:76`), review-fixes recommit-and-rerun (`:75`) | §6.2 cites §7; §7 says "two materially different failed attempts", no stop at the third (differs from v2). Implementation and correction prompts carry neither the rule nor the attempt history. `evals.md:24-25` recovery cases. (`codex-integration.md` "do not retry" is dispatch lifecycle, pending jobs: not the retry budget, stays) | none |

milestone-planning and architecture define none of the four and stay out of scope.

## Constraint

A cached marketplace install copies each plugin into its own folder (`~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/`) without sibling plugins' files. A relative-path marketplace or `--plugin-dir` loads in place, and Claude documents a same-marketplace symlink exception, but nothing guarantees a sibling file when a plugin is installed on its own, or under Codex. So each plugin ships its own copy; the task copy is canonical.

## Goal

One file defines the four pieces. Each skill that uses them points to a section of its plugin's copy and keeps only its own mapping (which template field, which report). Changing a rule means editing the canonical file and copying it.

## Acceptance criteria

- **AC-1 · contract file.** `workflow-contract.md` (≤ ~90 lines), four sections with stable headings: `Plan`, `Handoff block`, `Packet`, `Retry budget`. Adapted to this toolset (task record, Base/Candidate, `Review triggers`, dispositions `fixed / disputed / deferred`). No lane rules, review triggers or approval gates: those stay where X1/X2 put them.
  - **Plan:** one core for every lane: Change, Reuse, AC → check, First probe, Assumptions. First probe by task type (v2 §3.3): bug → a test red on base; refactor → characterization tests green on base and candidate; access rule → allow and deny cases; docs/prose → `n/a: <reason>`. Controlled and unfamiliar Standard add the existing extensions (each plugin maps them). The audit, approved-revision and rollback gates are unchanged.
  - **Retry budget:** counts attempts at the same failure across every retry loop and across resumes, recorded where the plugin records failures (task: Step Results; collaborator: the job report and the plan record). Two attempts without new information → change strategy. Third failure → `Blocked`, with the X2 review trigger kept, and a read-only diagnosis handoff to the other vendor: reproducer, expected vs actual, prior attempts and why they failed. A fresh write job after diagnosis still needs existing authorization.
  - **Handoff block:** v2 §6.2 fields; `Next` and `Open` summarise and link Remaining Work (the detailed source).
  - **Packet:** v2 §5, with `Candidate` = the verified code commit and `PR head` named separately when record-only commits follow it; `CI: none | pending | stale (<sha>) | <status>` so missing or stale CI shows.
- **AC-2 · one source, two shipped copies (DEC-1).** Canonical `plugins/task/references/workflow-contract.md`; copy `plugins/codex-collaborator/skills/codex-collaborator/references/workflow-contract.md`. Each skill cites its own copy by a path from its skill folder (task: `../../references/workflow-contract.md`; collaborator: `references/workflow-contract.md`). Drift check: `git diff --no-index --exit-code` on the two files, which fails on a missing file or any byte difference; documented in the root README's maintainer notes and run at each commit with the existing checks. The band mod suite stays for band behavior only.
- **AC-3 · retry budget applied everywhere.** task implementation: Phase 2 failures, failures after a Candidate commit, verification-only resume. task review-fixes: the recommit-and-rerun loop. Each reads prior attempts from Step Results before retrying. The implementation trigger list cites the contract instead of restating it. codex-collaborator §7 and the implementation, correction and recovery prompts in `prompts.md` carry the rule and the attempt history.
- **AC-4 · plan.** task investigation's short plan and the full investigation both cite the contract's core and keep their template mapping (`Assumptions` stays at `:93`). codex-collaborator §3.3 (DEC-2): the core for familiar Standard; the core plus the current 8 sections, `First probe` added, for Controlled and unfamiliar Standard. `prompts.md` plan synthesis cites both.
- **AC-5 · handoff block (DEC-3).** Placement: `## Handoff` directly under the task's title in full and Lightweight records (in the template's field if it has one). Owners: investigation writes it; the launching session updates it after a plan audit and after a developer approval; implementation and review-fixes update it in their record commit, including on `Blocked`; after a `final` review or recheck the launching session updates it (the reviewer never writes). Readers: every task skill and every Codex prompt in `prompts.md` reads it first (it names Read first). Allowlists and self-checks in investigation, implementation and review-fixes admit the block.
- **AC-6 · packet (DEC-4).** task: implementation writes it at the final Candidate (last step or one-cycle) in Step Results; review-fixes refreshes it at the new Candidate (evidence lines re-pointed or marked stale); the launching session fills `Review:` after `final` and recheck. At closure the chat report gives one PR-ready rendering. codex-collaborator: the Packet is the closure result, written after §6 when a review is required (not at §5.3), and refreshed after a correction. No CI integration: the contract says CI owns the machine lines when a repo has it.
- **AC-7 · negative and X5 remainder.** No change to lanes, review triggers, approval gates, review independence or the band hook. X5's state names (§1.2) and approval-record mapping between the two plugins are **deferred** (not this change), listed in `skills-review-v2.md` §9 as remaining.

## Acceptance → check map

| AC | Check |
|---|---|
| 1 | Read-through against v2 §3.1/§3.3/§5/§6.2; contract ≤ ~90 lines |
| 2 | `git diff --no-index --exit-code` passes; fails after a one-byte edit to one copy (then reverted). Each plugin loaded alone with `claude --plugin-dir <plugin>` from outside the checkout: the skill's cited path resolves (manual, recorded) |
| 3, 4, 5, 6 | `evals.md` new cases: (a) third failed attempt → `Blocked` + diagnosis handoff, not a fourth try, both on Phase 2 and on a review-fixes rerun; (b) cold resume in a fresh session from `## Handoff` alone; (c) review-fixes on a new Candidate refreshes the packet and the recheck reads it; (d) a docs-only plan with `First probe: n/a: <reason>` passes. Task scenarios in the task README updated the same way |
| 7 | eval: a Controlled plan stays blocked until the audited revision is approved (existing case kept green); `git diff 844cf8c -- plugins/codex-collaborator/hooks` empty |
| — | `plugin validate .`, `plugin test plugins/codex-collaborator`, `git diff --check`. Grep for the old wording ("two materially different failed attempts", the inline retry sentence) returns nothing; template field mappings are not grepped |
| Rollback | Each step is its own commit; reverting the X7 commits restores 844cf8c's skill text (checked with `git diff 844cf8c --stat` after a trial `git revert --no-commit` on a scratch branch, then discarded) |

## Plan

| # | Change | Files | AC |
|---|---|---|---|
| 1 | Write the contract | `plugins/task/references/workflow-contract.md` | 1 |
| 2 | Copy; drift check in maintainer notes | collaborator `references/workflow-contract.md`, root `README.md` | 2 |
| 3 | task skills cite it; retry budget at every loop; Handoff placement, owners, readers, allowlists; packet write and refresh | `plugins/task/skills/{investigation,implementation,review,review-fixes}/SKILL.md`, `plugins/task/README.md` | 3–6 |
| 4 | codex-collaborator cites it: §3.3, §5.3 → closure packet after §6, §6.2, §7; prompts (plan synthesis, implementation, correction, recovery, Handoff read first); evals | `SKILL.md`, `references/prompts.md`, `references/evals.md`, README | 3–7 |
| 5 | Mark X5 remainder deferred | `workflow-improvements/skills-review-v2.md` §9 | 7 |
| 6 | Versions: task 0.8.0 (`.claude-plugin`, `.codex-plugin`), codex-collaborator 0.6.0, both marketplaces (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json` if it lists versions) | manifests | — |

## Decisions needing approval

- **DEC-1 · how to share.** A: canonical in `task`, byte-identical copy in codex-collaborator, `git diff --no-index` drift check. B: canonical only in `task`; collaborator points to the task plugin when installed, with a short fallback (two texts again; breaks when installed alone). C: a default section of the project's `AI_WORKFLOW.md` (project-owned, but couples X7 to the §2 template work). Recommendation: A.
- **DEC-2 · collaborator plan shape.** A: contract core for familiar Standard; core + 8 sections for Controlled/unfamiliar (matches task). B: 8 sections everywhere, plus First probe. Recommendation: A.
- **DEC-3 · handoff block.** A: `## Handoff` under the title, owned as in AC-5. B: no new section; derive it on demand from Step Results and Remaining Work. Recommendation: A.
- **DEC-4 · packet owner.** A: implementer writes it, review-fixes refreshes it, the launching session fills `Review:` (AC-6). B: the final review produces it, through the launching session. Recommendation: A.

## Risks

- The drift check runs only when someone runs it; it is listed with the other per-commit checks.
- Pointers add one file read per phase; sections are short and cited by heading.
- Handoff upkeep adds a few lines per record commit; a stale block misleads a fresh session, which is why each writer and launcher owns an update.

## Review record

- **Plan audit, revision 1** · Codex, config model (gpt-6.2-sol), effort medium, read-only · `ISSUES`, 8 findings, all folded into revision 2:
  1. High · retry budget only on Phase 2 → AC-3 covers every loop, persists attempts, prompts carry it.
  2. High · packet stale after review-fixes; `task:review` and launcher missing; collaborator packet before review → AC-6.
  3. High · handoff readers, placement, post-review owner, allowlists → AC-5.
  4. Medium · constraint overstated → Constraint reworded; per-plugin cited paths; isolated-load check.
  5. Medium · `plugin test` can't reach sibling files; validate doesn't compare → `git diff --no-index` drift check.
  6. Medium · plan core for all lanes, First probe by task type, X5 remainder → AC-1 Plan, AC-4, AC-7.
  7. Medium · checks too thin → Acceptance → check map, rollback check.
  8. Low · inventory gaps → table updated; dispatch lifecycle separated from the retry budget.
- **Developer approval** · 2026-12-16 · revision 2 at `3e5e000` (the commit recording the audit and its folds), DEC-1–DEC-4 = A · "Approve and commit" · checkout `C:/Users/adria/projects/agent-extensions`, branch `workflow-improvement`, clean tree.
- **Cross-vendor review** · 2026-12-16 · Claude, model opus, effort high, fresh context, read-only (Plan agent) · delta: uncommitted changes on `c283f5e` (Codex-written) · 0 Blocker, 3 Major, 7 Minor:
  - M1 · reviewers and auditors told to read the author's Handoff/Packet first, against v2 §4.1 (`prompts.md:19`, `review/SKILL.md:23`, recheck prompt, contract `:27`). AC-5's "every Codex prompt reads it first" was a wrong plan assumption.
  - M2 · task skills link `../../references/`, which the README's Hermes and other-agents installs (skill folder only) don't ship.
  - M3 · "attempt" undefined; expected red of the First probe or a new test, and informative tries, can count toward the third-failure `Blocked`.
  - m1 · PR head can't be stored in the record commit that holds the Packet.
  - m2 · Packet dispositions miss review-fixes' `Already fixed`, `Blocked`, `Unclear`.
  - m3 · machine lines have no form without CI.
  - m4 · no owner for the third-failure diagnosis handoff in task; review-fixes `Blocked` overloaded (implies a `DEC-x`).
  - m5 · collaborator §5.3 closure Packet vs §6.4 "prepare the Packet" before recheck; eval 37 precondition; §5.3 lost the result shown before acceptance.
  - m6 · Lightweight mapping dropped the numbered list that `one cycle` uses as its step.
  - m7 · Handoff copies Lane/Base with no "record wins"; AC-2 manual checks unrecorded; README calls validate/test "the drift check".
  Coverage: `git diff c283f5e`, both contract copies, all 5 task skills, collaborator SKILL/prompts/evals, READMEs, manifests. Not run: `plugin validate`/`test` (read-only).
- **Correction** · Codex (config model), effort low, one fresh job · M1, M2, M3, m1–m7 all `fixed`, none disputed. M2: README Hermes/other-agent installs copy `plugins/task/references/` beside the skills folder (`~/.hermes/references/`); no retry fallback.
- **Recheck** · Claude, model opus, effort high, fresh context, read-only · M1–M3, m1–m6 resolved, no new findings; m7 partial (manual checks and dispositions not on record) → recorded here and below. Verdict `Not ready: m7`, whose only open item is this record; the record was added after the recheck and not rechecked again.
- **Checks** · 2026-12-16 · on the working tree at base `c283f5e`, run by Claude:
  - Isolated install: `plugins/task` and `plugins/codex-collaborator` each copied alone to a scratch folder outside the checkout; every `workflow-contract.md` link in their skills, prompts and READMEs resolves. Hermes layout (`skills/<skill>/` + `references/`): `../../references/workflow-contract.md` resolves. (Codex also ran `claude --bare --plugin-dir` per plugin: skills listed, paths resolved.)
  - Drift: `git diff --no-index --exit-code` on the two copies → exit 0; on a copy with one byte appended → exit 1.
  - `claude plugin validate .` → exit 0. `claude plugin test plugins/codex-collaborator` → exit 0, 9 pass. `git diff --check` → clean. Hook folder vs `c283f5e` → no change.
  - Not run: evals 34–38 (written, not executed); rollback trial (needs the X7 commits; revert of those commits restores `c283f5e`).
