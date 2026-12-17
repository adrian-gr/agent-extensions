# Agent Extensions — Skill Shortening and Splitting Review

**Reviewed snapshot:** `workflow-verify-usage`, `02768c4` (2026-12-17). First written against `main` `cfe7e72` (2026-12-16); §3 lists what changed since.

**Purpose:** Remove repeated rules from the skills without weakening the v0/v2 workflow safeguards. This is a list of duplicates to remove, not a size target. No skill files have been changed by this review, and no before/after runs exist yet.

**Verdict:** The task skills, `codex-collaborator` and `requirements-prototype` repeat the same rules across ground rules, phases, report and self-check sections. Remove that repetition in place. Keep the five task entry points and one collaborator skill; add no new skills or reference files until a host is shown to skip extracted material.

## 1. Inventory

`wc -w` source words on `02768c4`, not tokens. A task normally loads one entry point plus the references it reads, so these totals do not predict per-task savings. Judge each cut by the repetition it removes, not by a word budget.

| Skill | Words | Main repetition |
|---|---:|---|
| `task:review` | 3,753 | Independence, mode, evidence and finding checks recur in Inputs, Ground rules, What to look for, Phase 1 and Self-check. |
| `task:implementation` | 3,693 | Authorization, record/commit/evidence and final-trigger rules recur in Ground rules, phases, Recording, Commits and Self-check. |
| `requirements-prototype` | 2,819 | Quick path restates Files, Review rails, Platform simulation, App architecture and Verify; `assets/starter/` already implements most of it. |
| `codex-collaborator` | 2,813 | Restates lane, approval and review rules that `references/workflow-contract.md` already holds. |
| `task:investigation` | 2,777 | Plan by lane, phase gates and checklists repeat; one lane-specific procedure and one output schema would do. |
| `task:review-fixes` | 2,696 | Disposition, stop and verification rules overlap `task:review` and `task:implementation`; the report repeats the record. |
| `task:definition` | 1,852 | Readiness report and Self-check overlap. |
| `architecture` | 1,795 | Output description is longer than the applicable sections need. |
| `visual-design` | 1,649 | Design-quality and inspect/refine advice overlap. Low priority. |
| `milestone-planning` | 1,400 | Ground rules, process, output and Self-check overlap. Low priority. |
| `docstail` | 1,087 | None material. Leave it. |

References (`references/*.md`) total 8,768 words, of which `evals.md` (1,791) is maintainer-only and two byte-identical `workflow-contract.md` copies (1,175 each) are packaging, not duplication to remove. READMEs are already short except `plugins/task/README.md` (1,066), which can link to the canonical lane and evidence sections instead of restating them. `workflow-improvements/*.md` is maintainer history, not agent context; leave it.

## 2. Duplicates to remove

| ID | Evidence on `02768c4` | Smallest fix |
|---|---|---|
| S1 | All five task skills carry the same `Where project docs are` bullet (`definition:22`, `investigation:20`, `implementation:20`, `review:27`, `review-fixes:28`). | Move it to one `Project docs` section in `plugins/task/references/workflow-contract.md` and point to it. Keep PRD source, `AGENTS.md` location, root/docs precedence and the conflicting-copy question unchanged. Other plugins keep their own short version. |
| S2 | `task:implementation` and `task:review` restate their rules in Ground rules, phases and Self-check; `task:review-fixes` repeats review and implementation rules. | One procedure per phase. Keep a short Self-check only for omissions that are dangerous; drop items that verify nothing new. |
| S3 | `task` skills and `codex-collaborator` restate lane, approval and review rules the shared contract already holds. | Keep the rule in the contract and a pointer in the skill. Keep only phase- or host-specific decisions local. |
| S4 | Definition, investigation, implementation and fixes each require their own full report and self-check. | For an authorized Lightweight or familiar Standard cycle, report briefly and rely on the Packet/Handoff. Keep standalone phase output when only one phase is requested. |
| S5 | `requirements-prototype` Quick path and §§2–5 explain wiring the starter already implements (`assets/starter/app.js` shows `FLOW` and `REQS`). | Make the starter the example and keep a short customization checklist. Keep behavior the starter does not guarantee, especially observed requirement coverage. |
| S6 | `codex-collaborator/references/prompts.md` (1,596) paraphrases checkout, scope, verification and Handoff ownership differently per template. | One common envelope plus phase-specific fields. Never cut the evidence, scope, sandbox and retry payload the receiving agent needs: it cannot read the launching skill. |

## 3. Status since `cfe7e72`

Resolved on `02768c4`:

- Band hook keeps quoted `--effort "high"` and drops a saved banned model on restore, with regression tests (`0112f8d`).
- Required reviews of Claude-written code use the acceptance-criteria-aware rescue template; stock `/codex:review` is optional (`0112f8d`).
- `models.md` no longer has the unverified practitioner notes (`0112f8d`).
- Unapproved ADRs stay Proposed and their rows Provisional (`0112f8d`).
- The band asks for the collaborator only before a Codex dispatch or cross-vendor review, for Standard or Controlled work, or on request (`c147320`).
- Controlled negative tests record who wrote them (`c147320`).
- `task:implementation` states its retry budget and lane review once (`5423fe7`).

Still open:

- **Immutable review input.** The review snapshot (`codex-collaborator/references/evidence.md`, Review snapshot) detects a change during a review of uncommitted work but does not pin it. Decide whether required reviews must run on a commit before merging the `task` and collaborator review rules (S3).
- **Collaborator routing.** `hooks/band/register.tsx:59` still loads the skill for all Standard work, broader than loading it only for an actual dispatch or cross-vendor review. Decide whether that is intended.

## 4. Structure

- Keep the five task entry points and the one collaborator skill. Do not split a skill because it is long.
- Recheck stays a mode of `/task:review` (`review/SKILL.md:19,64`).
- Tighten sections in place. Extract a reference only when a host is shown to skip it in runs that do not need it; otherwise the split saves nothing.
- Keep both `workflow-contract.md` copies byte-identical so each plugin installs on its own; compare them (`cmp`) whenever one changes.
- Links must resolve from the installed plugin package, not only from the repository root.

## 5. Never cut

When applicable: authorization, independent read-only review, finding severity, negative-test ownership, rollback, protected paths, evidence tied to the candidate, write/read-only boundaries, retry budget and current-base mergeability. Remove prose only where a named, existing check enforces the same rule.

## 6. Rollout

1. Pilot on `task:implementation` and `task:review`. For these two, map each removed instruction to the rule that still covers it.
2. Then the other task skills, collaborator and prototype, each as a separate bounded change with a readable diff.
3. For each change: check the diff for lost safeguards, run the `evals.md` cases for any path whose instructions changed, check installed-package links, and `cmp` the contract copies.
4. Keep the skill names, frontmatter routing and artifact formats unchanged.
