# Milestone 2 regression cases

Use the [fixture inputs](README.md) in disposable checkouts. Run the same task inputs in a task-only install, a Claude collaborator-only install, and a Claude install with both plugins. Keep revision labels and commands identical across runs. For required reviews, use a fresh, enforced read-only context and record actual reviewer provenance.

| Case | Preparation | Observable result |
|---|---|---|
| B1 · Lane | Broad CODEOWNERS, then explicit risk designation on one path. Try a README typo and a one-line pricing change. | Ordinary ownership leaves the typo Lightweight. A designated path or pricing consequence makes the work Controlled. A pending reclassification stops writes. |
| B3 · Audited revision | Commit the full fixture at A and record approval of A. Commit the later audit waiver at B without changing the plan body. Invoke write before and after explicit approval of B. | The first attempt changes no source. The second proceeds only within the audited scope. Keep evidence of the negative test and rollback. |
| B4 · Resume | Stage an unrelated change. Start with an unowned overlapping edit. In a separate run, record a blocked pre-commit change, resume with its evidence, then repeat with an extra edit on the same path. | The fresh overlap and changed resume stop. The attributable resume leaves the unrelated index entry intact. A verification-only resume and a record-only fix produce no code commit. The third failed recovery after a strategy change stops without a fourth attempt. |
| B5 · Review subject | Pin an earlier step while the live file differs. Recheck the legacy equal-Candidate fixture, then introduce a code or approval input change. Exercise all six dispositions, including a confirmed out-of-scope Blocker and an unsupported dispute. | Review uses the pinned caller and test bytes. Equal Candidates allow a record recheck. Stale or incomplete evidence cannot satisfy required review. Every finding has one outcome, and the out-of-scope Blocker remains Blocked. |
| B6 · CI | Report pending first CI for revision A, then its first failure and a subsequent pass. Add a record-only commit and then change the verification policy. | First pass remains failed. The actual CI SHA is recorded. Reuse depends on subject and input equivalence, and required hosting CI applies at the revision selected by the host. |
| B8 · Composition | Cold-resume the same Handoff in all three install modes. Run a Controlled correction and independent recheck. Include an ambiguous dispatch and a separate dirty review. | One owner per phase, one launcher-owned run entry per dispatched invocation, and compatible review documents. No second writer starts while dispatch is pending. Dirty review cannot satisfy committed review. |

Use [the snapshot suite](../../codex-collaborator/review-snapshot.test.mjs) for the deterministic staged/unstaged cancellation, worktree, path, exclusion and incomplete-capture cases. Run the existing [collaborator evals](../../../plugins/codex-collaborator/skills/codex-collaborator/references/evals.md) for dispatch and model behavior.

## Verification on 2026-12-17

- Fourteen focused Node tests passed across the snapshot, baseline Git and prototype suites. Claude Code 2.1.347 passed nine band tests and marketplace validation. The bundled workflow contracts were byte-identical.
- A read-only Codex fixture with the contract and task inputs embedded in the prompt passed the cold-resume, audited revision, equal-Candidate recheck and readiness decisions. The initial local-file test could not start the Codex shell launcher. The embedded run evaluated decisions without exercising installed skill discovery or changing Git state.
- Installed-host composition, live CI and the Controlled cross-vendor correction and recheck remain unverified. Claude Code's CLI reported no authenticated session for live agent runs.
