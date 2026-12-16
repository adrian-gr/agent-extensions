---
name: requirements-prototype
description: Build, extend or fix a clickable HTML/CSS/JS prototype that maps screens and behaviors to a product spec. Use for requirements-traceable demos and mock-ups. For general visual exploration without a coverage goal, use the visual design workflow.
---

# Requirements prototype

A requirements prototype lets reviewers inspect confirmed behavior and jump to seeded examples
of the states that matter. Follow the repository's instructions on scope, approvals and Git.
Surface material conflicts and use the repository's designated source of truth when it has one.

- **New prototype:** Use the three static files and review rails below. Simulate the platforms
  in scope. Use fixtures and timers for services, with no build step or runtime dependencies.
  Prefer local assets. External fonts are the only optional network dependency.
- **Existing prototype:** Read its files and routes first. Preserve its structure, layout, links
  and unrelated behavior. Change what the request and affected requirements call for, then
  verify the affected paths and smoke-test the surrounding flow.

## Quick path (new prototype)

Get to something a reviewer can open and click first; sections 1–8 give the detail.

1. **Copy the starter.** Copy [assets/starter/](assets/starter/) (`index.html`, `styles.css`,
   `app.js`) to `prototype/` at the repository root unless the repository has a convention. It
   runs as-is and already has the frame, rails, Simulate controls, deep links, sheets,
   validation and a simulated service. Replace only the parts marked `REPLACE`, and keep the
   wiring. Read the requirements, then write `FLOW` (journey stages → jump keys) and `REQS`
   (one row per confirmed requirement → destination keys) before the screens.
2. **Include by default:** every screen in the main flow; one sheet per confirm or
   consequential action (delete, cancel, pay, submit); the empty, error and offline states the
   requirements name; a header that says "visual prototype · sample data".
3. **Seed sample data** in `reset()`: real copy and fixtures from the repository first. Otherwise
   3–5 items that together cover every status the spec defines, `example.com` emails, and
   prices, limits and counts marked illustrative.
4. **Make these interactions work:** navigation and Back; flow jumps and `#key` deep links;
   forms with inline validation errors; the primary action of each step, which changes state;
   confirm sheets for consequential actions; reset. When the product calls a server, simulate
   the main call as a staged timer with failure and retry, and add Simulate toggles for
   offline and "next call fails". Anything else shows a toast ending in "(prototype)".
5. **Frame:** left flow rail, device in the middle, coverage rail right (section 3). The
   starter's control bar has Platform, Device (Phone, Tablet, Browser), Orientation (disabled
   when Browser is chosen), User role and Large text. Set its lists to the platforms, devices
   and roles in scope, and delete groups that are out of scope.
6. **Preview:** run `node --check app.js`, serve the asset root on `127.0.0.1` (section 2),
   open `index.html` in the browser tool at 1280 px or wider, try one `#key` deep link and one
   primary action, then check a narrow width and a short window. Give the reviewer the URL.

## 1. Gather the inputs

Find these in the repository. Ask when one is missing and would change the result, or when two copies of a document exist and nothing below settles which one counts.

| Input | Typical location | Becomes |
|---|---|---|
| Product requirements | The file the `Requirements:` line of `IMPLEMENTATION_PLAN.md` names, as a path from the repository root. Without that line, `PRODUCT_REQUIREMENTS.md`. Find the plan, and the PRD without that line, at the path `AGENTS.md` gives, else at the root, else in `docs/` | The `REQS` coverage list. One row per confirmed requirement. Label open decisions as open if you show them. Use unsupported labels only when the spec establishes that scope. |
| Behaviour spec / domain model | Architecture or spec docs, state machines, schemas | The small logic core: entities, states, transitions, rules. |
| Copy and data | Question banks, fixtures, seed files, UI copy | Real wording and options. Do not invent copy that exists. |
| Screen list and flow | Plans, wireframes, routes | The `FLOW` stages and the screens. |
| Design system | Theme or token files of the real app, fonts, logo | `:root` tokens, `@font-face`, the brand mark, referenced by relative path. |

Do not invent business facts, metrics or testimonials. Mark illustrative numbers (prices,
limits, file sizes) as illustrative.

## 2. Files

```
<prototype-dir>/
  index.html   frame: left rail, device, right rail; assets loaded as styles.css?v=N and app.js?v=N
  styles.css   tokens, frame, rails, device skins, screens, sheets, web layouts
  app.js       seed data, logic core, screens, sheets, actions, rails, wiring
```

Start new prototypes from [assets/starter/](assets/starter/). It already draws phone, tablet
and browser frames in both orientations. Take screen-change motion and sheet exit animations
from [references/motion.md](references/motion.md) when wanted.

- Check whether Git ignores the prototype files, especially `app.js`. If needed, propose a
  path-specific exception. Keep existing cache-busting conventions and refresh asset URLs when needed.
- Serve with any available local static server. Use the repository root when shared fonts or logos
  need it. For example, run `python -m http.server 8765 --bind 127.0.0.1` from the asset root.
  If the port is taken or lists a different directory, pick another port.
- Support `?platform=ios|android|web` for platforms in scope, `?device=phone|tablet|web` when
  device frames are simulated, and `#<jump key>` for sharing a state.
  Read the hash on load, push it on normal jumps and handle `popstate` so Back and Forward
  restore the corresponding state. Applying a hash should leave history unchanged. Once the
  reviewer navigates or acts, remove the hash with `replaceState`, so a copied address never
  opens a different state from the one on screen.

## 3. Review rails

For new full demos, put the flow navigator left, the device or browser in the middle, and
requirements coverage right. Label the frame as a visual prototype with sample data. Let long rails scroll
independently on wide layouts. When the columns no longer fit, stack the device first and
let the rails scroll with the page.

### Flow navigator

- Use `FLOW` for the journey stages and their screen or sheet keys, with an optional `EXTRA` group
  for screens outside the main flow. Give jump buttons an active state via `aria-current`.
- `jump(key)` sets up the appropriate sign-in state or seeded item and opens the destination.
  Jumps keep the reviewer's data: open an existing item in the wanted state and seed one only
  when none exists. Only Reset reseeds everything; label a jump that must clear data.
  Open a sheet over its parent screen. Seed finished states when they are useful to inspect.
  To demonstrate a transition, land where the user can take the action. A jump never approves,
  pays, generates, sends or deletes anything.
- Provide switches for the platforms and failures in scope, a role or sign-in switch when
  access differs by role, plus a reset that reseeds the demo and returns to the first screen.
  Check the role inside every action that changes data, and close open dialogs when the role
  changes. Keep typed form values in state so a preview switch never clears them. Label the platform switches and expose their pressed state.

### Requirements coverage

When the prototype demonstrates multiple releases, label deferred or future flows in the coverage rail using the owning release plan. Keep them reachable and distinguish demonstrated behavior from release scope.

- Keep `REQS` grouped by the source document's sections. Each row has a short requirement label,
  a `shows()` check that is true only when the screen in front of the reviewer proves the
  requirement, and a `go` jump that takes the reviewer there. Keep the two apart: landing where
  a behavior can start is not evidence of the behavior. Add a source ID if available and an
  optional `open` or `illustrative` status where relevant.
- Show rows demonstrated in the current state first, then rows evidenced elsewhere. Keep open
  and purely illustrative rows outside the demonstrated count. Identify any confirmed requirement
  with no usable evidence as a coverage gap.
- On click, use the first destination valid for the current platform. If none applies, say so.
  Count a requirement as visible here only if the current state shows it. If a destination
  only starts a behavior, label the row with the action to try and the expected result.
  Check the outcome before claiming that the prototype demonstrates it. Add the row and
  its evidence together when the scope changes.
- Update the rails on render and when opening or closing a sheet.

## 4. Platform simulation

Use `S.platform` and device attributes for the frame. Use a phone frame for iOS and Android and
a desktop layout for Web where supported. Share content, state and actions across layouts.
A shared screen is fine when it fits both layouts and preserves behavior. Keep genuine
platform rules, such as billing or sign-in options, in one small lookup. When a preview
includes flows outside the approved scope for that platform, label those flows in a note
beside the platform switch.

### Device frames

Offer a Device switch with **Phone**, **Tablet** and **Browser** for the devices in scope,
plus Orientation for phone and tablet (the starter has both; remove what is out of scope).
Draw realistic frames: an iPhone with a Dynamic Island
and home indicator, an Android phone with its own radius and status bar, a tablet with a side
navigation rail, and a desktop browser window with chrome and an address bar that follows the
screen. The starter has all of these, plus `fit()` and the controls; adapt them to the
prototype's tokens. Motion recipes are in [references/motion.md](references/motion.md). In short:

- Scale the device with `zoom` and refit with a `ResizeObserver` on the stage, so late
  web fonts never push the bottom of the frame out of view.
- Clip the overlay layer to the inner screen radius with `clip-path`; keep all motion inside
  the frame with CSS animations, not the View Transition API.
- Bottom sheets on phones; centred dialogs on tablet, phone landscape and web. Focus into
  sheets with `preventScroll`.
- Screen changes paint at once while the old screen fades out on top; device, orientation and
  platform changes fade the whole device in.

### Desktop layout

Use the project's desktop navigation and page patterns. Work and review screens can use a
sidebar or a secondary action column when the content needs it. Keep forms readable at
desktop and narrow sizes. Use container queries when the simulated browser width differs
from the actual viewport. Collapse columns and unstick sidebars when space runs out.

### Scrolling and sticky elements

- Adjust the simulated screen's `scrollTop` using element bounds when a scroll must stay inside
  the frame. `scrollIntoView()` can move the outer page and hide the browser chrome.
- Start new screens at the top. In chat, follow new messages as appropriate. For Web action
  cards, scroll only when the card falls outside the visible band and move the minimum distance.
  Account for the measured height of overlapping sticky headers.
- Constrain a tall sticky sidebar to the available height and let it scroll internally. Remove
  the constraint in the single-column layout. Hide vertical overflow on horizontal tab strips.
- Scope Web overrides to the intended element. Avoid broad selectors such as `div[style]`.
  Use instant scrolling for position checks.

## 5. App architecture (app.js)

- **State**: `S`, one plain object. `reset()` fills it. `seed()` creates sample items that
  together cover every status the spec defines (e.g. one in progress, one ready for review,
  one completed, one paused), so every screen has a realistic example.
- **Rendering**: `render()` picks `WEB[screen]` or `SCREENS[screen]`, writes a template string
  into the screen element, then updates the platform attributes, the URL bar, condition banners
  and both rails. Wrap every piece of user text in `esc()`.
- **Sheets**: `SHEETS[key]` holds one template per dialog.
  - `sheet(key)` remembers the element that opened it and moves focus into the sheet, not onto
    a possibly destructive button.
  - Keep focus inside a modal and make its background inert. Restore focus to the opener
    on close, or to a sensible fallback if the opener is gone. Support Escape and scrim dismissal.
- **Interaction**: everything goes through document-level event delegation:
  - `data-a` → `A[...]` action handlers;
  - `data-form` → `FORMS[...]`, run on submit;
  - `data-ctl` → the Simulate controls;
  - `data-jump` → `jump()`.
  Do not attach per-element listeners.
- **Faked services:** Use canned responses and timers. When background jobs are in scope,
  keep demo job state on the item and use one ticker over the current items, so reset or
  deletion removes old jobs. Follow the spec for stages, completion, failure, retry and cancel.
  On completion, advance to the result only when the reviewer is watching that item’s progress.
  Otherwise, show a notification and preserve their place. Describe background work as simulated
  and claim persistence across reloads only when implemented and verified.

## 6. Logic core: mirror the spec, keep it tiny

Model only what makes the requirements visible, using the spec's own names. The examples
below draw on TalkBook. Use the patterns that fit the current product.

- **Field or entity definitions** from the spec or question bank: type, options, `min`/`max`,
  required or optional (and conditionally required), `applies(item)` for conditional items with
  a "because…" note, and derived items with their inputs.
- **States** exactly as the spec names them (e.g. missing, proposed, confirmed, ambiguous,
  unknown, stale), with their visual encodings.
- **`nextAction()`**: the spec's priority order for what the user sees next (e.g. conflicts →
  blocking items → optional items → suggestions). Never ask for a derived value before its
  inputs exist.
- **Invariants from the spec, enforced in code**, for example:
  - a suggestion never overwrites a confirmed value;
  - changing an input marks its dependents stale and bumps the revision;
  - an approval is bound to revision + content hash, and any later change or feedback clears it;
  - retry and regeneration limits are respected.
- **Readiness**: an explicit outcome (e.g. needs input, ready, paused, unsupported) and a
  user-facing status label for each value.
- **Guards from the requirements**: refused inputs with a disclosure, unsupported options
  greyed out as "Not in this version", consent before first use, offline handling.

Leave a short comment pointing to the spec section the core mirrors. If the spec and the
requirements disagree, follow the spec the repository marks as authoritative, and report the gap.

## 7. Visual language

- Start from the real app's tokens (colour, spacing, radii, shadows) and fonts. Add only the
  derived tints you need, e.g. an accent "ink" shade that passes WCAG AA as text.
- Give colours semantic roles: one primary action colour, one for system or AI suggestions,
  one for success, one for blocking or warning, plus neutrals.
- Find one **signature element** that encodes the product's core model at a glance, e.g.
  progress shown as stacked segments per category, coloured by state. Reuse it in headers,
  cards and sidebars. Give it an accessible text summary and provide a short legend near
  the graphic or in the review rail if its encoding is unfamiliar. Pulse a segment when
  it changes.
- Separate content voices typographically when that is meaningful, e.g. a serif italic only
  for the user's own words.
- Avoid design autopilot: uniform card grids everywhere, decorative gradients, glow, an icon
  tile above every title.
- Accessibility basics:
  - visible `:focus-visible`;
  - semantic buttons and labels;
  - `role="dialog"` with focus management;
  - an `aria-live` toast, hidden with `visibility` so it does not peek into view;
  - honour `prefers-reduced-motion`;
  - never rely on colour alone.

## 8. Verify before reporting

1. Check JavaScript syntax with `node --check app.js` when Node is available. Serve the
   prototype locally and prefer the available browser tool for interaction and screenshots.
   As a fallback, Chrome or Edge can capture with `--headless=new`, a unique
   `--user-data-dir`, `--window-size=W,H`, and `--screenshot=out.png`. Use a deep link
   for the target state. A hidden browser pane can throttle timers and scrolling.
2. On new builds, walk the main flows, applicable failures and platform differences. Also switch
   the role with a dialog open, change a preview switch with a half-filled form, and try a
   short desktop window (about 400 px tall). On edits,
   check the affected paths and smoke-test the surrounding flow. Inspect relevant screenshots,
   including desktop and narrow Web layouts when those are in scope.
3. For affected coverage rows, verify the destination on its applicable platforms and observe
   the requirement or exercise the behavior. Check direct deep links and Back/Forward when
   navigation changes. Verify that simulated scrolling leaves the outer page in place.
4. Deliberately test destructive or consequential actions through the UI on seeded fake data,
   manually or with automation. Verify their simulated outcome.
5. Report what you checked and mark any remaining checks unverified.

## Don't

- Don't add frameworks, build tools or dependencies, or call real services.
- Don't present tentative directions or open decisions as features.
- Don't duplicate markup between the mobile and web layouts.
- Don't commit unless the developer asks.
