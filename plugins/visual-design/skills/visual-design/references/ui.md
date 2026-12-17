# UI checks

Use the sections that apply to the changed surface. Preserve approved design
decisions, existing product behavior, and relevant platform conventions.

## Tasks and states

- Start with the user's task and information architecture. Check navigation,
  action labels, defaults, and feedback. Use confirmation or recovery for
  destructive actions where appropriate.
- Exercise the changed flow and applicable loading, empty, error, success,
  disabled, focus, and selection states. Check validation, retry, and retained
  input. Verify that every delivered control does what it promises.
- For data-heavy screens, check encodings, scales, units, labels, accessible
  distinctions, and useful empty states.

## Platform and layout

- Use the product's theme, components, and native or established controls.
  Inspect supported sizes, input methods, themes, text scaling, and
  long or localized copy. Check safe areas, on-screen keyboards, and scrolling
  where applicable.
- Check layout stability and responsiveness with representative content,
  including asset dimensions, font loading, scrolling, and animation costs.

## Accessibility

- Verify semantics and accessible names, keyboard navigation and operation,
  visible unobscured focus, usable targets, and relevant assistive technology.
  Provide alternatives to color-only and gesture-only signals.
- Follow applicable platform and accessibility requirements. For web work, use
  WCAG AA as the default baseline. Check text contrast (ordinarily 4.5:1 for
  normal text and 3:1 for large text) alongside the other applicable criteria.
- Exercise reduced motion with the platform preference enabled. Preserve
  content, feedback, and task completion when animation is reduced.

## Render evidence

Inspect the running result at representative sizes and states, then drive each
changed interaction. Save relevant captures or test output. Report visual
fidelity and observed behavior separately, with any surface or interaction you
could not verify.
