# Agent Extensions — critical workflow compliance review

**Snapshot:** `adrian-gr/agent-extensions`, `main`, `cfe7e7233426a8c3394a9d1d53672f7231c645ec` (2026-12-16). [Repository at reviewed commit](https://github.com/adrian-gr/agent-extensions/tree/cfe7e7233426a8c3394a9d1d53672f7231c645ec).

**Scope:** Static review of the current seven plugins, their 11 skill entry points, shared references, manifests, band-hook implementation/test definitions and prototype starter, against v0 and v2. Earlier `skills-review-v2.md` is historical input rather than evidence of current compliance. v2 explicitly incorporates v0 and v1; where their rules differ, v2 governs. Project-specific controls (CI, branch protection, credentials, deployment, review capacity) cannot be proven by plugin code alone. No target project or live Claude/Codex sessions were exercised. No repository files changed.

## Verdict

**Partially compliant; strong procedural alignment of the core task plugins, weak verifiable enforcement and incomplete adoption of the workflow across the broader toolset.** The current repository is substantially better than the prior review at `5142104`: classification, reclassification, triggered reviews, commit-aware task review, read-only review output, shared plan/handoff/packet/retry budget and verification/usage conventions are now present. This is not a mechanical guarantee of compliance. The key distinction is between an agent being told to do a thing and being prevented from violating it. The largest remaining gap is not another prompt: it is trusted, inexpensive project-side enforcement and a way to measure outcomes.

### Evidence levels

- **Aligned:** explicit applicable instructions in source, not a guarantee of runtime behavior.
- **Partial:** meaningful implementation, missing required detail, conflicting routes or dependent on project setup.
- **Missing:** no applicable implementation or explicit integration/adoption mechanism found in the snapshot.
- **External:** a project/team responsibility not expected to be fully implemented by a generic plugin. A missing installer/check is an adoption gap, not necessarily a plugin defect.
- **Superseded:** v2 intentionally adjusts a v0 recommendation. Do not penalize the plugins for following the newer rule.

## 1. v0 compliance matrix

| v0 section | Assessment | Evidence and remaining gap |
|---|---|---|
| §1 Measure before changing | Partial | `workflow-contract.md:86,98–135` now records usage, first-pass verify/review and developer minutes. No pre-change baseline, matched comparable-task study, 14-day rework/escaped-bug collection or rollup; the contract assigns some data to PR/tracker. These are team/data responsibilities. |
| §2 Cold-read spec | Mostly aligned | `task/skills/definition/SKILL.md:26–37,69–102`: observable AC, edge cases, scope, real existing paths, decision records and lean links. Still unconditionally pauses after outline (61); no standalone default task template. |
| §3 Mechanical done | Partial | Shared `Verify` and `Plan` contract (15–42); implementation records checks and observer (28–29, 67, 94–95). No integrity checker, cached Stop/SubagentStop verification, trusted gate integration or behavior-evidence minimum shared by all routes. |
| §4 Risk routing | Procedurally aligned, enforcement missing | Task definition 37–49, implementation 33/120–128, collaborator 60–80, 142–145, 175–177. v2 supersedes the v0 two-path, file-first classification with three consequence-based lanes. No shipped final-diff CI risk check, policy parser or project readiness gate. |
| §5 Independent review | Mostly aligned for task, partial collaborator | `task:review` returns findings, checks callers and pins commit pair; recheck and dispositions exist. v2 deliberately supersedes universal independent review. Collaborator's native review and live-delta routes do not establish the same candidate guarantee. Packet checks still rely on prose. |
| §6 Lean instructions | Partial | Scope-specific reads, canonical examples, shared contract, `docstail` deduplication, model guidance. No dedicated AGENTS.md budget/source-of-truth audit, no standard script scaffolding, hard rules mostly prose. v2 ~150 lines supersedes v0 ~100. |
| §7 Agent/supply-chain safety | Partial/external | Task isolation instructions, no production backend, dependency approvals, independent reviewer and untrusted review findings. No generic permissions bootstrap, lockfile/scanning gate or trusted CI integration. |
| §8 Parallel work | Partial | Collaborator: one writer, baseline and job ID, `--wait` in background Agent, pending treatment. No default one-task worktree, isolated resources and WIP/budget tracking across both routes. |
| §9 Learn from evidence | Partial | `register.test.ts` contains band unit/harness cases; `references/evals.md` has 43 scenario definitions with hard-failure criteria; task README scenarios. No executable historical-diff reviewer set, external grader, measured results, common findings log or ratchet. |
| §10 Foundations | Partial | Milestone planning requires a walking skeleton, spikes, vertical slices; architecture has checkable rules, stable IDs and ADRs. Missing explicit verify/start/seed/logs, CI/rollback/risk setup, and prototype-to-production boundary. |
| Experiments E1–E3 | Optional, not a failure | No automatic dual review, triage experiment or measured split thresholds. Correct not to mandate unproven experiments; keep them optional. |

## 2. v2 compliance matrix

| v2 section | Assessment | Evidence / gap |
|---|---|---|
| §1 standard loop, §1.1 lanes | Strong procedural / partial | Task definition 37–49, investigation 36–50, implementation 73–79, 115–128. Standard can combine plan+implementation with authorization. Definition still always stops for outline confirmation; Lightweight continuation isn't in investigation's continue condition; collaborator still defaults to shared Claude/Codex roles rather than single-agent ownership. |
| §1.2 states and evidence | Partial | Task implementation records step Base and Candidate; review explicitly compares commits. Shared contract distinguishes Candidate from PR head. No common six-state readiness mapping or final merged-base CI check; X5 remainder explicitly deferred. Collaborator accepts mixed uncommitted deltas without standardized immutable evidence for required reviews. |
| §2 spec | Mostly aligned | Criteria and scope trace to developer or sources; clear edge cases, expected tests and decisions. A project-supplied workflow/template is a hard prerequisite for `task`. No minimal generic template/bootstrap. |
| §3.1 plan and audit | Mostly aligned | Shared Plan core, familiar/unfamiliar Standard split, other-vendor plan audit and explicit Controlled revision gate. Separate approval record grammars remain. |
| §3.2 ask/assume | Partial | Investigation and collaborator distinguish irreversible decisions and assumptions. Unconditional definition and per-step confirmation for some flows still add human stops; definition forbids continued investigation even when separately authorized in a combined request. |
| §3.3 test and verify | Partial | Verify entry point/fast form, fallback without fabricated commands, first-probe table, retry and actual behavior evidence in task. Complex business logic test-first absent in shared table; Controlled independent test authorship/approval not uniformly required; baseline and full rechecks can duplicate checks. No completion hook/project setup. |
| §4.0 review triggers | Mostly aligned procedurally | Implementer and collaborator record developer flag, contracts/dependency manifest, weakened tests, uncovered behavior, diff size and retry exhaustion; protected paths reclassify. Mechanical test-integrity reports, trusted path checks and unknown-vs-clean evidence semantics incomplete. |
| §4.1 input order / read-only | Partial | Task review leaves Handoff and Packet last, reads callers and other code. Codex prompt now lists priority/order, but collaborator Claude review prompt lacks explicit pinned candidate and author-summary-last instruction. Native stock review route conflicts with §11. Sandbox claim requires runtime confirmation. |
| §4.2 findings, one recheck | Strong for task / partial across routes | Task reviewer writes nothing; launcher saves; dispositions, blockers and recheck with original vendor+model. Collaborator prompts include severity/case/fix, but stock review route and mixed candidate create evidence inconsistency. Task correction's scope and trade-off decision handling is conservative, not explicit state machine. |
| §4.3 recovery | Aligned in prose | Shared retry budget retains prior attempts across resumes, stops after third failure after strategy change, other vendor diagnoses; fresh writes need authorization. No programmatic attempt enforcement. |
| §5 packet | Partial | Shared packet, linked evidence, stale CI, usage, AC→check and human flags; review launcher refreshes. No machine-validated completeness or independent CI-owned lines. Full SHA pair absent in packet body; requires record; code candidate and merge head need mapping. |
| §6.1 instructions | Partial | Repo rules win; scoped docs and stable references. `docstail` generic; no dedicated lean AGENTS.md/CLAUDE.md import or hard-rule enforcement audit, no protected paths onboarding. |
| §6.2 handoff | Strong procedural | Identical contract copies, writers read first, reviewers read Handoff/Packet last. Handoff fields explicit; owner and approval-record schemas still diverge. |
| §6.3 model/effort | Partial; concrete defect | `models.md` gives task-dependent defaults, records settings, prohibits some models. `register.tsx` can downgrade quoted high effort and pass an invalid saved model; unset effort = config default, not necessarily per-stage. |
| §7 parallel/background | Partial | Collaborator verifies checkout, passes --wait, avoids duplicate writers, records outcome/ID. Existing worktree optional, not default, task phase lacks preflight root/branch/HEAD comparison against record, no WIP across agents or isolation/timeout requirements. |
| §8 learning ratchet | Missing as workflow | Collaborator §7.3 jumps to AGENTS.md line on repeated mistake, rather than test/type → lint/CI → example → prose. No findings log. |
| §9 measure/evaluate | Partial | Append-only Runs and usage line added; 43 written eval scenarios and actual band test source. No comparable-task measurement program, historical defect/clean control fixtures, independent grader, results data. No claim of actual allowance savings justified. |
| §10 guardrails | Mostly external; no adoptable kit | Review and scope safety in prose; no base-controlled CI gates, fail-closed missing/malformed policy/ref behavior, test-integrity/packet gates or supply-chain gates. Branch protection and credentials are project responsibilities. |
| §11 adoption | Incomplete | README prerequisites/maintainer checks exist, but no starter project adoption checklist for verify, protected paths, stop hook, evidence check and permissions, no automated adoption validator. This repo itself has no checked-in `.github/workflows`, AGENTS.md, task template or verify command. Settings on GitHub not inspected. |

## 3. Prioritized findings (current snapshot)

### High

**H1. No deterministic project gate layer.** v0 §§3–5,7 and v2 §§1.1,3.3,5,10 rely on a CI risk-path guard, test-integrity guard, packet completeness validation and a cache-aware completion hook. The snapshot contains no such scripts, policy validation or installation examples outside the advisory v0 document. `plugins/task/references/workflow-contract.md:74–96` accepts local links, `none`, or pending CI; it doesn't validate machine-authored evidence. An absent policy can be mistaken for an empty list; a prompt can claim a check passed. A change to a workflow can also change the policy judging itself. **Fix:** add a small opt-in project starter/checklist and tested, base-controlled, fail-closed CI gates; until installed, keep the full human/review safety path rather than claiming fast-lane safety. Do not add a universal orchestrator or a mandatory heavy runtime dependency. **Boundary:** shared project enforcement is an adoption requirement; not inherently a defect in a portable prompt-only skill.

**H2. Two core routes disagree on candidate semantics and readiness.** `task/skills/implementation/SKILL.md:52,67,102–113` creates code and record commits; `task/skills/review/SKILL.md:81–87` pins two commits. `codex-collaborator/SKILL.md:212–217,262–263` reviews a live delta and forbids committing unless authorized. `references/prompts.md:110–129,149–151` permits staged/unstaged/untracked review and recheck; its envelope reports a verdict and coverage but not mandatory reviewed SHA/artifact fingerprint. A new edit after the review can change the code without changing HEAD. `workflow-contract.md:68–74` describes a verified code Candidate; its Verify section (37) requires exact Candidate rather than v2's merge result on the current base. **Fix:** one canonical state/approval/evidence mapping, requiring pinned base and immutable candidate for required review/recheck; explicit snapshot hash/file manifest for approved uncommitted review if you intentionally support that. Keep record-only commit exceptions narrow and verify code/config/policy equality. `Mergeable` comes from trusted current-base CI and approved checks, never `Ready to close`. This is the explicitly deferred X5 work extended to SHA/merge semantics.

**H3. Required Standard/Controlled review can use a non-equivalent route.** `codex-collaborator/references/codex-integration.md:87–101` recommends `/codex:review --base`, whereas v2 §11 explicitly requires the AC-aware rescue prompt because stock review cannot take the criteria. A wholly committed Controlled change can be reviewed using the stock path without task acceptance-test inputs; Claude review prompt in `prompts.md:104–117` also omits exact Candidate. **Fix:** require fresh, sandbox-enforced read-only rescue of the pinned candidate with §4.2 criteria and independent reviewer proof for required review. Stock native reviews optional supplemental only. Status comparisons detect some changes, not actual read-only permissions. Record effective permissions/model/effort and reviewed SHA from tool evidence. Require ownership/approval proof for Controlled tests before declaring readiness.

**H4. Band can silently downgrade a Controlled review.** `plugins/codex-collaborator/hooks/band/register.tsx:68–87`: `FLAG` accepts quoted values, but `asked` extracts `"high"` including quotes. `EFFORTS.indexOf('"high"')` returns -1, so a `low` band replaces the requested high. Reproduced by running only the extracted pure helpers with Node: `--fresh --effort "high" Review X` + low band becomes `--effort low --fresh Review X`; unquoted `high` is preserved. Violates the invariant described at lines 64–65 and v2 §§1.1/6.3. **Fix:** normalize the argument exactly as the companion does, validate the effective effort and hard-fail incompatible Controlled dispatch. Add quoted and inline-quoted regression tests. No claim that a live plugin dispatch was tested.

**H5. Band can restore and forward a prohibited/stale model.** `register.tsx:29–35` excludes Astra from listed models, but `restore` (92–96) keeps the saved model, `start` (99–103) treats absent model as fitting, and `withBand` (83–87) injects it. Reproduced pure helpers: `restore({ model: 'gpt-astra', effort: 'high' })` retains it; a prompt without an explicit model acquires `--model gpt-astra`. This contradicts the developer ban in `models.md:9–24`; the skill's earlier check is not sufficient if state is stale or changes before spawn. The real runtime may reject invalid models, but the hook emits the banned flag. **Fix:** validate saved and explicit effective model against the ban, current list and effective model configuration at dispatch; reject unsafe/unknown settings rather than silently falling back for required reviews. Test lost cache, banned saved model, unlisted model and mid-dispatch model change.

**H6. Architecture can promote an unapproved foundational choice into policy.** `plugins/architecture/skills/architecture/SKILL.md:14–15` calls assumptions and Open Questions binding; line 40 proceeds unattended; lines 44–45 write architecture and ADRs for accepted decisions, but there's no decision-reference gate. This is exactly the v2 §3.2 consequential approval hazard and v0 §10 foundational decision issue. E.g. an unresolved storage or authentication option becomes a normative design and could be implemented without the developer's approval. **Fix:** only explicitly approved decisions/accepted ADRs are binding; assumptions and proposed decisions remain provisional and identify blocked work. Require a decision reference before accepting an ADR.

### Medium

**M1. Controlled test independence and test-first coverage differ between routes.** `task/skills/implementation/SKILL.md:28,33,48` requires tests in the same step and a plan approval, but no specific attribution/approval of the actual negative tests. `task:review` line 57 checks existence/quality, not independent ownership or human approval. `codex-collaborator/SKILL.md:58,234–237` does require this evidence. Shared Plan table (15–21) omits test-first for complex business logic. Approved plan ≠ approved actual tests. **Fix:** common test-type table and evidence of who wrote/approved Controlled tests; gate completion on that and rollback evidence.

**M2. v2's low-overhead one-cycle path is not genuinely one cycle end to end.** `task:definition` stops for outline confirmation (61), stops after writing (67), requires external templates, and records developer lane confirmation. `task:investigation` continues into implementation only when Standard (79–84), explicitly excluding Lightweight despite its one-cycle strategy. Collaborator Standard route always splits work across Claude planning/verification and Codex implementation (54–71), even for familiar/UI work where v2's default is single-agent. **Fix:** retain standalone behavior for phase-only requests; provide an explicitly authorized one-cycle/familiar Standard route with no extra question unless needed, and let either vendor own routine work. Delegate only on triggers or user choice. Preserve significant-decision and Controlled gates.

**M3. Verify cadence is not uniformly proportional.** Task implementation line 54 runs baseline automated checks for every step and line 113 asks for all required checks again at final Candidate; review-fixes:46,59,75 repeats full affected-step checks and potentially all task checks after final review, while v2 §3.3 says targeted baseline where it adds information, fast while iterating, affected checks after corrections, full in CI when healthy. Some final reruns are justified for evidence freshness; repetitive commands without a changed input aren't. **Fix:** deduplicate by trustworthy input/evidence; run red/green or characterization probe when needed, targeted check in iteration, final authoritative CI. Do not weaken existing project-specific requirements.

**M4. Worktree isolation and parallel safety not consistently enforced.** Task implementation checks branch and overlapping changes but lacks a comparison of actual checkout/root/HEAD to Handoff before writing (40–53,104). Collaborator `references/evidence.md:28–30` proposes worktrees only on attribution conflicts; integration confirms checkout and job ownership but no WIP/isolated resource/time budget. **Fix:** default separate worktree for concurrent tasks, confirm root/branch/HEAD in every writer, explicitly record exceptions, isolate ports/DB/cache and ownership; team controls WIP by review capacity.

**M5. Milestone planning doesn't establish v0/v2's mechanical foundations.** `plugins/milestone-planning/skills/milestone-planning/SKILL.md:19–30` has good walking skeleton and spikes, but no verify fast/full, isolated start/seed/logs, risk paths/test integrity, CI/rollback foundation acceptance criteria. Lines 54–68 lack stable per-story AC IDs; lines 23,48,88 allow ambiguity about forward dependencies/cycles in the same milestone. **Fix:** small required foundation checklist, stable `S-xxx/ACn`, explicit dependency DAG/order check, optional Controlled hint. No need for heavy planning framework.

**M6. Docstail misses the rules it is the natural owner for.** `docstail/SKILL.md:18–35,55–84,103–104` is lean and evidence-aware but not v2-aware: no AGENTS.md as shared source, CLAUDE.md import-only pattern, ~150-line budget where applicable, the would-agent-find-it test, stable section IDs or mechanical-enforcement check; generic rule against arbitrary word-count targets can obscure the workflow's own stated budget. **Fix:** opt-in `Agent instructions / workflow audit` paragraph; check hard-rule enforcement and template cold-read/AC identifiers. Keep general doc edits lean.

**M7. Architecture rules are checkable but not necessarily enforced.** Architecture skill line 22 names an enforcer for dependency rules; lines 71,105 allow other `must/never` rules verified only by a human/reviewer. No generation/handoff of risk-path policy. It also assumes mobile app and rigid sections 6–12. **Fix:** name enforcement or mark prose-only per hard rule; provide project risk-path candidates and canonical examples; allow N/A for stack-irrelevant sections rather than force mobile structure.

**M8. Prototype starter overstates demonstrated requirements.** `requirements-prototype/SKILL.md:114–126` separates observed result from a starting screen. Actual starter `assets/starter/app.js:225` considers R4 title-required demonstrated whenever `S.screen === 'new'`; `jump('new')` at 247 clears errors before showing a blank form, and line 275 counts that as shown. R1/R6/R9 similarly use entry/states as evidence for fuller behaviors. A reviewer's coverage count can imply untested behavior is proven. The previous empty-list data-wipe bug is fixed (`246`, `listed()`). **Fix:** distinguish visible, actionable-but-not-yet-demonstrated, and verified simulated outcomes; have row checks reflect actual outcomes and platform-specific destinations; validate via deterministic browser tests. In all cases mark prototype non-production and simulated; require explicit decision before promotion to production (v0 §10).

**M9. Visual inspections aren't uniformly behavior evidence.** `visual-design/SKILL.md:75–88` requires actual rendering and existing tests where available, and `codex-collaborator/references/visual-design.md:17–25` separates fidelity, behavior and code review. Standalone visual-design does not explicitly mandate driving changed flow and saving observed captures/output or marking unavailable behavior evidence. **Fix:** minimal addition for implemented UI: drive impacted flow, save output/capture, separately record fidelity and behavior and unverified interactions. Avoid any new unrelated tests for design-only work.

**M10. Evaluation is defined, but the main workflow is not empirically demonstrated.** `codex-collaborator/references/evals.md:3–14,17–65` defines 43 paired scenarios, but no runnable fixture corpus, external grader, clean controls, results or comparative cost data. `task/README.md:59–67` lists scenarios rather than executable tests. `register.test.ts` has useful deterministic cases but no live test suite result in this review. `codex-collaborator/SKILL.md:253–254` proposes AGENTS.md rule for repeated mistakes, not the v2 §8 cheapest mechanism. **Fix:** start with a small real historical reviewer set and a protected deterministic gate suite, record first-pass/cost metrics and maintain the findings log; measure before adding more agent passes. No need to evaluate editorial changes.

**M11. Effective per-stage model/effort and accounting can be wrong.** `models.md:25–41` says leave flags unset absent explicit/approved selection; `register.tsx:14,49–50,83–87` describes a per-stage default but forwards no model/effort in default mode, so actual config can differ. `workflow-contract.md:125–126` records flags/config at dispatch, while band changes them at spawn; the launcher may log different effective settings. **Fix:** obtain actual launch settings, require minimum high for Controlled review/recovery, distinguish configured fallback vs actual per-stage selection, and reconcile run identity with usage records. The workflow should optimize measured cost, not enforce an arbitrary even allowance split.

**M12. Project independence is conditional; owner of missing prerequisites unclear.** Task README 36–47 explicitly requires project docs/templates. Task definition 18–22, 104–124 offers a Developer brief, not a complete default task-record template. A fresh project cannot immediately execute the documented flow without creating its workflow docs. **Fix:** ship a small minimum task template and `adopt-workflow` checklist/default examples (or clearly require project setup and document how to create it). Do not duplicate every project-specific document.

### Low / maintenance

- Shared contract duplication is justified for separately installed plugins. It is currently byte-identical; README 79–88 documents a drift check. Automate that check in CI rather than relying on maintainers to remember it.
- `task` ground rules still mention RLS/widget/backend specifics; architecture is explicitly mobile-oriented. Keep stack examples, make generic mandatory prose stack-neutral.
- `bandContext` (register.tsx:55–59) directs all implementation/review work to load the collaborator even in Lightweight mode; use routing triggers rather than ubiquitous long procedure loads.
- `review/SKILL.md:54,37` says manual checks are pending, not passed, but also accepts recorded result at current candidate. Clarify authorized observer's passing result vs. reviewer not having run it.
- `investigation/SKILL.md:29` uses ambiguous “They also go under Approval Record as pending” immediately after reversible assumptions; specify only consequential decisions go there.
- Catalog README says every plugin has both manifests; Claude-only collaborator is intentionally an exception. Clarify maintainer convention.

## 4. Plugin-by-plugin disposition

| Plugin | Version | Verdict | Most important change |
|---|---:|---|---|
| task | 0.9.0 | Strong procedural, partial overall | Common readiness state, immutable evidence/current-base merge check, independent Controlled test approval, low-overhead route, mechanical project gates |
| codex-collaborator | 0.7.0 | Partial/strong workflow intent | Pinned review and AC-aware required route; band effort/model bugs; one-vendor defaults, actual effective settings |
| milestone-planning | 0.2.1 | Partial | Make agent-runnable foundation explicit and number story ACs, validate dependency order |
| architecture | 0.2.1 | Partial | Keep unapproved decisions provisional, risk paths and enforcement mapping |
| docstail | 0.2.0 | Weak direct v2 coverage, good generic behavior | Dedicated lean agent-doc/workflow enforcement audit |
| visual-design | 0.2.0 | Mostly aligned in its narrow domain | Drive changed behavior and save evidence where implementation is in scope |
| requirements-prototype | 0.2.2 | Mostly aligned in intent; concrete evidence-count flaw | Fix demonstrated-vs-try coverage and explicitly guard prototype promotion |

## 5. What the current version genuinely does well

- Consequence-based Lightweight/Standard/Controlled lanes and upward reclassification, including final risk-path checks in prose.
- Revision-specific Controlled plan approval and cross-vendor plan audit; no blanket approval for familiar Standard plans.
- Review only on v2 triggers instead of mandatory review after every step; one correction and targeted independent recheck.
- `task:review` returns rather than writes findings, allowing a truly read-only review environment; launcher owns saved output.
- Task review explicitly reviews code at the recorded pair and goes beyond the diff to callers/tests.
- Shared Plan, Handoff, Packet, Verify, Runs and Retry budget contract is byte-identical across plugin packages and addresses earlier duplication.
- Reused documentation lookup scheme including PRD path in the plan header and project-specific template resolution.
- Effort defaults, append-only usage, evidence links, and review result fields favor accountability and lean reporting.
- Real hook regression tests are present and packaging is structurally consistent.

## 6. Recommended rollout (smallest useful changes first)

1. Fix band normalization and validate the model/effort at spawn; add pure-function and harness tests. Clarify actual effective model/effort recording. Fix architecture's approval hazard and prototype's observable-evidence predicate.
2. Close deferred X5: common readiness states, task/approval record compatibility, immutable base/candidate review identifier, correct merged-base CI readiness and required AC-aware review path. Add deterministic tests for stale evidence, record-only commits, base moving, missing approvals and incorrect sandbox/effective effort.
3. Ship a lightweight project adoption kit/checklist: full/fast verify, risk policy & test-integrity checker, packet validator from protected base, optional cached completion hook, CI/branch protection configuration guidance and isolation. Gate failures must fail closed; avoid running duplicate full checks locally. This is an opt-in project integration, not a new heavyweight orchestration framework.
4. Reduce ceremony: combined explicitly-authorized Lightweight and familiar Standard route; separate user-visible readiness from internal step states; same-session normal case; triggered second vendor only; proportional baseline and reruns. Keep phase-specific commands.
5. Update supporting skills with the few missing requirements (foundation, approval provenance, enforcement, and actual interaction evidence). Avoid copying v2 into every SKILL.md; use shared references and short pointers.
6. Track actual cost and reliability on comparable tasks, including abandoned/reworked changes and false positives. Evaluate high-risk changed controls with deterministic tests; use 5–10 known bad historical diffs and 3 clean controls. Require no escaped-defect increase and predeclare acceptable human minutes/usage trade-offs. Do not claim a speedup until measured.

## 7. Verification actually performed

- Browser retrieved public GitHub main source archive; ZIP comment matches the reviewed full SHA. Local inventory: 55 files.
- Both `workflow-contract.md` copies compared with `cmp`: identical (exit 0).
- Parsed every JSON manifest/hook config (16 JSON files); checked marketplace source dirs, manifest names/versions where applicable and presence of skills: seven Claude plugins and six Codex plugins, passing. Claude-only collaborator is intentional.
- `node --check plugins/requirements-prototype/skills/requirements-prototype/assets/starter/app.js`: passed.
- Extracted only the side-effect-free helper definitions (`restore`, `withBand`, constants) from source and executed on Node 24.24: quoted `high` was downgraded by low band; banned stale saved model was retained and inserted. Plain unquoted high was preserved (control). No hook installation or actual dispatch made.
- No live `claude plugin test`, `claude plugin validate`, Claude/Codex E2E scenario runs, browser interaction test of the starter, host permissions or target-project CI/branch protection verification. `claude` CLI not installed in this review environment. Static findings regarding code semantics are distinguished from runtime assertions.

## 8. Skill and supporting Markdown optimization review

**Verdict:** Yes, several skills are longer than necessary. `task:implementation`, `task:review`, `task:investigation`, `task:review-fixes`, `codex-collaborator` and `requirements-prototype` have the highest actionable optimization potential. `docstail` is already lean. The problem is repeated normative rules, repeated process/check/report descriptions and loading material unrelated to the current phase—not exceeding an arbitrary universal word count. Shortening must preserve the workflow safeguards identified above and correct known contradictions, not merely hide them in references.

### 8.1 Size inventory and proposed budgets

Measured on the same `cfe7e72` source snapshot with `wc -w`; these are source-word counts, not tokens, context windows, model-specific billing or live usage. Targets are initial engineering hypotheses and include no measured reduction in failed work. The previous compliance findings remain applicable. Reduce a file further only where a rule is redundant or lower-cost enforcement replaces it.

| Markdown group | Files | Current words | Illustrative target |
|---|---:|---:|---:|
| `SKILL.md` entry points | 11 | 25,983 | 17,700 |
| Supporting `references/*.md` | 10 | 8,780 | 7,840 |
| Repository/plugin READMEs | 4 | 1,904 | 1,690 |
| Total plugin + onboarding Markdown | 25 | 36,667 | 27,230 |
| Historical/maintainer `workflow-improvements/*.md` | 7 | 27,600 | Retain |
| Repository Markdown total | 32 | 64,267 | 54,830 (if targets achieved) |

Potential reduction: **8,283 words (31.9%)** in entry-point skills, or **9,437 words (25.7%)** across plugin/onboarding Markdown. These numbers include both packaged contract copies so they accurately reflect disk inventory. They do not predict per-task savings: normally one entry point and selected references load, README files and historical workflow documents need not be agent context, and tool output, repeated calls, retry cost and cached inputs matter. For moved content, count it at its destination as well; do not claim a net reduction from relocation alone. The target supporting budget assumes no additional large reference files and no loss of existing evaluation cases.

### 8.2 Per-skill reduction targets and actionable changes

Paths in this table are relative to `plugins/<plugin>/skills/<skill>/SKILL.md`. Targets are flexible planning budgets, not pass/fail thresholds. Adding a necessary missing risk safeguard may be worth more than meeting the budget.

| Skill | Current words | Target | Reduction | What to shorten, consolidate or preserve |
|---|---:|---:|---:|---|
| `task:review` | 3,749 | 2,200 | 41% | High priority. Unify repeated independence, review mode/candidate, verification-evidence and finding checks (`Inputs`, Ground rules, What to look for, Phase 1, Self-check). Keep the mode-specific comparison and reviewer read-only boundary explicit. Make one compact finding schema; review contract owns dispositions and recheck success. Remove repetitive report instructions, not concrete failure cases or caller traversal. |
| `task:implementation` | 3,719 | 2,300 | 38% | High priority. Consolidate authorization/approval, reclassification, retry/restart, commit/record/evidence, final-trigger logic repeated between Ground rules, phases, Recording, Commits and Self-check. Organize as preflight → step → verify/record → final gate. Retain committed candidate, dirty-worktree safety, exact revision approval, authorized step/all/one-cycle and all failure/blocked/resume handling. Distinct test-first rule and deterministic preflight must not disappear. |
| `requirements-prototype` | 2,829 | 1,900 | 33% | Quick path (19–44) repeats Files, Review rails, Platform simulation, App architecture and Verify sections. Point at existing starter behavior instead of explaining how to reimplement it. Keep product-scope and coverage truth, state/action guards, fake services, data preservation, accessibility and actual UI verification in core. Move only platform techniques that are not already expressed in the starter to the existing motion/reference as appropriate. Do not copy all starter code into prompt. |
| `task:investigation` | 2,782 | 1,800 | 35% | Merge Plan by lane, phase gates, continuation condition and subsection/checklist repetitions into a short lane-specific procedure and one output schema. Keep code-path tracing, AC→check map, read-only investigation boundary, pending decisions and audited-revision approval. Familiar Standard and Lightweight should load only the minimal relevant plan guidance. |
| `codex-collaborator` | 2,781 | 1,800 | 35% | Move stable shared lane/approval, evidence, retry and review policies to the canonical contract (do not duplicate all of `task`). Make the SKILL a dispatcher/orchestration policy: invocation trigger → choose owner/lane → dispatch/accept evidence → recovery. Keep routing, authorization, other-vendor review, pending job and effective model safeguards. Minimize repetitive model/config advice and the always-load routing behavior. |
| `task:review-fixes` | 2,704 | 1,700 | 37% | Put disposition vocabulary and review terminal-state rules in the shared review section; consolidate repeated stop/approval/gate/verification rules with implementation. Retain independent validation of findings, evidence-based disputes, protected paths, regression tests, no unauthorized expansion and exact recheck obligations. Keep necessary record-only fix behavior; make the report use the record rather than a second full template. |
| `task:definition` | 1,860 | 1,300 | 30% | Use a concise cold-read spec contract, lane-selection rule, consequential-question gate and one developer brief; combine duplicate readiness and self-check lists. Keep developer authorization, significant decisions, explicit scope, observable acceptance criteria and failure cases. Do not remove the ability to ask one material question. |
| `architecture` | 1,660 | 1,300 | 22% | Shorten the mandated mobile-oriented output description; applicable sections, stable IDs and technology-neutral architecture rules are enough. Keep ADR approval provenance, boundaries, security, important constraints and enforcement mapping; add the approval fix (H6) even if budget rises. |
| `visual-design` | 1,608 | 1,400 | 13% | Already reasonably compact. Combine overlapping design-quality and inspect/refine advice, avoid repeated visual anti-pattern catalog. Preserve visual craft, real render inspection, accessible interactions and changed-behavior evidence. Do not turn it into a generic one-paragraph design prompt. |
| `milestone-planning` | 1,328 | 1,100 | 17% | Remove repetition between Ground rules, plan process, output structure and Self-check. Preserve stable traceability, dependency DAG, vertical slices, early foundational decisions, verify/CI/rollback setup and exit criteria. |
| `docstail` | 963 | 900 | 7% | Low priority. It is already coherent and proportionate; avoid rewriting healthy prose just to meet a target. Add a short workflow/agent-instructions audit branch (finding M6) if requested. No need for more reference files. |
| **Total** | **25,983** | **17,700** | **32%** | Indicative only. |

### 8.3 Supporting Markdown files — shorten what agents load, not everything

| File (within plugin) | Current words | Proposed budget | Recommendation |
|---|---:|---:|---|
| `task/references/workflow-contract.md` | 1,188 | ~1,200 | Keep one canonical shared contract containing project-doc resolution, states, lane/approval, review, Plan/Verify/Handoff/Packet/Runs/Retry rules. Consolidate repeated semantics; this file may need to grow modestly to close X5. Keep stable section IDs and read specific sections. |
| `codex-collaborator/.../references/workflow-contract.md` | 1,188 | ~1,200 | Generated/copied packaged equivalent, not a second editable policy. Independently installed plugins need local references: retain a byte-identical copy rather than a broken cross-plugin symlink. Automated drift check. If contract is split, budget and compare the combined shared references in both packages. |
| `codex-collaborator/.../references/prompts.md` | 1,605 | ~1,250 | Keep a common envelope and only phase-specific fields. Checkout, scope, verification, review inputs/outputs and Handoff ownership should not be independently paraphrased differently across templates. Resolve shared policy into compact necessary dispatch instructions; do not assume the receiving vendor can read the launching skill. Never cut the immutable evidence/scope/sandbox/retry payload required by the dispatched agent. |
| `codex-collaborator/.../references/codex-integration.md` | 863 | ~650 | Keep integration-specific CLI flags, prerequisites, route selection, `--wait`/pending/unknown result, session IDs, invocation failures and status recovery. Move generic workflow semantics to the shared contract; make AC-aware rescue the necessary review route and native review optional. Read at dispatch or recovery only. |
| `codex-collaborator/.../references/models.md` | 543 | ~400 | Keep effective model resolution, developer bans, stage-dependent effort, Controlled review/recheck requirements. Remove the unverified practitioner model-strength anecdotes (46–57) from operational context or relocate to a maintainer note if needed. Implement safe model/effort validation in the hook, not duplicate prose. Resolve actual effective settings at spawn; do not promise per-stage defaults not implemented. |
| `codex-collaborator/.../references/evidence.md` | 319 | ~300 | Already compact. Keep route-specific checkout/evidence recovery steps and scratch baseline safety; reference shared candidate/packet syntax rather than duplicating it. Never shorten this at the cost of trustworthy evidence. |
| `codex-collaborator/.../references/visual-design.md` | 414 | ~320 | Keep three distinct checks (behavior, render fidelity, code review), a compact distilled per-slice spec and necessary handoff prompt; do not load visual references for non-UI tasks. Remove repetitive role/model guidance where shared policy covers it, preserve developer choice and minimum review safeguards. |
| `codex-collaborator/.../references/evals.md` | 1,786 | 1,786+ | Preserve all 43 current case definitions. It is explicitly maintainer-only when changing the skill, so shortening it has little normal-run value. Prefer stable case IDs, executable fixtures and a test harness as cases mature. Do not count removing cases as optimization. |
| `requirements-prototype/.../references/motion.md` | 640 | ~500 | Keep tested code recipes or point to the exact starter symbols that implement them. Read only when animation is changed. Preserve focus, clipping, Back/Forward, reduced motion and interaction checks; retain working examples where they prevent bugs. |
| `visual-design/.../references/identity.md` | 234 | 234 | Leave unchanged unless demonstrated redundancy is found. Specialized optional reference is already short. |
| **Supporting references total** | **8,780** | **~7,840** | Around 11% illustrative net reduction, preserving eval cases; no strict cap. |

**READMEs:** Root `README.md` (395 words), collaborator README (204) and Docstail README (241) are already reasonably short. Keep them. `plugins/task/README.md` (1,064 → ~850 words) can use a compact usage table and link to canonical lane/evidence sections rather than duplicating those paragraphs. Its acceptance scenarios must remain testable and discoverable; do not simply delete them. The 7 `workflow-improvements/*.md` files (27,600 words) are historical design decisions, reviews, plans and workflow versions. Keep them as audit/maintainer history, not normal agent instructions. Do not rewrite or delete v0/v1/v2 to achieve a runtime token target. Link the current authoritative workflow; mark historical versions and prior findings clearly. Never have agents read all three workflow versions for a routine task.

### 8.4 Concrete duplication and context-loading findings

| ID | Evidence on reviewed snapshot | Smallest useful correction |
|---|---|---|
| S1 | All five task skills contain a byte-for-text identical 69-word `Where project docs are` bullet (`definition:22`, `investigation:20`, `implementation:20`, `review:27`, `review-fixes:28`). 345 words of source for one rule; README also explains lookup. Several planning skills independently describe the same resolver. | Centralize the task family rule (one shared `Project docs` section, with a pointer in each skill). Keep the PRD source, explicit AGENTS.md location, root/docs precedence and conflicting-copy question unchanged. For standalone skills that cannot load the sibling plugin, use a small self-contained equivalent or generated package copy, not a cross-plugin dependency. This saves at most 276 source words before links, not 276 tokens per invocation. |
| S2 | In `task:implementation`, core preconditions, lane and review triggers reappear across lines 24–34, 40–53, 115–128 and 148–161. `task:review` contains ground rules, what to look for, verdict rules and self-check (29–75, 151–175); overlapping concerns recur in `review-fixes`. | One authoritative per-phase procedure and shared review/verification section. Keep a short purpose-built terminal check for dangerous omissions; remove checklist items that perform no additional verification. Convert deterministic checks to a command, and preserve independent reviewer coverage of behavior, tests, scope and downstream callers. |
| S3 | `task` and collaborator repeat lane, approval/stop and review definitions in their own skill text even though the shared contract is byte-identical. Their semantics diverge (H2/H3/M1). | Fix semantics before merging them into the contract. Keep phase/host-specific decisions local; the shared rules must be identical across packages. Preserve precedence for repository policy, developer authorization and non-waivable safeguards. |
| S4 | `task:definition` always provides an outline/readiness report and halts (61,67); investigation, implementation and fixes all have separate detailed report/ self-check blocks. `codex-collaborator` normally drafts, delegates, verifies and reports. | For an explicitly authorized Lightweight/familiar Standard cycle, use a brief result plus the existing Packet/Handoff, not multiple required summaries of identical facts. Retain standalone phase output when the user explicitly requests just one phase. Stop for consequential decisions or failure. Fewer duplicated calls/results can outweigh word-count savings. |
| S5 | `requirements-prototype/SKILL.md:19–44,66–86,95–108,129–177,179–201` repeats starter wiring, layout and behavior; the working implementation is already installed in `assets/starter/`. | Make the starter the canonical example and use a short customization checklist: scope, `FLOW`/`REQS`, data/actions, layout, evidence. Retain behavioral invariants not guaranteed by the starter (observed coverage in particular). |
| S6 | `codex-collaborator/hooks/band/register.tsx:55–59` recommends loading the full skill in all implementation/review work when the band is on. `SKILL.md:31–40` lists conditional refs; prompts and models already contain useful own triggers. | Load collaboration skill only for the actual collaboration route, required other-vendor review/recovery, or explicit request. No extra vendor for routine work by default. Keep the lightweight band status line, not full orchestration context. Use a task-specific dispatch reference, then one stage template. |
| S7 | `models.md:46–57` operational reference includes unverified anecdotes on vendor strengths; `task` scope repeats stack-specific examples. | Use measured project data or an optional maintainer note; keep necessary current model policies and examples only where they change execution. Do not treat anecdotes as routing rules. |

### 8.5 Reference structure and loading policy

Keep five task entry points. Do not merge them into one enormous skill. Start with the existing shared reference; no additional framework is necessary. A possible layout **only if section-level loading and reduced duplication are demonstrably improved**:

```text
plugins/task/
  skills/{definition,investigation,implementation,review,review-fixes}/SKILL.md
  references/workflow-contract.md  # canonical policy and stable section anchors
  references/verification.md      # optional extraction if independently loaded
  references/review-contract.md   # optional extraction if independently loaded
  references/templates.md        # optional extraction for full artifact formats
```

Keep the current contract as one document with anchors if this is the leaner solution. Do not create the optional files merely to meet line counts. Copy only the shared references needed by the separately installable collaborator package; retain integration-specific files there. Ensure all links resolve **from the installed plugin packages**, not only the repository root. Do not force a dependency on another plugin to obtain basic rules. Prefer a single authoritative rule plus explicit condition to read its section; when a phase requires all rules anyway, splitting is unnecessary. Test that callers actually read required anchors before using them, rather than assuming a link is automatically loaded.

| Load condition | Minimum additional context beyond invoked skill and applicable project instructions |
|---|---|
| Lightweight single-agent | Relevant scope, verification and stop policy; short spec/check; no collaborator or full plan template unless explicitly requested or reclassified. |
| Standard familiar task | Short plan, handoff, Verify, relevant project rules and final trigger check. |
| Controlled or unfamiliar Standard | Full approval, plan audit (as required), risk, verification and review/packet sections. |
| Required final review or recheck | Review contract, pinned candidate pair, acceptance criteria, trusted evidence and applicable rules; read author summary last. |
| Actual Codex dispatch | Integration instructions, model policy, relevant envelope and exactly one stage template; resolved mandatory policy carried across boundary. |
| UI handoff or special animation/identity work | Only the matching design/prototype reference. |
| Plugin maintenance | Applicable eval cases, historical design rationale, contract drift and test instructions. These are not runtime instructions for ordinary tasks. |

Necessary authorization, independent review, blocking finding severity, negative test ownership, rollback, protected-path checks, exact evidence provenance, write/read-only boundaries, retry budget and current-base mergeability must never be treated as optional context when applicable. Where trusted enforcement exists, name the actual check and remove prose that only duplicates its behavior. Where no enforcement exists, do not delete the rule assuming an unenforced mechanism will catch it.

### 8.6 Optimization acceptance criteria and rollout

1. Fix correctness findings H2–H6 and M1 as part of related work or before deleting conflicting statements. Establish one canonical statement per invariant. Do not preserve an incorrect behavior merely to call the rewrite equivalent.
2. Inventory mandatory policies and per-phase deliverables before editing. Map each removed instruction to a retained rule, a tested deterministic gate, or a documented reason it is redundant/obsolete. Preserve skill invocation names, frontmatter routing, supported task forms and artifact compatibility unless an intentional migration is approved.
3. Pilot on `task:implementation` and `task:review`; then the other task phases and collaborator. Do supporting references and prototype/visual skills in separate bounded changes. Keep readable before/after diffs and contract-copy drift checks.
4. Check packaging and link anchors for each host; ensure a fresh agent or dispatched vendor can retrieve required policy using supported paths. Avoid loading the entire maintainer/eval/archive directory; do not re-read full docs on each minor fix when exact references suffice.
5. Run deterministic tests for known band/CI/evidence failures and relevant existing eval cases. Use historical known-defect and clean controls, lane-sensitive scenarios (Lightweight, triggered/untriggered Standard, Controlled approval/recheck, denied behavior, stale SHA and base move, blocked/resumed work, dirty worktree, missing verify), and correct/incorrect review findings. Preserve existing eval definitions, comparing behavior rather than output wording. Reject any newly introduced authorization, evidence or independence regression.
6. Measure across matched tasks before and after: input/cached/uncached tokens where available, output tokens, actual model and effort, number of skill/reference reads, duplicate reads, total agent calls, wall time, first-pass verification/review, abandoned/rework rate and human minutes. Use the existing Runs/Usage line and host usage if accessible; do not equate word reduction with token or allowance savings. Start with a few targeted high-risk regression cases, then v2's representative comparable-task pilot before claiming successful optimization. Keep shortened version only if it improves cost/latency/maintenance without reduced correctness or reliability.

**Proposed priority:** P1 unify shared rules and fix correctness/gates; P1 prune duplicate task-phase procedures, especially implementation/review; P2 shorten collaborator's operational reference paths and routing; P2 simplify prototype instructions using the starter; P3 refine supporting planning/design docs; P4 leave already-compact Docstail/identity/general READMEs alone unless a substantive improvement exists. Preserve evidence and guardrails before shaving words. If a target is impractical while retaining guarantees, revise the estimate rather than weaken controls.

**Scope of this addendum:** Measured source inventory and static duplication checks performed on the same snapshot used for the compliance review. Proposed size targets and loading redesign are recommendations, not changes to the repository; no skills or supporting files have been rewritten and no before/after runtime token or reliability benchmark has been run.

### 8.7 Selective skill splitting and internal modularization

**Recommendation:** Do not split skills solely because they are large. A skill should represent a coherent developer operation with a distinct responsibility, deliverable and authorization boundary. Prefer shortening duplicated instructions and loading conditional references over increasing the number of independently invoked skills.

| Approach | Benefit | Cost or risk |
|---|---|---|
| One larger skill | All necessary instructions immediately available | Unneeded context on smaller or specialized operations |
| Separate skills | Distinct responsibilities, narrower entry-point context | Additional routing, activation and handoff complexity; potentially another agent call |
| Small entry point with conditional references | Proportional context loading without changing invocation names | Agent must reliably load every applicable reference before acting |

#### Skill-by-skill splitting decisions

| Skill | Recommendation | Potential benefit | Reason |
|---|---|---|---|
| `task:review` | Selective split; consider a dedicated recheck | High | Full candidate review and correction-specific recheck have different inputs and outputs. |
| `codex-collaborator` | Internally modularize | Very high | Planning, dispatch, review, recovery, models and design are not required together. |
| `requirements-prototype` | Internally modularize | High | Separate conditional platform, motion, coverage and verification guidance; rely on the starter. |
| `task:implementation` | Extract conditional references | High | Keep one implementation operation; isolate optional verification and failure-recovery details. |
| `task:investigation` | Extract conditional references | Medium | Keep one investigation operation with lane-specific plan and audit guidance. |
| `task:review-fixes` | Extract conditional references | Medium | Share disposition, verification and recheck policy without adding another fix skill. |
| `task:definition` | Keep | Low | One coherent specification operation. |
| `architecture` | Keep | Low | One coherent architecture deliverable; clarify decision approval. |
| `milestone-planning` | Keep | Low | One coherent planning deliverable. |
| `visual-design` | Keep | Low | One design operation; retain existing optional identity reference. |
| `docstail` | Keep | Very low | Already compact and coherent. |

#### Task plugin: review versus recheck

Retain the five current entry points initially, as proposed in §8.5. The only additional independent task skill worth exploring is `task:recheck`:

```text
definition → investigation → implementation
                               ↓ (when review required)
                             review
                               ↓ (when corrections required)
                           review-fixes
                               ↓ (when recheck required)
                             recheck
```

This shows the available phases, not a requirement to execute each phase in a separate call or to review every Lightweight or Standard task. Continue to follow v2's lane and trigger requirements.

| Full review | Recheck |
|---|---|
| Evaluate the complete candidate against its contract | Evaluate the correction delta and affected behavior against the original findings and contract |
| Discover new findings across the applicable scope | Verify each finding's disposition, fixes and regressions, and report any new blocking issue exposed by the corrections |
| Read acceptance criteria, relevant architecture, dependencies and tests | Read the prior review, current pinned candidate, changed paths, affected dependencies/callers and necessary original criteria |
| Produce a complete independent review verdict | Produce a disposition-aware independent recheck verdict tied to the corrected candidate |

**Preferred first implementation:** preserve `/task:review recheck` and extract a conditionally loaded recheck procedure (for example, `references/recheck.md`, if warranted). Promote it to an independent `/task:recheck` entry point only if developers request rechecks independently often enough, or measurements show that separate activation materially reduces context or improves correctness. Avoid maintaining two copies of the recheck procedure. If promoted, preserve existing invocation compatibility or explicitly document and test the migration.

A narrower recheck must not weaken reviewer independence, read-only access, Controlled-lane effort, candidate/base freshness, verification, or terminal-state rules. Widen review when the correction changes scope, risk, assumptions or architectural contracts; do not allow an implementer to self-approve a required independent recheck. Keep authorization transitions and retry budgets shared with the existing workflow.

#### Codex-collaborator: one orchestrator, conditional operational modules

Keep one orchestration skill rather than creating separate skills for model selection, planning, dispatch, implementation, review, recovery and visual design. The existing `references/` structure (workflow-contract, codex-integration, models, evidence, prompts, visual-design and evals) is already close to the desired architecture. Its primary weakness is inconsistent or overly broad loading, not the lack of files.

| Operation | Necessary additional guidance (as applicable) |
|---|---|
| Lightweight single-agent task | Minimal routing and shared policy; do not activate collaborator merely because the band is on. |
| Planning | Planning contract and relevant stage prompt; audit only when required. |
| Actual delegation | Integration and effective-model policy, shared constraints, one implementation/dispatch template. |
| Independent review | Review policy, pinned evidence, appropriate reviewer model/effort and review prompt. |
| Recovery | Retry limits, evidence and integration-specific recovery procedure. |
| Visual implementation | Visual-design handoff reference only for UI-related work. |
| Plugin maintenance | Evals and historical design documents, not ordinary runtime context. |

Start by tightening the read triggers for existing files. Split `prompts.md` into planning, implementation and review templates only if the host cannot read the relevant section efficiently, and the same dispatch envelope need not be duplicated. Carry all applicable shared constraints into cross-vendor prompts; the receiving agent cannot be assumed to have loaded the caller's skill.

#### Requirements-prototype: starter-first conditional references

Keep one requirements-prototype entry point. Its responsibilities include requirements traceability, prototype creation, interaction design, platform simulation, styling and verification. Use the existing starter as the canonical working example; avoid repeating CSS and JavaScript techniques already implemented there.

Possible structure, conditional on measured need:

```text
plugins/requirements-prototype/skills/requirements-prototype/
  SKILL.md
  assets/starter/
  references/
    motion.md               # existing; only when animation changes
    coverage.md             # optional detailed requirement mapping procedure
    platform-simulation.md  # optional platform-specific techniques
    verification.md         # optional extended UI verification procedure
```

Keep mandatory scope, fake-service boundaries, state/action guards, honest requirement coverage, data preservation, accessibility and observed behavior verification in the entry point or required shared policy. Read platform-specific techniques only for the relevant platform. Extract detailed references only where the starter cannot communicate the required behavior and the content can genuinely be loaded selectively. Do not create three new files just to reduce the entry-point word count.

#### Decision criteria and validation

- **Independent skill:** directly requestable developer operation; distinct deliverable and meaningful difference in context, responsibility or authorization; capable of being invoked without requiring an artificial preceding skill call.
- **Reference:** conditional procedure, reusable rule or example that does not represent a separate developer operation. Specify exact read triggers and keep mandatory safeguards discoverable.
- **Shared contract:** canonical cross-phase policies, state transitions and artifact formats.
- **Asset:** working example or reusable template; prefer it to duplicated implementation prose.
- **Script/hook/CI:** deterministic validation and enforcement; do not introduce new infrastructure without a demonstrated need.
- **Eval:** maintainer-time regression case or fixture, not runtime context for routine tasks.

For illustration, splitting a 3,000-word skill into a 500-word entry point and five 500-word references still loads 3,000 words if all files are read. Reading only the entry point and two applicable references loads 1,500 words in that hypothetical case (50% less instructional text). This is not a measured repository benefit or a prediction of total usage.

Pilot modular loading and the review-mode separation before creating new standalone skill names. Compare full review, recheck, ordinary implementation, Controlled review and prototype tasks with/without optional features. Apply §8.6's regression and measurement criteria; additionally verify activation, installed-package reference resolution, correct selection of mandatory references, no redundant reads or agent calls, and no loss of full-review or recheck coverage. Count all newly extracted content in the §8.1–8.3 size budgets. Adopt a split only if it preserves safeguards and demonstrably improves context consumption, reliability or maintainability.

**Final splitting recommendation:** keep most existing skills; first modularize collaborator and prototype instructions and extract a conditional recheck procedure. Introduce a standalone recheck skill only if justified by actual usage. These proposed structures extend §8.5 and do not establish new mandatory workflow phases.

## Bottom line

**Do not spend the next iteration adding more workflow prose.** Complete the smallest deterministic enforcement layer and fix the cross-plugin contracts, then measure the actual workflow. The goal of v0/v2 is lower human effort and usage without increasing escaped defects, not maximal instruction coverage. The repository is a promising extension suite, but claiming full compliance today would conflate well-written agent instructions with tested controls.
