---
name: requirements-prototype
description: Build, extend or fix a clickable HTML/CSS/JS prototype that maps screens and behaviors to a product spec. Use for requirements-traceable demos and mock-ups. For general visual exploration without a coverage goal, use the visual design workflow.
---

# Build or edit a requirements prototype

Deliver a static clickable demo with fake data and services and a requirements rail. Follow the repository's authorization, path and Git rules. Resolve the product requirements from the plan's repository-relative `Requirements:` line, otherwise use the designated requirements document or `PRODUCT_REQUIREMENTS.md`. Locate project docs via `AGENTS.md`, the root or `docs/`. Surface material source conflicts. Use confirmed requirements, behavior rules and representative copy and data. Label illustrative content and open decisions.

## Select the entry path

- **Existing prototype:** Inspect the affected routes, state and coverage rows. Preserve the structure, shared URLs and unrelated behavior. Change what the request and its requirements need. Use the existing controls and patterns.
- **New prototype:** Copy [the starter](assets/starter/) into the repository's prototype directory, usually `prototype/`. Read [starter customization](references/starter-customization.md), then inspect the symbols you need to change. Replace the sample journey and coverage with the scoped screens and behaviors. Include only relevant platforms, device controls, role switches, confirmation flows and failure states. Keep the demo runnable as plain HTML/CSS/JS and prefer local assets.

## Evidence and interactions

Make each confirmed requirement navigable or visible as a coverage gap. Keep the destination (`go`) separate from the state that proves the claim (`shows()`). A form setup cannot prove a successful action. A seeded preview can prove visible state. For a behavior requiring an action, give the action and expected result, then credit only evidence the app can establish. Use an exercise for outcomes requiring multiple views. Keep open and illustrative rows outside the demonstrated count.

Jump to a seeded example without performing the consequential action. Preserve unrelated demo data and form inputs through view changes. Keep reliable deep links and Back/Forward. Reset may reseed data. Apply affected state, role and authorization guards to actions as well as visible controls. Use only simulated asynchronous work for in-scope service behavior. Check modal focus, Escape and focus restoration, keyboard access, accessible labels, visible focus, and reduced motion where applicable. Use existing theme and clear layout for the scoped delivery sizes.

## Verify the affected experience

Run `node --check app.js` if Node is available. Preview locally and exercise changes in a browser. Check the claimed state and its journey, plus relevant failed or denied paths. Check deep links and Back/Forward for navigation changes, retention of typed values when switches redraw forms, isolated reset, and small or short viewports where relevant. Confirm consequential actions on fake data. Inspect actual rendered states and report the local URL, the exercised behavior, and unverified checks. Never use real services or commit unless requested.
