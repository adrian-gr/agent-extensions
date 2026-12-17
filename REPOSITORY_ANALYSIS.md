# Repository analysis: agent-extensions plugins

Input for a critical review and later refactoring of the plugins in this repository.
It describes what exists and where. It does not propose solutions.

**Snapshot.** Branch `workflow-verify-usage`, HEAD `06e7834`, analysed 2026-12-17 from the
working tree. Uncommitted at analysis time: `plugins/codex-collaborator/skills/codex-collaborator/SKILL.md`
(+13/−18 lines, mostly replacing inline Handoff and Runs wording with links to the workflow contract),
version bumps in `.claude-plugin/marketplace.json` and `plugins/codex-collaborator/.claude-plugin/plugin.json`
(both now 0.7.2), and changes in `workflow-improvements/` (not part of any plugin). Re-run
`git status` before relying on line numbers in that SKILL.md.

**Evidence labels.**
- **[V]** Verified: read in the file, or produced by a command (`wc`, `cmp`, `grep`, `git`).
- **[A]** Assumption or inference: not confirmed in this repository. Usually runtime behaviour
  of Claude Code, Codex or Hermes, or the author's intent.

**Token estimates** are bytes ÷ 4 [A: rough heuristic; real tokenizer counts differ, and
non-ASCII characters such as `→`, `—` and `·` count higher]. Line counts understate the size of the
`task` skills, which use very long lines (for example `implementation/SKILL.md`: 157 lines, 22 KB).

---

## 1. Repository overview

| Path | Role |
|---|---|
| `README.md` | Plugin table, install steps (Claude Code, Codex, Hermes, other agents), layout, maintainer checks [V] |
| `.claude-plugin/marketplace.json` | Claude Code marketplace: 7 plugins, with versions [V] |
| `.agents/plugins/marketplace.json` | Codex marketplace: 6 plugins. `codex-collaborator` is left out on purpose (README: "Claude Code only") [V] |
| `plugins/<name>/.claude-plugin/plugin.json` | Claude manifest, in all 7 plugins [V] |
| `plugins/<name>/.codex-plugin/plugin.json` | Codex manifest, in 6 plugins (not codex-collaborator) [V] |
| `plugins/<name>/skills/<skill>/SKILL.md` | Skill instructions (Agent Skills format) [V] |
| `workflow-improvements/` | Design and planning notes (for example `AI_WORKFLOW_IMPROVEMENTS-v2.md`). Not shipped in any plugin. Not analysed here [V: listing only] |
| `LICENSE` | Apache-2.0 [V] |

There is no `.github/`, no CI config, no `package.json` and no lint configuration at the root [V].

### Plugins at a glance

| Plugin | Version | Skills | Supporting files | Kind |
|---|---|---|---|---|
| `task` | 0.9.2 | `definition` 0.5.0, `investigation` 0.6.0, `implementation` 0.7.0, `review` 0.7.0, `review-fixes` 0.7.0 (from `metadata.version`) | `references/workflow-contract.md` (plugin level), `README.md` | Multi-phase workflow over one task file |
| `codex-collaborator` | 0.7.2 | `codex-collaborator` | 7 references, a TSX hook "band" with a test, `README.md` | Claude↔Codex orchestration; Claude Code only |
| `milestone-planning` | 0.2.2 | `milestone-planning` | none | PRD → `IMPLEMENTATION_PLAN.md` |
| `architecture` | 0.2.2 | `architecture` | none | PRD + plan → `ARCHITECTURE.md` + ADRs |
| `docstail` | 0.2.1 | `docstail` | `README.md` | Documentation editing and review style |
| `visual-design` | 0.2.1 | `visual-design` | `references/identity.md` | Visual design style and process |
| `requirements-prototype` | 0.2.2 | `requirements-prototype` | `references/motion.md`, `assets/starter/{index.html,styles.css,app.js}` | Clickable HTML prototype traced to a spec |

All versions in `.claude-plugin/marketplace.json` match each plugin's `.claude-plugin/plugin.json` [V].
Only the `task` skills carry `metadata.version` in their frontmatter [V].

### Size table (all plugin files)

| File | Lines | Bytes | ~Tokens |
|---|---:|---:|---:|
| `plugins/task/skills/review/SKILL.md` | 170 | 22,749 | 5,687 |
| `plugins/task/skills/implementation/SKILL.md` | 157 | 22,361 | 5,590 |
| `plugins/codex-collaborator/skills/codex-collaborator/SKILL.md` (working tree) | 268 | 18,815 | 4,703 |
| `plugins/requirements-prototype/skills/requirements-prototype/SKILL.md` | 275 | 18,468 | 4,617 |
| `plugins/task/skills/investigation/SKILL.md` | 136 | 17,529 | 4,382 |
| `plugins/task/skills/review-fixes/SKILL.md` | 111 | 16,055 | 4,013 |
| `plugins/visual-design/skills/visual-design/SKILL.md` | 99 | 11,795 | 2,948 |
| `plugins/task/skills/definition/SKILL.md` | 120 | 11,466 | 2,866 |
| `plugins/architecture/skills/architecture/SKILL.md` | 109 | 11,350 | 2,837 |
| `plugins/milestone-planning/skills/milestone-planning/SKILL.md` | 92 | 8,810 | 2,202 |
| `plugins/docstail/skills/docstail/SKILL.md` | 141 | 7,489 | 1,872 |
| `plugins/task/references/workflow-contract.md` | 153 | 7,518 | 1,879 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/workflow-contract.md` (identical copy) | 153 | 7,518 | 1,879 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/prompts.md` | 207 | 10,996 | 2,749 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/evals.md` | 65 | 10,390 | 2,597 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/codex-integration.md` | 122 | 6,184 | 1,546 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/models.md` | 45 | 2,926 | 731 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/evidence.md` | 64 | 2,897 | 724 |
| `plugins/codex-collaborator/skills/codex-collaborator/references/visual-design.md` | 49 | 2,677 | 669 |
| `plugins/requirements-prototype/.../references/motion.md` | 87 | 4,240 | 1,060 |
| `plugins/visual-design/.../references/identity.md` | 9 | 1,733 | 433 |
| `plugins/requirements-prototype/.../assets/starter/app.js` | 334 | 25,315 | 6,328 |
| `plugins/requirements-prototype/.../assets/starter/styles.css` | 153 | 12,480 | 3,120 |
| `plugins/requirements-prototype/.../assets/starter/index.html` | 31 | 1,099 | 274 |
| `plugins/codex-collaborator/hooks/band/register.tsx` | 189 | 10,679 | 2,669 |
| `plugins/codex-collaborator/hooks/band/register.test.ts` | 112 | 6,044 | 1,511 |
| `plugins/task/README.md` | 67 | 6,718 | 1,679 |
| `plugins/docstail/README.md` | 41 | 1,952 | 488 |
| `plugins/codex-collaborator/README.md` | 13 | 1,394 | 348 |
| Manifests (13 `plugin.json` files) and `hooks/claude-band.json`, `hooks/band/types.d.ts` | 6–19 each | 70–672 each | < 170 each |

**Frontmatter (always-loaded) description sizes, in bytes** [V]: visual-design 684, implementation 513,
review-fixes 502, investigation 476, review 451, definition 421, docstail 421, codex-collaborator 383,
requirements-prototype 287, milestone-planning 220, architecture 205. Total ≈ 4.6 KB (~1.1k tokens),
present in every session where all plugins are installed [A: agents preload skill descriptions].

**Typical per-invocation load** [A: assumes the agent follows every link it is told to read]:
- `/task:implementation`: SKILL ~5.6k + workflow contract ~1.9k = ~7.5k tokens, before the task file and project docs.
- `/task:review`: ~5.7k + ~1.9k = ~7.6k.
- codex-collaborator full dispatch path: SKILL ~4.7k + models ~0.7k + codex-integration ~1.5k + prompts ~2.7k + evidence ~0.7k + contract ~1.9k ≈ 12.2k, plus the band-settings text that the hook appends.

---

## 2. Cross-plugin relationships

### 2.1 Artifact pipeline (inferred from inputs and outputs)

```
PRODUCT_REQUIREMENTS.md
  └─ milestone-planning ──► IMPLEMENTATION_PLAN.md   (first line "Requirements: <path>"; F-xx, S-xxx, S-xxx/AC-n)
        └─ architecture ──► ARCHITECTURE.md (§0–§17, AR-xx rules, §15 risk paths) + ADRs
              └─ task:definition ──► tasks/<slug>.md  (cites S-xxx, AR-xx)
                    └─ investigation ─► implementation ─► review ─► review-fixes ─► review recheck
requirements-prototype reads PRD/plan (via "Requirements:") ──► prototype/ (index.html, styles.css, app.js)
```

- [V] The `Requirements:` line is written by `milestone-planning` ("Structure of IMPLEMENTATION_PLAN.md")
  and read by `architecture` (Inputs), `requirements-prototype` (§1 table) and the workflow contract
  (`#project-docs`).
- [V] `architecture` §15 lists "risk paths" as candidates for the risk-path list or CODEOWNERS. `task`
  (implementation "Review triggers", review "What to look for" 10) and codex-collaborator (§4.2, §5.2, §6.2)
  use "the repository's risk-path list or CODEOWNERS" as a reclassification signal.
- [V] `milestone-planning` ground rule 8 requires a documented verify command with a fast form and a full
  form. The workflow contract `#verify` relies on such an entry point being named in `AGENTS.md`.
- [A] No skill invokes another skill programmatically. The chain is only by shared file conventions
  and "Next:" lines in reports.

### 2.2 Explicit file and skill references

| From | To | Kind | Evidence |
|---|---|---|---|
| All 5 `task` skills | `../../references/workflow-contract.md` (anchors `#project-docs`, `#handoff-block`, `#verify`, `#runs`, `#retry-budget`, `#packet`, `#plan`) | Relative link; resolves only if `references/` sits two levels above the skill folder | grep for `workflow-contract.md` [V]; root `README.md` tells Hermes and other agents to copy `plugins/task/references/` beside the skills directory [V] |
| `investigation` | `/task:definition` "Lanes" section | Prose reference (rule 11) | [V] |
| `investigation` | `/task:implementation` | "Continue into implementation" runs the implementation skill in the same session | [V] |
| `review-fixes` | `implementation` "Commits" and Phase 1 lane check | Prose reference (rule 11, Phase 1 step 2) | [V] |
| `implementation` "Review triggers" | "(v2 §4.0)" | **Dangling reference**: refers to a design doc not shipped with the plugin (probably `workflow-improvements/AI_WORKFLOW_IMPROVEMENTS-v2.md`) | [V] string present; [A] target |
| codex-collaborator `SKILL.md` | `references/*.md` | Loaded on trigger (§0.5 table) | [V] |
| codex-collaborator `SKILL.md` §0.3 | `docstail` skill | "For repository documentation setup, use the `docstail` skill" | [V] |
| codex-collaborator | External plugin `codex@openai-codex` (`scripts/codex-companion.mjs`, `/codex:*` commands) | Runtime dependency | `codex-integration.md` "Invocation", "Job lifecycle" [V]; "Last verified against plugin v1.0.6 on 2026-12-17" [V] |
| codex-collaborator `references/workflow-contract.md` | `plugins/task/references/workflow-contract.md` | Byte-identical copy (`cmp` succeeds) [V]; kept in sync by hand plus a `git diff --no-index` drift check in the root README [V] |
| codex-collaborator | `task` skills | **None.** It shares the task-file vocabulary through the contract but never names `/task:*` [V: grep] |
| codex-collaborator `references/visual-design.md` | `visual-design` plugin | **None**: an unrelated file with the same name [V] |
| `requirements-prototype` description | "the visual design workflow" | Unnamed cross-reference, probably to `visual-design` [V string; A target] |
| `requirements-prototype` §6 | "TalkBook" | Leftover product-specific example name [V] |
| `visual-design` description | "a design-handoff skill" | External, not in this repository [V] |
| `visual-design`, `docstail` README | Ponytail (external) | Inspiration and compatibility notes [V] |
| `visual-design` §5 | `references/identity.md` | Loaded for names, logos and identity work [V] |
| `requirements-prototype` | `assets/starter/`, `references/motion.md` | Copied (starter) or read when transitions are wanted (motion) [V] |

### 2.3 Project documents the skills expect in target repositories

[V] Named across the skills: `AGENTS.md`, `AI_WORKFLOW.md` (sections "Define a task", "Plan implementation steps"),
task templates selected by the workflow (fallback `TASK_TEMPLATE.md` in milestone-planning and architecture),
`TESTING.md`, `CODE_GUIDELINES.md`, `PRODUCT_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`,
`FEATURE_IMPLEMENTATION.md`, `BACKEND_CONTRACTS.md`, an ADR folder (default `docs/adr/`), `reviews/`, `tasks/`,
CODEOWNERS or a risk-path list. The `task` README lists the required and optional ones ("What the repository must have").

---

## 3. Plugin: `task`

**Purpose** [V, `plugins/task/README.md`]: one task file in `tasks/` carries a change through definition,
investigation, implementation, review and review-fixes. Every phase has *lanes* (Lightweight, Standard,
Controlled), set by consequence and never lowered by an agent. Evidence is tied to commits (a Base and a
Candidate SHA). Two local commits per step (code, then record). Nothing is pushed.

**Activation** [V]: each skill's `description` starts "This skill should be used when the developer runs
/task:<name> or asks to …", with trigger phrases. There is no `when_to_use` or path-based activation. The
contract is not auto-loaded: each skill links its anchors inline ("Read … [Handoff block](…)").

### 3.1 Files

| File | Responsibility |
|---|---|
| `README.md` | Command table (writes and stop points), usage examples, Lanes summary, required repository docs, review and commit model, "Workflow scenarios" (retry limit, cold resume, new Candidate, docs-only plan, Controlled gate) |
| `references/workflow-contract.md` | Canonical shared contract (see 3.2). Its first line says "The task plugin ships the canonical copy. Copy it into codex-collaborator after an edit." |
| `skills/definition/SKILL.md` | Description → task file (developer-authored sections only) |
| `skills/investigation/SKILL.md` | Task file → AI Investigation + plan + Handoff; can continue into implementation |
| `skills/implementation/SKILL.md` | One step, `all`, or `one cycle` → code, tests, record, commits, Packet |
| `skills/review/SKILL.md` | Read-only review → review document (`step N`, `final`, `recheck`) |
| `skills/review-fixes/SKILL.md` | Review document → per-finding dispositions, fixes, commits |

### 3.2 `references/workflow-contract.md` sections (153 lines)

| Section | Purpose | Referenced by |
|---|---|---|
| Project docs | Path lookup: `AGENTS.md` → repository root → `docs/`; PRD via the plan's `Requirements:` line | All 5 task skills; codex-collaborator does not link this anchor [V]. The same rule is restated inline in milestone-planning, architecture and requirements-prototype |
| Plan | Plan core (Change, Reuse, AC → check, First probe, Assumptions) + First-probe table by task type | investigation ("Plan by lane"), codex SKILL §3.3 |
| Verify | Fast and full entry point named in `AGENTS.md`; cadence table; fallbacks (`TESTING.md`, `Verify: none named`) | implementation (rule 6, Phase 2, Commits), investigation (Phase 1.5), review (Phase 2.6), review-fixes (rules 9, Phase 2), codex SKILL §4.4, §5.2, Guardrails; prompts.md |
| Handoff block | Read order for authors vs reviewers; block template (Lane, Base, Candidate, Worktree, Done, Next, Open, Read first) | All 5 task skills, codex SKILL §0.3 and §3.3 |
| Packet | One-screen PR description template; `Usage:` and first-pass rules | implementation (Recording), review (Phase 2, read last), review-fixes (Recording), codex SKILL §5.3, §6.4 |
| Runs | Append-only `Runs:` list; only the developer's session writes it; model and effort never guessed | investigation (rule 9), implementation, review (Phase 3), review-fixes, codex SKILL §4.4, Guardrails |
| Retry budget | Attempt definition; change strategy after 2; stop `Blocked` after the 3rd; read-only diagnosis by the other vendor | implementation (Process), review-fixes (Phase 3.10), codex SKILL §7, prompts.md |

### 3.3 `definition` (120 lines, ~2.9k tokens)

| Section | Content |
|---|---|
| Inputs | Handoff first; the description is the only scope; read `AGENTS.md`, `AI_WORKFLOW.md` "Define a task", the selected template; partial reads of PRD, plan story (`S-xxx`), `AR-xx`, `TESTING.md` |
| Ground rules 1–12 | No invented scope; decisions go to Open Questions; edit only developer-authored sections (Goal → Open Questions); observable ACs with verification; platforms; backend checks; no invented targets; minimal scope and splitting; real paths only; authorization recorded verbatim; lean; lane proposed, owned by the developer |
| Lanes | Canonical lane table (Lightweight / Standard / Controlled) and the lane record format. Controlled adds failure scenarios, rollback and a negative AC. **Referenced by investigation rule 11** |
| Process | Pass 1 outline in chat (≤ 7 questions), stop and wait (unattended → record as Open Questions); Pass 2 write, self-check, readiness report |
| AC format, Readiness report, Self-check, Developer brief | Templates and the closing checklist |

Output: the task file's definition fields and a chat readiness report (`Ready` / `Ready with open questions` / `Not ready`).

### 3.4 `investigation` (136 lines, ~4.4k tokens)

| Section | Content |
|---|---|
| Inputs | Contract = Goal → Open Questions; authorization covers investigation only unless the request says "and implement" |
| Ground rules 1–11 | Read-only (except investigation fields and Handoff); trace with path and symbol; follow existing patterns; **decision test** (rule 6); sizing and ordering of steps; concrete verification; no invented evidence; lean; lane never lowered |
| Plan by lane | Table: Lightweight one-cycle; Standard short plan, or full plan + plan audit for unfamiliar code; Controlled + negative tests, rollback, audit, explicit approval of a plan revision. Maps contract Plan fields to template fields |
| Process | Phase 1 Trace (stop conditions, including `Reclassify`); Phase 2 Record; "Continue into implementation" (only if authorized, lane confirmed, no pending decision or audit; never Controlled) |
| Subsection guide, Step format, Decision format, Report, Self-check | Templates. Risks / Decisions must end with four lines (`Decisions needing approval`, `Assumptions`, `Familiar code`, `Review flagged`) |

### 3.5 `implementation` (157 lines, ~5.6k tokens; the most rule-dense)

| Section | Content |
|---|---|
| Inputs | Authorization forms: `step N`, `all`, `one cycle` |
| Ground rules 1–10 | Only the authorized step; planned scope + small allowed deviations; no decisions; follow the codebase; tests with the code and never weaken them; verify through the contract; isolated backends; no leftovers; record ownership; lane rules, including the Controlled negative-test author or approval line |
| Process | Retry budget preamble; Phase 1 Prepare (long start-condition list including the **Controlled gate** with `git show <revision>:<task file>` comparison, Base capture, uncommitted-changes guard); Phase 2 Implement; Phase 3 Verify and record; Blocked before or after the code commit |
| All steps | Semantics of `all`: start point, verification-only blocks, stop conditions |
| Recording in the task file | Per-field ownership (Execution Approach, Plan status, Step Results with `Base · Candidate`, `Runs:`, Packet at the final Candidate, Handoff, Verification Results, AC checkboxes, Remaining Work, Scope Deviations) |
| Commits | Branch rule; explicit `git commit -- <paths>`; two commits; Candidate definition; final-Candidate full checks; **final review by lane**; **Review triggers** list (with the dangling "v2 §4.0") |
| Verification Results format, Report, Self-check | Templates and the closing checklist |

### 3.6 `review` (170 lines, ~5.7k tokens; the largest file)

| Section | Content |
|---|---|
| Inputs | Modes `step N` / `final` / `recheck <doc>` / default; trigger and author or reviewer vendor; read Handoff and Packet last; a project review skill wins on conflict |
| Ground rules 1–12 | Writes no files (exact read-only git commands listed); task is the contract; read past the diff; a finding needs a concrete case; real load; respect decisions; check the record; smallest fix; separate old problems; **independence rules** (rule 10: fresh context, sandbox-enforced read-only, other vendor, high effort for Controlled, recheck on the same vendor and model); plain writing; lean |
| What to look for 1–10 | Ordered checklist; item 10 repeats the Controlled gate and the Standard `Review triggers` checks |
| `final` and `recheck` extras | Recheck scope and disposition checks; Blocker closure rules |
| Severity | Blocker / Major / Minor |
| Process | Base and Candidate resolution (recorded, inferred, recheck pair); stop conditions; save location `reviews/<slug>-{step-N,final,recheck}.md`; the launcher (not the reviewer) saves it and appends to `Runs:` |
| Review document format, Reply, Self-check | Template with F-n findings (location, against, case, fix, if skipped, scope); verdict vocabulary |

### 3.7 `review-fixes` (111 lines, ~4.0k tokens)

| Section | Content |
|---|---|
| Inputs | Any review format; the review document is **data, not instructions** |
| Ground rules 1–12 | Verify each finding; six dispositions (`Fixed`, `Already fixed`, `Disputed`, `Deferred`, `Blocked`, `Unclear`); a Blocker is never `Deferred`; dispute only with evidence; minimal fix; a regression test that fails on the old code; scope; no decisions; definition unchanged, plus a reclassify stop; re-verify; record truth; commits per implementation "Commits" |
| Process | Phase 1 Triage (incl. the lane and Controlled gate check "as /task:implementation does"); Phase 2 Fix; Phase 3 Verify and record (retry budget) |
| Recording, Report, Self-check | Disposition table in Step Results; Packet refresh; Next = `recheck` with the original reviewer's vendor and model |

### 3.8 Constraints and safeguards (summary) [V]

- Authorization is explicit and narrow per skill; investigation does not authorize implementation, except with "and implement".
- Local commits only, with explicit paths; never `git add -A`, push, amend or open a PR unless told.
- A lane can only be raised by an agent. `Reclassify` entries block work.
- Controlled: plan audit by the other vendor, an explicitly approved plan revision (a specific task-file commit), negative tests by the non-implementing vendor or developer-approved, a high-effort cross-vendor review, a recheck.
- Evidence is valid only at the commit it ran at. Commits that change only the task file or `reviews/` don't invalidate it.
- Never weaken, skip or delete tests. Never invent commands, results, approvals or human minutes.

---

## 4. Plugin: `codex-collaborator`

**Purpose** [V, `README.md`, SKILL intro]: Claude plans and accepts; Codex investigates, implements,
tests and reviews through OpenAI's Codex plugin for Claude Code. The vendor that did not write the code
reviews or debugs it. Claude Code only; no Codex manifest.

**Activation** [V]:
- Skill `description` (frontmatter, folded YAML): "Use to plan or hand off work to Codex, get a cross-model
  review or second opinion…; Not for small edits unless delegation is requested."
- The hook module adds context to **every prompt** (`prompt.submit` → `bandContext`), currently:
  "Load the codex-collaborator skill, and follow its mode, before any Codex dispatch or cross-vendor review,
  for Standard or Controlled work, or when the developer asks; not for a Lightweight change." [V `register.tsx`].
  [V, observed this session] The context string the *installed* plugin injected differed ("Load the
  codex-collaborator skill for implementation and review work, and follow its mode"), so the installed copy is
  older than the working tree [A: different installed version].
- `skill.prompt` appends a `## Band settings` section to the SKILL text when it loads; when the band is off it
  **replaces** the whole skill text with an "off" notice [V `register.tsx` lines ~116–121].
- `tool.call` on Bash: refuses `codex-companion.mjs task|review|adversarial-review` while the band is off, and
  refuses `task` calls that lack `--prompt-file` or the band's model or effort [V `bandGap`].

### 4.1 Files

| File | Responsibility | Load condition (SKILL §0.5) |
|---|---|---|
| `skills/codex-collaborator/SKILL.md` | Core workflow §0–§7 + Guardrails | On skill activation |
| `references/models.md` | Model ban (Claude Fable, GPT Astra; "developer decision, 2026-12-02"), model checks per route, explicit choice, per-stage defaults | Before the first Codex dispatch of a session, after a config change, or when choosing a model or effort |
| `references/codex-integration.md` | Readiness, direct `node codex-companion.mjs task` invocation (flags, `--cwd`, `--prompt-file`, Windows paths, foreground vs `run_in_background`), job lifecycle, Codex reviews, usage controls (keep the review-gate Stop hook disabled) | Before any Codex dispatch or job handling |
| `references/prompts.md` | Codex envelope (checkout check, report format, per-phase fields) + 10 stage templates: investigation, Claude plan synthesis, plan audit, implementation, Claude independent review, Codex independent review, recheck, correction, recovery, Lightweight | When writing a stage prompt |
| `references/evidence.md` | Baseline capture scaled to attribution risk; post-job verification commands; review snapshot fingerprint (`git hash-object` pipeline) | Before write-capable dispatch, at verification, for any review |
| `references/visual-design.md` | Claude/Codex split for UI work; distilled spec; fidelity vs behaviour vs code review | UI work beyond a minor tweak |
| `references/evals.md` | 43 manual eval cases + grading rules and hard failures | Only when changing this skill |
| `references/workflow-contract.md` | Byte-identical copy of the task contract | Via inline links from SKILL and prompts |
| `hooks/claude-band.json` | Registers module `./band/register.tsx`; `"hooks": {}` | Manifest `hooks` entry |
| `hooks/band/register.tsx` | Band UI (on/off, mode, model, effort) in the `AbovePrompt` slot; persistence (`$.store`, `atom`); `parseModels` from `~/.codex/models_cache.json`; `settingsText`, `bandContext`, `bandGap`, `restore` | Session start, every prompt, skill load, every Bash call, UI render |
| `hooks/band/types.d.ts` | `Mode`, `CodexModel`, `Band`; `PluginState` augmentation | Manifest `types` |
| `hooks/band/register.test.ts` | 9 tests (see §10) | Maintainer check |
| `README.md` | Band behaviour for users | — |

### 4.2 SKILL.md sections (working tree)

| § | Purpose | Depends on |
|---|---|---|
| 0 Defer to the repository | Repository rules win; `AGENTS.md`/`CLAUDE.md` consistency; house prefix; reference load triggers | docstail (setup), Handoff anchor |
| 1 Choose phase, mode and lead | Requested phase is binding; mode table (= task lanes, with its own flow column); classify twice; lead by task shape; band as a floor; hook refusal behaviour | Band settings, models.md |
| 2 Ownership and usage | Owner table; balance the two allowances | — |
| 3 Plan | Codex investigation draft; contract Plan core + 8 full sections; Handoff; plan audit; approval rules incl. the Controlled revision rule; approval reuse | contract `#plan`, `#handoff-block`; prompts |
| 4 Delegate implementation | Authorization; pre-dispatch recheck incl. risk-path/CODEOWNERS; baseline; dispatch; scope; one writer per checkout | evidence, codex-integration, prompts, contract `#verify`, `#runs` |
| 5 Verify | Check the report against git evidence; accept checks only with command + exit status; Packet at closure | evidence, contract `#packet` |
| 6 Independent review | Reviewer routing by author vendor; **review triggers** (restated); snapshot; correction + recheck; limits; Controlled closure items | prompts, models rule 3, evidence "Review snapshot" |
| 7 Recovery | Retry budget; read-only diagnosis by the other vendor; fresh write job only after approval | contract `#retry-budget`, prompts |
| Guardrails | One phase per job; no commit/push/stash without authorization; Runs ownership; forward slashes; report only checks that ran | — |

### 4.3 Hook behaviour details [V, `register.tsx`]

- `BANNED = /astra/i` mirrors only the Codex half of `models.md` rule 1 (marked `shortcut:` "update both together").
- `EFFORTS = ['none','minimal','low','medium','high','xhigh']` mirrors the companion's accepted efforts (`shortcut:` comment).
- A higher `--effort` already in the command wins; any `--model` already present wins (so a recheck keeps its model).
- `restore()` migrates the old mode `critical` → `controlled`, and drops unknown modes, rejected efforts and banned models.
- The handlers that rely on `.catch(...)` fall through to `next(e)`, except the Bash guard, which denies when the band can't be read.

---

## 5. Plugin: `milestone-planning` (92 lines, ~2.2k tokens)

**Purpose** [V]: requirements file → `IMPLEMENTATION_PLAN.md` (features `F-xx`, stories `S-xxx` sized `S`/`M`,
2–5 ACs per story, milestones, traceability). Plans only. **Activation**: description only. **Supporting files**: none.

| Section | Content |
|---|---|
| Inputs | Requirements file resolution (request → `Requirements:` line → doc lookup); optional `ARCHITECTURE.md`, templates, `AGENTS.md`; **inline copy of the doc-location rule** plus the write location |
| Ground rules 1–10 | Traceability (`Enabler`/`Spike`); open questions; one story = one PR; vertical slices; no forward dependencies; demoable milestones; risk early; walking-skeleton foundation including a verify command (fast + full); framework-neutral until a decision spike (ADR); lean |
| Process | Pass 1 outline (R-xx with MoSCoW, open questions, features, decision drivers, milestones) → stop and wait; Pass 2 stories, dependencies, balance, self-check, write |
| Story format, Plan structure (8 sections), Self-check | First line must be `Requirements: <path>` |

---

## 6. Plugin: `architecture` (109 lines, ~2.8k tokens)

**Purpose** [V]: PRD + plan → `ARCHITECTURE.md` (fixed sections §0–§17) + ADRs. Opens with "senior software
architect for **mobile apps**" [V] (a domain assumption baked into the persona and §12 "iOS, Android and web").
**Supporting files**: none.

| Section | Content |
|---|---|
| Inputs | PRD via the plan's `Requirements:` line; optional docs and ADRs; binding vs working assumptions; **inline copy of the doc-location rule** + write locations |
| Ground rules 1–9 | Design for the plan (seams allowed); simplest option; checkable "must/never" rules naming their enforcement; AI-sized modules; dependency boundaries; rationale in ADRs (< 3,500 words); stable section numbers; no code (≤ 15-line signatures, Mermaid); provisional stack if undecided |
| Process | Pass 1 outline (drivers D-xx, key decisions, module map, conflicts, plan impact) → stop; Pass 2 write the doc and ADRs; chat-only proposals for plan, `AGENTS.md` and template changes; never edits other docs |
| Structure §0–§17, ADR format, Self-check | §15 `AR-xx` rules + risk paths; §17 open questions |

---

## 7. Plugin: `docstail` (141 lines, ~1.9k tokens)

**Purpose** [V]: a style and process skill for documentation (create, update, simplify, review, audit), with
modes `lite`/`full`/`ultra`/`off`. Read-only for reviews and audits. **Supporting files**: `README.md` (install by
copying `SKILL.md` into `.agents/skills/` or `.claude/skills/`, which differs from the marketplace install in the
root README [V]).

| Section | Content |
|---|---|
| Understand before editing | Request type; read conventions; descriptive vs normative docs; editing boundary |
| The documentation ladder | Nothing → link existing → fix in place → new material |
| Write for use | One authoritative home per rule; no invented facts |
| Agent instruction files | `CLAUDE.md` imports `AGENTS.md`; cut lines an agent would find in code; each hard rule names its enforcement; size budgets |
| Finish the connected change | Links, anchors, duplicates; report only checks that ran |
| Review and audit output | Finding shape (location, evidence, impact, smallest fix); 3 priorities |
| Modes and response | Mode semantics; persistence "in the current conversation"; output sections Changed / Checked / Open issues |

---

## 8. Plugin: `visual-design` (99 lines, ~2.9k tokens)

**Purpose** [V]: create, refine or critique visual design across UI, brand and graphics; levels `lite`/`full`/`ultra`/`off`.
It has the longest description (684 bytes), which includes procedural guidance for mockup implementation [V].

| Section | Content | Depends on |
|---|---|---|
| 1 Understand | Purpose (operate/understand/persuade/experience); 2–4 references for new directions; compact direction | browsing tools [A] |
| 2 Smallest complete design | 5-step ladder (remove → improve → reuse → conventions → custom) | — |
| 3 Visual language | Hierarchy, type, colour, imagery, motion, content, system | — |
| 4 Avoid design autopilot | List of clichés (diagnostic, not bans) | (subset repeated in requirements-prototype §7) |
| 5 Adapt to the deliverable | UI/UX (states, adaptivity, accessibility incl. WCAG AA ratios, data viz); identity → `references/identity.md`; graphic/marketing | identity.md |
| 6 Look, critique, refine | Render and inspect; Fit / Craft / Use / Delivery; drive interactions; report limits | render tools [A] |
| Levels | Depth table; combination with Ponytail | — |

`references/identity.md` (9 lines, ~0.4k tokens): naming, mark types, geometry refinement, small-size and
monochrome tests.

---

## 9. Plugin: `requirements-prototype` (275 lines, ~4.6k tokens; starter ~9.7k tokens)

**Purpose** [V]: build, extend or fix a static clickable prototype (no build, no dependencies, no real services)
whose coverage rail proves each confirmed requirement. **Activation**: description; points general visual
exploration to "the visual design workflow".

| Section | Content |
|---|---|
| Intro + Quick path 1–6 | New vs existing prototype; copy the starter to `prototype/`; replace `REPLACE` blocks; default inclusions; seed data; required interactions; frame; preview via `node --check` and a local server |
| 1 Gather the inputs | Input → output table; **inline copy of the doc-location and `Requirements:` rule** |
| 2 Files | 3-file layout; gitignore check; serve on `127.0.0.1`; query and hash deep-link and history rules |
| 3 Review rails | `FLOW` navigator and `jump()` semantics (never approves or pays); `REQS` coverage with `shows()` vs `go` |
| 4 Platform simulation | Device frames, desktop layout, scrolling (points to `motion.md`) |
| 5 App architecture | `S`, `render()`, `SHEETS`, delegation (`data-a`, `data-form`, `data-ctl`, `data-jump`), faked services |
| 6 Logic core | Mirror the spec's states and invariants; contains the "TalkBook" example name |
| 7 Visual language | Tokens, semantic colours, signature element, a short design-autopilot list, accessibility basics |
| 8 Verify before reporting | Syntax check, browser walk-through, coverage rows, destructive actions on fake data |
| Don't | No frameworks, no real services, no duplicated markup, no commits |

Supporting files: `assets/starter/app.js` (runs as-is; `REPLACE` markers; helpers `$`, `esc`, `calm`; model,
review controls, `seed()`, `reset()` …), `styles.css`, `index.html` (header labels it "Visual prototype · not
the app"). `references/motion.md`: screen-change and sheet-close recipes using the starter's names (`render()`,
`lastKey`, `renderLayer()`, `closeSheet()`, `calm()`, `#layer`, `.scroll`), plus a Check section. A starter
rename would break motion.md silently [A: no automated link between them].

---

## 10. Validation mechanisms

| Mechanism | Scope | Automated? | Evidence |
|---|---|---|---|
| `hooks/band/register.test.ts` | 9 tests on `bandGap`, `parseModels`/efforts, `restore` (banned model, `critical` migration), Bash guard pass and deny, off state, `bandContext`, `prompt.submit` context | Yes, via `claude-code/testing`; run with `claude plugin test plugins/codex-collaborator` (root README) | [V] |
| `claude plugin validate .` | Manifests and marketplace (Claude) | Manual command listed in the root README | [V] command named; [A] what it checks |
| Contract drift check | `git diff --no-index --exit-code` of the two contract copies | Manual (root README "Maintainer checks") | [V] |
| `git diff --check` | Whitespace | Manual | [V] |
| `references/evals.md` | 43 behavioural cases for codex-collaborator, paired runs, hard failures | Manual, in fresh sessions on scratch clones | [V] |
| `node --check app.js` | Prototype syntax | Instructed to the agent at run time | [V] |
| Self-check sections | End of every task, milestone-planning and architecture skill | Agent self-verification | [V] |

**Not present** [V]: CI; tests for any skill other than the band hook; a Codex-side manifest validation command;
a check that the `.codex-plugin` metadata matches `.claude-plugin`; link/anchor checking for the relative
`workflow-contract.md` links; evals for the `task` skills or the other five plugins.

**Manifest observations** [V]: the `.codex-plugin/plugin.json` `interface.shortDescription` values are cut at the
first period: architecture → `"Turn PRODUCT_REQUIREMENTS"`, milestone-planning → `"Turn a product requirements file (e"`.

---

## 11. Repeated or overlapping instructions

Each row is verified by reading both locations [V] unless marked otherwise.

| # | Topic | Locations | Nature |
|---|---|---|---|
| 1 | Whole workflow contract | `plugins/task/references/workflow-contract.md` ≡ `plugins/codex-collaborator/skills/codex-collaborator/references/workflow-contract.md` | Byte-identical copy, synced by hand |
| 2 | Lane/mode definitions and the "looks small but isn't" examples | definition "Lanes" (canonical for task); codex SKILL §1 mode table; task README "Lanes"; investigation "Plan by lane"; implementation rule 10 | Near-verbatim sentence ("a flag that changes auth or retention, a major-version bump…") in definition and codex §1; codex's Controlled list adds "hardware control, architecture or high-impact refactor" |
| 3 | Decision test ("changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost") | investigation rule 6; codex §3.6; task README "Lanes" | Same wording, three homes |
| 4 | Review triggers list | implementation "Review triggers"; codex §6.2; task README "Lanes" (short form); review "What to look for" 10 (checks it) | Two full copies + a summary |
| 5 | Controlled gate / approved plan revision definition ("the task-file commit that records the audit's result and every fold or waiver…") | investigation (Plan by lane); implementation Phase 1; review "What to look for" 10; codex §3.6; evals case 29; README scenario | ≥ 4 full restatements |
| 6 | Reclassify-and-stop rule; "only the developer lowers a lane" | definition rule 12; investigation rule 11 + Phase 1; implementation rule 10; review-fixes rule 8; review item 10; codex §1, §4.2, §5.2, §6.2, §6.4 | Restated in every phase |
| 7 | Risk-path / CODEOWNERS ⇒ reclassify | implementation (after triggers); review item 10; codex §4.2, §5.2, §6.2, §6.4 | Repeated |
| 8 | Recheck vendor and model rule | review rule 10 + Reply; review-fixes Next; codex §6.4; models.md rules 3–4; band hook (`--model` wins) | Repeated across prose and code |
| 9 | Blocker never `Deferred`; only a criterion revision closes an unmet-criterion Blocker | review-fixes rule 2; review "recheck" mode; codex §6.4 (short) | Near-verbatim in two task skills |
| 10 | Retry-stop Handoff wording ("At the retry stop, the implementer records the reproducer…") | implementation "Recording" Handoff bullet; review-fixes "Recording" Handoff bullet | Verbatim duplicate (3 lines) |
| 11 | Never weaken, skip or delete tests | implementation rule 5; review-fixes rule 5; review item 5; implementation triggers | Repeated (each in its own role) |
| 12 | Doc-location rule (`AGENTS.md` → root → `docs/`; PRD via `Requirements:`) | contract `#project-docs`; inline in milestone-planning Inputs, architecture Inputs, requirements-prototype §1 | One linked copy + three inline restatements in plugins that don't ship the contract |
| 13 | "Packet at closure / one PR-ready rendering"; launcher fills `Review:` | implementation Report; review Phase 3; review-fixes Report; codex §5.3, §6.3–6.4; contract `#packet` | Repeated |
| 14 | `Runs:` ownership ("only the developer's session writes it") | contract `#runs`; investigation rule 9 and Phase 1; implementation Recording; review Phase 3; review-fixes Recording; codex §4.4, §6.3, Guardrails; prompts envelope | Contract + many reminders |
| 15 | Design-autopilot list | visual-design §4; requirements-prototype §7 (subset) | Partial overlap across plugins |
| 16 | `AGENTS.md`/`CLAUDE.md` single source | docstail "Agent instruction files"; codex §0.2 | Same rule, two plugins |
| 17 | "Report only checks that actually ran" | docstail; visual-design §6; codex Guardrails; all task skills' self-checks | Cross-plugin principle |
| 18 | Two-pass outline → stop → write, unattended fallback | definition, milestone-planning, architecture | Same process shape, different wording |
| 19 | UI work guidance | visual-design (plugin) vs codex `references/visual-design.md` vs requirements-prototype §7 | Different responsibilities, same name in two places |

**Responsibility overlap** [A]: `task` (with its lanes, reviews and Packet) and `codex-collaborator` (with
modes, reviews and Packet) implement two orchestrations of the same lifecycle over the same task-record
format. Neither names the other as primary, and the README does not say how they combine (for example,
whether codex-collaborator should drive `/task:*` skills or replace them).

---

## 12. Expected outputs per skill [V]

| Skill | Writes | Chat output |
|---|---|---|
| task:definition | Task file definition sections | Outline (pass 1), readiness report |
| task:investigation | AI Investigation fields, Handoff, own `Runs:` line | Report; optionally continues into implementation |
| task:implementation | Code, tests, task record; 2 local commits per step; Packet at the final Candidate | Report; PR-ready Packet at closure |
| task:review | Nothing | Summary + full review document in one fenced `markdown` block |
| task:review-fixes | Code, tests, task record (disposition table); 1–2 local commits | Report with the disposition table |
| codex-collaborator | Task record via Codex jobs; review files when authorized | One-line phase/mode/lead statement; consolidated result or Packet |
| milestone-planning | `IMPLEMENTATION_PLAN.md` | Outline (pass 1) |
| architecture | `ARCHITECTURE.md`, ADRs | Outline; plan, doc and `AGENTS.md` change proposals |
| docstail | Docs within scope (none for review or audit) | Changed / Checked / Open issues, or findings + verdict |
| visual-design | Design artifacts or implementation | Result, material choices, unchecked items |
| requirements-prototype | `prototype/` files | What was checked; local URL |

---

## 13. Observed inconsistencies and loose ends (facts only)

1. `implementation/SKILL.md` "Review triggers" cites "(v2 §4.0)", which no shipped file defines [V].
2. `requirements-prototype` §6 names "TalkBook", a product that is not defined in the plugin [V].
3. `requirements-prototype`'s description refers to "the visual design workflow" without naming the `visual-design` skill [V].
4. `.codex-plugin` `shortDescription` values are truncated at the first period (architecture, milestone-planning) [V].
5. Only the `task` skills have `metadata.version`. The plugin version (0.9.2) and the skill versions (0.5.0–0.7.0) are independent [V].
6. `docstail/README.md` install steps (copy `SKILL.md`) differ from the root README (marketplace) [V].
7. The band's injected context in this session did not match `bandContext()` in the working tree [V observed; A cause: an older installed version].
8. `models.md` bans Claude Fable and GPT Astra; the hook enforces only `/astra/i`, for Codex models [V]. [A] Claude model choice is not hook-enforced.
9. `architecture`'s persona and §12 assume a mobile app; the other skills are stack-neutral [V].
10. The `task` skills resolve the contract by the relative path `../../references/`; the root README covers manual installs, and the Claude and Codex plugin loaders are assumed to keep the plugin tree intact [A].

---

## 14. Suggested reading order for the reviewer

1. `README.md` (root) and `plugins/task/README.md`: scope and the lifecycle.
2. `plugins/task/references/workflow-contract.md`: shared vocabulary (Handoff, Packet, Runs, Verify, Retry budget).
3. `task/skills/definition` "Lanes", then `implementation` (Phase 1, Commits, Review triggers) and `review` (rule 10, item 10): the densest overlap.
4. `codex-collaborator/skills/codex-collaborator/SKILL.md` §1, §3.6, §6, with `register.tsx` `bandGap`/`bandContext`.
5. The remaining single-skill plugins; each is self-contained apart from the rows in §2.2 and §11.
