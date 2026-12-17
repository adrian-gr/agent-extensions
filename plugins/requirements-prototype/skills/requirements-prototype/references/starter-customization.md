# Customize the starter

Use for a new prototype or when changing shared starter wiring. For an existing prototype with other mechanics, follow its own code.

| Change | Entry points |
|---|---|
| Product and preview styling | `index.html` labels and `styles.css` tokens. Keep the visible sample-data disclosure. |
| Required screens, fixtures and controls | `SCREENS`, `SHEETS`, `seed()`, `reset()` and the option lists in `app.js`. Trim out-of-scope preview controls and update defaults and jumps that refer to them. Add a screen stack only if the flow needs it. |
| Journey and coverage | `FLOW`, `REQS` and `JUMPS`. Use `shows()` for observable state and `exercise: true` for a multi-view check. Preserve `go` and `how` where the destination is only the setup. |
| Actions and simulation | `A`, `FORMS` and the ticker. Keep role guards, data preservation, input and dialog focus handling, and URL/history wiring. Escape interpolated user text. |
| Device and motion | Keep the starter's basic entrance motion and reduced-motion behavior where useful. Inspect the simulated scroll area at a short height. Use platform variations only for real differences in scope. |

Copy the three files together. For a local URL use an available static server bound to `127.0.0.1` from the asset root. Use the repo root when shared assets need it. Keep relative asset URLs and any existing cache busting. Check for ignored prototype paths before asking the developer to track them.
