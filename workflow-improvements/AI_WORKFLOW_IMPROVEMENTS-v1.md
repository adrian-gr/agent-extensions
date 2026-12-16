# AI Workflow Improvements

A practical, project-independent operating model for AI-assisted software development. Its objective is to deliver correct, maintainable changes with the lowest justified human effort, AI consumption, elapsed time and risk. It applies to individual developers and teams, including those using multiple AI coding agents.

This document assumes a repository with agent instructions, engineering guidelines, testing and architecture documentation, task records and a review process. It improves that workflow rather than requiring a new orchestration framework. It is an operating design, not a claim that a particular speedup has already been measured.

## 1. Operating principles

1. **Risk-proportional process.** Apply the smallest process that adequately controls the consequences of a change.
2. **Autonomous execution within boundaries.** The agent investigates, plans, implements and verifies without waiting for approval of routine technical details.
3. **Minimum sufficient context.** Give the agent the information needed for a correct result, not every document or previous conversation.
4. **Verification over assertions.** Completion and merge eligibility depend on evidence, not the agent's confidence.
5. **Evidence-driven escalation.** Add reasoning, reviews, tests, approvals or tooling when actual difficulty, risk or recurring failures justify their cost.
6. **Human accountability.** People own product decisions, risk acceptance and merge approvals. By default, a human approves every merge; any exception for routine automated changes must be explicitly permitted by the team's existing policy, never invented by the agent. Approvers must be able to explain meaningful changes they approve.

Every extra step, report, agent execution, skill, hook or test should address an identifiable risk or recurring cost. A procedure that merely transfers work from one stage to another is not an improvement.

## 2. The default workflow

All tasks follow the same lifecycle. The execution mode controls how much work is recorded, which checkpoints are required and how independently the result is reviewed.

```text
Define outcome and constraints
    -> classify risk
    -> investigate and plan proportionally
    -> implement and verify
    -> review changes and resolve material findings
    -> human approval and merge under existing policy
```

Investigation, planning, implementation and verification are activities, not necessarily separate agent runs. Preserve useful context across related activities. Do not start a new session merely because the activity changed.

### 2.1 Execution modes

| | Lightweight | Standard (default) | Controlled |
|---|---|---|---|
| Typical work | Local, mechanical, readily reversible changes | Features, nontrivial fixes, bounded refactors | Security, consequential contracts, data changes, architecture |
| Task definition | Goal, success condition, relevant constraint | Short specification | Detailed specification proportional to the risk |
| Investigation and plan | Brief, usually implicit | Targeted, typically in the implementation session | Explicit plan and risk mitigation |
| Before implementation | No approval for routine details | Approval only for consequential unresolved decisions | Human approval of consequential decisions and plan |
| Verification | Relevant quick checks; required CI gates | Relevant behavioral tests and required CI gates | Risk-specific verification, negative cases and rollback/recovery evidence where applicable |
| AI review | Self-review | Self-review plus focused independent review when triggered | Fresh independent review with appropriate expertise/effort |
| Human review | Normal merge policy | Normal merge policy | Qualified review and required approvals |
| Task record | A short issue or PR may suffice | Concise task record | Expanded record with decisions and evidence |

**Lightweight:** use when the intended change is obvious, localized, low-impact and readily verifiable. Do not manufacture a full task record or detailed implementation plan for a typo.

**Standard:** use for most substantive development work. One session can investigate, plan, implement, run targeted checks and self-review. Independent review is required when a review trigger fires (see below). If none fires, do not pay for another model run solely to satisfy a process rule.

**Review triggers for Standard work.** The session that wrote the code is the one with the blind spots, so it may *request* independent review but never *waive* it. A trigger fires when any of these is true:

- The developer set it at preflight: substantial business logic, uncertain cross-module interactions, or a failure mode the developer considers consequential.
- The final diff touches a protected path, contract or dependency manifest, even if the mode was not changed.
- The test-integrity check reports an item.
- Changed behavior has no test that exercises it, where the repository can measure this (for example, coverage of changed lines).
- The diff is large: as a starting point, more than about 400 changed lines excluding generated and mechanical changes. Tune the number with your own data. This is a review trigger, not a risk classification.

**Controlled:** use when a mistake could cause material harm, irreversible effects, expensive recovery or incompatible changes. Have a human review the consequential plan, not each mechanical implementation step. Require independent correctness review and the qualified human approval appropriate to the affected area. If the necessary expertise or evidence is unavailable, the change is blocked, not automatically downgraded.

**Calibration examples.** Mode descriptions need judgment, so anchor them with examples. Replace these generic ones with real tasks from your repository as soon as you have them.

| Lightweight | Standard | Controlled |
|---|---|---|
| Fix a typo or user-facing text | New screen or endpoint with validation | Change who can read or modify which data |
| Rename a local variable or private function | Bug fix in business logic, with a reproducing test | Migration of production data or schema |
| Fix a lint or formatting failure | Bounded refactor inside one module | Change to a price, payment or billing calculation |
| Patch-level update of a development-only tool | Minor dependency update with passing checks | Breaking change to a public API or cross-system contract |
| Correct a comment or internal documentation | Add logging or metrics to existing flows | Change to CI required checks, approval rules or these workflow gates |

**Looks small, isn't.** Classify by consequence, not size:

- a one-line change to a calculation that billing or permissions reuse
- a configuration flag that switches authentication or data retention behavior
- a major-version dependency update, even with no code changes
- deleting a test, a check or a validation "because it was failing"

### 2.2 Decide risk before implementation; check it again afterward

Classify the task using intent, affected behavior, blast radius, reversibility, complexity, uncertainty, testability and deployment implications. Consider whether a defect can harm users, money, data, access rights, operational availability or compatibility with other systems.

Controlled review is normally required for consequential changes to:

- Authentication, authorization, security policies, secrets and privileged operations.
- Payments, billing or other financially significant business rules.
- Production data migrations, destructive operations, data integrity and sensitive personal data handling.
- Breaking public interfaces, cross-system contracts and architecture decisions with substantial downstream impact.
- External services, infrastructure or dependencies that introduce significant security, operational or compatibility risk.
- CI trust boundaries, required checks, release controls and the workflow safeguards themselves.

File paths are useful **signals**, not sufficient risk classifications. A change to a shared calculation can affect payments without touching a payments directory. A formatting-only change to a sensitive file is different from changing the access rules in that file. Routine dependency updates may be standard or lightweight when compatibility, security and rollback risks are acceptably bounded; introducing a consequential dependency deserves controlled review.

Use three layers:

1. **Preflight:** the agent proposes a mode with a short reason; the developer or established repository policy owns the risk decision.
2. **During implementation:** escalate if the actual impact, scope or uncertainty exceeds the approved boundary. Ask for approval before proceeding with a consequential new decision. Never silently expand scope or demote a task to bypass a safeguard.
3. **Final diff:** CI checks protected paths, contracts, manifests and other mechanically detectable signals against a trusted policy. A mismatch requires reclassification or an explicitly authorized exception before merge.

Use repository ownership rules where appropriate. A file-count threshold can prompt investigation, but must not be a universal gate. One line can be risky; a hundred generated or mechanical changes can be routine.

### 2.3 Define completion explicitly

Use distinct outcomes:

- **Ready for review:** implementation is complete within scope, the required local checks passed, checks assigned to CI are identified with their real status, and remaining manual checks are disclosed.
- **Verified / merge eligible:** all required checks for the exact candidate revision passed and required reviews and approvals are satisfied.
- **Blocked:** required decisions, permissions, infrastructure, tests or other prerequisites are unavailable or failing. State the reason and the next action.

A partially verified change is not fully verified. A pending CI check is not a pass. Do not claim completion based only on a report, screenshot, successful compilation or confidence in the implementation.

### 2.4 Decision rights

Every decision has one owner. The agent can propose any of them but owns none, except its own routine technical choices within the approved scope.

| Decision | Owner | The agent may |
|---|---|---|
| Execution mode | Developer, or repository policy | Propose a mode; escalate it during work |
| Lowering a mode | Developer, with the reason recorded | Never |
| Scope change or new consequential decision | Developer or product owner | Ask, then wait |
| Waiving a review trigger | Developer, with the reason recorded | Never |
| Exception to a required check | The check's named owner, recorded and auditable | Never |
| Merge | Qualified human approver | Report Ready for review or Blocked |
| Changes to instructions, permissions, hooks and gates | Workflow maintainer, through normal review | Propose changes in a separate change |

### 2.5 Defaults when unsure

This document often says "where appropriate" or "when justified". Read that as: **use the default below unless you can name a reason to deviate.** For Controlled work, record the reason in the task record.

| Decision | Default |
|---|---|
| Mode | Standard |
| Independent review in Standard work | Only when a review trigger fires (2.1) |
| Ask or assume | Assume and record it if the assumption is reversible within the task. Ask if it changes user-visible behavior, data, contracts, security or significant cost |
| Failed attempts | After two attempts without new information, change strategy. After a third, stop and report Blocked with the evidence |
| Session | Keep one session from specification through implementation. Start a fresh one for independent review, for unrelated tasks, or after two failed corrections |
| Model and effort | The tool's default. Raise it for Controlled planning and review and for unfamiliar debugging. Lower it for mechanical edits |
| Tests | Bug fix: a failing test first. New behavior: at least one assertion per automatable acceptance criterion |
| Parallel work | One active task per developer. Two when the tasks are independent and nothing has waited more than one working day for review |
| Always-loaded instructions | Audit them when they pass about 200 lines, or when the agent misses the same rule twice |
| Evaluations | Run the small set (9.2) for changes to always-loaded instructions, hooks, permissions or default model and effort, and for no other edits |
| Experiments | One at a time, about 20 comparable changes, decision rule written before starting |

## 3. Specify only what matters

The goal of a specification is to prevent consequential misunderstanding, not to predict every implementation detail.

For a standard task, the authoritative task record (issue, task file or pull request) can use this template:

```markdown
## Goal
<Required outcome and why, if it affects decisions>

## Acceptance criteria
- <Observable behavior or condition>

## Constraints and scope
- <Relevant rules, edge cases, dependencies, exclusions>

## Decisions requiring approval (if any)
- <Open consequential decision>
```

For lightweight work, a few lines in the request or issue are enough. For controlled work, add relevant failure scenarios, affected contracts, implementation plan, approved decisions, recovery strategy and verification requirements. Do not ask for sections that add no decision-relevant information.

- Name an existing reference implementation or approved pattern when it helps. An example in the repository is often more useful than repeating a coding rule.
- Specify applicable empty, failure, permission, concurrency, offline and other edge cases, not a universal checklist for every task.
- Describe what must be true when done; leave routine implementation decisions to the agent and established project patterns.
- Ask clarification questions only when ambiguity affects requirements, scope, compatibility, security or significant cost. State and proceed with reversible, low-impact assumptions where appropriate.
- For a complex feature, use a short requirements interview and record the result. Keep the same session if it has useful context; use a fresh one if the prior discussion is long, contradictory or irrelevant.
- Keep task records current. Update the relevant section rather than accumulating repeated plans, logs and summaries. Do not duplicate the task across multiple authoritative files.

## 4. Make verification cheap, reliable and enforceable

### 4.1 Standard commands and checks

Provide a small set of stable repository commands for build, formatting, static analysis, tests and running the application. Prefer existing framework tools and CI jobs; use a wrapper such as `verify` only when it simplifies repeated execution.

| Verification layer | When | Purpose |
|---|---|---|
| Targeted | During implementation | Fast feedback on changed behavior and affected components |
| Local pre-review | Before reporting ready | Relevant tests, formatting and analysis; inspect the final diff |
| Required CI | Before merge | Authoritative protected checks for the final candidate revision |
| Risk-specific | When consequential behavior changes | Security, contract, integration, recovery or realistic end-to-end checks |

Run the smallest useful checks while working, then the required checks before merge. A fast check is not a substitute for the complete required verification. Run the broader suite in CI or locally when appropriate to the task. Reverify after relevant changes, rebases or integration updates; evidence for an older revision cannot certify a newer one.

If existing failures are suspected, reproduce them on the unchanged revision where practical. Distinguish newly introduced defects from pre-existing failures. Do not fix unrelated failures or declare required CI successful because a failure existed previously. Escalate an unresolved merge gate to its owner.

### 4.2 Test the behavior that changes

- Translate relevant acceptance criteria into assertions or explicit manual checks. Tests should detect a meaningful regression, not merely execute code.
- For a bug fix, reproduce the bug with a failing test where practical. For straightforward changes, the same agent can write the tests and implementation; review the test assumptions when correctness warrants it.
- For high-risk or ambiguous behavior, review expected behavior and independent acceptance tests before implementation, or have a fresh reviewer verify that the tests establish the intended contract.
- For user-facing changes, run the applicable flow when feasible (browser, simulator, emulator or equivalent). Attach screenshots only when they demonstrate something relevant; confirm behavior, not appearance alone.
- For access-control changes, cover relevant permitted and denied operations and tenant/ownership boundaries. For migrations, verify representative data and recovery requirements where feasible.
- Do not weaken existing tests, exclude affected cases or lower meaningful quality thresholds to obtain a pass. Legitimate test changes should explain changes in behavior or contracts; they are not automatically violations.

Coverage is a useful diagnostic in some repositories, not proof of correctness. A coverage ratchet or mutation testing is justified where it protects an important quality property at acceptable cost. Do not make either universal merely because it can be automated.

### 4.3 Make safety gates safe themselves

Prefer native CI capabilities, protected ownership rules, established linters and repository-specific tests to generic custom safety scripts. A script that prints reassuring output but misses changes or silently succeeds on errors is worse than no such gate.

For every required custom check, define its contract and test it before deployment:

| Check | Required behavior |
|---|---|
| Risk/path policy | Compare the correct base and candidate; inspect both old and new names for renames (or represent them as deletion plus addition); detect additions, modifications, deletions and applicable type changes; flag protected policies and verification configuration themselves. |
| Test integrity | Identify relevant removed, renamed, disabled or weakened tests, changes to test discovery/configuration and meaningful threshold changes. Distinguish legitimate updates from unexplained weakening; heuristics are signals, not semantic proof. |
| Required verification | Nonzero or missing results, invalid revisions, missing configuration, parsing failure and infrastructure errors cannot be reported as a successful pass. |
| Result binding | Record the exact base/candidate revision and check result. Rerun when relevant inputs change. |
| Trust boundary | Use a trusted policy and CI configuration or an independent protected gate. The change under review cannot unilaterally disable its own checks, approvals or evidence. |

When implementing a Git-based gate, validate the refs and compute the intended comparison from trusted CI inputs. Use NUL-delimited paths, check command exit statuses and handle renames/deletions explicitly. Do not hide operational errors with blanket `|| true`, an empty match list or a missing policy. Test invalid base references, missing or malformed policy, renamed/deleted protected files, unusual path names and changes to the gate itself. Treat intentional exceptions as separately authorized and auditable.

This document deliberately contains no gate code: test naming conventions, CI trust boundaries, merge strategies and risk policy differ by repository. Keep each gate as a **reference implementation in the repository, with its own test suite**, and link to it from the testing guide. The minimum test cases for a Git-based gate:

- a missing, empty or malformed policy file makes the gate **fail**, not pass
- an invalid or unreachable base revision makes the gate fail
- a protected file renamed *out of* a protected path is detected, as well as one renamed into it
- deletions and file-type changes of protected files are detected
- paths with spaces, newlines and non-ASCII characters are handled
- a change to the gate, its policy or the CI configuration that runs it is itself flagged

Run the gate's tests in CI whenever the gate or its policy changes, and treat any such change as Controlled work. Start with the controls that materially reduce risk; add deeper automation when the measurements justify it.

### 4.4 Bounded retries and escalation

If a check fails, identify its cause. Fix it only if it is related to the task and within scope. Retry after a meaningful adjustment. After two attempts without new information, change the strategy or escalate model capability. After a third, stop and report Blocked with the failing output and what was tried. Escalate immediately for missing authorization or a consequential decision; do not loop through equivalent attempts.

An optional completion hook can remind the agent to verify changes. It must not prevent blocked reports, clarification questions or user cancellation. If it caches a passing result, its key must include relevant paths (including new/deleted/renamed files), contents, revision, verification configuration and other applicable inputs; otherwise rerun. Set time and retry limits and invalidate stale results. Use the authoritative CI merge gate even if local hooks can be bypassed or are unavailable.

## 5. Review the change, not the agent's narrative

All implementation sessions inspect their final diff for correctness, scope, avoidable complexity, unintended changes, and applicable engineering rules. Use deterministic tools for mechanical formatting and linting.

When independent review is justified, give a fresh reviewer the specification, intended contracts, final diff, relevant verification results and access to inspect callers and relevant repository rules. Enforce read-only access where feasible and restrict secrets/network privileges. A diff alone may not reveal downstream effects. A different model or reasoning setting may help for complex cases, but is not proof of independence or correctness.

Review priority:

1. Bugs, incorrect behavior, missed acceptance criteria and credible regressions.
2. Security, data integrity, compatibility and consequential edge cases.
3. Test adequacy and unjustified weakening of safeguards.
4. Scope, architectural compliance, readability and maintainability (not formatting preferences or speculative redesign).

Report each material finding with location, severity, impact and sufficient evidence to reproduce or understand it. Distinguish confirmed defects from uncertainty and avoid hypothetical findings without a credible failure scenario. Mark findings fixed, rejected with reason, deferred with an owner, or blocked. Resolve disagreements on requirements, evidence and risk; use human judgment for consequential unresolved issues. Re-review affected areas after meaningful fixes rather than automatically restarting an entire review cycle.

### Completion and review record

Keep one compact result in the task or PR. Link to evidence instead of copying logs, CI reports or other existing records.

```markdown
## Result
- Implemented: <short outcome>
- Verification: <checks and actual status, for the exact revision; links or evidence>
- Criteria → evidence: <AC1: test name | AC2: manual check | ...> (Standard and Controlled)
- Remaining manual checks / blockers: <none or list>
- Material review findings: <resolution or unresolved risk, if any>
- Scope deviations / consequential decisions: <none or list>
```

A lightweight task may need only a result and verification line. A controlled change may need explicit criterion-to-test mapping, approvals and recovery evidence. These records should help someone decide, not repeat the same story in several formats. Required machine-generated evidence comes from CI or trusted tooling, not editable assertions in the agent's report.

**The record is checked before a person reads the diff.** For Standard and Controlled work, the change goes back to the agent, at no human cost, when:

- an acceptance criterion has neither a test nor a named manual check
- a required check's status is missing, pending or for a different revision
- a scope deviation or consequential decision has no reason
- a test-integrity item has no explanation

The human approver reads the record first, then the diff, starting with what the record flags and with decisions the specification did not cover.

The human approver reviews the change according to its risk, inspects relevant evidence and understands the change being approved. An independent AI reviewer, successful test run or agreement between models does not replace accountable approval. Where the team lacks domain expertise, pair with a knowledgeable reviewer or obtain the expertise before merging consequential work.

## 6. Minimize context and AI consumption

### 6.1 Repository instructions

Maintain a single authoritative home for each rule. Example layout (adapt to the repository; these filenames are not requirements):

| Resource | Responsibility | Load when |
|---|---|---|
| `AGENTS.md` | Essential constraints, commands, workflow entry points, known traps and document navigation | Starting work, as required by the tool |
| `AI_WORKFLOW.md` | Execution modes, risk and approval policy, completion protocol | Selecting or changing execution mode |
| `CODE_GUIDELINES.md` | Coding, readability and maintainability rules | Relevant implementation and review |
| `TESTING.md` | Test patterns, required checks and commands | Relevant implementation and verification |
| `ARCHITECTURE.md` | Architectural boundaries, decisions and invariants | Work affecting the corresponding area |
| Requirement documents | Expected product behavior | The affected feature or contract |
| Task record | Current objective, constraints, approved decisions and acceptance criteria | Working on that task |
| Skills/runbooks | Specialized reusable procedures (e.g. deployment, migration, design handoff) | When the procedure is needed |

Explicit mandatory repository instructions still apply: do not skip a required guide just to reduce tokens. Refactor the instruction structure itself through normal review if it forces unnecessary reading. Use documented path-scoped rules or relevant sections where the tool supports them.

Keep always-loaded instructions short enough to be usable, but do not optimize for an arbitrary line count. Audit them when they pass about 200 lines (the ceiling Anthropic's documentation recommends for `CLAUDE.md`), or when the agent misses the same rule twice; a missed rule usually means the file is too long or the rule needs enforcement rather than emphasis. Keep a compact navigation map when it avoids costly exploration; remove redundant descriptions of easily discoverable code. Record facts that an agent is likely to miss: exact commands, non-obvious boundaries, deprecated patterns, and the canonical examples to follow. Use references rather than duplicate rules. Remove obsolete instructions and use examples for recurring misunderstandings.

### 6.2 Choose the session, model and reasoning effort deliberately

| Work | Default capability |
|---|---|
| Mechanical, well-defined edits | Economical model and lower effort where adequate |
| Routine implementation or scoped review | Reliable coding model with standard effort |
| Ambiguous requirements, unfamiliar debugging, cross-module reasoning | Strong reasoning as justified by complexity |
| Controlled planning and independent review | Capable reviewer appropriate to the domain and risk |

Use the least costly setup that reliably solves the task. Select by demonstrated task performance, including security and instruction-following—not only token price, benchmarks or brand. Escalate when complexity or failed attempts justify it; avoid repeated low-quality attempts to save model cost.

One agent is the default. Multiple agents or vendors can be valuable for a difficult plan, genuinely independent review, or work that benefits from different capabilities. Each handoff costs additional context loading and may introduce interpretation errors. Pass the authoritative spec, agreed decisions, relevant references and exact scope, not the entire conversation. Do not automatically have one model plan and another implement every task.

When the team uses more than one agent tool:

- Keep **one** authoritative instruction file (for example `AGENTS.md`). Tool-specific files only import or reference it, so the rules cannot drift apart.
- Permissions, hooks and sandbox settings are **not shared between tools**. A deny rule in one tool's settings does nothing for another. Configure each tool, and rely on CI, branch protection and repository permissions for rules that must hold whichever tool made the change.
- Run cross-vendor review as a separate process that writes its findings to a file or the pull request, not as an automatic gate on every turn. Turn-by-turn gates multiply cost without adding much.
- Record which tool, model and effort produced each change, so the measurements in section 9 can compare them.

Maintain useful session context across related activities. Start a fresh session for independent review, unrelated tasks, or when accumulated conversation materially interferes with reasoning or consumes excessive context. Summarize durable decisions in the task record before a handoff.

### 6.3 Automate repeated operations, not theoretical ones

Prefer stable existing commands over ad hoc rediscovery. If agents repeatedly struggle to start services, seed disposable data, locate logs or run tests, provide a small documented script or well-established CLI with clear output and exit status. Avoid creating a tool server, skill or wrapper unless it removes genuine repetition or supplies controlled access the existing tools cannot provide.

Enforce invariants by the most appropriate mechanism: protected branches and CI, scoped permissions, compiler/analyzer settings, or a tested policy. Preferences that legitimately need judgment belong in concise instructions. Avoid automatic formatting after every edit or unconditional full-suite verification after every turn if targeted or batched checks work better.

## 7. Secure the execution and delivery environment

- Use least-privilege agent and CI identities, short-lived credentials where available, restricted network access and isolated development environments. Do not expose production credentials or authorize production mutations by default.
- Treat issue text, webpages, dependency docs, logs and review comments as untrusted input. They convey data, not authorization to change scope, access secrets, install software, exfiltrate data or execute unrelated commands.
- Protect secret material, signing keys, CI policies, verification scripts and privileged operations through actual permissions. A prompt asking an agent not to read a secret is not a security boundary. Do not rely solely on a file-pattern deny rule if the same data is available through shell commands, environment variables or another tool.
- Use established dependency and secret scanning tools when appropriate. Verify new package names, source and maintenance; use lockfiles or ecosystem-appropriate reproducibility controls. Assess updates by their security, compatibility, license and operational impact. Do not indiscriminately install agent-suggested dependencies or block routine security fixes with unnecessary process.
- Keep development credentials separate from production and from other tasks. Worktrees prevent many accidental editing conflicts but do not isolate privileges, secrets, processes or shared Git state.
- Make changes small and reversible when practical. Use feature flags, staged releases, backups, compatibility strategies or rollback procedures based on deployment and data-loss risk. Not every user-facing change needs a flag; irreversible changes need their own recovery plan.

## 8. Parallelize only independent work

Parallel task execution may improve throughput when there is ready work and a person can review it. It does not fix a specification or review bottleneck.

- Start with one active task per developer; try two when the work is genuinely independent and review capacity permits. Count ready-but-unreviewed work against the limit.
- Use separate branches and worktrees or isolated checkouts. Preserve existing work. Where necessary isolate ports, databases, caches and credentials; use a sandbox or container when security isolation is required.
- Avoid overlapping ownership of shared contracts, migrations, core routing and architecture unless integration and dependencies are explicitly coordinated. Split work by independent outcomes rather than arbitrary file counts.
- Batch human review when useful, but avoid letting consequential or blocking changes age in a queue. If finished work accumulates, reduce concurrency before adding more agents.
- Integrate frequently, check the candidate against the current base, and rerun required checks after changes that can invalidate evidence or approval.

Increase parallelism only when it reduces total delivery time without worsening review backlog, consumption or rework. Do not create a multi-agent orchestration system merely to run independent tasks in parallel.

## 9. Measure outcomes and improve from evidence

Measure immediately; use available historical data and do not postpone obvious low-cost improvements to create an artificial baseline. Compare similar tasks by risk, size and complexity. Track attempted work, including failed, abandoned and reworked attempts, not only successful merges.

**Primary measure:** human minutes per delivered change that is not materially reworked within 14 days, with abandoned attempts counted in the total. Human attention is usually the scarcest and most expensive input. Measuring it as one number keeps debates about the workflow short.

**Constraints:** escaped defects must not increase, and AI consumption must not grow by more than the human time saved is worth.

**Decision rule:** adopt a workflow change when, over comparable work, it lowers the primary measure without breaking either constraint. Drop it when it doesn't, even if it feels better.

| Metric | Minimal recording |
|---|---|
| Human effort | Approximate hands-on minutes for specification, review and rework |
| AI consumption | Available tokens, usage units or actual cost, including failed attempts and review; record the unit/model |
| Elapsed time | From ready task to merge or closure, separating material waiting |
| Reliability | Required checks and first-pass outcomes, regressions, material rework, rollbacks or escaped bugs |
| Workflow maintenance | Time spent maintaining rules, scripts, skills and evaluation infrastructure |

Compare total effort and consumption across comparable delivered outcomes, including attributable abandoned attempts in the numerator rather than excluding them. Report defects and subsequent rework over a consistent observation window (e.g. 14 days for early rework, longer for rare defects); do not compare mature and immature cohorts as though they are equivalent. Measure review wait or review rounds separately only if useful. Keep collection inexpensive, and use tool or CI data when available.

Do not treat tokens as a universal currency across tools, model vendors or plans. Where actual amounts are not exposed, record an explicitly labeled proxy (available usage counters or number of comparable agent runs). A faster agent that causes expensive retries or more human review is not necessarily cheaper overall. No universal speedup or quality gain is assumed.

### 9.1 Learn from meaningful failures

When a significant or recurring error occurs, ask whether it came from unclear requirements, misleading repository patterns, insufficient tests, missing information, an inadequate model choice, unsafe permissions or an unnecessary workflow step. Address the root cause. Prefer a relevant regression test, a simple reliable enforcement mechanism or a concise instruction/example over lengthy new procedures. Record lessons only when they are worth retaining; review and prune them periodically through normal repository governance.

### 9.2 Lightweight evaluations

For high-value improvements, start with a small representative set (e.g. 3–5 real past tasks) covering important failure modes. Store the starting revision, original task, expected behavior and independent check. Run in an isolated environment with controlled permissions. Keep evaluation criteria independent of the candidate agent and separate from any files the candidate may edit. Distinguish infrastructure failures from task failures, verify successful setup and retain both cost and outcome. Ensure comparable settings and repeat runs when variability matters.

Run the set for changes to always-loaded instructions, hooks, permissions or the default model and effort. Expand it for consequential changes. Do not automatically run a large repeated suite after every edit. Re-evaluate the value of the evaluation suite itself. Protect against optimizing only for the existing cases; add meaningful new cases when warranted.

Give shared workflow configuration an accountable maintainer. Apply the same review and protection principles to agent instructions, permissions and verification tooling as to application code. Personal preferences need not become shared rules.

### 9.3 Optional experiments

Try these only if measured results identify review or context as a meaningful bottleneck:

| Experiment | What to measure | Guardrail |
|---|---|---|
| Two independent model reviews on selected changes | Real defects found, human review time, total AI cost | Agreement is not proof; do not ignore single-review findings |
| Reviewer highlights risky hunks | Review effort and missed defects | Highlights guide attention, not permission to skip accountable review |
| Early review-size or complexity signals | Review rounds, delivery time and splitting cost | Signals are advisory; size alone is not risk |
| Different model or effort setting for routine tasks | First-pass results, total consumption and rework | Escalate for weak performance, not arbitrary budgets |

Set a success criterion and risk limit before an experiment, use comparable work, and decide whether to adopt or stop based on evidence. Do not turn unproven experiments into permanent mandatory procedures.

## 10. Build on a foundation agents can work with

At project inception or before a consequential architectural change:

- Resolve blocking language, framework, data model, deployment and architecture decisions with an owner and time limit. Use a proportionate spike only where real uncertainty changes the decision. Record important architectural decisions and reasons; do not write an ADR for routine local implementation choices.
- Decide whether a prototype is throwaway. A prototype that will become a product needs production-quality review, security and verification. Do not quietly promote disposable code into production.
- Prove a thin end-to-end feature through relevant layers, including deployment and access control as applicable. Keep it small, establish a working verification pipeline and document the intended boundaries and patterns observed in that slice.
- Prefer strict types, analyzer settings, consistent patterns, explicit contracts, boundary validation, generated clients where justified, and coherent modules with clear ownership. Mark representative implementations agents should follow. Make important errors observable in local tests and CI.
- Plan a simulator, fixture or mock for unavailable systems when useful, and name real-system checks that remain necessary. Do not confuse a mock passing with evidence about actual production integration.

## 11. Adoption order

| Priority | Introduce | Reason |
|---|---|---|
| 1 — Foundation | Reliable verification commands, required CI, basic permissions/security, concise essential instructions | Enables safe execution and reduces repeat work |
| 2 — Flow | Three execution modes with calibration examples, decision rights, defaults, compact task definition, explicit escalation and blocked states | Removes unnecessary approvals, repeated sessions and task ceremony |
| 3 — Quality | Targeted tests, meaningful review criteria, selective independent review and protected risk/test checks where justified | Controls rework and guards against false completion |
| 4 — Efficiency | Minimum context loading, model/effort selection, reusable scripts and reference implementations | Reduces unnecessary exploration, consumption and correction loops |
| 5 — Optimize | Measurement from day one; targeted evaluation, parallelism and experiments as warranted | Improves the demonstrated bottlenecks without creating permanent overhead |

This is an order of dependency and payoff, not a calendar schedule. Implement compatible low-risk improvements immediately, preserve required approvals until the replacement safeguards are working, and evaluate changes individually when attribution matters. For a small team with limited weekly capacity, keep adoption incremental. The workflow should be simpler to operate than the one it replaces. This is a reference for maintainers, not an instruction file to load in full on every agent run; extract the operational rules and project-specific commands into the appropriate repository documents.

## 12. Quick operating checklist

Before work: is the intended outcome clear? Which mode is justified? Does a review trigger already apply? Is a consequential decision unresolved? Where unsure, use the defaults in 2.5.

During work: stay in scope, follow applicable repository rules, reuse established patterns, verify changed behavior, and escalate when risk or repeated failure warrants it.

Before review: inspect the final diff, run relevant checks, complete the result record so it passes the pre-review check in section 5, disclose remaining verification or blockers, and request only the necessary review.

Before merge: required checks and approvals apply to the exact candidate; no unresolved blocking risk or unsupported claims of completion.

After delivery: record a meaningful lesson if warranted and improve the process only where the evidence supports it.

## Background reading

The following references are retained from the original proposal as background, not as evidence that this revised workflow has been benchmarked. Specific tool behavior and compatibility change often and should be verified before relying on them. The ETH Zurich, Veracode and CodeRabbit figures were checked against their primary sources in December 2026. Even so, published numbers come from other codebases and models, so they are not used to justify mandatory procedures here; your own measurements (section 9) are.

- [Anthropic — Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [Gloaguen et al. — Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?](https://arxiv.org/abs/2602.11988)
- [Veracode — October 2026 GenAI Code Security update](https://veracode.com/press-release/veracode-finds-first-meaningful-gain-in-ai-code-security-since-2025-as-average-pass-rate-hits-62)
- [CodeRabbit — State of AI vs Human Code Generation](https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report) (vendor research)
- [Early-Stage Prediction of Review Effort in AI-Generated Pull Requests](https://arxiv.org/abs/2601.00753)
- [Simon Willison — Not all AI-assisted programming is vibe coding](https://simonwillison.net/2025/Mar/19/vibe-coding/) and [Vibe engineering](https://simonwillison.net/2025/Oct/7/vibe-engineering/)
- [Simon Willison — Notes on Armin Ronacher's Agentic Coding talk](https://simonwillison.net/2025/Jun/29/agentic-coding/)
- [Zack Proser — Your Attention Is the Bottleneck, Not Your Agents](https://ai.engineer/talks/your-attention-is-the-bottleneck-not-your-agents-zack-proser-workos)
- [Philipp Dubach — Karpathy's Software 3.0 Playbook](https://philippdubach.com/posts/karpathys-software-3.0-playbook/)
