# Critical review of the plugins against AI Workflow v2

Reviewed at `5142104` on `workflow-improvement`, measured against [AI_WORKFLOW_IMPROVEMENTS-v2.md](AI_WORKFLOW_IMPROVEMENTS-v2.md). Each plugin was reviewed twice, independently: once by Claude (Opus 5.5) and once by Codex (gpt-6.2-sol, medium effort, read-only). **Source** says who found a finding: `Both`, `Claude` or `Codex`. Claude checked the Codex-only findings it relies on against the code. Line numbers are approximate where only Codex cited them.

Severity: **H** = breaks a v2 rule or causes wrong outcomes · **M** = avoidable cost or a gap with a concrete failure · **L** = cleanup.

---

## 1. Cross-cutting verdict

The skills come from the v0/v1 model: approve every plan, run a phase per command, review every step, and record everything. v2 is cheaper and runs by trigger. The five gaps below appear in several plugins. Fix them first.

| # | Gap | Where | v2 |
|---|---|---|---|
| X1 | **No lanes.** There is no Lightweight / Standard / Controlled classification, no reclassification when the consequence grows, and no Controlled safeguards (failure scenarios, rollback, negative tests, domain owner). `task` uses "full/light template", and `codex-collaborator` uses "Critical" with a different scope (no public contract and no CI/gates/workflow) | task, codex-collaborator, milestone-planning | §1.1 |
| X2 | **Too many human stops and review runs.** Every plan needs approval, every step is a separate command, a review follows every step, and review-fixes ends with "usually a new review". v2 runs routine Standard work in one session, requires approval only for consequential decisions, and runs a cross-vendor review only when a §4.0 trigger fires, with one round | task, codex-collaborator | §1, §3.2, §4.0, §4.2 |
| X3 | **Evidence is not tied to SHAs.** Verification records carry a date and a command but no base/candidate SHA. A review compares against the live working tree and guesses the base | task, codex-collaborator | §1.2, §4.1 |
| X4 | **The reviewer writes.** `/task:review` must create `reviews/<slug>.md`. A read-only reviewer from the other vendor therefore can't run it, and that is the route v2's tool mapping depends on | task | §4.2 "The reviewer never writes" |
| X5 | **Two workflows that don't fit together.** `task:*` and `codex-collaborator` define different plan sections, statuses, review locations and approval records. v2's example mapping uses them together, but nothing connects them. Neither has the §6.2 handoff block, the §1.2 states or the §5 packet | task, codex-collaborator | §1.2, §5, §6.2, §11 mapping |

Also missing everywhere: the **retry budget** (2 attempts without new information → change strategy; a 3rd → Blocked and hand to the other vendor) and **tests by task type** (bug red/green, refactor green/green, allow/deny for access rules).

**File contracts disagree.** The PRD is `PRODUCT_REQUIREMENTS.md` at the root in milestone-planning and architecture, but `docs/PRODUCT_REQUIREMENTS.md` in task and `docs/*REQUIREMENTS*.md` in requirements-prototype. `AI_WORKFLOW.md` and `TESTING.md` are at the root for architecture and in `docs/` for task. `TASK_TEMPLATE.md` is fixed in architecture and milestone-planning but resolved through `docs/AI_WORKFLOW.md` in task. `CODE_GUIDELINES.md` is "root or docs/" in the task README, with no path given in the skills.

---

## 2. `task` (definition, investigation, implementation, review, review-fixes)

The heaviest gap against v2. This plugin carries the core loop.

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| H | definition `:61`, investigation `:209` | No lanes and no reclassification (X1). A one-line pricing change can go through the one-cycle path with no Controlled safeguards | Definition proposes a lane with a one-line reason. Investigation and implementation stop and reclassify when the consequence rises. Only the developer can lower a lane, with a recorded reason | Both |
| H | review `:189`, README `:10` | The reviewer writes its own file (X4) | The review returns its findings. The launching session saves them in the task record or the PR | Both |
| H | implementation `:75,91`, review-fixes `:347` | A review after every step and after every fix round (X2). Independence is only "preferred" (review `:139`) | Self-review by default. Cross-vendor review on the §4.0 triggers, always for Controlled. After fixes, the reviewer re-checks only the corrected hunks and their callers. A second full round needs the developer | Both |
| H | investigation `:157,203`, implementation `:16` | Approval for every plan, and one command per step (X2) | Standard: continue in the same session unless the plan has a consequential decision. Controlled: explicit approval, after an audit by the other vendor | Both |
| H | implementation `:70,80`, review `:173` | No base/candidate SHA (X3). Review base heuristics fall back to the merge base | Implementation records Base SHA at start and Candidate SHA at the end. Every V-entry carries the SHA. Review uses the pair | Both |
| H | implementation `:57`, review-fixes `:324` | "Fix failures inside the scope" has no attempt limit | Add the v2 retry budget, then Blocked plus a diagnosis handoff to the other vendor | Both |
| H | review-fixes `:283-289` | Six dispositions. Deferred has no owner, and "outside scope" can shelve a critical defect found in a caller | `fixed` / `disputed: evidence` / `deferred: owner`. A confirmed critical defect blocks the merge whatever its scope | Both |
| H | README `:32`, definition `:58` | Depends on `docs/AI_WORKFLOW.md` sections and a task template that the plugin doesn't ship. In a fresh repo, "select the template" resolves to nothing | Ship the v2 §2 spec template as a default asset, overridable by the repo | Claude |
| M | implementation `:65-68`, review `:230` | Step statuses (Implemented/Verified) and verdicts (Ready to close) stand in for the §1.2 states, so `Verified` can be read as permission to merge | Keep step progress separate. Report the §1.2 state by name | Both |
| M | implementation report, review-fixes report | The final output is a chat report, not the §5 packet | Make the final review produce the one-screen packet in the PR description | Both |
| M | investigation `:207-214` | The plan is a 6-subsection investigation with tables, not the 3–7-line plan with AC→check and First probe | Default to the §3.1 plan. Use the full investigation only for Controlled or unfamiliar code | Both |
| M | definition `:79-87` | Always waits for answers on an outline of up to 7 questions | Interview only when the request is unclear. Record reversible assumptions and proceed | Both |
| M | implementation `:45`, review-fixes `:309` | Runs the full step suite as a baseline every time | Run on base only where it proves something (bug red). Otherwise `verify --fast` while working, the relevant checks before Candidate, and CI as the authority | Both |
| M | implementation `:27` | No tests by task type (bug red/green, refactor characterization, allow/deny) | Add the §3.3 table, or point to it | Both |
| M | review `:123` | The reviewer reads Step Results (the author's summary) first | Read in this order: spec, SHA pair, machine evidence, rules, author summary last (§4.1) | Both |
| M | implementation `:25` vs `:102` | Rule 3 says to add new decisions to Risks / Decisions, but the self-check's allowlist leaves that field out, so the agent must either break its allowlist or not record the pause | Add Risks / Decisions and Approval Record to the allowlist, and record `Decision needed` | Codex (verified) |
| M | review `:153` vs implementation `:28,67` | Review says manual checks are always "pending, not passed". Implementation records manual passes that an observer saw and uses them for `Verified`. A valid result gets rejected | Separate checks the reviewer ran from current evidence an authorized observer supplied | Codex (verified) |
| M | definition `:66,68`, investigation examples | Leaks one project's domain into a generic plugin: Row Level Security, "widget test", Flutter, Supabase, `auto-store-clients` | Make the ground rules stack-neutral. Keep stack details in examples only | Claude |
| M | implementation `:44` | No worktree or checkout check (root, branch, HEAD) before editing | Add the §7 dispatch check | Codex |
| L | review-fixes self-check `:354` | Checks the whole `git diff` against the plan, so it can't tell an inherited scope violation from a new one | Check the correction delta against the reviewed SHA | Codex |
| L | investigation self-check `:251` | A lightweight task writes fields outside "AI Investigation" and then fails its own self-check | Use the template's field mapping in the self-check | Codex |
| L | all 5 skills | Each phase re-reads AGENTS.md, CODE_GUIDELINES, TESTING and ARCHITECTURE in full | Read the sections the handoff block names (§6.2 "Read first") | Claude |

---

## 3. `codex-collaborator`

Closest to v2 in spirit. It drifted on lanes, triggers and corrections, and the band hook has real bugs.

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| H | SKILL §1 table, `register.tsx:12` | "Critical" instead of "Controlled", with a different scope (no public contract, no CI/gates/this workflow) and no reclassification (X1) | Rename and align the scope. Migrate saved `critical` band settings | Both |
| H | SKILL §6.2 | Standard review happens "when the developer asks or risk warrants", which is vague | List the §4.0 triggers and record which one fired | Both |
| H | SKILL §3.6, §4.2, §6.4 | An explicit approval stop on every plan, a dated approval record, a recheck before dispatch, and developer approval before any correction (X2) | Approval only for consequential decisions and for Controlled. Corrections go straight from fixed/disputed/deferred. The developer decides only disputed findings that matter, trade-offs and second rounds | Both |
| H | SKILL §6.4 | The correction defaults to Codex whatever the authorship. Claude then checks only the correction delta | The implementer fixes. The original reviewer re-checks the corrected hunks, callers and tests at the final SHA | Codex |
| H | `register.tsx` `tool.call` hook | Rewriting the Agent prompt means auto mode's classifier can't check the call. **In this session every Codex dispatch was refused once and had to be resent.** | Rewrite flags in a form the classifier sees, for example by having the skill write the band flags itself, or document the extra round trip | Claude (observed) |
| M | `register.tsx:24,147` | The band offers efforts `max`/`ultra`/`persistent` from `models_cache.json`. Companion v1.0.6 accepts only `none, minimal, low, medium, high, xhigh` (`codex-companion.mjs:71`), so every dispatch fails before a job is created. Saved settings are not checked again | Keep only the efforts the companion accepts, and check saved settings on start | Codex (verified) |
| M | `register.tsx:63` `withBand` | The regex removes `--model X` / `--effort X` anywhere on the first line, including the task text ("Preserve the --model example" → "Preserve the example") | Rewrite only a leading run of flags | Codex (verified by reading) |
| M | band effort vs `models.md` defaults | One fixed band effort overrides the per-stage table on every dispatch: corrections run at medium, Controlled reviews at medium instead of high. The README promises a per-stage default the code can't give | Treat the band effort as an override only when set, and let the skill raise it for Controlled review and recovery | Both |
| M | SKILL §1.3, §2, README, `visual-design.md` | Standard always splits work across vendors: Claude plans and verifies, Codex implements, even UI. v2: one implementer runs the whole loop, Claude starts UI, and work shifts with spare allowance | One vendor owns plan, build and self-review. Use the v2 starting defaults | Both |
| M | `codex-integration.md` "Reviews by Codex" | Recommends the stock `/codex:review --base`, which can't take ACs and is user-invoked. v2 §11 says to use the rescue route with the §4.2 prompt | Make rescue with the v2 prompt the required-review route. Keep the slash commands as optional | Both |
| M | `prompts.md` review templates | No priority order, no "credible failure scenario only", no input order, and the live HEAD instead of a SHA pair | Use the §4.2 prompt text and the §4.1 input order in both templates | Both |
| M | SKILL §3.3 | The plan has 8 required sections and no First probe. The audit is optional even for unfamiliar Standard work | The §3.1 3–7-line plan. Audit required for Controlled and for Standard in unfamiliar code | Both |
| M | SKILL §7 | Recovery starts after "two materially different failed attempts" and has no hard stop at the third | The v2 retry budget | Both |
| M | `prompts.md` / `codex-integration.md` | "Read-only" is enforced only by a phrase in the prompt, and nothing checks the result. The Claude reviewer is a general-purpose agent | After a read-only job, check that `git status` is unchanged. Give the Claude reviewer a read-only agent type (Explore/Plan) | Both |
| L | `register.tsx:53` `bandContext` | Every prompt tells Claude to load the skill (about 200 lines plus references), including Lightweight work | Say "for Standard/Controlled work" | Both |
| L | `models.md:16` | Hard-codes `~/.codex`, but the band honours `CODEX_HOME` | Resolve the config path the same way the band does | Codex |
| L | SKILL §7.3 | Repeated mistake → an `AGENTS.md` line. v2's ratchet tries a test, lint rule or example first | Use the §8 order | Claude |
| L | `visual-design.md:48`, `models.md` strengths | The Terra pre-screen spends a second allowance without replacing any check, and it rests on unverified anecdotes | Drop it until §9 data supports it | Codex |

---

## 4. `milestone-planning`

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| M | `:54-64` | Story ACs are unnumbered Given/When/Then lines, while task uses `AC-1`. Traceability breaks when a story is split | Number them `S-007/AC1`, and have task:definition keep the source ID | Both |
| M | `:25` walking skeleton | Foundation lists lint/CI, but not the v2 adoption step 1: a `verify` / `verify --fast` entry point, an agent-runnable environment (start, seed, run one test, tail logs) and a risk-path list | Add them to the foundation enabler. This is the cheapest point to buy v2's "single biggest speedup" | Claude |
| M | `:47` vs `:84` | Step 7 says to reorder until no forward dependencies remain, but the self-check only rejects dependencies on later milestones, so a cycle inside one milestone passes | Check for cycles, and require that each dependency comes before its dependent in the listed order | Codex |
| M | `:12` | The PRD file name is free, and downstream skills hard-code different paths | Record the PRD path in the plan header, and have consumers follow it | Both |
| L | stories | No lane hint for stories that touch auth, money, migrations or contracts | Add an optional `Controlled` tag so task:definition starts in the right lane | Claude |
| L | `:42` | Always waits for outline approval | Pause only on consequential open decisions | Codex |

## 5. `architecture`

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| H | `:15` | Plan assumptions and Open Questions count as **binding**. An unattended run can then turn an unresolved storage or auth choice into an Accepted ADR | Unapproved choices stay `Proposed` and name the work they block. Accepted needs a decision reference | Codex |
| M | `§15 AR rules`, self-check | Rules only need to be "checkable". Only dependency rules must name an enforcer, and the plugin produces no risk-path list | For each hard rule, name its test, lint or CI check, or flag it as prose-only. Output the protected-path list for the §1.1 CI check | Both |
| M | role and §6–§12 | "Architect for mobile apps", with 17 fixed sections (offline/sync, entitlements, iOS/Android/web) and no N/A rule | Mark it as mobile-oriented, or allow sections to be omitted while their numbers stay stable | Both |
| M | Pass 2 step 8 | Proposes additions to a fixed `TASK_TEMPLATE.md`, while task resolves the template through the workflow doc | Resolve the template the same way, and fill the spec's `Follow` field with the AR-xx rule and an example path | Codex |

## 6. `docstail`

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| M | whole skill | Generic. It has none of v2 §6.1 even though it's the skill codex-collaborator delegates doc setup to: AGENTS.md as the single source, `CLAUDE.md` = `@AGENTS.md` plus Claude-only notes, about 150 lines and human-written, the "would the agent find and look?" line test, stable section IDs | Add a short "Agent instruction files" section with these checks | Both |
| M | `:30-33` | Checks prose policy against code, not whether a hard rule has an enforcing control (§6.1 "hard rules are not prose") | Report a documented "never/must" rule that has no sandbox, permission, CI or branch-protection backing | Codex |
| L | `:103` | "Don't report arbitrary word-count targets" conflicts with v2's about-150-line budget for AGENTS.md | Make an exception for budgets the repo or its workflow sets | Claude |
| L | task-template edits | No check of a rewritten task template against §2 (cold-read test, AC IDs, Follow) | One line to add | Codex |

## 7. `visual-design`

Mostly outside v2. One gap:

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| M | §6 `:204-213` | Render inspection is required, but v2 §3.3 "drive the flow and capture the result" isn't: no saved evidence, and no interaction run for implemented UI | For implemented UI, drive the affected flow, save captures as evidence, and name the interactions left unverified | Both |
| L | description | 7-line description, loaded for every routing decision, with handoff instructions inside | Move the handoff rule into the body | Claude |

## 8. `requirements-prototype`

| Sev | Location | Issue | Fix | Source |
|---|---|---|---|---|
| H | `assets/starter/app.js:244` | **Bug.** `JUMPS.empty` sets `S.items = []`, which breaks the "jumps keep the reviewer's data" contract two lines above it and in SKILL `:99`. Back/Forward replays it through `popstate` (`:331`), so it wipes the reviewer's work again | Render the empty state from scenario state without clearing items, or label it as a jump that clears data | Codex (verified) |
| M | `app.js:223` R4, `:276` | `shows()` is true on an untouched form, so "title is required" counts as demonstrated when it hasn't been shown. Each row has one destination with no per-platform choice, against SKILL `:114-125` | Count observed outcomes only, and label entry points as "Try:" | Codex |
| M | SKILL `:129-200` | Much of the skill describes what the starter already implements (frames, `fit()`, sheets, scrolling). By v2's line test, the agent would find it in the code | Cut to the contract plus "see the starter" | Claude |
| L | SKILL `:205` | Project leak: "TalkBook" | Make the example neutral | Claude |
| L | `:234` | The signature element is required even for a narrow demo | Make it optional | Codex |

---

## 9. Suggested order

1. **X4 + X3** in `task`: the review returns findings instead of writing a file, and evidence carries SHAs. Small edits, and they unblock the v2 cross-vendor route.
2. **X1 lanes** in `task:definition` and `codex-collaborator` (rename Critical → Controlled, migrate the band value).
3. **X2 triggers**: replace "review every step" and "approve every plan" with the §4.0 triggers and §3.2.
4. Band hook bugs: the effort list, the `withBand` regex, and the auto-mode re-prompt.
5. The `requirements-prototype` starter bug.
6. Unify the file paths across the planning plugins and `task`.
7. Bring the plan, packet, handoff block and retry budget into one shared reference instead of a copy in each skill. Deferred X5 work: align the §1.2 state names and map approval records between `task` and `codex-collaborator`.

Not checked: live hook registration and band rendering in the Desktop app. No skill was run end to end against the evals.
