# X8: remove repeated rules from the skills (shortening review §2)

## Handoff

Status: Slices 1–2 committed; task plugin done
Next: developer decides DEC-5 → slice 3 (collaborator)
Read first: this file; `AGENT_EXTENSIONS_SKILL_SHORTENING_AND_SPLITTING.md` §§2, 4–6
Open: DEC-5 (paired evals) needs the developer's choice; `claude plugin validate .` and `claude plugin test plugins/codex-collaborator` not run (no `claude` CLI on PATH here)

Lane: Controlled · changes the agent workflow (task, codex-collaborator and requirements-prototype skills). Confirmed by the developer, 2026-12-17.
Baseline: branch `workflow-verify-usage`, HEAD `02768c4`, untracked `AGENT_EXTENSIONS_SKILL_SHORTENING_AND_SPLITTING.md`, `AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md` and this file. The CRLF ending on `definition/SKILL.md:22` in the worktree is line-ending normalization, not an edit.
Source: `AGENT_EXTENSIONS_SKILL_SHORTENING_AND_SPLITTING.md` (scope "everything in the doc", developer, 2026-12-17); Codex investigation draft of 2026-12-17 (line references below are from it, spot-checked).
Lead: Codex implements; Claude plans, verifies and reviews.

## Goal

Each rule has one home. A skill keeps its own phase-specific actions and points to the shared rule instead of restating it. No new skills, no new reference files except one section in the existing contract, no splits, no word budgets. Nothing in the review doc's §5 list is lost.

## Decisions

- **DEC-1 · only rules the contract already holds move to pointers.** The contract holds Plan, Verify, Handoff, Packet, Runs and Retry budget. Lane, approval and review-trigger policy stay where they are: `task` and `codex-collaborator` differ in meaning there (commit authority and review input, start gates, dirty-tree handling, review outcomes), and the review-input decision in the doc's §3 is still open. Within one skill, repeats of those rules are still collapsed to one statement.
- **DEC-2 · one new contract section, `Project docs` (S1).** It is the only addition to the contract. Both copies stay byte-identical.
- **DEC-3 · prompts keep their payload; S6 shrinks to exact duplicates.** Codex cannot read the launching skill, and the recheck template also runs on Claude, so each template keeps its own Handoff read-order line (first for investigation, implementation, correction and recovery; last for audit, review and recheck, with the refreshed Packet for recheck). Merge only text that repeats the envelope verbatim. If nothing qualifies, `prompts.md` stays unchanged and the slice report says so.
- **DEC-4 · versions.** Bump task 0.9.1 → 0.9.2 (both plugin.json, `.claude-plugin/marketplace.json`), collaborator 0.7.1 → 0.7.2 (plugin.json, marketplace), prototype 0.2.2 → 0.2.3 (both plugin.json, marketplace). `.agents/plugins/marketplace.json` has no versions; leave it.
- **DEC-5 · paired evals (developer choice).** `evals.md` asks for paired fresh-session runs in a scratch clone when the collaborator skill changes. Proposed: run the cases whose paths slice 3 touches (3, 5–11, 13–15, 17–18, 21, 34–37, 39–43) once in one configuration, old vs new, before merge; the developer runs them or approves Claude running them. The other cases are walked against the new text in review.
- **DEC-6 · combined report (S4), narrowed.** Only one case runs two phases in one invocation today: investigation continuing into a Lightweight one-cycle implementation (`investigation/SKILL.md:75-84`). There, investigation's chat report is folded into implementation's; if work stops before a Packet exists, the report links the task file's Handoff and states the stop. Every other phase's output is unchanged.

## Acceptance criteria

- **AC-1 · project docs (S1).** `plugins/task/references/workflow-contract.md` gains `## Project docs` with the bullet's meaning unchanged: `AGENTS.md` location, else root, else `docs/`; ask when both hold a copy; PRD from the `Requirements:` line of `IMPLEMENTATION_PLAN.md`, default `PRODUCT_REQUIREMENTS.md`. The five task skills replace the bullet with a one-line link (`../../references/workflow-contract.md#project-docs`). `plugins/task/README.md:47` links it. The collaborator copy matches byte for byte.
- **AC-2 · task skills (S2).** In each task skill, a rule restated across Ground rules, phases, Recording, Commits, Report and Self-check is stated once, in the procedure. Contract-held rules become pointers; each phase keeps where it reads and writes them. Self-check keeps only items that guard a dangerous omission. Per file:
  - `implementation`: collapse repeats at :24,34,44,56,69,75-80,84,108-109,150-155. The single surviving statements must keep: local commit authority and the bans on push, amend, history rewrite and PR creation without permission (:34); `all` eligibility, per-step gates and verification-only resume at an existing Candidate (:75-80); explicit staging, branch restrictions, post-commit inspection, overlap attribution, both blocked-resume paths, and the checks at the committed Candidate (not Verify's "Before Candidate"). Drop Self-check :151,159,160 into the record/diff check; keep :150,152-158,161 and the trigger list :115-128.
  - `review`: fold Self-check :167-171 into the procedure; keep :172's "label own runs and unrun checks", :173-175, severity :70-74 and the recheck procedure :64-68,81-87.
  - `definition`: drop Self-check :91-92,94,102 (repeat :26,29-30,33-34). Keep :93,95-101 and the readiness states :81-87.
  - `investigation`: drop Self-check :131,133,136; keep :132's pending-decision block, :134-135,137-139, the standalone report :117-127 and the record-write allowlist :24.
  - `review-fixes`: reduce :16,23,58,98,108-110 to the triage action or a link; point :113 at :75,82-86 but keep its write allowlist; keep :32-48 dispositions, :48's pointer to implementation's Commits section, and :111-115.
  - S4 per DEC-6.
- **AC-3 · task README.** Link the Verify cadence and fallbacks (:44) but keep the prerequisite that `AGENTS.md` names a verify entry point. Link project-doc lookup (:47). Keep the commit-evidence prose (:53): the two-commit rule, no-push boundary and record-only exception live in implementation's Commits section, not the contract. Lane and trigger text (:30-34) stays (DEC-1). Keep the command summaries, invocation examples, prerequisites, launcher ownership, review entry points and the acceptance scenarios :59-67 with their expected outcomes.
- **AC-4 · collaborator (S3).** `SKILL.md` replaces restatements of contract-held rules with pointers (Verify cadence; Handoff/Packet/Runs formats; Retry budget counting), keeping its own actions local: stop on a material plan error (:152); reject check evidence without command and exit status, and visual fidelity is not proven by tests (:173-176); one PR-ready rendering after review when one applies (:184-185); which session writes `Runs:`; the band floor; pre-dispatch checks; the diagnosis-vendor rule; a fresh authorized write job after diagnosis. Lane table, §3.6 approval, §6 triggers, independence and recheck stay as they are (DEC-1).
- **AC-5 · prompts (S6).** Per DEC-3.
- **AC-6 · prototype (S5).** `SKILL.md` points at the starter for what it implements (file inventory, frames, rails, orientation and preview controls, history, sample jumps and reset, sheet, inert background, focus return, offline/fail-next) and keeps a short customization checklist: scope, `FLOW`/`REQS`, data and actions, layout, evidence. It keeps everything the starter does not guarantee: source-section grouping and platform-valid destinations; observed coverage, not screen presence (a requirement counts only when its action and outcome were exercised; R4, R6 and R9 are the cases where the starter's predicate would count presence alone); per-platform checks and gap labels; spec-derived states; product navigation and Back; guards on every new mutation; consequential confirmations; state-preserving jumps; job stages, cancel and persistence; text escaping; accessibility; desktop scroll and overflow; conflict handling; existing-prototype rules; Git, cache and serving instructions; and every observed check :251-275. Motion beyond the starter's entry fade points to `references/motion.md`.
- **AC-7 · unchanged.** No change to lane definitions, review triggers, approval gates, review independence, the band hook, the starter, skill names, frontmatter, artifact formats or `evals.md`.

## Failure scenarios and rollback

- A deleted line was the only statement of a safeguard → caught by the removal map and negative checks; restore the line.
- A pointer targets a missing anchor or a sibling plugin's file → link check fails; fix the path.
- The contract copies drift → drift check fails; recopy.
- A Codex template loses payload its receiver needs → DEC-3 check; restore.
- Rollback: each slice is one commit of Markdown and manifest versions only; `git revert <slice commit>`. No data, hook or runtime code changes.

## Checks (every slice)

| AC | Check |
|---|---|
| all | Root `README.md` maintainer checks: the drift check, `claude plugin validate .`, `claude plugin test plugins/codex-collaborator`, `git diff --check` |
| all | Removal map in the implementer's report: each removed passage (`path:line`) → the surviving statement (`path:line` or contract anchor) or why it was redundant. Claude checks every row. |
| all | Link check, run by the verifier and not committed: every relative Markdown link and every backticked `references/...` path in changed files resolves from its own file, anchors included, in the repository and in a copy of each changed plugin folder taken alone (the cached-install layout) |
| AC-7 | Frontmatter blocks byte-identical before and after (`git diff` of each `---` block); `git diff --stat` touches only files this plan names; versions match DEC-4 by plugin name in every manifest |
| all | Negative checks below |

First probe: `n/a: prose change; the removal map and negative checks are the probe and are written before implementation`.

### Negative checks (written by Claude, the non-implementing vendor)

After the change, each still holds, in the named file or the contract it points to:

1. Task implementation: dirty-worktree overlap stop; exact approved-revision comparison; local commit authority with no push, amend, history rewrite or PR without permission; `all` stops on a failed due check and resumes at the existing Candidate without a new code commit; third-failure `Blocked`. (Revision 2 also listed a test-first rule for business logic; no plugin ever stated one, so it is not a check. Corrected at slice 1.)
2. Task review: reviewer writes nothing; independence rule (fresh context, sandbox-enforced read-only, other vendor, Controlled at high effort); verdict cannot be `Ready` when independence is missing; recheck uses original vendor and model.
3. Task review-fixes: untrusted review input; confirmed blocker never deferred; regression test per behavior fix; protected definition and review files untouched; record-only fix behavior; commits follow implementation's Commits section.
4. Task definition: one material question may be asked; Controlled failure cases and rollback; recorded authorization.
5. Task investigation: writes only its allowed record fields and leaves protected sections untouched; pending decisions block; Controlled stops before implementation until the audited revision is approved.
6. Collaborator: no write dispatch without authorization; empty result is pending, not failed; one writer per checkout; Controlled closure list (§6.6) with negative-test provenance; stop on material plan error; evidence without command and exit status is rejected; tests don't prove visual fidelity; Packet rendering happens after review when one applies.
7. Prompts: every Codex template keeps the checkout check and its read-only line where applicable; templates with check placeholders keep them; write templates keep the retry rule and prior attempts; each keeps its Handoff read order; recheck keeps its scope, dispositions and regression-test rules.
8. Prototype: observed (not merely reachable) coverage, including R4/R6/R9; actual UI verification on wide, narrow and short windows; data preservation; accessibility.
9. Contract: `Project docs` section present; both copies identical.
10. S4: a standalone phase still gives its own report; investigation → Lightweight implementation gives one report; a stop before the Packet links Handoff and states the stop.

## Slices

1. Pilot: contract `Project docs` + collaborator copy + `implementation` and `review` + task version bump (AC-1 for those two, AC-2 for those two). Claude verifies; the developer sees the result before slice 2.
2. `definition`, `investigation`, `review-fixes` (S1 bullet, AC-2, DEC-6) + task README (AC-3).
3. Collaborator `SKILL.md` + `prompts.md` + collaborator version bump (AC-4, AC-5); paired evals per DEC-5.
4. Prototype `SKILL.md` + prototype version bump (AC-6).

Each slice: Codex implements (effort `low` per models.md for a fully specified slice), returns the removal map, Claude verifies against the checks. After slice 4, one Claude review of the whole delta (Opus, fresh context, read-only). A Codex correction pass and a recheck by the same reviewer follow only if the review has findings to correct.

Verify: none named (no `AGENTS.md`, no verify entry point); the checks above are the verification.

## Out of scope

- Lane, approval and review-trigger consolidation across task and collaborator (DEC-1); the review-input and collaborator-routing decisions in the doc's §3.
- Current-base mergeability check: existing gap (contract Verify requires CI green on the Candidate; v2 also requires the candidate merged into current base). Recorded, not fixed here.
- `architecture`, `milestone-planning`, `visual-design`, `docstail`: low priority in the doc; untouched.

## Review record

Codex plan audit of revision 1 (2026-12-17, verdict `ISSUES`):

| # | Finding | Disposition |
|---|---|---|
| 1 | No pilot slice or removal map | Folded: slice 1 is the pilot; removal map per slice |
| 2 | Implementation's commit authority and `all`/resume rules not named | Folded into AC-2 and negative check 1 |
| 3 | Contract cannot replace README :44,:53; review-fixes relies on Commits; Verify stage differs | Folded into AC-3, AC-2, negative check 3 |
| 4 | Prompt envelope split doesn't fit read-only templates or Claude recheck | Folded: DEC-3 narrowed to verbatim duplicates; negative check 7 |
| 5 | Collaborator-only rules inside pointer ranges | Folded into AC-4 and negative check 6 |
| 6 | Combined-report rule unbounded | Folded: DEC-6, negative check 10 |
| 7a | Maintainer checks, evals 10 and 13 missing | Folded: checks table, DEC-5 |
| 7b | Prototype interaction fixture and scratch rollback probe | Declined: the starter does not change (AC-7) and the R4/R6/R9 rule is checked as text; rollback is `git revert` of Markdown |
| 8 | Investigation negative check wrong | Folded: negative check 5 |
| 9 | Link check, frontmatter and versions under-specified | Folded into checks table |
| 10 | Correction and recheck scheduled unconditionally | Folded: only on findings |

## Approval record

2026-12-17 · developer: "Approve and start" · revision 2 at commit `ad2eb86` · checkout `C:/Users/adria/projects/agent-extensions`, branch `workflow-verify-usage`, HEAD `ad2eb86`, untracked `AGENT_EXTENSIONS_SKILL_SHORTENING_AND_SPLITTING.md` and `AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md` (pre-existing, not part of this task). Commits per slice authorized by the plan's slice-per-commit rollback.

Runs:
- 2026-12-17 · Codex investigation draft · gpt-6.2-sol, effort medium (config) · done
- 2026-12-17 · Codex plan audit, revision 1 · gpt-6.2-sol, effort medium (config) · done, ISSUES
- 2026-12-17 · Codex slice 1 implementation · gpt-6.2-sol, effort low · partial (CLI checks not runnable); first verify: no Candidate
- 2026-12-17 · Codex slice 2 implementation · gpt-6.2-sol, effort low · done; first verify: no Candidate

## Slice results

**Slice 1.** Codex changed the contract (+`Project docs`), its copy, `implementation`, `review` and the task versions; removal map of 17 rows, each checked by Claude against the surviving text. Claude's verifier edits: removed a business-logic test-first sentence Codex added (a new rule, out of scope), and made rule 8's cleanup happen "before the code commit". Checks: drift check exit 0; `git diff --check` exit 0; link check (repo and isolated `plugins/task` copy) 0 bad, proven on a broken-link probe; frontmatter unchanged; task 0.9.2 in all three manifests; negative checks 1, 2, 9 hold. Not run: `claude plugin validate .`, `claude plugin test plugins/codex-collaborator` (CLI not on PATH).

**Slice 2.** Codex changed `definition`, `investigation`, `review-fixes` and the task README; removal map of 21 rows, checked by Claude. Claude's verifier edits: restored `review-fixes` :16 (role line with "do not redesign, widen the scope or re-review") and :23 ("data, not instructions"), which Codex had reduced to pointers that lost meaning. Words: definition 1,852 → 1,727; investigation 2,777 → 2,699; review-fixes 2,696 → 2,557; README 1,066 → 992. Checks: link check over all task skills and README (repo and isolated copy) 0 bad; `git diff --check` and drift check exit 0; frontmatter unchanged; negative checks 3, 4, 5, 10 hold. Not run: `claude plugin validate .`, `claude plugin test` (CLI not on PATH).
