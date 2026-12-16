# Critical review — AI Workflow v2

## 1. Executive assessment

**V2 is the strongest operational document so far, but it is not yet the most cost-efficient workflow.**

Claude has substantially improved its practicality. The document is more actionable, provides concrete prompts and handoff templates, defines explicit execution states, and explains how Claude and Codex can work together.

However, it has also reintroduced a major problem from the original proposal: **making potentially expensive practices mandatory for most tasks without evidence that they justify their cost.**

### Comparison

| Criterion | V1 | V2 |
|---|---:|---:|
| Operational clarity | 9/10 | 9.5/10 |
| Reliability | 8.5/10 | 9/10 |
| Token efficiency | 8/10 | 7/10 |
| Simplicity | 7/10 | 8/10 |
| Flexibility | 7.5/10 | 6.5/10 |
| Claude–Codex integration | 7/10 | 9/10 |
| Practicality | 8.5/10 | 8.5/10 |

These are qualitative engineering assessments, not measured benchmark results.

### Document size

| Version | Words |
|---|---:|
| Original | 6,482 |
| First revision | 5,080 |
| V1 | 6,433 |
| V2 | 3,745 |

V2 is approximately **42% shorter than V1**, which is a substantial improvement.

The main tension is that V2 optimizes primarily for human attention, while your original objective is a combination of **speed, reliability and low AI consumption**.

## 2. Most important weaknesses

### 2.1. Cross-vendor execution is mandatory too often

**Severity: High — token efficiency**

V2 requires Claude to plan every Standard task and the other vendor to independently review the implementation.

A normal feature could therefore require:

1. Claude investigation and planning.
2. Codex implementation.
3. Claude review.
4. Codex corrections.
5. Claude re-review.

This may significantly reduce human involvement, but it does not necessarily reduce total delivery cost.

Moreover, different vendors do not guarantee independent mistakes. Both models can misunderstand the same requirement or follow the same misleading repository pattern.

**Recommended correction:**

| Execution mode | Planning | Implementation | AI review |
|---|---|---|---|
| Lightweight | Same session | Economical model | Self-review |
| Standard, routine | Same session | Suitable coding model | Self-review |
| Standard, complex | Separate planner if beneficial | Suitable coding model | Independent review |
| Controlled | Strong reasoning and approved plan | Suitable coding model | Independent review, preferably another vendor |

Keep cross-vendor review as a powerful capability rather than a universal requirement.

### 2.2. The Claude–Codex role assignment is too prescriptive

**Severity: Medium — flexibility**

V2 proposes:

- Codex for backend, schema, CLI and refactoring.
- Claude for UI, UX and cross-cutting design.
- Claude for all initial planning.

This is a reasonable starting configuration, but the document presents it too confidently.

The optimal assignment depends on the specific models available, their demonstrated performance, project familiarity, reasoning effort and remaining usage allowance.

I recommend treating these assignments as **initial hypotheses to evaluate**, rather than architectural decisions embedded in the workflow.

### 2.3. Mandatory red/green evidence creates unnecessary work

**Severity: High — speed and AI consumption**

V2 requires every automatable acceptance criterion involving changed behavior to have a check that fails on the baseline and passes on the candidate.

This is particularly valuable for bug fixes, but unnecessary as a universal requirement.

| Task | Recommended testing approach |
|---|---|
| Bug fix | Reproducing failure before implementation |
| Complex business logic | Test-first approach |
| Security-sensitive behavior | Positive and negative tests |
| New straightforward feature | Tests verifying acceptance criteria |
| Refactoring | Characterization and regression tests |
| Visual adjustment | Visual and applicable behavioral verification |
| Documentation change | No mandatory red/green test |

The document correctly distinguishes characterization tests from failing tests. However, the statement that a test that never failed proves nothing is too absolute.

A better principle:

> Tests must meaningfully distinguish correct behavior from plausible incorrect behavior. Demonstrate failure before implementation when it establishes the defect or significantly improves confidence.

### 2.4. Unresolved high-severity findings are too easily accepted

**Severity: High — reliability**

V2 allows an accountable human to accept risks associated with unresolved high-severity findings.

There must be a distinction between an acceptable risk and a known defect that violates a mandatory requirement.

For example, a confirmed authorization bypass should not become an acceptable merge simply because a developer acknowledges it.

| Finding | Required outcome |
|---|---|
| Confirmed critical defect | Block merge |
| Violation of mandatory security requirements | Block merge |
| Unmet acceptance criterion | Fix or explicitly revise the approved requirement |
| Acceptable implementation trade-off | Document and approve |
| Disputed finding | Resolve using evidence |
| Non-blocking improvement | Defer if appropriate |

A developer accepting a risk should not automatically override mandatory security policies, required checks or contractual requirements.

### 2.5. Verification runs may be duplicated unnecessarily

**Severity: Medium–high — execution speed**

Section 3.3 requires:

- Targeted checks during implementation.
- Full `verify` before Candidate.
- Full CI verification.
- Completion-hook verification.
- Verification after review corrections.

For repositories with slow test suites, this can become expensive.

I would establish the following defaults:

| Stage | Verification |
|---|---|
| Implementation | Targeted checks |
| Before independent review | Relevant checks and final diff inspection |
| CI | Complete required verification |
| After corrections | Affected checks |
| Before merge | Required CI for the final candidate |

Full local verification should be required when it provides significant additional confidence, not merely duplicate an imminent CI run.

### 2.6. The primary metric still favors human effort excessively

**Severity: High — misaligned optimization**

V2 retains human minutes per successfully delivered change as its primary measure.

However, your constraints include limited Claude and Codex usage. AI execution is not effectively free when it exhausts your monthly or weekly allowance.

Consider this illustrative comparison:

| Metric | Workflow A | Workflow B |
|---|---:|---:|
| Human effort | 10 min | 6 min |
| Agent executions | 2 | 5 |
| AI consumption | 100 units | 250 units |
| Correct result | Yes | Yes |

Workflow B saves four human minutes but consumes 150% more AI capacity.

Which is better depends on your actual constraints.

**I recommend optimizing total delivery cost while treating reliability as a required constraint.** When human and AI costs cannot be converted into a meaningful common unit, track both.

V2 also drops workflow maintenance effort from its previous measurement table. This should be restored.

### 2.7. The completion states need a small consistency correction

**Severity: Medium — ambiguity**

Section 1.2 defines Candidate as having passed `verify --fast`, but section 3.3 requires the complete `verify` before becoming a Candidate.

Choose one definition.

Furthermore, the claim that a change occupies exactly one state is problematic because several states represent overlapping milestones.

A simpler operational interpretation is:

| State | Meaning |
|---|---|
| In progress | Investigation or implementation underway |
| Ready for review | Candidate prepared and required local checks passed |
| Ready for human | Required AI review completed; CI may be pending |
| Mergeable | All mandatory checks and approvals satisfied |
| Decision needed | Awaiting a consequential decision |
| Blocked | Cannot proceed due to an unresolved prerequisite |

Keep verification evidence and review results as separate status information.

### 2.8. The review instructions neglect your engineering guidelines

**Severity: Medium — maintainability**

V2 tells the reviewer to skip style because the linter handles it.

Formatting is not the same as maintainability.

Your existing `CODE_GUIDELINES.md` covers concerns that automated linters may not detect, including:

- Single Responsibility Principle.
- Unnecessary abstraction.
- Inappropriate architectural patterns.
- Poor separation of concerns.
- Readability and maintainability.
- Unnecessary complexity.

I would explicitly require implementation and review agents to follow the applicable project documentation, including relevant sections of `CODE_GUIDELINES.md`, `TESTING.md` and `ARCHITECTURE.md`.

Otherwise, the workflow may produce correct, tested code that gradually damages the project's maintainability.

### 2.9. Evaluation costs have increased again

**Severity: Medium — consumption**

V2 proposes:

- 5–10 known-defect review cases.
- 3 clean review cases.
- 3–5 end-to-end implementation cases.

That is potentially **11–18 AI executions** for a configuration change, before repeated runs or before-and-after comparisons.

The clean controls are an excellent addition because they measure false-positive review findings. Nevertheless, the complete evaluation set should not run automatically after every change to `AGENTS.md`.

| Configuration change | Evaluation |
|---|---|
| Editorial instruction change | No AI evaluation |
| New review rule | Relevant review cases |
| Review model replacement | Representative reviewer evaluation set |
| Permission or hook change | Deterministic harness tests |
| Major workflow redesign | End-to-end evaluation |

Evaluate what actually changed.

---

## 3. What V2 gets particularly right

These are improvements I would preserve without significant modification.

| Practice | Assessment |
|---|---|
| Evidence tied to Git revisions | Excellent |
| Classification by consequence rather than diff size | Excellent |
| Protected CI policies | Excellent |
| Read-only independent reviewers | Excellent |
| One writer per worktree | Excellent |
| Explicit handoff block | Excellent |
| Bounded review and correction rounds | Very good |
| Reviewer evaluations with clean controls | Very good |
| Canonical implementation examples | Very good |
| Agent-runnable development environment | Excellent |
| CI running against the integration candidate | Excellent |
| Avoiding custom agent orchestration frameworks | Excellent |

The **handoff block** is especially useful for your Claude–Codex workflow:

```markdown
## Handoff
Lane: Standard
Base: <sha>
Candidate: <sha>
Done: <verified criteria>
Next: <next action>
Open: <unresolved decisions>
Read first: <relevant references>
```

It reduces the amount of conversation history that must be transferred between the two tools.

## 4. Claude–Codex integration: documentation check

I checked selected implementation details against the official tool documentation.

| Proposal | Assessment |
|---|---|
| Shared `AGENTS.md` | Supported |
| Importing `AGENTS.md` from `CLAUDE.md` | Supported |
| Codex rescue jobs with fresh context | Supported |
| Foreground and background delegation | Supported |
| Claude completion hooks | Supported |
| Disabling automatic cross-vendor review loops | Recommended |

There are two important details.

- Recent Claude Code versions can read `AGENTS.md` directly under certain configurations. Using `@AGENTS.md` in `CLAUDE.md` remains a valid approach, particularly for compatibility and Windows environments. [Claude Code Docs](https://code.claude.com/docs/en/memory?utm_source=chatgpt.com)
- The official Codex plugin explicitly warns that its automatic review gate can create prolonged Claude–Codex loops and quickly consume usage allowances. V2 correctly recommends leaving this feature disabled. [GitHub](https://github.com/openai/codex-plugin-cc?utm_source=chatgpt.com)

Also, the rescue subagent can operate with write access by default unless the request is clearly read-only. Verify the actual execution permissions rather than relying solely on the review prompt. [GitHub](https://github.com/openai/codex-plugin-cc/blob/main/plugins/codex/agents/codex-rescue.md?utm_source=chatgpt.com)

The integration is therefore technically plausible, but it has not been tested end to end in your environment.

---

## 5. My recommended workflow

I would preserve the V2 architecture but make the execution proportional to the task.

### Lightweight

```text
Developer defines task
        ↓
Agent implements + verifies + self-reviews
        ↓
Human approval
```

### Standard — default

```text
Developer defines task
        ↓
Agent investigates + plans + implements
        ↓
Targeted verification + self-review
        ↓
Independent review if required by risk or complexity
        ↓
CI + human approval
```

### Controlled

```text
Developer defines task
        ↓
Strong planning agent
        ↓
Independent plan audit where needed
        ↓
Human plan approval
        ↓
Implementation + risk-specific verification
        ↓
Independent review
        ↓
Corrections + targeted re-review
        ↓
CI + qualified human approval
```

The important distinction is that **multiple agents and vendors are available at every level, but mandatory only when they materially reduce risk**.

## 6. Changes I would make before adoption

| Priority | Modification |
|---|---|
| High | Remove mandatory cross-vendor review for every Standard task |
| High | Make test-first development proportional to changed behavior and risk |
| High | Prevent unresolved critical defects from being casually waived |
| High | Optimize human and AI costs together |
| Medium | Avoid duplicated full verification |
| Medium | Resolve inconsistent Candidate definitions |
| Medium | Explicitly preserve applicable engineering guidelines |
| Medium | Make evaluations configuration-change-specific |
| Low | Replace fixed vendor-role assignments with empirically validated defaults |
| Low | Remove the remaining speculative 2–3× speedup expectation |

## 7. Final verdict

**V2 is the best version so far for an organization that prioritizes minimizing human involvement.**

For your particular situation, where you also want to maximize the available Codex and Claude usage allowances, I would make the targeted corrections above.

I would not expand the document again. Its size, structure and operational detail are now good.

My recommendation is to finalize these remaining issues, then run a practical pilot on 10–20 representative tasks. Further optimization should be driven by actual delivery costs, defects and usage consumption rather than another cycle of theoretical reviews.

**The optimal workflow is not the cheapest agent execution. It is the cheapest reliable delivery of a correct change.**

I have reviewed the supplied V2 document and checked selected tool capabilities against official documentation. The file remains unchanged, and the proposed workflow has not yet been benchmarked in your repositories.