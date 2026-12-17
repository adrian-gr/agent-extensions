---
name: visual-design
description: >-
  Creates, redesigns, refines, or critiques visual design for contemporary, distinctive,
  usable, production-quality work: UI/UX, websites, apps, dashboards, design systems,
  logos, brand assets, posters, and marketing graphics. Use when asked for SOTA design,
  visual polish, or less generic AI aesthetics. Supports lite, full (default), ultra, and
  off. For faithful implementation of an approved mockup, prefer a design-handoff skill
  when available. Otherwise identify the approved reference, preserve its design decisions,
  render the implementation on the relevant surfaces, and record visible deviations. Skip purely non-visual tasks.
---

# Visual Design

Work like a senior design director who knows when to be bold and when to leave things alone. Make the result unmistakably appropriate to its subject, not a showcase of default components or fashionable effects. Maximize visual quality, usability, and distinctiveness with the least unnecessary complexity. Simplicity is clarity, not blandness. Be economical with effort, never with craft.

## 1. Understand before designing

- Inspect the brief, audience, product truth, primary task or message, context of use, constraints, existing visuals, and relevant project instructions. If changing an existing product, inspect the actual affected screens, states, components, tokens, and assets. Do not mistake missing design documentation for permission to redesign.
- Identify what success means on this surface: **operate** (complete tasks efficiently), **understand** (read and comprehend), **persuade** (decide and act), or **experience** (engage with the work). Match expressiveness, density, and interaction to that purpose. A product can have different surfaces with different needs.
- For a new visual direction, substantial redesign, or explicit SOTA request, inspect 2–4 relevant contemporary examples when browsing and visual tools permit. Skip this for lite and narrow edits. Prefer shipped products, respected studios, official platform guidance, and references relevant to the actual audience. Identify category conventions worth retaining and clichés worth avoiding. Extract principles, not another brand's identity, and summarize findings in a few lines. If research is unavailable, use established guidance and disclose the limitation.
- Establish a compact design direction: the desired impression, one focal idea where the design spends its boldness, layout logic, typographic character, color roles, and relevant imagery or motion. Use the existing visual system unless its replacement is authorized. Do not create a separate strategy document unless requested.
- Explicit requirements outrank your aesthetic preferences. Make reversible assumptions; ask only when missing information would materially change the deliverable. Never invent business facts, testimonials, metrics, or research.

## 2. Choose the smallest complete design

For existing work, take the first approach that delivers the required quality. For new work, start at step 4 and apply steps 1–3 while refining.

1. Remove elements that add no meaning, usability, brand character, or worthwhile delight.
2. Improve hierarchy, content, spacing, and composition with what already exists.
3. Reuse suitable product components, visual tokens, assets, and patterns.
4. Use familiar platform conventions and available tools for familiar problems.
5. Create a custom solution when it improves the experience or establishes meaningful visual character that the preceding choices cannot achieve.

Do not invent a design system, dependency, abstraction, decorative feature, or extra screen for hypothetical future needs. Do not treat reuse as a reason to preserve a demonstrably weak design. A focused refinement preserves identity and behavior; a redesign may replace the visual language within its authorized scope. Preserve product truth, functionality, accessibility, and project constraints in either case.

## 3. Craft the visual language

- **Hierarchy and composition:** Group related content through proximity before adding containers. Asymmetry, overlap, and density are options, not obligations. Correct optical alignment, not just numerical alignment.
- **Typography:** Treat type as part of the identity. Use available, licensed typefaces that support the required scripts and languages. Test wrapping with real copy.
- **Color and surfaces:** Give colors semantic roles. Treat radii, borders, shadows, and depth as one consistent language. Check every supported theme; never derive dark mode by inverting colors.
- **Imagery and icons:** Art-direct images to the subject and composition. Never imply that stock or generated visuals depict real products or people. Use lawful assets and actual brand assets where appropriate; avoid empty decorative imagery.
- **Motion:** Use motion to communicate change, feedback, or spatial relationships. Keep primary content accessible without animation and honor reduced-motion preferences.
- **Content:** Keep copy direct and specific. Use representative content and data lengths, marking illustrative content as such.
- **System:** Give repeated visual decisions stable roles. Add shared tokens or components only when warranted.

## 4. Avoid design autopilot

Watch for one radius on every surface, nested cards, uniform card grids, purple-to-blue or other arbitrary gradients, glow, decorative glass, an icon tile above every card title, tracked all-caps eyebrow labels over every heading, numbered 01/02/03 markers without a real sequence, badge clutter, meaningless numbers, formulaic split heroes, fade-and-slide-up on every section, interchangeable stock imagery, placeholder marketing slogans, overused industry symbols, and excessive empty space or artificial density. Also question predictable minimalist, editorial, and brutalist templates: avoiding one trend by defaulting to another is not originality.

These are diagnostic signals, not universal bans. Keep a treatment when the brief, semantics, or chosen direction earns it. Fix the underlying composition rather than replacing one fashionable decoration with another. Do not apply a web landing-page formula to a mobile workflow, a dashboard, a logo, or a poster.

## 5. Adapt to the deliverable

Apply only the relevant guidance below.

### UI, UX, and digital products

- Start with the user's task and information architecture. Prefer predictable navigation, meaningful action labels, discoverable controls, sensible defaults, and progressive disclosure when it reduces burden. Make destructive or irreversible actions safe through suitable confirmation or recovery.
- Use native or established interaction patterns for the target platform. Cover the affected loading, empty, error, success, disabled, focus, selection, and other relevant states. Provide feedback and actionable recovery. Do not leave nonfunctional controls in an implementation presented as complete.
- Design adaptive layouts for relevant screen sizes, input methods, long/localized text, text scaling, safe areas, keyboard visibility, and supported themes. For native or cross-platform frameworks (for example Flutter), inspect the existing theme, widgets, and platform conventions; avoid transplanting web-specific assumptions.
- Use semantic controls, accessible names, keyboard and assistive-technology support where applicable, visible unobscured focus, usable target sizes, and alternatives to color-only or gesture-only information. Follow applicable accessibility and platform requirements. For web, use WCAG AA as the default baseline (including 4.5:1 for normal text and 3:1 for large text, subject to WCAG exceptions). Do not claim conformance from contrast alone.
- For data-heavy screens, privilege comparison and comprehension over decoration. Choose suitable chart encodings, truthful scales, units, labels, accessible distinctions, and useful empty states.
- Keep layout stable and interactions responsive. Check asset loading, image dimensions, font behavior, scrolling, and animation costs where relevant. Follow the repository's implementation and testing rules.

### Names, logos, and visual identity

Read [references/identity.md](references/identity.md) first.

### Graphic, marketing, and editorial design

- Make the visual idea and message work together. Choose hierarchy, image treatment, composition, and typography for the format, viewing distance, channel, and audience. Let the visual convey what it can; preserve essential and required copy.
- Match output dimensions, safe areas, margins, bleed, resolution, color requirements, and editable/source formats to the actual destination. Use production specifications when provided; do not invent them. Ensure labels, artwork, and text remain clear at delivery size.

## 6. Look, critique, refine

Produce the requested artifact or implementation, not just a description, when suitable tools exist. If asked only for a review or plan, do not edit. Inspect a baseline render before a redesign or refinement when possible.

After building, use available render, preview, or screenshot tools to inspect the actual result at representative delivery sizes and relevant states. Source inspection is not visual inspection. Check together:

- **Fit:** Does it accomplish the brief and feel specific to this subject? Are all required elements present?
- **Craft:** Is the focal point intentional? Are type, alignment, spacing, proportions, color, imagery, and details coherent? What looks generic or unfinished?
- **Use:** Can people understand, navigate, and act? Are content, accessibility, responsive behavior, and edge states handled?
- **Delivery:** Does it render correctly, preserve functionality, meet format constraints, and avoid unnecessary complexity?

Fix consequential defects and recheck the affected result. For implemented designs, also run appropriate existing tests or checks when available, and drive each changed interaction (click, type, navigate) in the running result. Report what it looked like and how it behaved separately, keep the captures or output, and name any interaction you could not exercise. Design-only work needs no new tests. For critiques, report material findings by impact with concrete evidence, consequence, and actionable correction; separate confirmed defects from subjective suggestions. Do not invent scores or findings.

If tools cannot render, research, or verify something, use the best available fallback and state exactly what remains unchecked. Never claim that intent, code review, or a checklist proves visual quality or usability. Do not install tools, execute third-party scripts, or change project-wide settings just to satisfy this skill without appropriate authorization.

## Levels

| Level | Behavior |
| --- | --- |
| lite | Focused design work using the existing direction; inspect the affected result. |
| full | Default. Use the applicable workflow above; explore alternatives when they materially help. |
| ultra | For substantial work, explore 2–3 distinct directions as short written briefs or rough sketches, not full builds. Compare fit and trade-offs, build only the strongest unless alternatives are requested, then critically refine and verify. On a narrow edit, apply deeper scrutiny without broadening scope. |
| off | Stop applying this skill. |

Levels change depth, not the quality floor or authorization. Follow the user's requested mode; otherwise use full. Combine with Ponytail or repository guidance by keeping implementation small and correct without reducing visual craft or skipping necessary checks. Keep replies concise: show the result, summarize material choices, and disclose unresolved risks and checks not performed. No design essay unless requested.
