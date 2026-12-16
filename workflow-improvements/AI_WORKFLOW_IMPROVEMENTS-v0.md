# AI Workflow Improvements

How to make an AI-assisted development workflow faster and cheaper without giving up the safety it was built for. Nothing here depends on a particular project, language or tool. Commands, tools and scripts appear only as examples. The scripts are short and assume bash and git, so adapt them to your setup.

## Starting point

This document assumes a team workflow along these lines:

- **Instruction and project docs** the agent reads: an agent instruction file (for example `AGENTS.md`), a workflow description, coding guidelines, a testing guide, requirements, plans and an architecture document.
- **A phase-based task flow**, where each phase is a separate agent run with a human approval in between: define the task → investigate and plan → implement one step per run → fix review findings.
- **Task templates**, with the full template used by default.

This workflow is safe: scope is bounded, decisions are recorded and every change can be reviewed. But it is slow and expensive for most tasks. Each phase reloads the same docs, each step waits for a person, and whether the work is correct depends mostly on people reading reports.

## Where the time goes

Speeding up the agent is not enough to make the workflow much faster. For each task, people spend time in four places:

| Cost | What it is |
|---|---|
| **Spec** | Working out and writing down what the task should do |
| **Waiting** | The task sits idle until a person approves the next phase |
| **Review** | A person reads plans, reports and diffs |
| **Rework** | Fixing what got through: review rounds, reverts, bugs found after merge |

The time the agent spends working is cheap, and it can run while people do something else. Making it faster helps little once people are no longer watching it. The speed-up you can get is limited by the share of time people still spend: if review and specs take 40% of a task's elapsed time today, removing everything else entirely still gives at most 2.5x.

So this document uses one main measure: **human minutes per merged change that is not reverted or reworked within 14 days.** Every improvement below names the cost it reduces. An improvement that reduces none of them doesn't belong in the workflow.

A realistic expectation is 2–3x on routine work, with fewer defects. Treat claims of 10x across all work as a hypothesis for your measurements to test, not as the goal.

## Summary

| # | Improvement | Reduces | Effort |
|---|---|---|---|
| 1 | Measure before changing anything | (makes the rest provable) | Low |
| 2 | Write specs that leave nothing to guess | Spec, Rework | Low |
| 3 | Make "done" a check that passes, not a judgment | Review, Rework | Medium |
| 4 | Route by risk, decided by the diff | Waiting, Review | Low |
| 5 | Independent review, focused on correctness | Review, Rework | Low |
| 6 | Lean instructions; hard rules enforced by tools | Rework, cost | Low |
| 7 | Secure the agent and the supply chain | Rework (the expensive kind) | Medium |
| 8 | Run work in parallel, limited by review capacity | Waiting | Low–Medium |
| 9 | Improve the setup with evidence | Rework over time | Medium |
| 10 | Start on foundations agents can build on | Rework | Medium, once |

If you only adopt three, adopt **1, 3 and 4**. An Experiments section near the end lists ideas that aren't proven yet, with how to test them. They come first because the others depend on them: without measurement you can't tell what helped, and without mechanical checks the fast path is not safe.

---

## 1. Measure before changing anything

### Problem
Without a baseline there is no way to tell whether a change helped, or which change it was.

### How to apply
Record these per task, starting **two weeks before** changing the workflow:

| Metric | How to measure |
|---|---|
| Hands-on human minutes | Rough estimate, split into spec / review / rework |
| Elapsed time | From definition to merge, with time waiting for a person shown separately |
| Review wait | How long finished work sat before someone reviewed it |
| First-pass verify rate | Did the verify script pass the first time the agent reported done? |
| Review rounds | How many times the change went back for fixes |
| Rework within 14 days | Reverted or substantially changed afterwards (yes/no) |
| Escaped bugs | Bugs found after merge that trace back to the task (review monthly; this signal is slow and rare) |
| Tokens or cost | From the agent tool's usage report |
| Path and size | Fast or full; small, medium or large |

Then introduce **one change at a time** and compare against the baseline before adding the next.

### Watch out for
- Comparing fast-path tasks with full-path tasks. Fast-path tasks are easier by design, so that comparison flatters the fast path. Compare tasks of the same size before and after a change.
- Recording that takes more than a minute per task. Cut metrics until it doesn't.

---

## 2. Write specs that leave nothing to guess

### Problem
When an agent builds the wrong thing, the cause is usually a task that left room to guess, not a weak model. Each guess costs a review round or a rewrite later.

### The change
A task is ready for implementation when someone who has never seen the conversation could build it from the written spec, and could tell from the spec when it's done.

### How to apply
- Each spec has: the goal, acceptance criteria as checkable statements, explicit edge cases (empty, error, permission denied, concurrent, offline), what is **out of scope**, and the files or patterns to follow.
- When the task is unclear, have the agent interview you: "Ask me questions until you could write the spec, then write it to the task record." Then implement in a **fresh session** that starts from the spec, not from the discussion.
- Say how complete you want the result to be. Agents tend to read requests narrowly and build the smallest thing that satisfies them. If you want edge cases and error states handled, list them.
- Name an existing example to copy whenever one exists. "Follow the pattern in X" is the cheapest context you can give.

### Watch out for
- Specs that describe how to build something instead of what should be true when it's done. Leave the how to the plan.

---

## 3. Make "done" a check that passes, not a judgment

### Problem
The agent stops when the work *looks* done. Without a check that passes or fails, a person ends up being the test suite, and finds problems late, by reading.

### The change
The agent verifies its own work with the same checks CI runs, and can't report done until they pass. People review intent and design. They don't need to find out whether the code compiles.

### How to apply

**One verify script.** For example `scripts/verify.sh`, which runs formatting, static analysis, type checks and tests, and exits non-zero on any failure. It takes `--fast` (affected tests only) for use while working. The agent, CI and developers all run the same script, and the instruction file lists the exact command for each check.

**Acceptance criteria become tests before implementation.** On the full path, a person approves the tests before the code is written, or a separate session writes them from the spec. When one session writes both the tests and the code, the tests contain the same misunderstanding as the code.

**Test integrity is checked mechanically.** Asking a reviewer to notice weakened tests is not enough. Run a check in CI that lists every change that could weaken existing tests, and require a recorded reason for each one:

```bash
#!/usr/bin/env bash
# scripts/test-integrity.sh — lists changes that could weaken existing tests.
# Exits 1 if there is anything to confirm. Usage: scripts/test-integrity.sh [base-ref]
set -u
base=${1:-origin/main}
test_re='(^|/)(tests?|__tests__|spec)/|[._-](test|spec)\.'
skip_re='\b(skip|xit|xdescribe|only|Ignore|Disabled)\b'
changed=$(git diff --name-status --diff-filter=MD "$base"...HEAD | grep -E "$test_re" || true)
skips=$(git diff -U0 "$base"...HEAD -- | grep -E '^\+[^+]' | grep -E "$skip_re" || true)
[ -z "$changed$skips" ] && exit 0
[ -n "$changed" ] && { echo "Existing test files modified (M) or deleted (D):"; echo "$changed"; }
[ -n "$skips" ]   && { echo "Added lines that may skip or narrow tests:"; echo "$skips"; }
exit 1
```

Adjust the two patterns to your test layout and frameworks. Add a coverage ratchet (coverage may not drop) if your tools support it. For the riskiest modules, run mutation testing occasionally. It tells you whether the tests would actually catch a bug.

**A completion hook enforces it.** Most agent tools can run a script when the agent tries to finish and send it back to work if the script fails. Run the verify script only when something changed since the last passing run. Otherwise the agent can't stop to ask you a question while its work is incomplete:

```bash
#!/usr/bin/env bash
# scripts/stop-check.sh — completion hook. Runs the fast checks only if the code
# changed since the last passing run, so turns that changed nothing end normally.
set -u
git_dir=$(git rev-parse --git-dir) || exit 0
state=$( { git rev-parse HEAD 2>/dev/null; git diff HEAD;
           git ls-files -z --others --exclude-standard | xargs -0 git hash-object --; } \
         | git hash-object --stdin )
stamp="$git_dir/last-verified"
[ -f "$stamp" ] && [ "$(cat "$stamp")" = "$state" ] && exit 0
if scripts/verify.sh --fast 1>&2; then
  echo "$state" > "$stamp"
  exit 0
fi
exit 2   # blocks the stop; the output above goes back to the agent
```

Claude Code example, in `.claude/settings.json`:

```json
{ "hooks": { "Stop": [ { "hooks": [ { "type": "command", "command": "scripts/stop-check.sh" } ] } ] } }
```

Claude Code stops blocking after 8 blocked stops in a row, so the hook can't loop forever. Other tools need their own limit. Keep the hook to seconds and leave the full suite to CI.

**Ask for evidence.** The task record has an **Evidence** entry: the commands run and the end of their output. "All tests pass" on its own proves little.

**Check behavior, not only code.** For user-facing changes, the agent runs the application and goes through the changed flow with an automation tool suited to the platform: browser automation for web, a UI test runner on a simulator or emulator for mobile, or a CLI or API script for services. It saves screenshots or output as evidence. Behavior that can only be checked on real hardware or external systems stays a manual check, and the task record names it.

### Watch out for
- Slow checks in the loop. If the hook takes more than a few seconds, move checks out of `--fast`.
- Access-control rules tested only through the code paths that allow access. Test one allowed and one denied case per role for every resource you add or change.

---

## 4. Route by risk, decided by the diff

### Problem
Every task, from fixing a label to changing an access rule, goes through the same phases and approvals. Most tasks are small and low-risk, so most of the ceremony adds waiting, not safety.

### The change
Two paths:

- **Fast path (default):** one run defines a short task record, plans, implements, verifies and reports. One human checkpoint, at the end, on the diff and the evidence.
- **Full path:** the complete phase-based flow, required for:
  - database schema changes and migrations
  - authentication, authorization and access control
  - payments and billing
  - public APIs and contracts between systems
  - deleting data, or handling personal or customer data
  - integrations with hardware or external systems
  - new dependencies or providers
  - changes to agreed architecture rules
  - security-sensitive configuration (secrets handling, network access, permissions)

**The agent is not the one who decides the path.** A task can start small and drift into a risky area halfway through. The path is decided by the files the change actually touches, checked in CI:

```bash
#!/usr/bin/env bash
# scripts/risk-check.sh — fails when a change touches a high-risk path.
# Run it in CI on fast-path changes. Usage: scripts/risk-check.sh [base-ref]
set -u
base=${1:-origin/main}
patterns=.ai/high-risk-paths   # one extended regex per line; # comments allowed
hits=$(git diff --name-only "$base"...HEAD \
       | grep -E -f <(grep -Ev '^[[:space:]]*(#|$)' "$patterns") || true)
if [ -n "$hits" ]; then
  echo "High-risk paths changed. This change needs the full path:" >&2
  printf '%s\n' "$hits" | sed 's/^/  /' >&2
  exit 1
fi
```

The same path list can drive code-owner rules, so that changes to risky paths need approval from a named reviewer.

### How to apply
1. Write the high-risk path list (folders, file types, dependency manifests) and the checklist above into the always-loaded instructions.
2. Make the light task template the default.
3. The fast-path command checks the list at the start and switches to the full path if anything matches. CI checks again on the final diff, where it matters.
4. If the plan touches more than about five files or adds a new module, show the plan before implementing. Thirty seconds of reading costs less than a rejected diff.
5. Anyone can promote a task to the full path at any time. Demoting one requires a recorded reason.
6. Run agents unattended for long periods only on work where "done" can be checked objectively: dependency updates, lint fixes, test clean-up, mechanical migrations. Risky areas stay at the pace of a person reviewing each step.

### Watch out for
- The fast path growing into a second full path. Keep it to one command and one record.
- Rollback. When changes merge faster, undoing them has to be cheap: small deploys, feature flags for anything user-facing, and a tested revert procedure. Where releases can't be pulled back quickly, flags and remote configuration are your only fast way back.

---

## 5. Independent review, focused on correctness

### Problem
Review is done either by the session that wrote the code, which tends to agree with itself, or by a person reading long reports. One is weak and the other is slow.

### The change
Before a person looks at a change, a **fresh session that didn't write the code** reviews it, focused on correctness. The person reads the diff, the evidence and a short list of findings.

### How to apply
- **Inputs:** the spec and acceptance criteria, the diff, the test-integrity report, and the rules that apply. Give it **read-only access to the whole repository**, enforced by tool permissions, not requested in the prompt. A reviewer that sees only the diff can't check callers, contracts or existing patterns.
- **Scope:** every acceptance criterion is met and tested; edge cases from the spec are handled; no work outside the task's scope; security; contract changes; tests not weakened. **Skip style**, which the formatter and linter handle. A reviewer asked to find problems will always find some, and fixing every finding adds layers and tests for cases that can't happen.
- **Output:** one line per finding, with file, line, severity and impact. No praise, no summary.
- **Outcomes:** each finding is fixed, disputed, deferred or blocked. Not every finding should become a change.
- **On the full path**, use a different model, or at least a higher effort setting, for the review. A second session of the same model tends to miss the same things.
- Use built-in review tools where they exist instead of building your own. In Claude Code, `/code-review` reviews in a fresh subagent, and a custom reviewer can be limited to read-only tools:

  ```markdown
  ---
  name: reviewer
  description: Reviews a change against the spec it was built from.
  tools: Read, Grep, Glob
  ---
  You are reviewing code you didn't write. Compare the change against the spec you're given,
  check every acceptance criterion is implemented and every listed edge case is tested,
  and report only gaps that affect correctness or security. Skip style.
  ```

**Give the person a review packet.** Every change comes with one short page that the person reads before the diff. The packet collects what verification and review already produced, so the person sees in a minute what is proven, what is risky and what is left to them. It goes in the pull request description or the task record:

```markdown
## Review packet: <task id> <title>
Path: fast | full    Spec: <link>    Verify: pass (scripts/verify.sh, <date>)

### Acceptance criteria
| Criterion | Test | Status |
|---|---|---|
| AC1 <short> | <test file and name> | pass |
| AC2 <short> | none, manual check below | manual |

### Checks
- Risk paths touched: none | <list from the risk check>
- Test integrity: clean | <each item, with its reason>
- Files changed outside the plan: none | <each file, with its reason>

### Review findings (fresh session)
- <file:line | severity | impact> → fixed | disputed: <why> | deferred: <where>

### Evidence
- `<command>` → <last lines of output>
- Screenshots or output files: <paths>

### Left for the reviewer
- Manual checks: <list>
- Decisions the agent made that the spec didn't cover: <list>
```

- **The agent can't edit the machine-made parts.** CI generates the verify result, the risk paths and the test-integrity report and adds them to the packet, for example as a pull request comment. The agent writes the rest.
- **Incomplete packets go back before a person reads anything.** A criterion with no test and no manual check, an integrity item with no reason, or an unexplained file outside the plan sends the change back to the agent. Turning a change back at this point costs far less than finding the same gap halfway through reading the diff.
- **Keep it to one screen.** If it grows longer, the change is too big: split it.
- **The person reads the packet first**, then the diff, starting with the flagged items and the decisions the agent made.

**People still own what they approve.** Whoever approves a merge must be able to explain the change. Ask the agent to explain anything non-obvious in the diff before approving it. When the team is new to a technology, each person builds at least one small feature mostly by hand, using the agent to explain rather than to write. People who know an area pair with whoever reviews agent changes there. AI amplifies the expertise you already have, and it doesn't replace it.

### Watch out for
- Treating the review agent as approval. A person approves every merge.

---

## 6. Lean instructions; hard rules enforced by tools

### Problem
Long instruction files are loaded on every run, cost tokens every time and spread the agent's attention across rules that don't apply. Rules that must never be broken are written as emphasized text, which the agent may still miss.

### The change
Instructions contain only what the agent can't work out from the code. Rules with zero exceptions become hooks and permission rules, which the tool enforces whatever the model decides.

### How to apply

**The always-loaded file** stays short (under about 100 lines) and holds only:
- the exact commands to build, verify and run one test
- places where the code is misleading (an old pattern that new code must not copy)
- decisions that aren't in the repo (which helper to use, how deploys work, what needs extra review)
- the high-risk path list and security rules (see 4 and 7)
- anything you have had to correct twice

Test each line with one question: *could the agent find this by reading the code, and would it look?* If yes, delete the line. Don't describe file layout or structure, because the agent reads the repo. Write the file yourself: a study of context files found that machine-generated ones lowered agents' success rate and raised cost, while human-written ones helped slightly.

**Everything else loads only when it's needed.** Rules that apply to one area are scoped to its paths (in Claude Code, files in `.claude/rules/` with a `paths:` filter). Procedures such as releases or incident runbooks go into skills or commands that load when invoked. Give doc sections stable IDs so a task can cite one section instead of a whole file. Each task record phase replaces its own section rather than appending to it, and every task starts in a fresh session.

**Hard rules are enforced by tools, not prose:**
- never read secret files → permission deny rule
- never edit applied migrations or generated code → a hook that blocks writes to those paths
- always format after editing → a hook that runs the formatter
- never push to the main branch → branch protection

Keep the enforced set small. Every hook occasionally fires when it shouldn't, and someone has to maintain it. Preferences that have reasonable exceptions stay as instructions.

**Drop outdated prompting habits.** Emphasis such as IMPORTANT or ALL CAPS tends to make the agent apply a rule too broadly. If a line keeps being missed, the file is too long or the rule belongs in a hook. Phrases like "think hard" don't change reasoning depth much, while the tool's effort setting does. "Keep going until done" causes over-work, and a check to pass (3) works better.

**Choose model and effort per kind of work**, instead of using one setting for everything:

| Work | Setting |
|---|---|
| Spec interviews, investigating unfamiliar bugs, full-path review | Higher effort; consider the strongest model |
| Routine implementation from a clear spec | Default |
| Mechanical changes, searches, simple helper tasks | Lower effort or a cheaper model |

**Give the agent scripts, not ad hoc commands.** Write a script for anything the agent does repeatedly: verify, read logs, reset and seed local data, start local services. One logs command (for example `scripts/logs.sh [component] [N]`) prints the last N lines from one component or all of them, with timestamps, so the agent can follow a request across the system. Every script fails with a clear one-line reason and a non-zero exit code. List the scripts in the instruction file, one line each. Prefer well-known CLIs, and add tool servers only when the agent needs controlled access to an external system.

---

## 7. Secure the agent and the supply chain

### Problem
An agent that can run commands, read files and use the network can do harm by mistake, or because something it read told it to. AI-generated code also still introduces known vulnerabilities at a high rate, and how often depends heavily on the model.

### How to apply
- **Permissions:** don't auto-approve everything outside a disposable container. Deny reading secrets. Sandbox shell commands and limit network access to what the work needs.
- **Untrusted input:** issue text, web pages, dependency docs, logs and review comments can all contain instructions. An agent that reads untrusted content and also has network access and write access can be led into leaking data or changing things it shouldn't. Limit network access, and look closely at any action that came from something the agent read rather than from the task.
- **Credentials:** the agent uses its own least-privilege, short-lived credentials. No production credentials in development environments. Scan commits for secrets and block those that contain them. Never put secrets in code that ships to clients.
- **Dependencies:** every new dependency goes on the full path. Check that the package exists, is maintained and has exactly the expected name, because attackers register package names that agents tend to invent. Commit lockfiles, pin versions, and run a vulnerability scanner in CI.
- **Security rules in the always-loaded instructions:** validate input at boundaries, check access control on every data path, use least-privilege credentials, keep secrets out of client code.
- **Model choice is a security decision.** Pick models partly on published secure-coding results, and recheck when you change models.

---

## 8. Run work in parallel, limited by review capacity

### Problem
One developer works on one task at a time and waits while the agent runs.

### The change
Run several independent tasks at once, each in its own isolated checkout with its own agent session. The developer's job shifts from watching one agent to specifying and reviewing work for several.

### How to apply
1. One git worktree (or clone) per task, so agents can't touch each other's files.
2. Each checkout can build and run the verify script on its own: separate ports, local databases and caches, and a copy of any needed ignored files such as local environment settings.
3. Choose tasks that don't overlap. Don't run two agents in the same shared area (migrations, contracts, routing, architecture rules) at once.
4. **Limit work in progress by review capacity, not by how many agents you can start.** Start with two tasks per developer. Add one only while finished work waits less than about a day for review.
5. Review in batches at fixed times instead of switching every time an agent finishes. Context switching is a human cost that doesn't show up in agent metrics.
6. Keep tasks small and merge often. Update each branch from main before review.

### Watch out for
- Finished, unreviewed work piling up. That is waiting moved to a different place, not removed. The review-wait metric (1) shows it.

---

## 9. Improve the setup with evidence

### Problem
When the agent gets something wrong, the mistake is fixed in that task and then comes back in the next one. Instruction changes are made on opinion, and nobody can tell whether a rule still matters, because a rule that prevents a mistake leaves no trace.

### The change
Treat the agent setup (instructions, rules, hooks, skills, model and effort choices) as code: changes are reviewed, have an owner and are tested against a regression set.

### How to apply

**Turn mistakes into checks.** The task record has a **Lessons** field: was there a mistake worth preventing, and what was added? Prefer, in this order: a test, then a lint rule or hook, then one line in the instructions with a short example. Spend 15 minutes a week as a team merging and pruning. Every two weeks, skim a few recent sessions for questions the agent asked repeatedly, commands it got wrong and information it had to search for, and turn each into a script, skill or line.

**Keep a regression set.** Collect 10–20 real past tasks. Each case is the commit to start from, the task prompt, and a check the agent never sees that decides whether it was solved:

```
evals/
  harness-files        # instruction and settings files to test, one path per line
  cases/
    <case-name>/
      base             # commit to start from
      prompt.md        # the task as given to the agent
      check.sh         # exits 0 if the task is solved
```

Run the set before and after any change to instructions, hooks, models or effort settings. Run each case several times, because agent results vary from run to run:

```bash
#!/usr/bin/env bash
# scripts/run-evals.sh — runs every regression case in a fresh worktree with the
# CURRENT instructions and prints pass rates. Run it in a container or sandbox.
# Usage: scripts/run-evals.sh [runs-per-case]
set -u
runs=${1:-3}
root=$(git rev-parse --show-toplevel)
out="$root/evals/results/$(date +%Y%m%d-%H%M%S).tsv"
mkdir -p "$(dirname "$out")"
printf 'case\trun\tresult\tseconds\n' > "$out"

run_agent() {  # replace with your agent's headless command
  claude -p "$(cat "$1")" --permission-mode dontAsk \
    --allowedTools "Read,Edit,Write,Bash" --max-turns 40 >/dev/null 2>&1
}

for dir in "$root"/evals/cases/*/; do
  name=$(basename "$dir")
  for run in $(seq "$runs"); do
    wt=$(mktemp -d)
    git -C "$root" worktree add --detach --quiet "$wt" "$(cat "$dir/base")"
    # Test today's setup, not the one that existed at the old commit.
    while read -r f; do
      [ -n "$f" ] && [ -e "$root/$f" ] || continue
      rm -rf "${wt:?}/$f" && mkdir -p "$wt/$(dirname "$f")" && cp -R "$root/$f" "$wt/$f"
    done < "$root/evals/harness-files"
    start=$(date +%s)
    (cd "$wt" && run_agent "$dir/prompt.md")
    (cd "$wt" && bash "$dir/check.sh" >/dev/null 2>&1) && result=pass || result=fail
    printf '%s\t%s\t%s\t%s\n' "$name" "$run" "$result" "$(( $(date +%s) - start ))" >> "$out"
    git -C "$root" worktree remove --force "$wt"
  done
done
echo "Results: $out"
awk -F'\t' 'NR>1 { n[$1]++; if ($3 == "pass") p[$1]++ }
  END { for (c in n) printf "%-32s %d/%d passed\n", c, p[c] + 0, n[c] }' "$out"
```

Track turns and cost too if your tool reports them. Add a case whenever a task goes badly in a way the setup should have prevented.

**Prune with evidence.** Remove a rule when the regression set passes just as well without it, not because nobody remembers it mattering.

**Give the setup an owner.** One person owns the instruction files, hooks and regression set. Changes to them go through review like code, for example with code-owner rules on those paths. Personal preferences stay in personal settings, not shared files.

---

## 10. Start on foundations agents can build on

This applies at the start of a project or before a major change.

### Settle foundational decisions early, with a time box
Open foundational decisions, such as language, framework, hosting, data model or architecture style, block everything that depends on them, and the agent guesses at structure in every task until they are made.

1. List the decisions that block architecture or planning, each with a deadline and an owner.
2. For choices between options, run a measured spike: give each option the same 3–5 representative tasks through the AI workflow, and record the first-pass verify rate and the human minutes needed to fix the result. Add the usual criteria agreed **before** the spike: fit with requirements, ecosystem maturity, the team's skills, testing tools, and build, deploy and operating effort.
3. Record each decision and its reasons as an architecture decision record. Don't reopen it without a new, concrete reason.

### Separate throwaway work from production work
Prompting without reading the code ("vibe coding") is fine for spikes, UI experiments, prototypes and one-off scripts, and those are deleted afterwards. Decide **up front** whether something is throwaway. If you will keep building on it, it is production code from the first day and goes through the normal workflow. Prototypes that quietly become products are where unreviewed code enters a codebase.

### Prove the architecture with a thin end-to-end slice
Before building features in breadth, build one small feature that runs through every layer: interface, backend, storage, access control and any external system. Keep each layer minimal. Set up CI, the verify script, deployment and rollback with it, so every later feature starts from a working pipeline. Plan simulators or mocks for anything agents and CI can't reach directly. Then write the architecture document from what the slice showed.

### Design the codebase so mistakes fail loudly
Agents copy what they see, and checks catch only what they can express. So:
- strict types and strict compiler or analyzer settings
- one established way to do each common thing, with example modules marked as the ones to copy
- contracts between systems defined once, with clients and types generated from them
- input validated at every boundary, so bad data fails at the edge instead of deep inside
- small modules with clear ownership, so a task's scope maps to a few files

---

## Experiments

These ideas aim at the remaining bottleneck, human review time. They are **not proven**. Try them only once the baseline (1) and the review packet (5) are in place.

**How to run an experiment**
1. Write down the expected effect and the decision rule before starting. For example: "Adopt if review minutes per change fall by at least a quarter over 20 changes, with no increase in rework or escaped bugs."
2. Run one experiment at a time, for a fixed number of changes, and compare against baseline changes of the same size.
3. For every bug that escapes during the experiment, check whether the experiment caused it to be missed.
4. Decide, and write the result down here, including failures. Adopt it into the numbered items or delete it. Don't keep experiments running indefinitely.

### E1. Let model disagreement direct human attention
**Hypothesis:** when two different models review the same change independently, the places where they disagree are where a person's attention is worth most.

**How:** run two independent reviews from different model vendors on the same packet inputs. Neither sees the other's findings. In the packet, list findings both reported, findings only one reported, and places where one flagged a problem the other explicitly judged correct. The person reads the disagreements first.

**Measure:** review minutes per change, and how many real problems came from disagreements compared with findings both reported.

**Risk:** both models can agree and both be wrong. Agreement is not proof, so the rest of the packet still applies.

### E2. "Read these lines"
**Hypothesis:** a person who reads only the hunks the packet marks as needing human judgment, and skims the rest, catches the same problems in much less time.

**How:** the reviewer session adds a short list of hunks that need human judgment: logic the tests don't pin down, risky paths, decisions the spec didn't cover. It marks everything else as covered by checks. The person reads the listed hunks closely and skims the rest.

**Measure:** review minutes per change, and for every escaped bug, whether it was inside or outside the listed hunks.

**Risk:** a list that misses a bug teaches people to trust it anyway. Stop the experiment if any escaped bug of high severity was outside the list.

### E3. Turn back expensive changes before review
**Hypothesis:** simple signals available when a change is created (size, number of files, file types, risk paths) predict which changes will cost the most review time. Research on agent-authored pull requests found that such signals identify the expensive ones well.

**How:** before human review, score each change on those signals. Changes above a threshold go back to be split into smaller ones or to get a plan approved first.

**Measure:** review minutes per change and review rounds, before and after. Also track how often splitting a change made it slower overall.

**Risk:** a threshold set too low turns into ceremony. Tune it with your own numbers.

## Suggested rollout

Introduce changes one at a time, in this order, and check the metrics after each.

| When | What |
|---|---|
| Weeks 1–2 | Measure only (1). Write the verify, logs and other scripts without changing the process (3, 6). Put basic security in place: deny rules for secrets, sandbox, agent credentials (7). Time-box open foundational decisions (10). |
| Week 3 | Completion hook, Evidence entry, test-integrity check (3). Spec template and the interview step (2). Start collecting regression cases from real tasks (9). |
| Week 4 | Risk path list, CI risk check, fast path (4). |
| Week 5 | Fresh-session review focused on correctness (5). |
| Week 6 | Shrink the instruction file, move hard rules into hooks, set model and effort per kind of work (6), checking each change against the regression set (9). |
| Week 7 onwards | Parallel tasks within review capacity (8). Behavior checks (3). Weekly lessons, past sessions every two weeks (9). Compare against the baseline. Then try the experiments, one at a time. |

## What changes overall

| Aspect | Before | After |
|---|---|---|
| Small tasks | Several runs and approvals | One run, one review of diff and evidence |
| Deciding the path | Same process for everything | Decided by the paths the diff touches, checked in CI |
| Deciding "done" | The agent's judgment, then a person reading | Checks that must pass, with evidence attached |
| Test quality | Assumed | Integrity checked in CI; tests from the spec |
| First review | The author agent or a person | A fresh read-only session focused on correctness |
| What the person reads | Long reports and the whole diff | A one-screen review packet, then the diff, starting with what it flags |
| Instructions | Long, written up front | Short, written from real failures, tested against a regression set |
| Hard rules | Emphasized text | Hooks, deny rules and branch protection |
| Throughput limit | Agent run time | Human review capacity, managed explicitly |
| Knowing what works | Opinion | Baseline, per-change comparison and a regression set |

## What not to change

- **The full path stays** for high-risk areas. These are where AI-generated bugs are most expensive.
- **A person approves every merge** and can explain what they approved. These changes reduce how much people have to read, not whether they decide.
- **The task record stays the single source of truth** for each task. It just becomes shorter.

## Sources

- Anthropic, [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices): completion hooks and their block limit, asking for evidence, reviewing against the spec while skipping style, read-only reviewers, path-scoped rules, short instruction files, enforcing hard rules with hooks and deny rules, effort settings, parallel sessions in worktrees, prompting habits that are no longer needed.
- Gloaguen et al. (ETH Zurich), [Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?](https://arxiv.org/abs/2602.11988) (2026): context files added over 20% to inference cost; machine-generated files lowered success rates, while developer-written ones helped slightly.
- Veracode, [October 2026 GenAI Code Security update](https://veracode.com/press-release/veracode-finds-first-meaningful-gain-in-ai-code-security-since-2025-as-average-pass-rate-hits-62): average security pass rate up to 62% (38% of tasks with a vulnerability), with the weakest models still at 44–50%, so the model you choose matters.
- CodeRabbit, [State of AI vs Human Code Generation](https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report) (December 2025): about 1.7x more issues in AI-co-authored pull requests across 470 PRs, with security issues about 1.5x higher overall. CodeRabbit sells AI code review.
- [Early-Stage Prediction of Review Effort in AI-Generated Pull Requests](https://arxiv.org/abs/2601.00753) (2026): across 33,707 agent-authored pull requests, simple signals such as patch size and file types identified the costly-to-review ones (AUC 0.96). This is the basis for experiment E3.
- Simon Willison, [Not all AI-assisted programming is vibe coding](https://simonwillison.net/2025/Mar/19/vibe-coding/) and [Vibe engineering](https://simonwillison.net/2025/Oct/7/vibe-engineering/): only commit what you can explain; AI amplifies existing expertise.
- Simon Willison, [notes on Armin Ronacher's "Agentic Coding" talk](https://simonwillison.net/2025/Jun/29/agentic-coding/): scripts over tool servers, combined logs, clear errors.
- Zack Proser, [Your Attention Is the Bottleneck, Not Your Agents](https://ai.engineer/talks/your-attention-is-the-bottleneck-not-your-agents-zack-proser-workos) (AI Engineer Europe 2026): code, behavior and requirements gates; learning from past sessions; only handing off work you can review.
- Philipp Dubach, [Karpathy's Software 3.0 Playbook](https://philippdubach.com/posts/karpathys-software-3.0-playbook/): vibe coding compared with agentic engineering.
