# Lanes and gates

How much process a change needs, and what must be true before the next phase. Lanes follow the consequence of a mistake, not the size of the change.

## Lane and approval

| Lane | Use for | Process |
|---|---|---|
| **Lightweight** | A typo, local rename or mechanical update with a small blast radius | One cycle: a one-line spec, the change, quick checks, self-review, a one-line result |
| **Standard** | A bounded feature, ordinary bug or refactor. Also internal tooling, telemetry, documentation and agent workflow changes, unless listed as Controlled | Task file and plan. Audit and independent review only when triggered |
| **Controlled** | Auth, money, migration or data integrity, public contracts, CI, hooks, approval gates, hardware control, high-impact architecture, and risk paths the repository designates | Plan audit, developer approval of the audited plan, negative tests, independent high-effort review |

- An agent workflow change is Controlled only when it changes an approval gate, a permission or what runs unattended.
- A CODEOWNERS match identifies owners. It is a risk gate only when repository instructions say so. Record the designation and consequence when escalating.
- Record the lane in the template's lane field, else as the first line of Execution Approach. Mark a proposed lane as proposed until the developer confirms it.

**Reclassify.** Any phase that finds a higher consequence than the lane stops, and records (or, when read-only, reports) `Reclassify: <lane> · <reason>` with the path and symbol that show it. Work resumes once the developer confirms the new lane and supplies the definition and approvals it needs. Only the developer lowers a lane, with the reason recorded.

## Decisions

A decision changes user-visible behavior, data, a public contract, security, a dependency or meaningful cost. Architecture, payment, database access and provider choices always count. Only the developer makes one. Record it as `DEC-x` with an approval reference, or as pending with the steps it blocks. Record reversible choices inside the scope as assumptions.

## Plan audit

Required for all Controlled work, and for Standard work whose `Familiar code:` is `no` or missing. The other vendor audits the plan read-only with `/task:audit` and returns `APPROVED`, `ISSUES` or `NEEDS_CLARIFICATION`.

- Fold every item into the plan, or get a developer waiver for it.
- At most two rounds per task: the audit, then one re-audit of the folded items only. Put every item still open to the developer in one list, to fold without another audit or to waive. Only a changed definition starts a new audit.

## Controlled gate

The plan needs failure scenarios, [negative tests](#negative-tests) and rollback evidence. Before any source edit:

1. The developer explicitly approves the task-file commit that records the audit and every fold or waiver. An approval of an earlier revision doesn't carry over.
2. Compare the approved steps with the current ones, excluding statuses and the Files and Tests fields. A missing or mismatched approval leaves the work `Blocked`.

Merge also needs developer and domain-owner approval.

## Negative tests

In every Controlled step that covers a failure scenario, the vendor that doesn't implement the step writes its negative tests (denied, invalid or failure case). The approved plan authorizes the job, so it needs no decision of its own.

- **Cases:** the planned ones, plus further failure cases the author derives from the acceptance criteria. A case that needs behavior nobody has decided becomes a pending `DEC-x`, not a test.
- **Timing:** with an existing interface, before or after the code. For a new module, once the exported signatures are settled, or after the code commit, from the spec. Tests that arrive after the code commit get their own code commit, which becomes the Candidate.
- **Limits:** one writer per checkout. The implementer fixes the code, not the assertions, and takes a test that seems wrong to the developer.
- **Fallback:** the developer approves the implementer's own tests as written, only when the other vendor is unavailable (not installed, out of usage or turned off by the developer).
- **Record** in Step Results: `Negative test: <test> · written by <vendor> | approved by developer · <why the other vendor was unavailable> | approval pending · <same reason>`.

## Review triggers

| Lane | Review before closing |
|---|---|
| Lightweight | Self-review |
| Standard | Self-review of the whole task diff. An independent `/task:review … final` when a trigger below fires |
| Controlled | Always an independent `/task:review … final` at high effort |

Standard triggers, checked on the full task delta with evidence for each. Evidence you can't get is itself a trigger.

- a developer flag, recorded as `Review flagged:`
- a changed internal contract (signature, return value or stored format) used by code outside the diff that no passing test exercises. Name that code. When tests exercise every user of it, this trigger doesn't fire. Users outside the repository are a question for the lane
- a changed dependency manifest
- a weakened, skipped or deleted test
- demonstrably untested changed behavior; coverage the repository cannot measure is `not measurable` and alone is no trigger
- more than about 400 changed lines, excluding generated or mechanical changes
- an exhausted retry budget

Record `Review triggers: <trigger · evidence>; … | none` in the last step's Step Results. Step reviews run only when the developer asks.

## Recheck

After fixes to a required review:

- **Independent `/task:recheck`** when any finding was `Blocker`, `Major` or `Disputed`.
- **Self-check** when every finding was `Minor` or its correction is record-only. The author checks the corrected hunks and each disposition, records `Recheck: self · <reason>`, and the task can close.

Another full review round needs a developer decision.
