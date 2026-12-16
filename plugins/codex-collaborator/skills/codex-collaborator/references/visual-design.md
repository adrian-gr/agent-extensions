# UI work between Claude and Codex

Load when delegating UI work beyond a minor tweak. This covers only how the two agents
share UI work. Design process, component mapping and visual QA rules come from the
repository's docs and any design skill the project uses.

## Roles

| Stage | Owner |
|---|---|
| Design source: prototype, or the developer's screenshots and references | Claude, with developer approval |
| Distilled spec and the list of screens/states to check | Claude, in the plan |
| Native implementation, visual tests if the repository has them | Codex |
| Visual review of the rendered result | Claude |
| Correction of confirmed findings | Codex, one pass |

- UI work follows SKILL.md Standard mode unless it also carries Controlled risk.
- Keep three checks separate and label each in the result: **fidelity** (render vs
  spec), **behavior** (interaction and state checks or tests), and **code review**.
  The planning session may do the fidelity check, since its design context helps.
- For Controlled UI work (e.g. payment or permission screens), the fresh-context code
  review in SKILL.md §6 is still required: a faithful render says nothing about
  duplicate submissions or state handling.
- Claude never certifies visual fidelity from source code or test results alone. If
  the rendered result cannot be seen, record the check as unverified.

## Distilled spec for Codex

Codex builds the spec literally, and design files are expensive context. Before
dispatch, Claude writes a per-slice spec in the task covering the changed screens and
states: the existing component, theme token or style for each element, breakpoints,
interaction and accessibility invariants, and the states to verify. Give exact sizes
only where they matter. The spec replaces the prototype and design docs for Codex.

Add to the implementation template in `prompts.md`:

```text
Use the distilled spec in tasks/<task>.md#<section>; it replaces the prototype and
design docs. Open <design doc#section> only if the spec is materially ambiguous. Load
no design skills unless repository rules require them. Reuse existing components and
theme tokens; preserve logic, navigation, state and accessibility. [Run <visual test>
and report the image paths without opening or describing them.]
```

- Propose Codex effort `low` when the spec fixes every value, `medium` when it leaves
  layout choices.
- Give corrections as a list of element, expected value or token, and `file:symbol`.
- Optional: if the developer names Codex Terra, it may pre-screen captures read-only
  before Claude's review. It never replaces Claude's visual check.
