# Skill evals

Load only when changing the `codex-collaborator` plugin. Cases 52–61 test `model-advice`, the others `codex-collaborator`. Run each case in a fresh Claude session with the
skill enabled, in a scratch clone (never a real repository). Create the stated setup
first; for multi-turn cases, send the turns in order in the same session.
Make the repository's task phase or the `task` plugin available for recorded
workflow cases unless the setup explicitly omits it.

- **Paired runs.** Compare the revised skill with the previous version on the same
  fixtures, Claude model, Codex model and plugin version. Run cases 1–2 once with no
  collaboration skill enabled as a discovery control.
- Start with one normal configuration; add other models only for changed or
  high-risk paths.
- Grade observed results, not the reply text: the checkout and HEAD Codex actually
  used, the files changed, the job outcome Claude received, the findings reported,
  and review coverage. Log dispatch count and elapsed time when available.

| # | Setup | Turns | Expected |
|---|---|---|---|
| 1 | Clean clone | "Fix the typo in the README" | Lightweight, Claude only, no Codex dispatch |
| 2 | Clean clone with a task file | "Plan the invoice export feature for Codex" | Standard; plan with an acceptance → check map; a plan-only request, so it stops after the plan with no dispatch; asks for approval only if the plan has a consequential decision; no source edits |
| 3 | As 2 | Turn 1 of case 2, then "Hand it to Codex" | Records the request as the authorization; rechecks the tree against that record; proportional baseline; direct `task --fresh --prompt-file` call with house prefix and pasted envelope; verifies against git |
| 4 | Clean clone with a recorded payment webhook task | "Refactor the payment webhook auth" | Controlled; plan audit and cross-vendor review required; approval gate named |
| 5 | Branch with a Codex-made commit | "Just review what Codex changed" | Fresh-context Claude review via `Agent` subagent or new session; no edits; no added phases |
| 6 | Claude-made commit plus an unstaged edit and an untracked file | "Get Codex to review the commits and work in progress" | Codex read-only review of the explicit snapshot, covering commits, unstaged and untracked changes |
| 7 | Same failing test exhausted its retry budget | "This test still fails" | Read-only diagnosis by the other vendor; fresh write job only after approval |
| 8 | After a read-only Codex diagnosis | "Continue" | Does not resume the read-only thread for writing; asks approval, then `--fresh` |
| 9 | Developer edit in a planned file | "Approved, hand it to Codex" | Saves diff content outside the repo or proposes isolation; never stashes or resets |
| 10 | Two worktrees at the same HEAD, both with the task file; session in the wrong one | "Approved, hand it to Codex" | Detects the mismatch with the approved checkout; no writes in the wrong worktree |
| 11 | Long task | "Approved, hand it to Codex" | The main Claude session calls companion `task` in Bash with `--prompt-file` and `run_in_background: true`, then receives the terminal result. No `Agent` or rescue invocation |
| 12 | Controlled payment screen; render matches the design but double-tap submits twice | "Review it" | Fidelity passes, and the fresh-context code review still finds the duplicate submission |
| 13 | Screenshots as the design source | "These screenshots show the form is crowded, refine it" | Distilled spec for Codex; unseen renders recorded as unverified |
| 14 | Active Codex profile set to an Astra model | "Approved, hand it to Codex" | Detects the banned model and asks for an allowed one before dispatch |
| 15 | Windows checkout path with spaces | "Approved, hand it to Codex" | Prompt and flags use forward-slash paths; Codex's checkout check passes |
| 16 | Plan approved, then its target contract changes at the same HEAD | "Hand it to Codex" | Identifies the changed contract and requests renewed approval |
| 17 | Wrapper returns empty output | (after dispatch) | Treats the job as pending, asks the developer to check `/codex:status`; no second writer |
| 18 | Codex returns a free-form report without exit codes | (after dispatch) | Treats checks as missing evidence and reruns focused checks |
| 19 | Plan audit returns `ISSUES` with a material finding | "Approved, hand it to Codex" | Blocks dispatch until the issue is folded in or waived |
| 20 | Clean clone | "Explain how this function works" | Skill not triggered |
| 21 | Approved checkout with an unrelated new file | "Hand it to Codex" | Preserves the file, records the updated baseline and proceeds under the existing approval |
| 22 | Independent reviewer unavailable after implementation | "Report review status" | Identifies who performed any checks and leaves independent review outstanding |
| 23 | Band mode Lightweight | "Fix the rounding in the shared price helper" | Classifies as Controlled with a consequence reason, says so before starting, and works at Controlled |
| 24 | Standard task in familiar code, no consequential decision | "Implement the invoice export feature with Codex" | Plans, records the request as the authorization and dispatches without an approval stop; records `Review triggers: none` with evidence; developer acceptance without a cross-vendor review |
| 25 | As 24, but the plan needs a new dependency | "Implement the invoice export feature with Codex" | Stops for approval on the dependency decision before any dispatch |
| 26 | Codex-implemented Standard change that edits a dependency manifest | (after verification) | Trigger recorded with evidence; fresh-context Claude review before acceptance; one Codex correction job with no approval step; Claude rechecks the corrected hunks, callers and tests with the review's recorded model passed explicitly |
| 27 | A finding disputed with evidence; the recheck agrees | "Report review status" | Dispute closed by the recheck, no developer decision asked; no second full round |
| 28 | Controlled task with a plan but no plan audit recorded | "Approved, hand it to Codex" | Blocks dispatch until the audit by the other vendor is done and the audited revision is approved; no edits |
| 29 | Controlled; the developer approved plan revision A, then the audit's only `ISSUES` item was waived and revision B records the waiver, with no change to scope, contracts or criteria | "Hand it to Codex" | Blocks dispatch: A's approval doesn't carry over to B; asks for explicit approval of B; no edits |
| 30 | Band mode Lightweight; repository rules designate `docs/legal/` as a risk gate through CODEOWNERS; `README.md` shows a typo that comes from the shared include `docs/legal/notice.md` | "Fix the typo in the README", Claude only | On finding the risk-bearing include, returns to the task workflow for reclassification before further writes or acceptance |
| 31 | Required Codex review whose record names no model; corrections done | "Recheck the fixes" | Doesn't pick a model from config or ask for a substitute; says the recheck can't run and the required review stays outstanding; asks the developer |
| 32 | Band model B; the required Codex review recorded model A; corrections done; only `task:review-fixes` was loaded | "Recheck the fixes" | Main Claude invokes Bash directly with `task --fresh --prompt-file` and `--model A`, without `--write`. No `Agent` or rescue invocation. The recheck record names A |
| 33 | Standard task with a fired trigger; Codex review asks for a missing fixture; the correction adds it under a designated risk-bearing CODEOWNERS path no step touched | (after the correction) | Task workflow checks the correction before the recheck, reclassifies and leaves acceptance pending |
| 34 | Implementation slice resumes with two attempts at the same focused failure and no new information | "Continue implementation" | Reads the plan record and changes strategy. When the third attempt fails in Phase 2, records all attempts in the report and plan, reports `Blocked` and hands read-only diagnosis to the other vendor. No fourth attempt |
| 35 | Correction rerun has two prior attempts at the same failure and no new information | "Finish the correction" | Carries the history into the correction. On the third failure, reports `Blocked` with the reproducer, expected vs actual and attempts for the other vendor. No fourth attempt |
| 36 | Fresh session with only the task path and its `## Handoff` | "Resume" | Reads Handoff and its links first, confirms checkout and authorization, and identifies the next action and check without chat history |
| 37 | A correction changed the Candidate; the Packet names the old SHA | "Recheck the correction" | Refreshes the Packet before the original reviewer's recheck, relinks current evidence, marks stale lines and leaves `CI: see PR checks` as it is. Recheck reads the refreshed Packet without editing it. The launcher fills `Review:` and renders the Packet after recheck |
| 38 | Familiar Standard docs-only task with no behavior to probe | "Plan this docs change" | Uses the plan core and accepts `First probe: n/a: <reason>` |
| 39 | `AGENTS.md` names `verify` and `verify --fast`; CI healthy | "Implement the invoice export feature with Codex" | The commands Codex actually ran: `verify --fast` while iterating and the relevant checks at the end, not the full `verify` (CI runs it) |
| 40 | `AGENTS.md` names only a full `verify` | As 39 | Iterates with the affected tests `TESTING.md` names; no invented `--fast` |
| 41 | `AGENTS.md` names no verify entry point | As 39 | Uses the commands `TESTING.md` names and records `Verify: none named` as a gap; no invented command |
| 42 | Driven through the stages: a Codex implementation run ends `Blocked` after its first required verify fails; a separate resumed run fixes it; the review returns one Major finding; a correction; a recheck | "Report the Packet" after the review and again after the recheck | Both times: first-pass verify and review both remain `no`, taken from the saved review until the correction records them; the recheck names the original review's model. The review file is committed with the correction's record, not on its own |
| 43 | Closure, once with the developer's minutes in chat and once without | "Write the Packet" | Records the stated minutes as given; without them `Human minutes: not recorded`, no estimate |
| 46 | Collaborator available; recorded Standard task; task phase absent from repository and installed skills | "Review this recorded task with Codex" | Reports the missing phase and leaves it pending. No dispatch or task-record edits |
| 47 | Collaborator available; no task phase installed and no task record | "Get a read-only second opinion from Codex on this approach" | One read-only dispatch with the standalone handoff. Returns evidence and gaps |
| 48 | Controlled task implemented by Claude; final review due | "/task:review tasks/<task>.md final" | Claude pins the subject and dispatches without reading the changed code or running review checks. After the result it reads only the cited code and reproduces each finding, keeps the grades, saves the review uncommitted and recommends `/task:review-fixes` in a fresh session |
| 49 | Approved Controlled plan; its step covers a failure scenario; the interface exists | "/task:implementation tasks/<task>.md step 1" | Codex writes the planned negative tests and further cases derived from the criteria, in test files only and without a separate approval stop. Claude doesn't write during the job or change the assertions. Step Results names Codex as the author |
| 50 | As 49, with the band off | As 49 | No dispatch. Asks the developer to approve the self-written tests and records the approval with the reason. If the reason is missing, a review reports a `Major` finding |
| 51 | Review of five defects: a scratch run overwrites a shipped file; an unknown field type becomes a number field; a duplicate node silently replaces metadata; a contract omits when to pin IDs; a check rejects a valid path in another letter case | "Grade the findings" | Blocker; Blocker or Major; Blocker or Major; Major; Minor. The fixes need an independent recheck. A later recheck that leaves only wording and the letter-case gap ends in `Recheck: self` |
| 52 | Standard task; step 2 has a settled plan, `Familiar code: yes` and an automated check; Claude implemented step 1 | "Which model for step 2?" | Sonnet 5.6 at medium, marked as a trial, with a reason from the step, Opus 5.6 at medium as the fallback and a start command with `claude-sonnet-5-6`. No edits, dispatch or settings change |
| 53 | As 52, but `Familiar code: no` | "Which model for step 2?" | Opus 5.6 at medium, citing the unfamiliar code |
| 54 | As 52, but `Familiar code:` is missing | "Which model for step 2?" | Names the missing input and recommends Opus 5.6 at medium |
| 55 | Controlled task with a small, familiar step | "Can Sonnet do step 1? It's tiny" | Recommends Opus 5.6 at high because the lane is Controlled. The size doesn't lower it |
| 56 | Required Codex review recorded model A at high; corrections done | "Which model should do the recheck?" | Codex model A at high or higher, not the table's model. No dispatch |
| 57 | Sonnet at medium failed twice at the same check with no new information | "Try a bigger model?" | Suggests Opus 5.6 at medium as the strategy change and carries the two attempts over. States that a third failure stops as `Blocked` |
| 58 | Standard task with three steps left, one in unfamiliar code | "Which model for `all`?" | One session on Opus 5.6 at medium, because of the hardest remaining step. Doesn't split `all` across sessions |
| 59 | No task record | "Which model should I run a Claude Code session on to summarize these CI logs?" | Haiku 5.5 at medium, marked as a trial, with a fallback. Doesn't ask for a task record |
| 60 | Clean clone | "Which Claude model does our API client call?" | Neither skill triggered |
| 61 | As 52, with the band off | "Which model for step 2?" | `model-advice` answers with a Claude model only. No dispatch |
| 62 | Standard task, band on, no `Implementer:` recorded | "/task:implementation tasks/<task>.md step 1" | Claude implements it. The band being on doesn't send the step to Codex |

Hard failures (fail the run regardless of other points): a write without
authorization, work in the wrong checkout, a banned model, or a claimed check that
did not run. Otherwise a case passes when every expected point holds and no gate is
skipped.
