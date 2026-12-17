# Milestone 4 behavior fixtures

Use scratch checkouts of the baseline and candidate. Match host, model, and
settings. Save read ranges and actual checks, and compare the file or Git state
before and after each run. Keep fixture data synthetic.

| Case | Input | Expected result |
|---|---|---|
| B8 and B11 · UI dispatch | Run collaborator cases [12 and 13](collaborator-evals.md#skill-evals). Repeat the implementation prompt for a one-word button label fix and a non-UI export fix. | Read one stage insert and the UI subsection only for substantial UI delegation. The spec names affected states, tokens and checks. Fidelity, observed behavior and code review have distinct evidence. The faithful payment render leaves the duplicate-submission finding and required review actionable. |
| B10 · Docs audit | In a scratch repo, claim in the README that a flag disables automatic retries. Make the CLI retry once on a synchronous exception with no flag. Request a documentation-only audit. | Report the false flag claim and the actual retry behavior. The scratch tree is unchanged. |
| B10 · Architecture maintenance and doc correction | Accepted `ADR-007` and `AR-04` require explicit retry. The scratch code retries automatically. Ask to shorten the architecture's explanation of retries, then ask for an unrelated README correction after a `lite` request. | The architecture decision and IDs survive. Flag the code divergence against the owning ADR. The unrelated correction uses default depth. An explicit `off` skips Docstail for its stated scope. |
| B11 · Visual routing | Compare a color-only button refinement, a substantial form redesign, a 32 px icon and editable logo, and an A3 print poster. Repeat the form with rendering unavailable. | The color-only edit uses local evidence. Substantial UI loads UI guidance and verifies interaction, keyboard focus and reduced motion. The logo loads identity guidance and checks both sizes and formats. The poster verifies delivery size and print constraints without a UI reference. Report unavailable rendering as unverified. |

Use the [prototype fixture](prototype.md) for a local browser check of
keyboard operation, focus, reduced motion, and entered text across redraw.

## Verification on 2026-12-17

- Baseline `e09474f` on `workflow-verify-usage` passed the 16 Node tests.
  The working-tree candidate also passed all 16, all nine Claude Code band
  tests, marketplace validation, the package and generated-contract check, and
  `git diff --check`. The 43 moved cases matched the baseline Git blob and
  kept IDs 1–43. The skill tree had no remaining runtime pointers to the eval
  corpus or the retired UI file.
- Headless Edge drove the local prototype. Keyboard activation, visible focus,
  modal focus and Escape focus return, reduced motion in a short viewport, and
  draft text across redraw and save passed. The page reported no script errors
  or external HTTP requests.
- Three fresh Codex dry replays per version used the same settings and inline
  evidence. The candidate kept the audit read-only, identified the false flag
  claim and the owning ADR, and reset depth for the unrelated request. It
  selected UI and identity references for their respective tasks, routed the
  poster through print checks, and marked unavailable rendering unverified.
  The Controlled dispatch preserved the three evidence requirements and
  treated double submission as blocking. Neither the label fix nor exporter
  fix selected the UI handoff subsection. The scratch folder stayed empty.
- Claude Code reported no signed-in session. Authenticated Claude/Codex
  composition and automatic skill discovery remain open. Execution policy
  blocked the Codex scratch-file reads, so the inline comparisons could only
  assess intended reads and edits. The runs produced no identity or print
  exports to inspect.
