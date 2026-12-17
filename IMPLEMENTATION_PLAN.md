Requirements: PLUGIN_CRITICAL_REVIEW.md

# Plugin review implementation plan

Start with truthful prototype coverage and review evidence. Then make `task` the owner of the recorded lifecycle and `codex-collaborator` its cross-vendor dispatch adapter. Shorten prompts and remove files after the affected behavior passes regression tests. This is a plan for future changes. Plugin files and existing working-tree edits were left untouched while preparing it. [Critical review](PLUGIN_CRITICAL_REVIEW.md)

## Assumptions and decisions

| Decision | Proposed implementation assumption | Resolve before |
|---|---|---|
| Risk paths and CODEOWNERS | Honor repository-designated risk paths and explicit instructions that make owner matches Controlled. Keep owner information on ordinary matches. Record why a match escalated. | S-003, before wiring consumers |
| Legacy records and installs | Keep names, task templates, command modes, current status strings, contract anchors and read compatibility for existing records. Treat absent mandatory evidence as unknown or outstanding. Preserve authorized path-scoped commit behavior for this rollout. | S-003 |
| Independent review | Required reviews need a fresh context, enforced read-only access and reviewer provenance. Use the existing same-vendor/model rule for rechecks and Controlled effort requirement. If the route cannot prove those properties, keep the required review outstanding. | S-005 and S-009 |
| Effective CI identity | Keep local Candidate evidence and hosted merge checks as distinct records. Require hosting-policy CI at its actual revision. Carry evidence over record-only commits only after establishing equivalence of the reviewed or tested subject, with no change to its approval or verification inputs. | S-007 |
| Standalone collaborator | Keep the Claude-only package installable by itself. Use a packaged policy excerpt for shared rules and a transient handoff for repositories with no task record. Compose on the task contracts when a task record is in use, without requiring the task plugin to be installed. | S-009 |
| Capability and tooling | Use existing Git, Node and Markdown. Use a small native Node test for deterministic behavior, scratch fixtures for Git, and paired host runs for agent behavior. Confirm installed companion and hook capabilities before changing dispatch. | S-001 and S-012 |
| Telemetry and compatibility aliases | Keep current readers and fields through the first release. Changes to required Packet fields, depth aliases, and persisted settings need evidence of adoption and a migration decision. | S-015 and S-020–S-021 |

These are proposed defaults for the implementation tasks. Any change to their scope or gate semantics belongs in the relevant task record.

## Milestones

| Milestone | Priority | Tasks | Observable exit |
|---|---|---|---|
| 1. Prototype proof and baseline fixtures | P0 | S-001–S-002 | A reviewer can open the starter, reach a setup without increasing its demonstrated count, and complete an action that supplies the claimed evidence. Baseline fixtures are reusable. |
| 2. Canonical task and review behavior | P0 | S-003–S-009 | An old task resumes safely, an earlier approval cannot admit Controlled work, and stale or partial evidence cannot close a task. Standalone and combined installs agree on scope, review identity and finding disposition. An authorized dirty review detects net-zero Git deltas. |
| 3. Packaging, dispatch and authoring | P1 | S-010–S-018 | A clean install resolves every required reference. Routine tasks take the short path, dispatch respects user choices, and generated plans, architecture docs and prototypes preserve their downstream contracts. |
| 4. Remove low-value prompt material | P2 | S-019–S-021 | The evaluation corpus remains usable from maintainer docs. Docs and design deliverables pass their quality fixtures with less default context. |

## Milestone 1 · Prototype proof and baseline fixtures

### S-001 · Preserve failing cases and compatibility fixtures

`S` · Enabler · Review B1–B12 · Depends on none

- **Add** `tests/fixtures/plugin-workflows/README.md` and the minimal task, review and prototype inputs under that directory. Use small consumer-representative examples of full and one-cycle task records, a legacy review-fixes record, an audited plan updated by a waiver, and a dirty Git review. Use the collaborator [eval cases](tests/fixtures/plugin-workflows/collaborator-evals.md) for existing host scenarios. Keep fixtures and expected outcomes outside shipped skill folders.
- **Acceptance and regression tests** Reproduce the review's R1/R4/R6/R9 starter failures and dirty-Git offset in isolated fixtures. Record the expected outcomes separately from the baseline observations. Save which cases require a browser, a real host or an external companion. Verify the fixtures contain fake data and can be reset independently. Run the lightweight fixture checks before landing each dependent task.

### S-002 · Correct evidence in the prototype starter

`M` · RP1 · Depends on S-001

- **Change** `plugins/requirements-prototype/skills/requirements-prototype/assets/starter/app.js` in the `REQS` definitions and rail rendering. Keep `go` as setup and use `shows()` only for currently observable proof. For sign-in, creation and retry, either narrow the row to a visible state or expose a distinct action and verified outcome. Split the platform claim into verifiable rows or present it as an exercise. Preserve seeded preview rows, pending gaps and nonmutating jumps. Touch the skill's coverage section only if the resulting starter distinction needs a clear example.
- **Add** `tests/requirements-prototype/coverage.test.mjs` using Node's built-in runner for predicate and state-transition assertions. Keep browser interaction checks alongside the fixture instructions.
- **Acceptance and regression tests** Landing on a blank sign-in or creation form, a failed item, or a single tablet view cannot prove the wider requirement. Successful and failed submissions, retry with retained fields, and direct state previews credit only their applicable rows. Open and dismiss a confirmation, use Back/Forward, switch role and reset without losing unrelated demo data. Run `node --check`, the targeted Node test and a browser smoke of one successful and one failing journey. Verify no real service calls. Review B12.

## Milestone 2 · Canonical task and review behavior

### S-003 · Make lane and approval policy authoritative

`M` · T1 · Depends on S-001

- **Change** `plugins/task/references/workflow-contract.md`. Add one policy for lane classification, the decision test, the audited plan revision, reclassification, review triggers and readiness gates. Keep existing anchor and field contracts. **Sync** the full collaborator copy in `plugins/codex-collaborator/skills/codex-collaborator/references/workflow-contract.md` for the compatibility transition. **Update** task `skills/{definition,investigation,implementation,review,review-fixes}/SKILL.md` under `plugins/task/` to point to the owning sections, retaining each phase's action when a gate fails. Remove the unshipped “v2 §4.0” citation. Update `plugins/task/README.md` where lane behavior is described. Wiring collaborator to the canonical phase decisions is S-009.
- **Acceptance and regression tests** A docs typo stays Lightweight under broadly assigned ownership, while a designated risk path or a small pricing/auth change escalates. Record a higher lane when discovered and preserve developer authority to lower it with a reason. If B records an audited fold or waiver that followed approval of A, only approval of B admits Controlled implementation. Capture legacy lane and approval formatting in the test fixtures. Run the existing contract drift check and B1/B3.

### S-004 · Share write preflight and resume behavior

`M` · T3 · Depends on S-003

- **Change** the task workflow contract and its shipped mirror, plus `plugins/task/skills/implementation/SKILL.md` and `plugins/task/skills/review-fixes/SKILL.md`. Define legal transitions for fresh authorized work, blocked pre-commit resume, committed verification-only resume and record-only fixes. Attribute existing changes by captured evidence, stop on ambiguous overlap and preserve unrelated staged and unstaged work. Use path-scoped commits for new code and separate record commits where the workflow already requires them. Link to the shared retry history and separate expected red probes, an unavailable prerequisite, and a qualifying failed attempt.
- **Acceptance and regression tests** A fresh run cannot take ownership of an overlapping developer edit. A recorded, attributable blocked edit can resume. A verification-only resume runs against the existing Candidate and does not create a code commit. A clean record-only fix changes only the task file. After two failed attempts, changing strategy and exhausting the third qualifying attempt produces the documented Blocked handoff. Inspect the index, commits and record in a scratch repo. Review B4.

### S-005 · Pin committed reviews and name their verdict rules

`M` · T4 · Depends on S-003

- **Change** `plugins/task/skills/review/SKILL.md` and the shared contract review section. Define the committed subject for step, final and recheck modes. Resolve an existing short SHA once and use the exact commit for reads. If qualifying code has advanced, record the newly reviewed identity and the stale prior evidence. Use an enforced read-only route for required reviews and scope optional test commands to verifiable side effects. Keep reviewer identity, actual coverage, verdict and findings independently recorded.
- **Acceptance and regression tests** A step review reads its pinned revision even when live files differ. A final review cannot credit a stale check. Required review with unconfirmed reviewer provenance, mixed or missing coverage or unavailable read-only enforcement stays outstanding. A recheck with a record-only correction revisits the disposition and applicable record evidence. Capture the starting and ending checkout state for the review fixture. Review B5.

### S-006 · Keep every finding disposition tied to closure

`S` · T3, T4 · Depends on S-004, S-005

- **Change** `plugins/task/skills/review-fixes/SKILL.md`, `plugins/task/skills/review/SKILL.md` and the contract disposition section. Give each finding one disposition. Map a valid out-of-scope Blocker to `Blocked` with an owner and a closure consequence. Keep dispositions for already-fixed, disputed, deferred, blocked and unclear findings. Preserve established resolution rules, including a recorded criterion revision only where it resolves an unmet-criterion Blocker.
- **Acceptance and regression tests** A confirmed Blocker cannot disappear into Deferred or readiness. A supported `Already fixed` finding can close at the reviewed revision. An unsupported dispute or an open consequential disagreement remains visible after recheck. Every input finding ID maps once to an outcome. Exercise all six dispositions and the no-code fix path. Review B5.

### S-007 · Track dirty review snapshots exactly

`M` · C3 · Depends on S-005

- **Change** collaborator `references/evidence.md`. A committed review names the resolved revision. An explicitly requested work-in-progress review captures index, working-tree and relevant untracked state independently. Scope documented exclusions to approved record artifacts. Capture before and after the review. Fail to establish evidence if access is incomplete or attribution is uncertain. **Add** a packaged Node snapshot helper under `plugins/codex-collaborator/skills/codex-collaborator/scripts/review-snapshot.mjs` and `tests/codex-collaborator/review-snapshot.test.mjs` if native Git alone cannot express the evidence reliably across supported hosts. Keep raw developer diffs local. Report the captured identities and scope.
- **Acceptance and regression tests** Staged and unstaged edits that cancel in the net diff produce a different review identity. Test paths with spaces and unusual characters, untracked content, two worktrees at identical HEAD, a qualifying code change, and a launcher-only record update. An incomplete fingerprint cannot be used to claim a work-in-progress review remains current. Review B5 and B7.

### S-008 · Preserve first verification and exact CI evidence

`S` · T4, P0 subset of T5 · Depends on S-004, S-005

- **Change** the Verify and Runs sections in `plugins/task/references/workflow-contract.md` and its shipped mirror, plus `plugins/task/skills/{implementation,review,review-fixes}/SKILL.md` where they record or assess verification. Capture the first required result before retries, preserve the actual CI revision and distinguish pending, stale and unavailable. Land the correctness rules for closure here. S-015 handles optional telemetry and Usage.
- **Acceptance and regression tests** A later pass cannot erase the first failed verification. Missing CI does not establish a pass. Green CI on an unrelated revision cannot close a task, and existing final-review evidence carries across a verified record-only update only when its reviewed subject and inputs still match. Replay pending CI, a later fix and a PR head that changes verification inputs. Review B5–B6.

### S-009 · Give collaborator one compatible phase adapter

`M` · C1, T1 · Depends on S-003–S-008

- **Change** `plugins/codex-collaborator/skills/codex-collaborator/SKILL.md`, its `references/{prompts,codex-integration,workflow-contract}.md`, and `plugins/codex-collaborator/README.md`. Route task records through the canonical task phase contracts. Preserve explicit phase and write authorization, approved checkout, one writer, no duplicate pending dispatch, and launcher-only run logging. Require the compatible review output even when running from the packaged excerpt. Route standalone work through a minimal handoff and name distinct evidence for a dirty review. Keep required review outstanding when a host capability is absent.
- **Add or extend** B3, B5 and B8 fixtures for task-only, collaborator-only and both installed. Keep the full synced contract for this milestone if packaging of an excerpt is unproven.
- **Acceptance and regression tests** The same task produces compatible review documents and all finding dispositions in each installed configuration. A review of dirty work cannot satisfy a committed Candidate gate. A correction job cannot append the launcher's run entry. An ambiguous dispatch cannot start a second writer. Run a cold resume and one Controlled correction and recheck through the supported hosts before declaring the milestone complete.

## Milestone 3 · Packaging, dispatch and authoring

### S-010 · Validate installed policy and metadata

`M` · X1, T1 · Depends on S-009

- **Change** `README.md`, `plugins/task/README.md`, collaborator README and both packaged workflow-contract paths as needed. Keep a single source and deterministically generate only the sections collaborator needs. Stage packages with intact anchors, declare how standalone and manually copied references resolve, and keep the original paths while existing releases need them. Fix the two truncated Codex UI summaries in `plugins/{architecture,milestone-planning}/.codex-plugin/plugin.json`.
- **Add** a package check such as `tests/packaging/check-plugins.mjs`, reusing the normal Git drift check where appropriate. Read both root marketplace catalogs and the plugin manifests. Check names, versions where declared, skill locations, relative links and generated contract sections. Update manifest versions only for plugins included in a release.
- **Acceptance and regression tests** The static check detects a missing file, obsolete anchor, stale excerpt or catalog mismatch. Stage package roots and smoke explicit invocation and dependent reference reads in Claude Code, Codex and the documented Hermes/manual layout. Treat host testing as a release verification gap when a required host is unavailable. Review static release checks and B8.

### S-011 · Shorten definition and investigation

`M` · T2 · Depends on S-003, S-009

- **Change** `plugins/task/skills/{definition,investigation}/SKILL.md` and `plugins/task/README.md`. Use one field map, preserve developer field ownership and decision traceability, and make the outline or stop conditional on a material open decision, a requested checkpoint or the repository workflow. Keep continuation only with existing authorization and a satisfied lane gate. Move the optional developer brief to human usage docs if retained.
- **Acceptance and regression tests** Complete a well-specified one-line task definition without an extra approval loop. Keep an unresolved authorization or scope choice visible with the work it blocks. In unattended mode, write only authorized, unambiguous fields. Preserve the selected task template, AC IDs and Controlled negative/rollback coverage. Review B1–B3.

### S-012 · Resolve effective dispatch settings once per eligible route

`M` · C2, C4 · Depends on S-009

- **Change** collaborator `references/{models,codex-integration}.md` and the dispatch instructions in its main skill. Define precedence for explicit choice, recorded reviewer model, stage requirements, band and configured defaults. Record observed effective model and effort. Keep the required review outstanding when settings or capabilities cannot be established. Retain the proven companion route until another supported route satisfies checkout, read-only and result contracts.
- **Acceptance and regression tests** Validate an explicit override, original-reviewer recheck, required effort, unknown config and model-policy rejection against installed behavior. Verify working directory and terminal result in a checkout with spaces, and verify pending recovery avoids concurrent writes. Review B7.

### S-013 · Use one dispatch envelope and one stage insert

`M` · C2 · Depends on S-010, S-012

- **Change** collaborator `references/{prompts,codex-integration}.md` and its skill's reference routing. Keep one envelope for checkout, authorization, read-only status, evidence, check commands and returned outcome. Select a bounded insert for the requested stage. Preserve retry history and first verify for writes, and verdict plus reviewed identity for reviews. Remove local-plan and Lightweight templates after confirming their callers can use the small task or standalone path.
- **Acceptance and regression tests** Inspect rendered write, recovery and review prompts for correct flags and scope, and verify independent stages receive the required context without the full template catalog. Compare model and tool outcomes against the baseline. Review B5, B7 and B8.

### S-014 · Stop the band from routing unrelated prompts

`S` · C4 · Depends on S-012

- **Change** `plugins/codex-collaborator/hooks/band/register.tsx`, its `register.test.ts`, the collaborator skill and README. Remove the general skill-load directive from ordinary prompts. Keep the band toggle and settings injection at eligible boundaries. If an ordinary prompt needs settings for live controls, send values only. Document the direct command scope.
- **Acceptance and regression tests** Existing on/off, restored mode migration, explicit model and effort behavior, and unrelated Bash pass-through still work. Ordinary local tasks do not load collaborator because of the band. Eligible dispatches observe a recent setting change. Run the hook suite and supported terminal/desktop smoke. Review B1 and B7.

### S-015 · Derive Usage and Packet from durable evidence

`M` · T5 · Depends on S-008–S-010

- **Change** the canonical `workflow-contract.md` and its generated excerpt, task `skills/{implementation,review,review-fixes}/SKILL.md`, and collaborator record instructions. Specify one event per eligible invocation or dispatch, using an available stable job ID to deduplicate. Preserve the contract's append-only history and a fallback for old records. Compute Usage and first pass from captured observations, and render one closure Packet. Preserve existing required fields until a deliberate compatibility decision.
- **Acceptance and regression tests** Interrupt and retry result handling. There is one launcher-owned event per run, the first failure survives a later pass, and pending CI only resolves using its named revision. Record-only changes preserve earlier run history. Verify compatibility by rendering a Packet from existing fixture records. Review B6.

### S-016 · Simplify milestone plans while preserving traceability

`S` · M1 · Depends on S-011

- **Change** `plugins/milestone-planning/skills/milestone-planning/SKILL.md`. Keep the `Requirements:` pointer, existing requirement and story/AC IDs, dependency order and deferral reasons. Use one requirement index in new plans. Keep the user's established format on updates. Make foundation work and outline approval dependent on the project's actual needs and decisions.
- **Acceptance and regression tests** Update an existing CLI or backend plan and draft a mobile plan. Both order prerequisites before dependent stories, preserve existing IDs, name observable milestone exits and keep a missing consequential choice provisional. Verify downstream task and prototype consumers can find the requirement source. Review B2 and B9.

### S-017 · Simplify architecture docs with stable cross-links

`S` · A1 · Depends on S-016

- **Change** `plugins/architecture/skills/architecture/SKILL.md`. Preserve existing section anchors, rule IDs and ADR statuses. For new docs, keep a small core of drivers, boundaries, rules and decisions. Include platform, sync, data, migration and other guidance where relevant. Identify existing enforcement, a proposed check or manual review. Keep unapproved ADRs Proposed.
- **Acceptance and regression tests** Model a mobile app and a CLI or backend using a real fixture plan. Verify existing accepted ADRs and links are preserved, an unresolved decision remains provisional, and downstream tasks can cite applicable architecture rules. Review B9.

### S-018 · Make starter customization selective

`M` · RP2 · Depends on S-002

- **Change** `plugins/requirements-prototype/skills/requirements-prototype/SKILL.md` and add a compact `references/starter-customization.md` under the same skill directory. Keep a lightweight existing-edit path and a new-build path that copies the tested starter and reads only touched symbols. Remove default device chrome or failure states where scope excludes them. **Remove** `references/motion.md` once an inbound-link/install scan and rendered regression checks confirm the starter's existing movement and reduced-motion behavior suffice. Keep the three starter assets, with focused changes only if the behavior tests call for them.
- **Acceptance and regression tests** Perform a small patch to an existing prototype without scaffolding a replacement, then build a fresh scoped demo from the starter. Check coverage invariants, role switching, mid-form redraw, history, short windows, focus and reduced motion. Verify the optional customization reference loads only where needed. Review B11–B12.

## Milestone 4 · Remove low-value prompt material

See the [Milestone 4 regression fixtures](tests/fixtures/plugin-workflows/milestone-4.md) for scenarios and verification results.

### S-019 · Separate maintainer evals and UI dispatch instructions

`S` · C5 · Depends on S-010, S-013

- **Move** collaborator `references/evals.md` to `tests/fixtures/plugin-workflows/collaborator-evals.md`. Update `README.md` and the plugin README's maintainer pointers. Remove the eval link from normal runtime routing. Fold the collaborator UI handoff's per-slice spec, interaction checks and fidelity evidence into the relevant `prompts.md` insert, then **remove** collaborator `references/visual-design.md`.
- **Acceptance and regression tests** All 43 baseline cases remain locatable, with fixture expectations intact and no broken runtime links. UI dispatch carries fidelity, behavior and code-review evidence where appropriate. A narrow or non-UI task does not load the insert. Review B8 and B11.

### S-020 · Reduce Docstail to its editing and audit boundaries

`S` · D1 · Depends on S-011, S-017

- **Change** `plugins/docstail/skills/docstail/SKILL.md` and its README. Keep factual vs normative ownership, read-only audit, smallest complete edit, affected link checks and truthful reporting. Remove repetitive ladder and mode prose. Retain explicit opt-out and recognize legacy depth requests during the transition. Link shared installation instructions from one place.
- **Acceptance and regression tests** A docs-only audit writes nothing. Editing a policy conflict flags the owning decision. A later unrelated request does not inherit a prior depth instruction. Test routing from architecture maintenance and a doc-only correction. Review B10.

### S-021 · Keep visual craft in the entrypoint and load detailed UI checks when needed

`S` · V1 · Depends on S-018, S-019

- **Change** `plugins/visual-design/skills/visual-design/SKILL.md`. **Add** `plugins/visual-design/skills/visual-design/references/ui.md` for detailed state, platform and accessibility checks. Keep `references/identity.md` conditional and retain approved-design fidelity, render inspection and honest reporting when tools are absent.
- **Acceptance and regression tests** Compare a focused UI edit, substantial UI, identity work and a print or graphic deliverable. Check interaction, focus and reduced motion on rendered UI, and sizes/formats for identity or print. A poster does not load UI guidance. Unavailable rendering is reported accurately. Review B10–B11.

## Regression execution and release sequence

1. **Baseline once, replay per change.** Record working-tree source and dependencies, fixture inputs, expected outcome and observed output. Use scratch Git worktrees or disposable repositories. Save the relevant Git state and actual check results. Avoid running real external jobs as part of deterministic fixture tests.
2. **Check deterministic paths in every affected change.** Use Node syntax, focused `node --test` files, Git snapshot fixtures, JSON/link and contract drift checks, and the existing Claude hook test command where the host is installed. Exercise browser interactions for claims about rendering or human-visible behavior.
3. **Pair behavior runs for prompt and gate changes.** Match host, models, settings and fixture inputs. Use fresh contexts. Run consequential or ambiguous cases at least three times per changed path. Compare actual file writes and Git state, stage and reviewer identity, finding dispositions, verified evidence, command and job counts, and context read ranges. Mark unavailable runtime surfaces with the exact gap.
4. **Gate the combined P0 release.** Ship the prototype correction independently when its fixture and smoke pass. For the coordinated task/collaborator semantic release, check task-only, collaborator-only and combined installs, including old task records and matching policy copies. Raise a version and update the applicable catalog together for each releasing plugin. Save the failure cases as release evidence.
5. **Protect existing records on rollback.** Retain compatibility readers and packaged contract paths through the change. If a P0 behavior regresses, revert the affected compatible release slice and mark unsupported closure evidence outstanding. Keep append-only run entries and Git history. Release later prompt reductions only after their fixture results meet the quality floor. Measure actual loaded input separately from the review's estimated 55.9k → 31.6k shipped-token budget.

## Review finding traceability

| Priority | Findings | Implementation tasks |
|---|---|---|
| P0 | RP1 | S-002 |
| P0 | T1 | S-003, S-009 |
| P0 | T3 | S-004, S-006 |
| P0 | T4 | S-005, S-006, S-008 |
| P0 | C1 | S-009 |
| P0 | C3 | S-007 |
| P1 | T2 | S-011 |
| P1 | T5 | S-008 for closure-critical evidence, S-015 for reporting |
| P1 | C2 | S-012, S-013 |
| P1 | C4 | S-012, S-014 |
| P1 | M1, A1 | S-016, S-017 |
| P1 | RP2 | S-018 |
| P1 | X1 | S-010 |
| P2 | C5, D1, V1 | S-019, S-020, S-021 |

**Deferred from this rollout.** Changing the current public command surface, removing automatic local commits for Lightweight tasks, rewriting historical records, adding a new CI provider, or swapping the upstream companion interface without passing the current route's capability tests.
