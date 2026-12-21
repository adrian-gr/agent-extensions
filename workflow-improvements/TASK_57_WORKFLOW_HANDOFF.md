# Handoff: workflow improvements from task 57

Written 2026-12-21 for a fresh session in `agent-extensions`. Task 57 is `tasks/57-conversion-pipeline.md` in the
`talk-book-app` repository, a Controlled task run with `task` 0.12.0 and `codex-collaborator` 0.9.0.

**Goal:** make Controlled tasks cheaper without losing what worked: the independent final review found four real defects
after 266 tests passed, and the first recheck found a regression caused by a fix.

**State (2026-12-21):** items 1–5 are implemented in `task` 0.13.0 and `codex-collaborator` 0.10.0, but their effect
isn't measured yet. Item 6 and D5 are open. "Current rule" below describes the versions before the change. The baseline
comes from one task, so treat causes as hypotheses.

## Before you start

- Telemetry fixes were uncommitted in the working tree when this was written (`telemetry/`, `tests/telemetry/`). They
  are separate work: don't mix them into these changes. They credit follow-up turns to their task, so the comparison
  under [Measuring the result](#measuring-the-result) needs them.
- Items 1–5 edit the same plugin files. Do them one after another on one branch, not in parallel.
- Items 1 and 4 change approval or recheck gates, so
  [Lane and approval](../plugins/task/references/workflow-contract.md#lane-and-approval) makes them Controlled. Confirm
  the lane with the developer before editing.
- Get the [decisions](#decisions-for-the-developer) first.

## Order

| Order | Item | Where | Why here |
|---|---|---|---|
| 1 | 4 · Severity by consequence | `task` plugin | Small, and it decides when a recheck runs |
| 2 | 5 · One reviewer | `task` plugin | Small, same review files |
| 3 | 3 · CI results stay on the PR | `task` plugin | Removes entries that item 2 would otherwise trim |
| 4 | 2 · Smaller task record | `task` plugin | Builds on item 3 |
| 5 | 1 · Codex writes negative tests | `task`, perhaps `codex-collaborator` | Largest change to how a step runs |
| Any time | 6 · Startup context | Developer's app settings | No repository change |

## Items

### 1. Codex writes the negative tests for every Controlled step

**Evidence.** Codex wrote them only for step 1, which had no findings. Claude wrote both code and negative tests for
steps 2 and 3, where all five findings landed. The developer approved step 3's tests 46 seconds after the step finished.
The step 1 job cost 8.0k Codex output tokens and 283 seconds.

**Current rule.** Written by the vendor that didn't implement, *or* approved by the developer:
[implementation rule 10](../plugins/task/skills/implementation/SKILL.md) and
[Lane and approval](../plugins/task/references/workflow-contract.md#lane-and-approval). In task 57 the choice (DEC-6)
covered step 1 only.

**Change.**
- Make the other vendor the default for every Controlled step that covers a failure scenario. Keep developer approval as
  the fallback when that vendor is unavailable, with the reason recorded.
- Have [investigation](../plugins/task/skills/investigation/SKILL.md) plan the job per step, so it isn't a separate
  decision each time.
- Ask the test author to derive further failure cases from the criteria, not only to write the planned list. F-1 to F-3
  (an overwritten input, an inherited property name, a duplicate graph node) weren't in the approved failure table.
- Say when the job runs. Tests need an interface: in step 1 Claude wrote the fixture first, then Codex wrote tests
  against the existing parser. For a new module, settle the exported signatures first, or run the job after the code
  commit from the spec.
- Keep one writer per checkout.

**Done when** the implementation, investigation and review skills and the contract state the same rule, and a Controlled
step with self-written negative tests and no recorded reason is a finding.

### 2. Shrink the task record

**Evidence.** Requests that wrote the task file produced about 95k of Claude's 280k output tokens. This is a
classification by script, so read it as "roughly a third". The file was already 59 KB when the plan was approved and
ended at 89 KB. Each implementation session read most of it. Of the 20 commits after the approved plan, 12 are record or
review commits: 3 step records, 2 test approvals, 2 saved reviews, 2 fix records, 1 second recheck, 1 merge preparation
and 1 CI update.

The 29–38 KB of tasks 54–56 and 58–59 is a weak comparison, because some of those may not be implemented on that branch.
Tasks 141a, 141d and 141f are 46–56 KB.

**Current rule.** [Recording in the task file](../plugins/task/skills/implementation/SKILL.md) and
[Recording in review-fixes](../plugins/task/skills/review-fixes/SKILL.md) ask for one entry per check.
[Context economy](../plugins/task/references/workflow-contract.md#context-economy) limits logs, not entries.

**Change.**
- **Execution part (30 KB):** state each fact once. Step Results holds the outcome, Verification Results one line per
  check, and the Packet links to them. Leave out diagnostic mutation runs unless they changed a test.
- **Plan part (59 KB):** once an audit item is folded, keep one line with its verdict and subject. Remove option text for
  decided `DEC-x` entries beyond the chosen option and reason.
- **Commits:** put a developer approval in the next record commit instead of its own. Commit a saved review together
  with the record of its fixes. Keep code and record commits separate.

**Keep:** Base and Candidate, the approved plan revision, finding dispositions and approval evidence. The Controlled gate
compares approved steps with current ones, so trim the plan before approval, not after.

**Done when** the rules name what is left out, and a similar Controlled task needs about 6 record commits instead of 12.

### 3. Stop recording final CI results in the task file

**Evidence.** Commits `4c43d3a` and `6191943` recorded CI for the previous head. Each created a new head that needed CI
again, so "CI at the final PR head" could never be closed in the file.

**Current rule.** [Verify](../plugins/task/references/execution.md#verify) asks for the tested SHA and an evidence link,
and the [Packet](../plugins/task/references/execution.md#packet) has a `CI:` line with a status. The same section already
says CI owns these results as PR checks.

**Change.**
- After the final Candidate, the PR checks are the only record of hosted CI. Set the Packet line to a fixed
  `CI: see PR checks`, and don't add Verification Results or Remaining Work entries for the merge head.
- Update everything that depends on the old line: the Packet completeness check, Handoff `Open:`, and the
  [Mergeable](../plugins/task/references/workflow-contract.md#states) state, which should read the PR directly.
- Keep first-pass verification evidence, which the telemetry importer reads from `First pass:`.
- Give human minutes a place before the last record commit. Adding them later creates the same loop. `telemetry.mjs
  import` also reads an uncommitted edit.

**Done when** a task can reach Mergeable with no commit after its last review record.

### 4. Grade severity by consequence

**Evidence.** All five findings were Blockers, including a documentation gap (F-4) and a path-casing problem in check
mode (F-5). The second recheck covered only those two and found nothing. It cost 6.3k Codex output tokens and 181
seconds, plus Claude's turns around it.

**Current rule.** [Severity](../plugins/task/skills/review/SKILL.md) makes any unmet criterion a `Blocker`.
[Review triggers](../plugins/task/references/workflow-contract.md#review-triggers) then requires an independent recheck
for any `Blocker` or `Major`.

**Proposed scale.**
- `Blocker`: data loss, a security risk, wrong results in supported use, or a pending decision implemented.
- `Major`: an unmet criterion with a real but limited consequence, a required test missing or unable to fail, scope
  exceeded, or a record that claims evidence it doesn't have.
- `Minor`: a gap that fails safely and visibly, or wording that needs correcting, with no wrong result or data change.

Severity must not decide whether an unmet criterion gets fixed. The rule in
[Finding dispositions](../plugins/task/references/review-contract.md#finding-dispositions) stays: fix it, or get a
developer-approved revision.

**Check it against task 57:**

| Finding | Expected grade |
|---|---|
| F-1 · Scratch run overwrites a shipped bank | Blocker |
| F-2 · Unknown sub-field type becomes a number field | Blocker or Major |
| F-3 · Duplicate graph node silently replaces metadata | Blocker or Major |
| F-4 · Storage contract omits when to pin option IDs | Major at first review; Minor for the leftover wording |
| F-5 · `--check` rejects the catalogue under another letter case | Minor |

With these grades the first recheck still runs, and the second becomes an author self-check.

**Done when** the scale gives these grades, and the first-pass definition ("zero Blockers or Majors") still makes sense.
Results before and after the change won't be directly comparable, so note the plugin version when comparing.

### 5. Don't review twice

**Evidence.** While Codex reviewed, the launching Claude session read the converter, CLI and parser and ran its own
comparison. It reported none of the four Blockers. Its context was about 178k tokens before Codex returned, and reached
260k through the fixes and rechecks.

**Current rule.** [External review dispatch](../plugins/task/references/review-contract.md#external-review-dispatch) makes
the launcher own the dispatch but doesn't say what it should not do. Running `/task:review` loads the full review
instructions into the launcher.

**Change.**
- When the review is delegated, the launcher only checks the gate, pins Base and Candidate, writes the prompt,
  dispatches and waits. It doesn't read the changed code or run review checks.
- When the result returns, it reads only the code each finding cites and reproduces that finding. This was useful in
  task 57, so keep it.
- After saving the review, recommend `/task:review-fixes` in a fresh session.

**Done when** the review skill has a short launcher path that comes before the reviewer instructions, and
`codex-collaborator` doesn't contradict it.

### 6. Cut startup context

**Evidence.** The seven task 57 sessions started at 69–75k tokens. Multiplied by their 267 requests, that is 19.4M of
39.5M cache reads. It is an upper estimate, because the first request also holds the prompt and the skill's instructions.
Sessions in `agent-extensions` start at 66–71k, so the project isn't the main cause. One session there on 2026-12-17
started at 49k; finding out what differed is a good first step.

**What is known.** User settings enable four plugins: `codex`, `codex-collaborator`, `docstail` and `task`. The workflow
needs all but `docstail`. No MCP servers are configured in `~/.claude.json`, so the app's own connectors, tools and skills
are the likely source.

**Change (developer, in the app).** Turn off connectors and skills that coding sessions don't use, one group at a time.
Start a new session after each and compare its first request. Keep what the workflow and daily work need.

Print the first-request size of recent sessions, with the project folder name from `~/.claude/projects` as the argument:

```sh
node -e '
const fs=require("fs"),d=require("os").homedir()+"/.claude/projects/"+process.argv[1]+"/";
for(const f of fs.readdirSync(d).filter(f=>f.endsWith(".jsonl"))){
  for(const l of fs.readFileSync(d+f,"utf8").split("\n")){
    let o;try{o=JSON.parse(l)}catch{continue}
    const u=o.type==="assistant"&&o.message?.usage;if(!u?.output_tokens)continue;
    console.log(o.timestamp.slice(0,16),u.input_tokens+u.cache_read_input_tokens+u.cache_creation_input_tokens);break}}
' C--Users-adria-projects-talk-book-app | sort | tail
```

Run it in Git Bash. **Done when** the developer has chosen what to turn off and the new starting size is recorded here.

## Decisions for the developer

| # | Question | Recommendation | Decision (2026-12-21) |
|---|---|---|---|
| D1 | Are items 1 and 4 handled as Controlled? | Yes: they change gates | No. The developer lowered the lane to Standard, without a Codex audit or review, and gave no reason |
| D2 | May a developer approval still replace Codex-written negative tests? | Only when Codex is unavailable, with the reason | As recommended |
| D3 | Is the new severity scale accepted, including Minor for failures that are safe and visible? | Yes, with the task 57 grades as the test | Accepted |
| D4 | Is `CI: see PR checks` enough as the merge evidence in the Packet? | Yes, unless an audit needs CI results in the repository | Yes |
| D5 | Which connectors and skills can be turned off? | Decide after measuring each group | Open |

## Finishing the plugin changes

- Bump the version in all three places for `task`: `plugins/task/.claude-plugin/plugin.json`,
  `plugins/task/.codex-plugin/plugin.json` and `.claude-plugin/marketplace.json`. For `codex-collaborator`, bump its
  `plugin.json` and the marketplace entry.
- Update the [task README](../plugins/task/README.md) where it describes lanes, reviews and scenarios, and the affected
  cases in `tests/fixtures/plugin-workflows/`.
- State each rule in one place and link to it. The skills are already long.
- Run the full test suite: `node --test "tests/**/*.test.mjs"`.

## Measuring the result

Run the next comparable Controlled task on the new version, then `collect`, `import` and `report`.

| Measure | Task 57 |
|---|---|
| Claude output tokens | 279,519 |
| Claude cache reads | 39,464,160 |
| Codex output tokens | 41,363 over 6 jobs |
| Human minutes | 120 (review) |
| Task file size | 89 KB |
| Record or review commits after plan approval | 12 of 20 |
| Final review | 4 findings; 1 more in the first recheck |
| First request of a session | 69–75k tokens |

Lower cost counts as an improvement only if the final review stays independent and defects aren't found later instead.
One task can't prove it; look for the same direction over several.
