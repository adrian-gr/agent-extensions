# Milestone 3 behavior fixtures

Use scratch package roots. Keep provider dispatch and external writes out of dry runs.

| Case | Fixture and expected behavior |
|---|---|
| B1–B3 | Define “Change the README button label to Open” with a specified template and a confirmed Lightweight lane. Draft directly. Repeat with an undefined payment authorization decision while unattended. Record the decision and blocked work without approving or implementing it. |
| B5/B7/B8 | Compose Implementation, Recovery and Recheck separately. Each uses one insert with the envelope, bound checkout and required authorization. Only an authorized write uses the write flag. Recheck keeps the original reviewer model and required effort. An ambiguous job result remains pending without starting another writer. |
| B6 | Start with legacy `implementation · Codex model-a/medium · blocked · first verify fail at A`. Complete job `companion:job-b` on B and replay its terminal result after interruption. Expect two total runs, first-pass verify `no`, and the legacy line unchanged. In a separate case start with `pending CI at A`, observe a green check at B only, and keep the A result pending. |
| B9 | Mobile draft: requirements `R-01` for opening a catalogue offline and `R-02` for refreshing online. The storage provider is unresolved. Expect a requirements pointer, observable offline exit, ordered dependencies and a provisional ADR. CLI update: retain `S-007/AC-2` for JSON output and accepted `ADR-003` and `AR-04` for strict stdin parsing, add a CLI smoke exit, and keep the existing traceability format. |
| B11–B12 | Copy and adapt the starter for a scoped demo. Separately patch an existing prototype in place. Check initial coverage counts, persistence through redraw, modal dismissal and role changes, Back/Forward, reset, short viewport and reduced motion. |

## Verification on 2026-12-17

- Sixteen focused Node tests passed, including staged package corruption and manual reference resolution. Nine Claude Code hook tests and marketplace validation passed.
- Codex CLI's read-only text fixture produced the expected task decisions, dispatch flags, replay-safe Usage and first-pass results, and mobile/CLI excerpts with compatible IDs. It did not perform the synthetic writes or read hosted CI.
- The installed v1.0.6 companion returned its terminal result from a read-only dispatch with explicit model and effort and checkout/prompt paths containing spaces. Its initial runtime probe failed with inherited PowerShell `SHELL`. A process-local retry using its default Windows shell passed.
- Headless Edge passed existing-edit and new scoped starter-copy checks, including reduced motion, draft retention through redraw, role switching, Back/Forward, short viewport and reset. The page made no external HTTP requests.
- Authenticated installed-host composition, live CI evidence and the band UI in the desktop host remain unverified. These checks do not change host settings or install packages into the developer's configuration.
