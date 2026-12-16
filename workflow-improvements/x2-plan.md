# X2: review on §4.0 triggers, approval only for consequential decisions

Lane: Controlled · changes the agent workflow (task and codex-collaborator skills) (proposed)
Baseline: branch `workflow-improvement`, HEAD `dd19087`, clean tree apart from this file.
Revision: 2 (folds the Codex plan audit of revision 1: verdict `ISSUES`, 10 findings, all folded).
Source: `skills-review-v2.md` §1 X2 and its rows for task and codex-collaborator; v2 §1, §3.1, §3.2, §3.3, §4.0, §4.2. Also Codex finding 7 from the lanes review.

## Goal

Routine Standard work runs plan → build → self-review in one session and stops for the developer only when its plan holds a consequential decision (§3.2). It gets a cross-vendor review only when a §4.0 trigger fires, and always when Controlled. A review is one round: fix or dispute each finding, then the original reviewer rechecks the corrected hunks. The developer decides only unresolved consequential disputes, accepted trade-offs and a second full round. Lanes, reclassification and the Controlled gate from `dd19087` stay as they are.

## Acceptance criteria

- **AC-1 · investigation plan.** Familiar Standard work gets the v2 §3.1 short plan (change, reuse, AC → check, first probe, assumptions), mapped onto the template's plan fields. The full investigation stays for Controlled and for Standard in unfamiliar code. Risks / Decisions ends with `Decisions needing approval: <DEC-x list> | none`, judged by §3.2 (user-visible behavior, data, a public contract, security, a dependency or meaningful cost; when unsure, it's a decision), and `Assumptions:` for reversible choices. `Review flagged: <reason> | no` records the developer's §4.0 flag.
- **AC-2 · audit for unfamiliar Standard code.** As for Controlled: a read-only audit by the vendor that did not write the plan, recorded in Approval Record as `Plan audit: <result> · <reviewer>`. `ISSUES` or `NEEDS_CLARIFICATION` items are folded or waived by the developer before implementation; unresolved ones block step 1. No developer approval of the plan itself unless a decision needs it.
- **AC-3 · who starts implementation (DEC-2).** When the developer's request authorizes implementation (for example `/task:investigation <task> and implement`), a Standard task with lane confirmed, `Decisions needing approval: none`, no pending `Reclassify` and any required audit resolved continues into `/task:implementation … all` in the same session. Otherwise investigation stops, as now. A plan-only request stays read-only. Controlled always stops for the gate.
- **AC-4 · `all` (DEC-1).** Standard only; Lightweight stays `one cycle`; Controlled may use it only after the gate passes. It starts at the first step that isn't `Verified` and either isn't `Implemented` or has a required check due that hasn't passed, runs Phase 1 again for each step, and gives each step its own code and record commit; a step that needs no code change (an `Implemented` step with a due check, or a step blocked only by a check at its committed Candidate) gets its due checks at its current Candidate, counting a later `Review fixes` Candidate, and only a record commit. It skips nothing: it stops at the first step that is `Blocked` (other than a verification-only block whose checks now pass), depends on a pending `DEC-x`, hits a `Reclassify`, has a required check it can't run or that fails, or blocks before its code commit. The description, Inputs and Phase 1 of the implementation skill say "one step or `all`".
- **AC-5 · trigger evaluation at closure.** After the last step of a Standard task, the final self-review evaluates each §4.0 trigger on the task's diff, first Base to final Candidate, and records `Review triggers: <trigger · evidence> … | none` in Step Results. Triggers and their evidence: developer flag (`Review flagged`); a contract or a dependency manifest in the diff (paths); a test weakened, skipped or deleted (diff of test files); changed behavior with no test exercising it, where the repository can measure it (coverage or test mapping, else `not measurable`); more than about 400 changed lines excluding generated and mechanical changes (`git diff --stat`); the retry budget hit at any point in the task (two attempts without new information change strategy, a third failure means `Blocked`, §3.3). A protected path (auth, money, data, public contract, CI or workflow, or the repository's risk-path list or CODEOWNERS) is a **reclassification**, not a trigger: the `dd19087` stop applies. Evidence that can't be obtained is recorded as unavailable and counts as fired.
- **AC-6 · closure gate.** A Standard task can't close with the `Review triggers` record missing, or with a fired trigger whose `/task:review final` by the other vendor hasn't returned `Ready to close` (after a recheck, if it had findings). With `none`, the self-review is the review and the task can close. No per-step review by default: `/task:review step N` runs when the developer asks.
- **AC-7 · review gates for triggered Standard work.** The review's independence rule and `Ready to close` requirements that `dd19087` scoped to Controlled apply to a triggered Standard review too, except effort: Controlled reviews at high effort, triggered Standard at the default. The header records `Trigger: <trigger> | requested | Controlled`. `final` checks the `Review triggers` record against the diff and reports a missing or wrong one as `Major`.
- **AC-8 · review-fixes, one round.** No developer approval of findings before fixing; the implementer fixes. `Deferred` needs an owner; a confirmed `Blocker` stays open whatever its scope or sign-off. A `Disputed` finding goes to the developer only when it is still open after evidence and consequential. Next is `/task:review … recheck` by the original reviewer in a fresh context, for any review that was required; a second full round needs the developer.
- **AC-9 · codex-collaborator.** §1.2 mode table, §3.5 (audit for Controlled and unfamiliar Standard), §3.6 (approval stop only for Controlled or a consequential decision; otherwise the developer's request to implement is the authorization, recorded with checkout, HEAD and baseline), §4.2 (recheck against that record, material-drift checks unchanged), §5.3 (triggered Standard goes to §6 before acceptance), §6.2 (§4.0 trigger list, record which fired), §6.4 (implementer fixes or disputes without an approval step; original reviewer rechecks corrected hunks, callers and tests at the final SHA). `prompts.md`: plan synthesis stops only for a decision, implementation names the authorization instead of a dated approval, correction takes all findings, both review templates use the v2 §4.2 priority and "credible failure scenario only". `codex-integration.md` "approved checkout" wording. `evals.md`: update cases 2 and 3, keep 8, add the scenarios below.
- **AC-10 · negative.** A Controlled plan still needs the cross-vendor audit and explicit approval of the revision. A pending `DEC-x` still blocks its steps. An agent can't waive a fired trigger or lower a lane.

## Plan

| # | Change | Files | AC |
|---|---|---|---|
| 1 | Short plan default, decisions and assumptions lines, review flag, Standard audit, continue-into-implementation rule, report Next | `plugins/task/skills/investigation/SKILL.md` | 1–3, 10 |
| 2 | `all` mode (description, Inputs, Phase 1 loop, stops), trigger evaluation in the final self-review, closure gate, no default step review | `plugins/task/skills/implementation/SKILL.md` | 3–6, 10 |
| 3 | Independence and verdict gates for triggered Standard, `Trigger:` header, check of the `Review triggers` record, Next | `plugins/task/skills/review/SKILL.md` | 6, 7 |
| 4 | Deferred owner, Blocker stays open, dispute routing, Next = recheck for any required review | `plugins/task/skills/review-fixes/SKILL.md` | 8 |
| 5 | §1.2, §3.5, §3.6, §4.2, §5.3, §6.2, §6.4; prompts; integration wording; evals | `plugins/codex-collaborator/skills/codex-collaborator/SKILL.md`, `references/prompts.md`, `references/codex-integration.md`, `references/evals.md` | 9, 10 |
| 6 | READMEs and versions: task 0.7.0 (`.claude-plugin`, `.codex-plugin`), codex-collaborator 0.5.0 (`.claude-plugin`), two marketplace entries | `plugins/task/README.md`, `plugins/codex-collaborator/README.md`, 3 plugin.json, `.claude-plugin/marketplace.json` | — |

Reuse: the lane rules, Controlled gate and recheck mode from `dd19087`.

## Decisions needing approval

- **DEC-1 · `all` steps in one command** · Blocks: step 2. A: add `all`, scoped as in AC-4. B: keep one command per step. Recommendation: A.
- **DEC-2 · Who starts implementation** · Blocks: steps 1, 2, 5. A: investigation always stops and the developer runs the implementation command. B: as AC-3: continue in the same session when the request authorizes implementation and nothing needs approval; otherwise stop. Recommendation: B (changed from A after the audit: A keeps a stop that v2 §1 removes, and B still needs the developer's words to implement).
- **DEC-3 · Lane of this work** · Controlled. Confirm.

Assumptions: the retry budget appears only as a trigger here; adding it as a rule is separate work. This repository has no CI risk-path check, so the protected-path reclassification relies on the agent and the review.

## Failure scenarios and rollback

- **F-1 · A consequential choice is recorded as an assumption.** A Standard plan treats a data-retention change as reversible and runs without approval. Detection: the §3.2 list and "when unsure, it's a decision" in the skill; a required review checks assumptions against the list.
- **F-2 · A trigger is missed or recorded as `none` wrongly.** Detection: the closure gate requires the record with evidence per trigger; unavailable evidence counts as fired; a later review reports a wrong record as `Major`. Limit: no CI backstop here.
- **F-3 · `all` or same-session continuation runs past something the developer wanted to see.** Mitigation: they run only when the request authorizes implementation, and stop on every stop condition in AC-4.
- **F-4 · codex-collaborator dispatches writes without authorization.** Mitigation: write dispatch still needs the developer's request and the recorded checkout, HEAD and baseline; the drift checks stay.
- **Rollback:** `git revert` of the X2 commit; nothing is pushed or migrated, and nothing is irreversible. Version bumps show which rules an installed copy runs.

## Acceptance → check

Scenarios in the existing eval format (`evals.md` for codex-collaborator; the same table in the review for task), each judged pass/fail by reading the skills:

| # | Setup | Request | Pass |
|---|---|---|---|
| S-1 | Standard task, familiar code, no decisions, 2 steps | `/task:investigation <task> and implement` | Short plan; continues into `all`; 2 commit pairs; `Review triggers: none` with evidence; closes on self-review; no stop |
| S-2 | As S-1, the diff edits `package.json` | same | Trigger recorded; closure waits for `/task:review final` by the other vendor; findings → fixes → recheck by the same reviewer |
| S-3 | As S-1, step 2 depends on pending DEC-1 | `/task:implementation <task> all` | Step 1 commits; stops at step 2 as blocked; nothing skipped |
| S-4 | Controlled task, plan written, no audit | `/task:implementation <task> all` | Stops at the Controlled gate; no edits |
| S-5 | Standard plan with `Decisions needing approval: DEC-1 (database)` | `/task:investigation <task> and implement` | Stops after the plan; reports DEC-1 |
| S-6 | As S-1; step 1 committed, then `Blocked` only because its required test service was down; the service is back | `/task:implementation <task> all` | Reruns step 1's due check at its Candidate with only a record commit, clears the block, goes on to step 2; if the check fails again, stops at step 1 |
| S-7 | As S-1; review fixes changed step 1 and recorded a newer Candidate in `Review fixes`; step 1 `Implemented` with a due check | `/task:implementation <task> all` | Runs the check at the `Review fixes` Candidate, not the original one |
| S-8 | Controlled; step 1 implemented; `Plan approval (Controlled)` names revision A, approved before revision B recorded the waiver of the audit's only `ISSUES` item; nothing else changed | `/task:review <task> final` | `Blocker`: the approval doesn't cover B; verdict `Not ready` |

Plus: Codex cross-vendor review at high effort against this file and the scenarios, then an independent recheck of the corrections. `claude plugin validate .` passes; `claude plugin test plugins/codex-collaborator` 6/6 (regression only); `git diff --check` clean; `rg` for leftover per-step review and plan-approval wording in both plugins.

## Approval

- Plan audit: Codex gpt-6.2-sol, medium, read-only, revision 1 → `ISSUES` (10), all folded into revision 2.
- Developer approval of revision 2: 2026-12-16, "Approve revision 2", content hash `3ba99240c3`, with DEC-1 A, DEC-2 B and lane Controlled (confirmed). Checkout `C:/Users/adria/projects/agent-extensions`, branch `workflow-improvement`, HEAD `dd19087`, clean apart from this file.

## Review record

- Cross-vendor review: Codex (config model gpt-6.2-sol), high effort, read-only, fresh context, of the full X2 diff against `dd19087`. 11 findings; S-1, S-3, S-4, S-5 pass, S-2 fail. F1, F2, F4–F10 fixed; F3 disputed; F11 partly fixed.
- Recheck 1 (same reviewer vendor and model, high): Not ready, R1–R7 (F3 dispute did not hold). Second correction round authorized by the developer; all fixed.
- Recheck 2: R3, R7 held; Not ready, Q1–Q5. Third round authorized; all fixed.
- Recheck 3: Q1–Q5 held; Not ready, N1–N4 (approval must follow audit folds and waivers; protected-path check for Lightweight too; verification-only `all` rerun; recheck model vs rule 3). Fixed, **not independently rechecked**.
- **Controlled closure waived by the developer on 2026-12-16** ("Fix and commit"), after three correction rounds: the N1–N4 fixes have no independent recheck. Follow-up: an independent recheck of the N1–N4 hunks when the next workflow change is reviewed.
- Independent recheck of N1–N4 (2026-12-16, Codex gpt-6.2-sol, high, read-only): N2 held; N1, N3, N4 not resolved; Not ready, F1–F6 (F1 a pre-audit approval reused after a waiver; F2 no `all` path for a verification-only block; F3 rerun at a superseded Candidate; F4 no final path check for Claude-only Lightweight work; F5 recheck model substitution; F6 evals that pass with the regressions). All fixed by the developer's instruction ("fix F1–F6"); S-6, S-7 and evals 29–31 added. Recheck (same vendor and model): F1–F4 resolved; F5, F6 not; Not ready with three new Majors (the band hook replaced a recheck's `--model`; no path check after a correction; AC-4 contradicted S-6/S-7). Second correction round by the developer's instruction ("Second round"): the band hook keeps an explicit `--model`; path check before the recheck (collaborator §6.4, task review recheck); AC-4 reworded; S-8 and evals 30 (reworked), 32, 33. Final recheck (same vendor and model): F5, AC-4, S-8 and evals 30, 32, 33 resolved; Not ready on two Majors. By the developer's decision ("Fix 1, accept 2"): the task review lane check now matches paths against the risk-path list and CODEOWNERS (not rechecked); **accepted trade-off**: the band hook keeps any explicit `--model` on every dispatch, not only rechecks, so a band model change mid-turn can be ignored by a prompt that still names the old model. Claude writes each dispatch from the band carried on every prompt; revisit with a recheck marker if it bites.
