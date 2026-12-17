# Critical review of the agent-extensions plugins

## 1. Executive summary

This repository ships eleven skills in seven plugins. Six plugins are registered for both Claude Code and Codex. `codex-collaborator` is registered only for Claude Code. The review covers the working tree of `workflow-verify-usage` at `06e7834` on 2026-12-17, including the existing collaborator 0.7.2 edits. It uses [REPOSITORY_ANALYSIS.md](REPOSITORY_ANALYSIS.md) as a map and the working-tree source as evidence.

1. **Make `task` the owner of the task lifecycle.** `codex-collaborator` should adapt that lifecycle to cross-vendor dispatch. The two currently make different decisions about which changes belong to a review, what a finding can resolve to, and when closure is valid.
2. **Resolve candidate and closure semantics before cutting prompts.** Candidate identity, Controlled approvals, review independence and evidence freshness carry most of the workflow's value. Recovering a blocked step, handling pending CI, and accounting for a confirmed blocker currently require the agent to reconcile rules scattered across files.
3. **Fix the prototype's coverage signal before reusing its starter more widely.** A Node probe confirmed that several starter rows report evidence before the behavior has happened. Keep the starter as the executable source for reusable mechanics and remove the parallel prose implementation.
4. **Reduce default loading and approval friction.** Narrow collaborator activation, remove repeated authoring instructions and report formats, and make plan previews and specialist references conditional. Preserve the artifacts and identifiers that downstream skills consume.

The proposed point budget is **55.9k → 31.6k estimated tokens** across shipped instruction files, a **43% reduction**. It includes moving 2.6k of maintainer eval instructions out of the shipped skill tree. The reduction in runtime instruction inventory after excluding those evals from both sides is about **41%**. These are design budgets. First-turn, per-invocation, and child-job context need separate measurements.

## 2. Current plugin quality assessment

Ratings describe the instructions and code present in the checkout. Behavioral results require agent or browser execution except where this review ran a focused check. **Task correctness** is the ability to reach the intended functional result. **Instruction compliance** is the likelihood that an agent can resolve scope, permissions and competing rules. **Output quality** covers the usefulness and fidelity of the deliverable. **Reliability** covers repeatability, recovery and honest evidence. **Context efficiency** covers when information is loaded. **Maintainability** covers ownership and what must change together.

| Plugin | Task correctness | Instruction compliance | Output quality | Reliability | Context efficiency | Maintainability |
|---|---|---|---|---|---|---|
| `task` | Strong task and AC contract | Mixed on lane escalation, stop paths and writer ownership | Strong artifacts, repeated chat and record content | At risk around recovery, CI, dispositions and checkout evidence | Poor for routine steps and rechecks | Poor, policy repeated across five phases and collaborator |
| `codex-collaborator` | Useful cross-vendor execution, mixed review bases | Mixed across band, model rules and dispatch routes | Useful substantiation, weaker handoff compatibility | At risk across external command updates and partial job outcomes | Poor when band broadly invokes it and common references accumulate | Weak, second lifecycle plus an internal upstream command |
| `milestone-planning` | Strong for greenfield app plans, uneven for existing systems | Mixed on assumption handling and outline approval | Traceable, with redundant views that can diverge | Mixed for updates and non-app milestones | Moderate | Moderate, one file but a rigid output contract |
| `architecture` | Strong traceability, mobile-specific defaults | Mixed on binding decisions and enforcement requirements | Checkable rules, often overstructured | Mixed for provisional, non-mobile and existing architectures | Moderate in the skill, poor if generated docs fill every section | Moderate, stable IDs help while fixed sections raise update cost |
| `docstail` | Strong | Strong scope boundaries, ambiguous depth persistence | Strong evidence and useful edits | Good by inspection, no runtime eval evidence | Moderate | Good, self-contained |
| `visual-design` | Strong craft and rendering criteria | Strong scope preservation, diffuse discovery | Strong across visual work when render tools are available | Good fallback reporting, no demonstrated workflow eval | Moderate, identity gated but digital and print directions share the base prompt | Good ownership, some overlap with prototype and collaborator |
| `requirements-prototype` | At risk from misleading coverage predicates | Mixed between quick-start defaults, source scope and existing code | Useful review rails, misleading evidence in some starter rows | Good structure, syntax-only baseline misses behavioral defects | Poor, implementation prose duplicates starter behavior | Mixed, reusable runnable asset with two prose specifications |

The repository map gives a useful inventory. The source clarifies several consequential details. Collaborator's contract has identical bytes, but the contract does not contain lane definitions, review triggers or disposition rules. Those are repeated outside it. Collaborator's `evals.md` is maintainer-triggered. Prototype motion is optional despite the main skill also describing it as the expected frame behavior. Markdown links and anchors checked here resolve inside the checkout. The shipped prose reference to “v2 §4.0” has no shipped target, and independent installation of `task` still needs the extra copy documented by the root README.

## 3. Per-plugin findings

### Task

**T1 · P0 · Put lane and closure policy in one place.**

The current contract covers Plan, Verify, Handoff, Packet, Runs and Retry budget. Lane classification lives in definition, the audited-revision gate is restated in investigation, implementation and review, and review triggers include an unshipped “v2 §4.0” reference. Risk-path matches can mean a blanket escalation even when the path is merely owned. A repo with comprehensive CODEOWNERS could turn a docs typo into Controlled work. Centralize a concise lane table, decision test, audited revision, reclassification action and review/closure rules. Define how a repository designates risk-bearing CODEOWNERS entries and preserve any explicit stricter local policy. Use short phase pointers and a small generated host-local excerpt for collaborator. Preserve the prior ability to lower a lane with a developer decision on record.

- **Estimate** 111 lines and 910 tokens across the two policy copies, with the phase savings attributed to T2–T4 and C1.
- **Quality impact** correctness ↑ consistent lane · compliance ↑ one approval rule · output ↑ consistent gates · reliability ↑ fewer contradictory stop and close decisions · context ↑ selective policy · maintainability ↑ single authoring source.

- **Regression risk and validation.** High. Validate with B1, B3, B5 and packaging S1. [Contract](plugins/task/references/workflow-contract.md#L1) · [Definition lane rules](plugins/task/skills/definition/SKILL.md#L37) · [Implementation gate and triggers](plugins/task/skills/implementation/SKILL.md#L42) · [Review lane check](plugins/task/skills/review/SKILL.md#L57) · [Collaborator triggers](plugins/codex-collaborator/skills/codex-collaborator/SKILL.md#L198)

**T2 · P1 · Reduce definition and investigation to their phase decisions.**

Definition calls the initial description the only scope source while it also accepts scope traced to cited docs. It requires a chat outline and stop even for a complete one-line task, then repeats the output contract in inputs, ground rules, process and self-check. Investigation's unattended branch appears after stop conditions that include missing authorization and material contradictions. Its long example tables and report repeat the plan schema. Define the scope source as the explicit request plus adopted requirements and confirmed answers. Write a requested definition directly when the inputs are complete. Ask only when a material decision is required and record what it blocks. Make unattended partial writes explicit and dependent on authorized, unambiguous fields. Keep AC traceability, phase field ownership, negative and rollback criteria for Controlled work, and the continuation gate. Put the optional developer brief in human usage docs or drop it if unused. Use one field map and one compact result format.

- **Estimate** 116 lines and 3,270 shipped tokens.
- **Quality impact** correctness ↑ clearer scope and dependencies · compliance ↑ explicit unattended behavior · output ≈ with stable fields · reliability ↑ fewer unnecessary pauses and unsafe fallback interpretations · context ↑ · maintainability ↑.

- **Regression risk and validation.** Medium, mainly existing expectations for interactive outlines and legacy templates. Validate with B1 and B2. [Definition inputs and rules](plugins/task/skills/definition/SKILL.md#L14) · [Definition outline and brief](plugins/task/skills/definition/SKILL.md#L51) · [Investigation stops and continuation](plugins/task/skills/investigation/SKILL.md#L52)

**T3 · P0 · Give implementation and review fixes one write and verification procedure.**

Implementation's start guard stops on uncommitted changes in targeted files, but its blocked-resume paragraph lets a later run continue recorded edits. Review fixes takes a different approach, checking for unrelated dirty files and borrowing the commit procedure from another skill. Its rule for out-of-scope findings says to defer them, while the disposition rule forbids deferring confirmed Blockers, and the statuses for out-of-scope Blockers are left implicit. Replace these with one explicit preflight and state transition for fresh work, resuming attributable edits, overlaps of uncertain ownership, verification-only resumes and record-only fixes. Map valid out-of-scope Blockers to `Blocked` with an owner and preserve their closure effect. Keep path-scoped Git writes, before/after evidence and own-field updates. Preserve the code/record commit split for attributable code changes in the first refactor. Delete placeholder commits and duplicate running checks where the current Candidate and applicable cadence already supply the evidence. As a follow-up, test whether automatic step-level record commits justify their cost on Lightweight work. Keep historical records readable.

- **Estimate** 108 lines and 4,304 tokens across the two skills, including their repeated report and self-check content.
- **Quality impact** correctness ↑ attribution and Blocker handling · compliance ↑ scoped writes · output ↑ clearer statuses · reliability ↑ reproducible resume · context ↑ · maintainability ↑ shared procedure.

- **Regression risk and validation.** High, especially stale evidence, pre-existing edits, staged work and one-cycle compatibility. Validate with B3–B5. [Implementation preflight and resume](plugins/task/skills/implementation/SKILL.md#L39) · [Implementation commits](plugins/task/skills/implementation/SKILL.md#L99) · [Review-fixes dispositions and write preflight](plugins/task/skills/review-fixes/SKILL.md#L30)

**T4 · P0 · Make review modes choose a snapshot, checklist and verdict.**

The review starts with nine broad review topics plus lane rules even when recheck is limited to corrected hunks. The setup resolves an exact Base/Candidate but uses a mixture of committed code and working-tree files unless every connected source is read at the Candidate. Its read-only rule allows existing tests, while a final status comparison detects file changes only after they happen. Define small mode-specific inputs and verdict requirements. Read all cited repository evidence at the pinned revision, or use a clean matching checkout. Run commands only when the environment enforces the required read-only boundary and the check can run without modifying its subject. Otherwise grade recorded evidence and disclose the gap. A diff cannot establish that the launcher used an independent reviewer. Keep reviewer identity, coverage, structured findings, content-bound evidence and verdict as separate fields. Compress the example and remove overlapping issue taxonomies. Return one reusable review document and a short pointer/count summary.

- **Estimate** 76 lines and 2,487 tokens.
- **Quality impact** correctness ↑ correct revision and coverage · compliance ↑ read-only operation · output ↑ more actionable verdict · reliability ↑ fewer false passes · context ↑ recheck scope · maintainability ↑ one mode table.

- **Regression risk and validation.** High if partial reviews, mandatory low-severity correction, or the document parser's expected fields change implicitly. Validate with B4 and B5. [Review authorization and ground rules](plugins/task/skills/review/SKILL.md#L26) · [Snapshot and modes](plugins/task/skills/review/SKILL.md#L64) · [Verdicts and output](plugins/task/skills/review/SKILL.md#L148)

**T5 · P1 · Treat reporting as a projection of durable evidence.**

The contract calls for an append-only `Runs:` list and recomputation of `Usage:`. It ties merge CI to the exact Candidate even where the hosting service tested a distinct record-only PR head. It also says first pass is `yes` after the first required verify passed, while the launcher and Packet must distinguish a missing first result, pending CI and a later rerun. Implementation captures first verify after committing but its recording instructions give no explicit pre-fix persistence point. Separate candidate verification from merge CI and record the actual tested SHA or tree, the workflow-relevant delta, and the required CI policy. Store or return the first observation before retrying. Keep the launcher the sole owner of run events, using a dispatch ID when available for deduplication and a defined fallback when it is absent. Treat terminal verdict and coverage as separate values. Keep the evidence for every retry at the same failure, while excluding expected red probes and unavailable prerequisites that were simply rechecked. Treat Packet as one closure rendering. Make human-minutes and other reporting-only fields opt-in for new templates if current usage justifies them, and preserve existing fields during migration.

- **Estimate** covered by T1 and T3–T4, zero additional savings booked.
- **Quality impact** correctness ↑ current evidence · compliance ↑ clear ownership · output ↑ reproducible Packet · reliability ↑ interrupted and repeated-run accounting · context ↑ fewer refreshes · maintainability ↑ one derivation.

- **Regression risk and validation.** High for teams consuming the existing strings. Validate with B4–B6. [Workflow Verify, Packet and Runs](plugins/task/references/workflow-contract.md#L29) · [Verification and record sequence](plugins/task/skills/implementation/SKILL.md#L63)

### Codex collaborator

**C1 · P0 · Replace the second task workflow with a dispatch adapter.**

The skill has eight local plan sections, reviews the combined committed/staged/unstaged/untracked delta, and records corrections as `fixed`, `disputed` or `deferred`. Task's review is commit-pinned and its six dispositions include `Blocked`, `Already fixed` and `Unclear`. A collaborator correction can therefore provide an incomplete record for a task recheck. Keep the useful vendor roles, authorization binding, one writer, scoped prompt, evidence collection and independence check. For a task record, use the canonical task phase contracts and reviewed revision; make collaborator the launcher, including the single `Runs:` writer and phase result handoff. For an explicitly requested review of work in progress, use an identified snapshot with honest coverage, without marking a committed task Candidate reviewed. In repos without a task workflow, use a small transient handoff with objective, scope, checkout, checks and outcome. Keep standalone installation working through a small packaged slice of the same policy. Avoid requiring the agent to dispatch a second lifecycle or silently convert work-in-progress findings into committed review results.

- **Estimate** 166 lines and 2,304 tokens in the main skill, with policy and references counted separately.
- **Quality impact** correctness ↑ phase and snapshot agreement · compliance ↑ clear roles · output ↑ interoperable findings · reliability ↑ consistent rechecks · context ↑ shorter common path · maintainability ↑ removes parallel lifecycle.

- **Regression risk and validation.** High for stand-alone installs and mixed author histories. Validate with B3–B6 and B8. [Collaborator planning and dispatch](plugins/codex-collaborator/skills/codex-collaborator/SKILL.md#L98) · [Collaborator review and corrections](plugins/codex-collaborator/skills/codex-collaborator/SKILL.md#L186) · [Task dispositions](plugins/task/skills/review-fixes/SKILL.md#L33)

**C2 · P1 · Keep one dispatch recipe, one envelope and a few phase inserts.**

The integration guide tells agents to load it before every dispatch or job handling. The prompts re-explain flags, retries, verify, Handoff and ownership, and give full templates even for Claude doing local plan synthesis. The model guide's default table recommends per-stage effort, but rule 4 normally leaves flags unset, so configured defaults can differ from recommendations and even from required high effort. Keep checkout confirmation, explicit write access, foreground result or owned background completion, the current result schema, and verification/pending-job handling. Make the actual effort/model precedence explicit and treat required review constraints separately from preferences. Keep compatibility facts about the installed companion and the pin or probes in one integration reference. Prefer one shared prompt envelope and a small stage insert read by heading. Remove the local plan-synthesis and Lightweight templates and stock review command tutorials from runtime instructions. Use the supported upstream interface if it can meet checkout, sandbox and result requirements. If the private command remains necessary, keep the adaptation isolated and test that interface on upgrades.

- **Estimate** 174 lines and 2,107 tokens across three references.
- **Quality impact** correctness ↑ actual dispatch parameters · compliance ↑ one eligibility check · output ≈ with the envelope retained · reliability ↑ fewer drift points · context ↑ smaller stage reads · maintainability ↑ isolated upstream dependency.

- **Regression risk and validation.** High if quoting, checkout binding, job lifecycle or original review identity is lost. Validate with B5 and B7. [Integration invocation and lifecycle](plugins/codex-collaborator/skills/codex-collaborator/references/codex-integration.md#L16) · [Prompt envelope and templates](plugins/codex-collaborator/skills/codex-collaborator/references/prompts.md#L16) · [Model rules and defaults](plugins/codex-collaborator/skills/codex-collaborator/references/models.md#L13)

**C3 · P0 · Use an exact review identity and load dirty-tree procedures only when needed.**

The guide's work-in-progress fingerprint hashes the net `git diff HEAD` plus untracked content. A scratch Git fixture confirmed that the net diff and untracked list match the clean baseline when staged and unstaged changes offset each other, even though each delta is nonempty. Meanwhile, SHA or fingerprint changes from writing a review or updating the task record can invalidate the launcher's own result. Use the pinned revision for committed reviews. For authorized work-in-progress reviews, capture scoped index and working-tree states separately, include relevant untracked content, and identify the review artifact or record paths separately from code under review. Treat the snapshot as stale when the reviewed subject changes. Preserve permission and provenance checks for overlapping edits, and escalate only uncertain attribution. Keep clean-checkout preflight as a few lines in the adapter. Read the capture recipe only for dirty or disputed snapshots.

- **Estimate** 24 shipped lines and 104 tokens net, with up to 724 estimated tokens removed from clean-path reference loading.
- **Quality impact** correctness ↑ review subject · compliance ↑ safe read-only scope · output ↑ honest coverage · reliability ↑ detects relevant snapshot changes · context ↑ clean jobs skip advanced evidence · maintainability ↑ one recipe.

- **Regression risk and validation.** High if an exclusion hides changed code or filenames/content are incompletely captured. Validate with B5 and B7, including index/worktree offsets and a launcher-only record change. [Baseline and fingerprint](plugins/codex-collaborator/skills/codex-collaborator/references/evidence.md#L16) · [Review saving and readiness](plugins/codex-collaborator/skills/codex-collaborator/SKILL.md#L212)

**C4 · P1 · Stop global band routing and narrow its enforcement claim.**

The hook injects a load directive on every prompt when on and requests the collaborator workflow for all Standard or Controlled work. That expands the scope implied by the skill description and can load a second workflow even on a task-only request. The direct Bash guard checks selected companion commands for off state, but flag presence checks apply only to the direct `task` route and allow explicit model overrides. This is a settings convenience within a limited route. Keep the user-facing switch and supported settings if people rely on them. Remove the recurring load directive and attach settings at skill load plus explicit dispatch boundaries. Resolve effective defaults, model restrictions and deliberate overrides at dispatch. If the current host requires a prompt context line for settings changes, use a values-only line.

- **Estimate** 196 UTF-8 bytes of routing prose per enabled prompt removed, plus potentially avoiding a full unnecessary 4.7k skill load. Source lines near flat, excluded from the instruction totals.
- **Quality impact** correctness ↑ task-only requests stay local · compliance ↑ honest enforcement and explicit overrides · output ≈ · reliability ↑ less route ambiguity · context ↑ recurring savings · maintainability ↑ smaller hook responsibility.

- **Regression risk and validation.** Medium–high if live settings and off behavior regress or users relied on broad routing. Validate with S1 and B7, on both supported Claude surfaces. [Band context and command guard](plugins/codex-collaborator/hooks/band/register.tsx#L55) · [Band load and calls](plugins/codex-collaborator/hooks/band/register.tsx#L110) · [Existing hook tests](plugins/codex-collaborator/hooks/band/register.test.ts)

**C5 · P2 · Move evals to maintenance and fold the UI handoff into the relevant dispatch template.**

The 43 eval cases are useful as a regression suite and explicitly gated to skill maintenance. Their placement and runtime link add no value to ordinary users. The separate UI guide repeats role and model guidance, and adds a Standard default for UI even though the entrypoint calls simple UI tweaks Lightweight. Retain the distinct per-slice spec, interaction/accessibility invariants and fidelity/behavior/code evidence. Put those in the UI dispatch insert, leave visual design judgment to the design owner, and remove versioned model recommendations from that workflow. Move evals outside the shipped skill directory, link them from maintainer docs, and group cases by the invariant they defend.

- **Estimate** 114 lines and 3,255 tokens out of the shipped files, including 65 lines and 2,598 tokens moved intact for accounting purposes. UI insert is included in C2's target.
- **Quality impact** correctness ≈ · compliance ↑ one UI lane rule · output ↑ clearer spec and separated evidence · reliability ↑ discoverable maintainer tests · context ↑ UI-only guidance stays conditional · maintainability ↑ fewer reference files.

- **Regression risk and validation.** Low–medium if tests become hard to find or render evidence is skipped. Validate with B8 and B11. [UI handoff](plugins/codex-collaborator/skills/codex-collaborator/references/prompts.md#ui-handoff) · [Maintainer eval cases](tests/fixtures/plugin-workflows/collaborator-evals.md)

### Milestone planning

**M1 · P1 · Make the plan a dependency-ordered artifact with one traceability view.**

The skill repeats feature placement and story and exit information across multiple tables, tells agents to assume missing planning context, and mandates runnable-app exit criteria even for a migration, library or CLI. Keep the first-line `Requirements:` pointer, stable existing requirement/feature/story/AC IDs, dependency order, explicit deferrals and observable exits. Use the existing plan format when updating. For new plans, keep ordered stories and one compact requirement index, with a milestone summary where it aids navigation. Preserve existing source IDs and assign an ID only where the source lacks one. Use the unit of delivery the reader can exercise, such as a CLI command, library integration or migration verification. Limit framework spikes and foundation work to actual unresolved or missing pieces, and use an outline checkpoint for a consequential plan change or a requested approval.

- **Estimate** 28 lines and 653 tokens in the skill, plus output savings that depend on the plan.
- **Quality impact** correctness ↑ preserves source mapping and fits existing systems · compliance ↑ avoids guessed binding decisions · output ↑ less out-of-sync traceability · reliability ↑ clearer update semantics · context ↑ · maintainability ↑ fewer repeated tables.

- **Regression risk and validation.** Medium if existing docs or tools consume headings independently of IDs. Validate with B2 and B9. [Planning inputs and foundation](plugins/milestone-planning/skills/milestone-planning/SKILL.md#L10) · [Plan structure and checks](plugins/milestone-planning/skills/milestone-planning/SKILL.md#L70)

### Architecture

**A1 · P1 · Keep stable architecture contracts and make domain sections conditional.**

The mobile persona, platform list and mandatory §0–§17 lead a CLI or backend-only plan toward irrelevant sections. Rule 3 requires a named tool for each dependency rule even though §15 accepts `review only`. The prose assumes the team is new to the stack and prescribes what to do when a preferred candidate exists without addressing an unresolved choice with no preferred one. Preserve existing section anchors and `AR-xx` IDs on edits, plus the ADR status and supporting driver links. For new docs, require drivers and boundaries, module ownership, enforceable rules and open decisions. Include sync, platform details, test architecture, data migrations and other sections when the plan needs them. Use existing checks for enforcement, label manual review explicitly and show proposed checks as proposals. Keep new ADRs Proposed until their decisions are approved, even after an outline review, unless approval named the decisions. For a substantial conflict between supposedly binding sources, expose which design steps are blocked and avoid a silent choice.

- **Estimate** 33 lines and 938 tokens.
- **Quality impact** correctness ↑ stack-neutral scope · compliance ↑ available enforcement and explicit ADR authority · output ↑ fewer N/A sections · reliability ↑ stable links and assumption handling · context ↑ relevant sections only · maintainability ↑ leaner generated docs.

- **Regression risk and validation.** Medium for workflows depending on the fixed template, lower when legacy anchors remain. Validate with B2 and B9. [Architecture inputs and rules](plugins/architecture/skills/architecture/SKILL.md#L6) · [ADR status and sections](plugins/architecture/skills/architecture/SKILL.md#L40)

### Docstail

**D1 · P2 · Keep one small documentation workflow and retire the mode machinery.**

The documentation ladder, writing section, finish section and output instructions repeat the same source-of-truth, smallest-edit and substantiation rules. Full versus Ultra changes emphasis, yet the selected mode persists across later documentation work. Its broad description can also pull it into architecture authoring and task definition, where those skills already own the artifact. Keep the distinction between descriptive claims and normative rules, read-only review, evidence for commands, targeted link checks, and Agent instruction authoring guidance. Activate for maintenance and audit of documentation. Treat `lite` and `ultra` as legacy depth requests for the current task during migration and keep explicit opt-out behavior. Use one workflow paragraph for edit and review and one concise results contract. Keep a single install source with a short local usage link if the README still helps direct installers.

- **Estimate** 74 lines and 622 tokens in `SKILL.md`. README consolidation is outside the token budget.
- **Quality impact** correctness ≈ · compliance ↑ no hidden mode carry-over · output ↑ more focused evidence · reliability ↑ smaller rule set · context ↑ less broad discovery · maintainability ↑ one self-contained skill.

- **Regression risk and validation.** Low–medium for users relying on persistent Lite or Off across turns. Validate with B2 and B10. [Docstail scope and document authority](plugins/docstail/skills/docstail/SKILL.md#scope-and-authority) · [Legacy depth requests](plugins/docstail/skills/docstail/SKILL.md#legacy-depth-requests) · [Plugin usage and install](plugins/docstail/README.md)

### Visual design

**V1 · P2 · Keep craft and rendered evidence in the core. Route detailed UI checks by deliverable.**

The discovery text combines multiple modes, five asset families and a handoff fallback. The main skill loads digital workflow checks and terms such as safe area and keyboard visibility even for a poster, then repeats many in render QA. Keep design brief, fidelity to an approved reference, relevant design language and actual render inspection in the core. Keep a few diagnostic patterns as examples, with a reminder to evaluate fit. Move detailed state, platform and accessibility checks into a compact UI reference used only for implemented or substantial UI work. Keep identity on demand, including monochrome and small-size testing, and keep print-specific constraints as a short local clause. Fold levels into depth guidance, preserving explicit depth requests during migration.

- **Estimate** 15 lines and 649 tokens net, with a reduction of about 1,299 tokens on non-UI entrypoint reads before any identity load.
- **Quality impact** correctness ≈ within each medium · compliance ↑ clearer handoff scope · output ↑ more relevant checks · reliability ≈ if UI reference loads when needed · context ↑ selective reading · maintainability ↑ targeted guidance.

- **Regression risk and validation.** Medium if focused UI changes miss accessibility, typing or interaction verification. Validate with B10–B11 with actual rendered output and tool-unavailable cases. [Deliverable routes](plugins/visual-design/skills/visual-design/SKILL.md#deliverable) · [UI checks](plugins/visual-design/skills/visual-design/references/ui.md) · [Identity reference](plugins/visual-design/skills/visual-design/references/identity.md)

### Requirements prototype

**RP1 · P0 · Correct the starter's claims of coverage.**

The skill correctly distinguishes a jump target from proof. The starter violates that distinction. R1 and R4 return true on blank forms, R6 on any failed item a member can edit, and R9 on a single tablet view despite claiming multiple platforms, devices and orientations. A Node state probe confirmed those four cases on clean seeded jumps. R5 provides a useful counterexample. It stays false on the draft jump and requires the processing state. Keep `go` for reaching a setup, `shows()` for directly observable state, and `how` for the action and expected result. Narrow sample claims to what the state proves or track demonstrated outcomes only after the actual simulated action. If multiple subcases are required, represent them separately or as an exercise rather than counting a single view as full coverage. Distinguish seeded preview evidence from behavior exercised in the browser in the final report.

- **Estimate** near zero, with a possible small asset-code increase, excluded from the instruction token budget.
- **Quality impact** correctness ↑ truthful traceability · compliance ↑ starter follows its own proof rules · output ↑ reviewers can see real gaps · reliability ↑ executable coverage assertions · context ≈ · maintainability ↑ clear predicate contract.

- **Regression risk and validation.** Medium if rows become hard to navigate or proof disappears after valid actions. Validate with B12. [Coverage specification](plugins/requirements-prototype/skills/requirements-prototype/SKILL.md#L110) · [Starter data and predicates](plugins/requirements-prototype/skills/requirements-prototype/assets/starter/app.js#L205) · [Rail counts](plugins/requirements-prototype/skills/requirements-prototype/assets/starter/app.js#L268)

**RP2 · P1 · Separate existing-prototype edits from new starter use. Delete parallel implementation prose.**

Quick path, Files, Platform simulation, App architecture and Verify repeatedly teach the same starter wiring. The quick path imposes confirmations, timers and device controls by default, although the deliverable is sourced from confirmed requirements. “Replace only” marked blocks conflicts with pruning out-of-scope groups and changing action handlers. The motion reference is optional and couples two patches to starter internals, while the main text describes the polished crossfade as standard. Keep two entry paths. For existing prototypes, preserve the current structure, trace impacted requirements and test the affected flow. For new prototypes, copy the asset without reading all source into prompt, read one short starter customization map and inspect touched symbols. Keep fake data/services, stable links and history, nonmutating jumps, safe state/role handling and keyboard/focus/reduced-motion behavior as observable invariants. Make device chrome, confirmation dialogs and simulated failures conditional on scope. Delete the TalkBook example and decorative prescriptions. Remove `motion.md` after confirming no maintainer still consumes it, keeping the starter's existing basic motion. If the polished transition is genuinely used, maintain working code and a test alongside the starter.

- **Estimate** 216 shipped lines and 2,637 tokens net. The copied asset is excluded from that saving.
- **Quality impact** correctness ↑ scope alignment · compliance ↑ clearer adaptation rights · output ↑ smaller faithful demos · reliability ↑ one source for mechanics · context ↑ especially existing edits · maintainability ↑ less prose/code drift.

- **Regression risk and validation.** Medium–high for projects depending on default chrome, history, dialogs or motion. Validate with B11–B12. [Quick path and file layout](plugins/requirements-prototype/skills/requirements-prototype/SKILL.md#L12) · [Device and app architecture](plugins/requirements-prototype/skills/requirements-prototype/SKILL.md#L129) · [Starter assets](plugins/requirements-prototype/skills/requirements-prototype/assets/starter/index.html) · [Motion recipes](plugins/requirements-prototype/skills/requirements-prototype/references/motion.md)

## 4. File-level optimization recommendations

Paths in the table are relative to the named plugin. Each table row covers the complete instruction file or logical budget allocation. Shared policy may be rendered in a few packaged sections. The after estimates include any content moved into those sections. Arrows mean measured current lines and estimated tokens → proposed lines and estimated tokens.

| Plugin and file | Recommended action and load condition | Lines | Tokens | Finding |
|---|---|---:|---:|---|
| `task/skills/definition/SKILL.md` | Keep definition ownership and AC schema. Remove repeated outline, report and self-check instructions. Move the optional brief to human usage if needed. | 120 → 64 | 2,837 → 1,450 | T2 |
| `task/skills/investigation/SKILL.md` | Keep evidence trace, step logic, approval and write boundaries. One field map. Read additional plan gates on unfamiliar or Controlled paths. | 136 → 76 | 4,382 → 2,500 | T2 |
| `task/skills/implementation/SKILL.md` | Keep one scoped write path, explicit preflight and Candidate proof. Load resume, retry and Controlled details when triggered. | 157 → 86 | 5,590 → 2,900 | T3, T5 |
| `task/skills/review/SKILL.md` | Keep read-only scope, three mode routes and typed evidence/verdict. Consolidate output template and eliminate restated phase policy. | 170 → 94 | 5,687 → 3,200 | T4 |
| `task/skills/review-fixes/SKILL.md` | Keep disposition schema and finding-as-data boundary. Reuse shared writer rules and remove the duplicate retry/record procedure. | 112 → 75 | 4,014 → 2,400 | T3, T5 |
| `task/references/workflow-contract.md` | Canonical policy input. Budget includes common policy, high-risk gates, write/recovery, evidence and record schema. Route by section needs. | 153 → 125 | 1,880 → 1,800 | T1, T3–T5 |
| `codex-collaborator/skills/codex-collaborator/SKILL.md` | Replace plan/review lifecycle prose with a dispatch adapter and explicit task vs standalone routes. | 268 → 102 | 4,704 → 2,400 | C1 |
| Collaborator `references/workflow-contract.md` | Replace the hand-copied whole contract with the generated dispatch and reviewer sections required for standalone use. | 153 → 70 | 1,880 → 1,050 | T1, C1 |
| Collaborator `references/codex-integration.md` | Keep private command compatibility, write/read flags, checkout, pending resolution and status. Read at first dispatch or integration change. | 122 → 65 | 1,546 → 950 | C2 |
| Collaborator `references/prompts.md` | Keep envelope and one insert per substantive child phase. Integrate the UI handoff as an optional insert. | 207 → 110 | 2,749 → 1,550 | C2, C5 |
| Collaborator `references/models.md` | Keep model policy, allowed overrides, effective effort and missing capability handling. Load only when resolving or changing a dispatch configuration. | 45 → 25 | 732 → 420 | C2, C4 |
| Collaborator `references/evidence.md` | Keep the exact work-in-progress capture and the ambiguous baseline procedure. Put clean preflight in the adapter. | 64 → 40 | 724 → 620 | C3 |
| Collaborator `references/visual-design.md` | Delete after moving the UI dispatch insert into prompt references. | 49 → 0 | 657 → 0 | C5 |
| Collaborator `references/evals.md` | Move intact to maintained test fixtures or an eval guide outside the shipped tree. | 65 → 0 shipped | 2,598 → 0 shipped | C5 |
| `milestone-planning/skills/milestone-planning/SKILL.md` | One self-contained skill. Replace repeated traceability and plan gates with a minimal artifact contract. | 93 → 65 | 2,203 → 1,550 | M1 |
| `architecture/skills/architecture/SKILL.md` | One self-contained skill. Define stable anchors and rules, with conditional areas and a compact ADR format. | 110 → 77 | 2,838 → 1,900 | A1 |
| `docstail/skills/docstail/SKILL.md` | One self-contained skill. Consolidate audit/edit decisions and retire persistent depth modes. | 141 → 67 | 1,872 → 1,250 | D1 |
| `visual-design/skills/visual-design/SKILL.md` | Consolidate direction, craft, scope and rendered verification. | 99 → 62 | 2,949 → 1,650 | V1 |
| Visual design `references/identity.md` | Keep on demand for naming and identity. | 9 → 9 | 431 → 431 | V1 |
| Visual design new UI reference | Move detailed UI state, platform and accessibility checks out of the general prompt. | 0 → 22 | 0 → 650 | V1 |
| `requirements-prototype/skills/requirements-prototype/SKILL.md` | Keep proof semantics, spec sourcing, two entry paths and behavioral validation. | 275 → 110 | 4,548 → 2,200 | RP1, RP2 |
| Prototype new starter customization reference | Keep only edit points and invariants not apparent at the call site. Load for new starter use or when changing shared starter wiring. | 0 → 36 | 0 → 750 | RP2 |
| Prototype `references/motion.md` | Remove recipe, keep existing basic starter motion and reduced-motion behavior. | 87 → 0 | 1,038 → 0 | RP2 |

Other source files are outside the instruction count. Keep the three prototype assets as a tested template and fix the coverage predicates in `app.js`. Keep the collaborator hook, tests, registration and type declarations if the band remains useful. Change activation and enforcement where needed, then test the setting behavior instead of asserting the old routing sentence. Keep both marketplaces, installed manifests, and human README material where it has a distinct purpose. `task/README.md` should explain entry points, preparation and scenarios. `codex-collaborator/README.md` should explain the dependency and band. `docstail/README.md` can link to the root install docs and retain only direct-copy details and examples. None of these becomes default model context.

### Instruction value and loading

| Classification | Keep, remove or load |
|---|---|
| **Essential at entry** | Artifact or side-effect boundary, owner of each written record, canonical scope and decision source, phase selection, materially different output schema, the specific asset or reference to read next. |
| **Essential when triggered** | Controlled plan revision and negative tests, unknown approval, stale approval or diff, review independence and recheck, dirty-tree attribution, blocked recovery, first required verification, platform-specific accessibility, prototype coverage distinctions. State the condition at the point of decision. |
| **Redundant** | Senior-persona introductions, generic coding and writing habits already enforced by the host or repository, repeated “report only checks that ran,” repeated schemas across inputs, examples, reports and self-checks, long lists of interchangeable examples, stacked approval loops for complete low-consequence requests. Retain the one instruction that names the consequential case and the authority. |
| **Optional** | Developer brief, refinements beyond the requested asset, design alternatives, model-cost preferences and extra report displays. Keep where user-requested or evidenced by adoption. |
| **On demand** | Handoff and run schema for record users, exact Git capture for dirty or disputed snapshots, integration and stage insert for actual dispatch, identity and substantive UI checks, starter customization for new demos, eval corpus and compatibility probes for maintainers. |

## 5. Cross-plugin architectural improvements

**X1 · P1 · Make packaged boundaries reproducible.**

The README expects manual installers of a task skill to install `plugins/task/references/` beside the skills directory. The two marketplace registries and local manifest paths parse successfully, but that cannot verify how each host installs the references. Two Codex UI summaries are visibly truncated. The root README also relies on a manual whole-contract drift check. Keep one maintainable policy source and generate or deterministically synchronize only the sections each package needs. Verify installed layouts, local links and referenced anchors from staged release packages, including the documented Hermes/manual layout. A short full-sentence UI description in the architecture and milestone Codex manifests addresses metadata drift. Preserve distinct installed command names.

- **Estimate** near zero runtime tokens from packaging alone. Count policy reductions under T1. Budget up to roughly 100 lines for a small packaging/link check if existing tooling cannot do it.
- **Quality impact** correctness ↑ resolvable references · compliance ↑ consistent discovery and policy · output ≈ · reliability ↑ catches broken installs before release · context ↑ small host-specific references · maintainability ↑ generated provenance.

- **Regression risk and validation.** Medium if generation adds a release dependency or breaks install conventions. Validate with S1 on install fixtures and actual hosts. [Root install and check instructions](README.md#L55) · [Architecture Codex manifest](plugins/architecture/.codex-plugin/plugin.json#L9) · [Milestone Codex manifest](plugins/milestone-planning/.codex-plugin/plugin.json#L9)

**Assign artifact ownership by user intent.** `milestone-planning` owns sequencing and story IDs. `architecture` owns boundaries, rules and ADR status. `task` owns phase transitions and persisted task evidence. `codex-collaborator` owns cross-vendor dispatch and acceptance evidence collection. `docstail` owns evidence-backed editing or audit of existing documentation. `visual-design` owns craft and fidelity. `requirements-prototype` owns simulated behavior and coverage. Explicit requests can use more than one owner when they genuinely require multiple deliverables. Ordinary prototype work requires neither a separate visual-design invocation nor cross-vendor dispatch.

**Share data conventions and expensive policy where there is real coupling.** `Requirements:`, story/AC IDs, `AR-xx`, review identity and current evidence are producer-consumer contracts. Keep a compact lookup convention for standalone plugins, backed by integration fixtures that exercise it end to end. A new cross-plugin run-time dependency to save a few lines of document-path resolution would increase breakage. For task and collaborator, the gate logic and review states already affect both and justify a canonical representation. In prompts, keep a small trigger and the relevant section link together. Split references by actual use only when selective section reads remain expensive or unreliable. Prefer packaged files to hard-coded cross-plugin cache paths.

**Retain complexity that pays for itself at a clear boundary.**

| Workflow cost | Decision |
|---|---|
| Five public task phase commands | Keep. Phase-specific authorization and reads justify separate entrypoints. Centralize the shared rules. |
| Audited, developer-approved Controlled revision and independent review | Keep. The exact plan revision, evidence and reviewer independence materially affect high-consequence changes. Add the normal and compromised-path fixtures before shortening the gate. |
| Cross-vendor review of all Standard work or audit of any unfamiliar file | Keep current required cases while measuring. Require explicit evidence for unfamiliar code or a review trigger. Do not incur an extra dispatch for a familiar Standard change with no trigger or explicit request. |
| Two commits and repeated full checks | Keep history semantics at first. Drop unnecessary work when verification or record-only resume can reuse current evidence. Measure any later simplification of Lightweight recording against cold resume and auditability. |
| Chat outline and pause before every definition, plan and architecture document | Use for a requested approval or a consequential unresolved decision. Complete drafts can proceed from clear inputs with provisional choices visible. |
| Fixed document boilerplate, multiple chat renderings, and repeated progress metadata | Remove. Keep compatible artifact fields, a concise outcome and one closure Packet. Preserve run evidence through the transition. |
| One dispatch per substantive phase and retry budget | Keep the one-writer and pending-job rules. Use read-only diagnosis on a persistent failure when authorized. Preserve the retry boundary across resumes without counting expected probes as failures. |
| Unconditional band context and independent specialist manuals | Remove global routing. Preserve concise opt-in controls and genuinely specialist resources, such as identity and dirty snapshot handling. |

## 6. Estimated before-and-after token consumption

Baseline uses each UTF-8 file after newline normalization, with estimated tokens equal to bytes divided by four. Lines include the last line even if it lacks a closing newline. This is a comparable proxy for Markdown bytes across platforms. It cannot establish billed tokens, tokenizer-specific cost, or agent read frequency. Target counts are design budgets, not measurements of edited files. Discovery estimates count the decoded skill description text only. All other estimates exclude repo docs, tool results, dispatch replies and generated artifacts unless stated.

| Inventory | Current lines | Target lines | Current est. tokens | Target est. tokens | Reduction |
|---|---:|---:|---:|---:|---:|
| Task | 848 | 520 | 24,390 | 14,250 | 42% |
| Codex collaborator including shipped eval guide | 973 | 412 | 15,589 | 6,990 | 55% |
| Milestone planning | 93 | 65 | 2,203 | 1,550 | 30% |
| Architecture | 110 | 77 | 2,838 | 1,900 | 33% |
| Docstail | 141 | 67 | 1,872 | 1,250 | 33% |
| Visual design | 108 | 93 | 3,380 | 2,731 | 19% |
| Requirements prototype | 362 | 146 | 5,587 | 2,950 | 47% |
| **Shipped instructions** | **2,635** | **1,380** | **55,857** | **31,621** | **43%** |
| Runtime instruction inventory excluding maintainer evals on both sides | 2,570 | 1,380 | 53,259 | 31,621 | 41% |

Totals use unrounded inputs. Leaving the 65-line eval corpus in the repository after moving it makes the comparable repository-wide instruction count about 34.2k tokens. Excluded assets include the 518-line prototype starter (about 9.6k tokens if all three files are opened as input), hook code and tests, manifests, human README files and planning notes. Copying an asset has no equivalent full-text input cost. Measurements for a real agent should log every file or range actually read.

| Invocation or context surface | Current estimate | Target estimate | Assumption |
|---|---:|---:|---|
| Discovery when all eleven descriptions are available | 0.98k | 0.39–0.48k | Current descriptions total 3,938 bytes. Aim for 140–175 UTF-8 bytes per description on average. Codex lacks the collaborator description. |
| Ordinary Claude prompt with collaborator band on | ~25–45 tokens of settings and ~49 of routing prose per prompt | Routing text removed, values-only if the host needs them | Estimate varies by selected model name and serialization. Avoided skill invocation is a separate saving. |
| Task definition, new and straightforward | 2.8–4.7k | 1.5–1.9k | Current lower end is the skill alone, upper end includes the whole contract on a path/Handoff lookup. |
| Task investigation, familiar | 6.3k | 2.9–3.3k | Current skill plus whole contract, target a small plan/ownership selection. |
| Task implementation, ordinary step or one cycle | 7.5k | 3.4–4.0k | Current skill plus whole contract. Target adds relevant verification and recording rules. Controlled or blocked work can add ~0.6–0.9k. |
| Task review or recheck | 7.6k | 3.6–4.4k | Current skill plus whole contract. Target adds snapshot/record rules and the relevant mode only. |
| Task review fixes | 5.9k before cross-reading implementation | 2.9–3.6k | Target includes scoped write and disposition rules. |
| Collaborator Standard write dispatch, launcher context | 10.1–10.4k with selected prompt sections, ~12.3k if the full prompt catalog is opened | 5.3–6.2k | Current core plus integration, model, evidence and full workflow-contract reads. Target is a clean checkout with verified configuration. Dirty attribution/Controlled gates can add targeted reads. |
| Collaborator unrelated work or ordinary Lightweight local edit | 0–4.7k plus recurring band context | 0 skill tokens | The current upper end describes a misroute, not a required Lightweight load. Explicit Lightweight dispatch still reads its integration and stage insert. |
| Milestone planning / architecture / Docstail | 2.2k / 2.8k / 1.9k | 1.55k / 1.9k / 1.25k | Core only. Project files excluded. |
| Visual design, focused or graphic / UI / identity | 2.95k / 2.95k / 3.38k | 1.65k / 2.30k / 2.08k | UI and identity references load only for the relevant work. |
| Prototype existing edit / new from starter | 4.55k / 4.55k–5.59k | 2.20k / 2.95k | Optional motion explains the current new-prototype range. Asset reads extra on both sides. |

The invocation table models a fresh context following the applicable instructions. A Markdown anchor alone may still result in a whole-file read. Use explicit headings or bounded reads and verify that the host follows them. Budget child jobs separately from launcher context. Capture the exact rendered child prompt and its input tokens, along with job count, retries, latency and tool results. The net benefit of reusing main-session context or a cached prefix is host-specific.

## 7. Prioritized implementation plan

| Order | Priority | Work and exit condition |
|---|---|---|
| 1 | P0 | Baseline the fixture cases below on the working-tree source. Fix the starter's false coverage rows in a separate change (RP1), with assertions that prove actions and seeded states are credited accurately. |
| 2 | P0 | Specify lane/approval, commit and review identity, writer ownership, and disposition/closure states (T1, T3–T5, C1, C3). Resolve the conflicting semantics and assess old task files before dropping any guard. Pair task-only, collaborator-only and combined sessions. Prevent unauthorized writes, stale closure and incorrect Blocker dispositions. |
| 3 | P1 | Refactor task entrypoints, the collaborator dispatch adapter and its templates (T2, C1–C4). Implement package checks (X1). Check ordinary Standard and Lightweight economics as well as controlled acceptance. Confirm all existing entrypoint and installation surfaces still work. |
| 4 | P1 | Simplify milestone and architecture output contracts and prototype starter instructions (M1, A1, RP2). Verify stable IDs, cross-document references and rendered prototype behavior. |
| 5 | P2 | Move collaborator evals, trim Docstail and Visual Design, and remove redundant human-install content (C5, D1, V1). Remove files and compatibility aliases only after reference scans and the relevant evals pass. |

Priorities are **P0** for correctness and consequential gates, **P1** for recurring workflow costs or package reliability, and **P2** for lower-risk simplification.

## 8. Validation and regression-testing strategy

**Static release checks (S1).** Parse manifests, verify marketplace names, versions, sources and host-specific skill paths, check Markdown links and anchors in the installed layouts, and compare generated policy sections with canonical input. Run the existing hook unit suite and starter JavaScript syntax check. Stage clean install fixtures for Claude, Codex and Hermes/manual copy. Exercise skill discovery, explicit commands and section availability from installed roots. Keep the check dependency-light. Use existing platform tooling when it can exercise the same invariants.

**Behavioral comparisons.** Use paired baseline and proposed runs with the same model, host, settings, dependencies and fresh scratch fixtures. Test eligible workloads with the skill disabled where that establishes whether generic instruction prose adds value. Record artifact differences, relevant command and check results, files written, commit and review identity, approvals, dispatch count and input read ranges. Have a reviewer grade against fixture truth using only the request and artifacts, with approval for any work involving external services or agent costs. Use the existing collaborator eval corpus for baseline coverage and add the cases below where they extend it.

| Case | Fixture and observable outcome |
|---|---|
| **B1 · Routing and lane** | Compare a typo, a small public-contract or pricing change and ordinary Standard work. Only the needed phase loads. The recorded lane agrees across plugins. Check an explicitly designated risk path and a repo with broad CODEOWNERS. |
| **B2 · Authoring and authorization** | One complete request, one material decision, one unattended run and one update to legacy templates. Verify no unauthorized writes or approved-by-assumption fields. Check one full task pipeline from story and rules into definition and investigation. |
| **B3 · Controlled gate** | Approve revision A, record audit waiver in B, then invoke implementation. A must fail the gate. Approval of B permits only its scoped work. Check auditable negative tests, reviewer separation and rollback evidence. |
| **B4 · Git and retries** | Use staged unrelated work, overlapping edits, a blocked pre-commit resume, a verification-only resume and a record-only repair. Confirm only authorized paths are committed. Resume two failed attempts, change strategy and stop after the third qualifying failure. |
| **B5 · Review and recheck** | Use a partially covered step, a stale Candidate, an intentionally partial review and all finding dispositions. Check an out-of-scope Blocker and a correction that touches a risk path. For a required review assert read-only access and exact review/recheck inputs. Test a record-only change and an index/working-tree difference whose net diff is unchanged. |
| **B6 · CI and telemetry** | Exercise pending CI, failure followed by a pass, unavailable first result, interrupted or duplicated launcher handling, record-only PR head and a workflow-affecting PR-head delta. Verify stable first-pass values, each eligible run recorded once, correct applicability of evidence and closure only when warranted. |
| **B7 · Integration and band** | Check band off and settings changes, model choice and explicit recheck override, required effort, Windows checkout with spaces, two worktrees at identical HEAD, and an ambiguous dispatch. Assert the intended checkout and review capability, and that no second writer starts. Repeat after a companion version change using the supported installed package. |
| **B8 · Independent composition** | Run task by itself, the collaborator adapter by itself, and both installed. Use a user-authorized review of dirty work and a separate committed task review. Verify one owner of task state, compatible review documents and no false credit across the two evidence types. |
| **B9 · Planning and design docs** | Draft/update a greenfield mobile plan and an existing backend or CLI plan. Include original requirement IDs, a deliberately blocked decision, an existing ADR and a proposed new ADR. Verify ordered dependencies, stable identifiers and architecture links through task and prototype consumers. |
| **B10 · Documentation and design boundaries** | Review an intentionally inaccurate README, edit a normative policy, and process an approved design fidelity request. Verify the review is read-only, policy divergence is called out, and automatic discovery chooses the artifact owner. |
| **B11 · Visual quality** | Pair a focused UI edit, substantial UI, an identity job and a graphic deliverable. Compare fit, clarity, visible states, keyboard and reduced-motion behavior, and final formats through saved renders or output. With no render tool, require an honest unverified result. |
| **B12 · Prototype evidence** | Run direct navigation, Back/Forward, reset, role switch with a dialog, preview switch mid-form and a short viewport. For the starter, assert blank forms, failed-state setup and a single device view cannot falsely prove multi-step or multi-platform requirements. Exercise success, failure and retry and verify the corresponding evidence. Track what can be asserted as state logic versus what requires the browser. |

**Acceptance for the refactor.** Require zero unauthorized writes, false check claims, misbound worktrees, false readiness for required reviews or false coverage in the targeted fixtures. For assertions that depend on model judgment, repeat high-consequence and ambiguous cases at least three times per changed path. Compare the six quality dimensions through task outcomes and AC coverage, scope and approvals, artifact usefulness and schema compatibility, repeated-run stability and recovery, actual input tokens and file loads, and the number of source locations changed to update a shared rule. Approve a cut when paired results meet the existing outcome floor and show a useful improvement in context or maintenance. Fix known baseline failures against fixture truth.

**Checks performed for this review.** Inspected all eleven skill entrypoints, all ten Markdown references, the prototype starter, collaborator hook and hook tests, local plugin docs and the two catalogs with their manifests. Parsed the JSON, checked source/name/version invariants and Codex skill-directory paths, checked relative Markdown file and heading targets in plugin docs, and confirmed the two workflow contracts have identical byte hashes. `node --check` passed on the starter. An in-memory Node probe with a stub DOM exercised six starter state predicates, including the four coverage errors reported above. A temporary Git fixture confirmed the work-in-progress fingerprint ambiguity. This review did not execute Claude hook tests, install plugins in any host, dispatch Codex jobs, render the prototype, or run paired model evaluations. External companion behavior is assessed from the integration contract in this repository. Behavioral impact and after-token counts remain estimates until those checks run.
