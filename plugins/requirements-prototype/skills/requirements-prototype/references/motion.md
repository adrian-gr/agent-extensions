# Motion recipes for the starter

The phone, tablet and browser frames, `fit()`, overlays and sheet placement live in
[../assets/starter/](../assets/starter/). The starter already has a screen entrance (`.enter`),
a sheet entrance and a global `prefers-reduced-motion` switch. Add these recipes only when you
want smoother transitions. They use the starter's names: `render()`, `lastKey`, `renderLayer()`,
`closeSheet()`, `calm()`, `#layer`, `.scroll`.

## Rules

- Keep all motion inside the frame with CSS animations. Don't use the View Transition API: its
  snapshots paint above the page, outside the frame's rounded clip.
- A frame change is not a screen change. Switching platform, device or orientation fades the
  whole device in. Never lay the old screen over a new layout: it flickers.
- Focus with `{ preventScroll: true }` while something animates, or the screen jumps.
- Check `calm()` before any motion started from JavaScript. CSS motion is already switched off
  by the starter's reduced-motion rule.

## 1. Screen change: the old screen fades out on top

The new screen paints at once; a copy of the old one fades out above it.

```js
let lastFrame = '';
function render(enter = true) {
  const s = SCREENS[S.screen] ? S.screen : 'home', key = s + ':' + S.id;
  const frame = S.platform + S.device + S.orient, reframe = lastFrame !== '' && frame !== lastFrame;
  const old = !reframe && key !== lastKey && !calm() && $('#scroll'), y = old ? old.scrollTop : 0;
  lastFrame = frame;
  // … the starter's existing body of render(), unchanged …
  if (reframe && !calm()) $('#device').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.37, 0, .63, 1)' });
  if (old) {
    const sc = $('#scroll');
    old.removeAttribute('id'); old.className = 'scroll ghost'; old.inert = true;
    Object.assign(old.style, { top: sc.offsetTop + 'px', left: sc.offsetLeft + 'px', width: sc.offsetWidth + 'px', height: sc.offsetHeight + 'px' });
    sc.offsetParent.append(old); old.scrollTop = y;
    setTimeout(() => old.remove(), 300);
  }
}
```

Pass `enter = false` on a frame change too, so the content doesn't also slide in:
`if (key !== lastKey) { …; if (enter && !reframe && !calm()) sc.classList.add('enter'); }`.

```css
@keyframes st-leave { to { opacity: 0; transform: translateY(-6px); } }
.scroll.ghost { position: absolute; z-index: 5; pointer-events: none; animation: st-leave .22s cubic-bezier(.37, 0, .63, 1) both; }
```

## 2. Closing a sheet: it slides or fades out

State clears at once; the element stays until its exit animation ends. A `closing` flag stops a
render during the animation from wiping the layer.

```js
let closing = false;
function closeSheet() {
  const L = $('#layer'), had = !L.hidden;
  S.sheet = null; renderRails();
  $('#app').inert = false; // focus can't return into an inert screen
  if (had && !calm()) {
    closing = true; L.classList.add('out');
    setTimeout(() => { closing = false; L.classList.remove('out'); if (!S.sheet) renderLayer(); }, 300);
  } else renderLayer();
  (opener?.isConnected ? opener : $('#scroll'))?.focus({ preventScroll: true }); opener = null;
}
// In renderLayer(): when there is no sheet and `closing` is true, return without touching the
// layer. When a sheet renders, remove the `out` class first.
```

```css
@keyframes st-out { to { opacity: 0; } }
@keyframes sh-sink { to { opacity: 0; transform: translateY(8%); } }
#layer.out { pointer-events: none; }
#layer.out .scrim { animation: st-out .3s both; }
#layer.out .sheet { animation: sh-sink .3s both; }
/* centred sheets carry their own transform: fade only */
.device:is([data-device="web"], [data-device="tablet"], [data-orient="landscape"]) #layer.out .sheet { animation: st-out .3s both; }
```

## Check

- Open a screen, go back, switch tabs: the old screen fades out only for screen changes.
- Switch platform, device and orientation: the whole device fades in, with no ghost.
- Open and close a sheet on a phone, a tablet and the browser: the page behind does not
  scroll, and focus returns to the button that opened it.
- With reduced motion turned on, nothing animates.
