/* Starter for a requirements prototype: plain JS, no build step, no network calls.
   Runs as-is as a small sample ("items" that are created, submitted, processed, deleted).
   REPLACE the parts marked REPLACE with the product's screens, data and requirements;
   keep the wiring (state, render, delegation, rails, jumps, hash) as it is. */

// ------------------------------------------------------------- helpers ---
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ----------------------------------------------------- REPLACE: model ---
const STATUS = { draft: 'Draft', processing: 'Processing', done: 'Done', failed: 'Failed' };
const STEPS = ['Uploading', 'Checking', 'Finishing']; // stages of the simulated service
const STEP_MS = 1200;

// ------------------------------------------- REPLACE: review controls ---
const PLATFORMS = [['ios', 'iOS 17+'], ['android', 'Android 10+']];
const DEVICES = [['phone', 'Phone'], ['tablet', 'Tablet'], ['web', 'Browser']];
const ORIENTS = [['portrait', 'Portrait'], ['landscape', 'Landscape']];
const ROLES = [['guest', 'Guest'], ['member', 'Member'], ['viewer', 'Viewer']];
const DEVICE_SIZE = { phone: [390, 844], tablet: [820, 1180], web: [1280, 800] };

// ------------------------------------------------- state and sample data ---
const S = {};
function seed() { // REPLACE: 3–5 items that together cover every status the spec defines
  return [
    { id: 'i1', title: 'Quarterly report', note: 'Sample item in draft.', status: 'draft' },
    { id: 'i2', title: 'Team offsite plan', note: 'Sample item being processed.', status: 'processing', step: 1, t: 0 },
    { id: 'i3', title: 'Welcome pack', note: 'Sample item that finished.', status: 'done' },
    { id: 'i4', title: 'Budget request', note: 'Sample item whose processing failed.', status: 'failed' },
  ];
}
// View settings survive jumps and reset. Reset reseeds the data; jumps keep it (see jump()).
const VIEW = ['platform', 'device', 'orient', 'big'];
function reset() {
  const q = new URLSearchParams(location.search), has = (list, v) => list.some(([k]) => k === v);
  const view = S.platform ? Object.fromEntries(VIEW.map(k => [k, S[k]])) : {
    platform: has(PLATFORMS, q.get('platform')) ? q.get('platform') : PLATFORMS[0][0],
    device: has(DEVICES, q.get('device')) ? q.get('device') : 'phone', orient: 'portrait', big: false,
  };
  Object.assign(S, view, {
    role: 'member', email: 'sam@example.com', signedInWithEmail: false, screen: 'home', id: null, sheet: null,
    items: seed(), offline: false, failNext: false, draft: {}, errs: {}, jumped: null,
  });
}
const signedIn = () => S.role !== 'guest';
const canEdit = () => S.role === 'member';
const readOnly = () => S.role === 'guest'
  ? '<button class="btn full ghost" data-a="toSignin">Sign in to make changes</button>'
  : '<p class="note">Viewers can see items but not change them.</p>';
const item = () => S.items.find(x => x.id === S.id);
// The empty jump hides the list, never deletes it: the items come back once the reviewer moves on.
const listed = () => S.jumped === 'empty' ? [] : S.items;
// Every action that changes data checks the role when it runs, not only when its button is drawn.
const allowed = () => canEdit() || (toast('Your role can’t make changes.'), false);

// ------------------------------------------------------------ REPLACE: screens ---
const chip = st => `<span class="chip ${st}">${STATUS[st]}</span>`;
const bar = (title, back) => `<div class="bar">${back ? `<button class="back" data-a="back">‹ Back</button>` : ''}<h1>${esc(title)}</h1></div>`;
const err = k => S.errs[k] ? `<p class="err" id="e-${k}">${esc(S.errs[k])}</p>` : '';

const SCREENS = {
  signin: () => `${bar('Sign in')}
    <form data-form="signin" novalidate>
      <label class="field"><span>Email</span><input name="email" type="email" value="${esc(S.draft.email ?? '')}" ${S.errs.email ? 'aria-invalid="true" aria-describedby="e-email"' : ''}></label>${err('email')}
      <button class="btn full">Continue</button>
    </form>
    <p class="muted">Any address works; nothing is sent (prototype).</p>`,
  home: () => `${bar('Your items')}
    ${canEdit() ? '<button class="btn full" data-a="new">New item</button>' : readOnly()}
    ${listed().length ? listed().map(i => `<button class="card" data-a="open" data-id="${i.id}"><h3>${esc(i.title)}</h3>${chip(i.status)}</button>`).join('')
      : `<div class="empty"><h3>No items yet</h3><p class="muted">Create your first one to get started.</p></div>`}`,
  new: () => `${bar('New item', true)}
    <form data-form="new" novalidate>
      <label class="field"><span>Title</span><input name="title" value="${esc(S.draft.title ?? '')}" ${S.errs.title ? 'aria-invalid="true" aria-describedby="e-title"' : ''}></label>${err('title')}
      <label class="field"><span>Note (optional)</span><textarea name="note" rows="3">${esc(S.draft.note ?? '')}</textarea></label>
      <button class="btn full">Save draft</button>
    </form>`,
  detail: () => {
    const i = item(); if (!i) return SCREENS.home();
    const steps = i.status === 'processing' ? `<ol class="steps">${STEPS.map((s, n) => `<li class="${n < i.step ? 'done' : n === i.step ? 'now' : ''}">${n < i.step ? '✓' : n === i.step ? '…' : '○'} ${s}</li>`).join('')}</ol><p class="muted">${S.offline ? 'No connection: progress updates resume when you’re back online.' : 'Simulated service. You can leave this screen; it keeps running.'}</p>` : '';
    const act = {
      draft: `<button class="btn" data-a="submit" ${S.offline ? 'disabled' : ''}>Submit</button>`,
      failed: `<button class="btn" data-a="submit" ${S.offline ? 'disabled' : ''}>Retry</button>`,
      done: `<button class="btn ghost" data-a="proto" data-msg="Download">Download</button>`,
      processing: '',
    }[i.status];
    const failNote = i.status === 'failed' ? `<p class="err">Processing failed at “${STEPS.at(-1)}”. Nothing was lost.</p>` : '';
    return `${bar(i.title, true)}${chip(i.status)}<p>${esc(i.note || 'No note.')}</p>${steps}${failNote}
      ${canEdit() ? `<div class="row">${act}${i.status !== 'processing' ? '<button class="btn ghost" data-a="askDelete">Delete</button>' : ''}</div>` : readOnly()}`;
  },
  account: () => `${bar('Account')}<p>Signed in as <b>${esc(S.email)}</b> · ${ROLES.find(r => r[0] === S.role)[1]}.</p><button class="btn ghost" data-a="signOut">Sign out</button>`,
};
const TABS = [['home', 'Items'], ['account', 'Account']];
const TAB_OF = { home: 'home', new: 'home', detail: 'home', account: 'account' };

// ------------------------------------------------------------ REPLACE: sheets ---
const SHEETS = {
  delete: () => `<h2 id="sh-t" tabindex="-1">Delete “${esc(item()?.title)}”?</h2>
    <p class="muted">This can’t be undone.</p>
    <div class="row"><button class="btn ghost" data-a="closeSheet">Cancel</button><button class="btn danger" data-a="confirmDelete">Delete</button></div>`,
};

// ------------------------------------------------------------ actions ---
const A = {
  back: () => go('home'), // REPLACE with a screen stack when the flow is deeper than two levels
  tab: t => go(t.dataset.v),
  new: () => { if (!allowed()) return; S.draft = {}; S.errs = {}; go('new'); },
  open: t => { S.id = t.dataset.id; go('detail'); },
  submit: () => {
    if (!allowed()) return;
    if (S.offline) return toast('No connection. Try again when you’re back online.');
    const current = item();
    const retry = current.status === 'failed' ? { title: current.title, note: current.note } : null;
    Object.assign(current, { status: 'processing', step: 0, t: 0, willFail: S.failNext, retry });
    S.failNext = false; render();
  },
  askDelete: () => allowed() && sheet('delete'),
  confirmDelete: () => { if (!allowed()) return closeSheet(); S.items = S.items.filter(i => i.id !== S.id); closeSheet(); go('home'); toast('Deleted.'); },
  closeSheet: () => closeSheet(),
  signOut: () => { S.role = 'guest'; S.signedInWithEmail = false; S.draft = {}; S.errs = {}; go('signin'); toast('Signed out.'); },
  toSignin: () => { S.draft = {}; S.errs = {}; go('signin'); },
  proto: t => toast(`${t.dataset.msg}… (prototype)`),
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMS = {
  signin: f => {
    S.draft.email = f.email.value.trim();
    S.errs = EMAIL.test(S.draft.email) ? {} : { email: 'Enter an email address like name@example.com.' };
    if (S.errs.email) { render(); return $('[name="email"]').focus(); } // the old input was replaced
    S.role = 'member'; S.email = S.draft.email; S.signedInWithEmail = true; S.draft = {}; go('home');
  },
  new: f => {
    if (!allowed()) return;
    S.draft = { title: f.title.value.trim(), note: f.note.value.trim() };
    S.errs = S.draft.title ? {} : { title: 'Give the item a title.' };
    if (S.errs.title) { render(); return $('[name="title"]').focus(); }
    const i = { id: 'i' + Date.now(), status: 'draft', createdInDemo: true, ...S.draft };
    S.items.unshift(i); S.id = i.id; S.draft = {}; go('detail'); toast('Draft saved.');
  },
};

// ------------------------------------------- simulated service (one ticker) ---
setInterval(() => {
  if (S.offline) return; // an offline app gets no progress updates; they resume on reconnect
  let changed = false;
  for (const i of S.items) {
    if (i.status !== 'processing') continue;
    i.t += 300; if (i.t < STEP_MS) continue;
    i.t = 0; changed = true;
    if (i.willFail && i.step === STEPS.length - 1) { i.status = 'failed'; i.willFail = false; if (S.id !== i.id || S.screen !== 'detail') toast(`“${i.title}” failed.`); continue; }
    if (++i.step === STEPS.length) { i.status = 'done'; if (S.id !== i.id || S.screen !== 'detail') toast(`“${i.title}” is done.`); }
  }
  if (changed && !S.sheet && ['home', 'detail'].includes(S.screen)) render(false);
}, 300);

// ------------------------------------------------------------- render ---
// Status-bar icons: four signal bars (dimmed when offline) and a battery at about 75 %.
const signal = on => `<svg width="17" height="11" viewBox="0 0 17 11">${[[0, 7, 4], [4.5, 5, 6], [9, 2.5, 8.5], [13.5, 0, 11]].map(([x, y, h]) => `<rect x="${x}" y="${y}" width="3" height="${h}" rx="1" opacity="${on ? 1 : .3}"/>`).join('')}</svg>`;
const BATTERY_IOS = '<svg width="25" height="12" viewBox="0 0 25 12"><rect x=".5" y=".5" width="21" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="15" height="8" rx="1.8"/><path d="M23 4v4a2 2 0 0 0 0-4z" opacity=".45"/></svg>';
const BATTERY_ANDROID = '<svg width="9" height="14" viewBox="0 0 9 14"><rect x="2.5" y="0" width="4" height="1.6" rx=".5"/><rect x=".6" y="1.6" width="7.8" height="11.8" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2" y="4.6" width="5" height="7.4" rx=".6"/></svg>';
function frameTop() {
  if (S.device === 'web') return `<div class="bw" aria-hidden="true"><span class="bw-dots"><i></i><i></i><i></i></span><span class="bw-url">app.example.com/${S.screen === 'home' ? '' : S.screen}</span></div>`;
  const ios = S.platform === 'ios';
  return `<div class="sb" aria-hidden="true"><span>9:41</span>${ios && S.device === 'phone' && S.orient === 'portrait' ? '<span class="isl"></span>' : ''}<span class="sb-r">${signal(!S.offline)}${S.offline ? '' : '<span class="sb-net">5G</span>'}${ios ? BATTERY_IOS : BATTERY_ANDROID}</span></div>`;
}
let lastKey = '';
function render(enter = true) {
  const s = SCREENS[S.screen] ? S.screen : 'home', key = s + ':' + S.id;
  const y = $('#scroll')?.scrollTop || 0;
  const d = $('#device'); Object.assign(d.dataset, { platform: S.platform, device: S.device, orient: S.orient }); d.classList.toggle('big', S.big);
  const tabs = s === 'signin' ? '' : `<nav class="tabs">${TABS.map(([k, l]) => `<button data-a="tab" data-v="${k}" ${TAB_OF[s] === k ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</nav>`;
  $('#app').innerHTML = frameTop() + `<div class="body">${S.offline ? '<div class="banner" role="status">No connection. Your work is kept; actions that need the server are paused.</div>' : ''}<main class="scroll" id="scroll" tabindex="-1">${SCREENS[s]()}</main></div>` + tabs + '<span class="home-ind" aria-hidden="true"></span>';
  const sc = $('#scroll');
  if (key !== lastKey) { sc.scrollTop = 0; if (enter && !calm()) sc.classList.add('enter'); } else sc.scrollTop = y;
  lastKey = key;
  // A #key in the address describes the jumped state. Once the reviewer moves on, drop it,
  // so a copied address never opens a different state from the one on screen.
  if (!S.jumped && location.hash) history.replaceState(null, '', location.pathname + location.search);
  renderLayer(); renderCtl(); renderRails(); fit();
}
const NEEDS_SIGN_IN = ['new', 'account']; // REPLACE: screens a guest can't open
function go(screen) { if (!signedIn() && NEEDS_SIGN_IN.includes(screen)) screen = 'signin'; S.screen = screen; S.sheet = null; S.jumped = null; render(); }

// Sheets: focus moves in, background is inert, Escape and scrim close, focus returns to the opener.
let opener = null;
function sheet(key) { opener = document.activeElement; S.sheet = key; renderLayer(); renderRails(); } // no full render, so the opener survives
function closeSheet() { S.sheet = null; renderLayer(); renderRails(); (opener?.isConnected ? opener : $('#scroll'))?.focus({ preventScroll: true }); opener = null; }
function renderLayer() {
  const L = $('#layer'), on = !!S.sheet && SHEETS[S.sheet];
  $('#app').inert = !!on; L.hidden = !on;
  L.innerHTML = on ? `<div class="scrim" data-a="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">${SHEETS[S.sheet]()}</div>` : '';
  if (on) $('#sh-t')?.focus({ preventScroll: true });
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

function fit() {
  let [w, h] = DEVICE_SIZE[S.device];
  if (S.device !== 'web' && S.orient === 'landscape') [w, h] = [h, w];
  const box = $('#stageIn'), pad = 28;
  const z = Math.min(1, (box.clientWidth - pad) / (w + 24), (Math.max(box.clientHeight, 420) - pad) / (h + 24)); // below 420 px tall the stage scrolls
  const d = $('#device'); d.style.width = w + 'px'; d.style.height = h + 'px'; d.style.zoom = z.toFixed(3);
}
new ResizeObserver(() => fit()).observe($('#stageIn'));

// --------------------------------------------------- review rails (REPLACE lists) ---
// FLOW: journey stages → [jump key, label]. Every key needs a JUMPS entry.
const FLOW = [
  ['Start', [['signin', 'Sign in'], ['home', 'Item list'], ['empty', 'No items yet']]],
  ['Create', [['new', 'New item'], ['new-error', 'Missing title']]],
  ['Process', [['draft', 'Draft, ready to submit'], ['processing', 'Processing'], ['fail', 'Submit that fails'], ['failed', 'Failed, retry'], ['done', 'Done']]],
  ['Manage', [['delete', 'Delete an item']]],
  ['Access', [['guest', 'Guest, read only'], ['viewer', 'Viewer, read only']]],
  ['States', [['offline', 'No connection'], ['tablet', 'Tablet, landscape'], ['bigtext', 'Large text']]],
];
// REQS: one row per confirmed requirement.
//   shows: true only when the screen in front of the reviewer proves the requirement.
//   go:    the jump that gets the reviewer there (null = no evidence yet: listed as a gap).
//   how:   when go only starts the behavior, the action to try and the expected result.
//   exercise: true when proof requires multiple views; omit shows and list separately.
//   status: optional 'open' or 'illustrative'; those rows never count as shown.
const viewing = () => ['home', 'detail'].includes(S.screen);
const REQS = [
  { id: 'R1', text: 'Sign in with an email address', shows: () => S.screen === 'account' && S.signedInWithEmail, go: 'signin', how: 'Continue with a valid sample address, then open Account to see the address.' },
  { id: 'R2', text: 'List items with their status', shows: () => S.screen === 'home' && listed().length > 0, go: 'home' },
  { id: 'R3', text: 'Explain what to do when there are no items', shows: () => S.screen === 'home' && !listed().length, go: 'empty' },
  { id: 'R4', text: 'Create an item and open its draft', shows: () => S.screen === 'detail' && item()?.status === 'draft' && item().createdInDemo, go: 'new', how: 'Enter a title and save. The new draft opens.' },
  { id: 'R4a', text: 'Explain that an item needs a title', shows: () => S.screen === 'new' && !!S.errs.title, go: 'new-error', how: 'To exercise validation, open New item and save without a title.' },
  { id: 'R5', text: 'Show progress while an item is processed', shows: () => S.screen === 'detail' && item()?.status === 'processing', go: 'draft', how: 'Press Submit: the steps run, then it shows Done.' },
  { id: 'R6', text: 'A failed item can be retried without losing its title or note', shows: () => {
    const current = item();
    return S.screen === 'detail' && current?.status === 'done' && !!current.retry
      && current.title === current.retry.title && current.note === current.retry.note;
  }, go: 'failed', how: 'Press Retry with “Next call fails” off. It finishes with the same title and note.' },
  { id: 'R7', text: 'Deleting asks for confirmation', shows: () => S.sheet === 'delete', go: 'delete' },
  { id: 'R8', text: 'Without a connection, show a notice and disable submission', shows: () => S.offline && S.screen === 'detail' && canEdit() && ['draft', 'failed'].includes(item()?.status), go: 'offline', how: 'Submit is disabled and the banner explains why. Turn “No connection” off to continue.' },
  { id: 'R9', text: 'iOS and Android, phone and tablet, both orientations', exercise: true, go: 'tablet', how: 'Switch Platform, Device and Orientation and inspect each combination.' },
  { id: 'R10', text: 'Guests can browse; changing items needs sign-in', shows: () => S.role === 'guest' && viewing(), go: 'guest', how: 'Press “Sign in to make changes”.' },
  { id: 'R11', text: 'Viewers see items but cannot change them', shows: () => S.role === 'viewer' && viewing(), go: 'viewer' },
  { id: 'R12', text: 'Preview the layout with large text', shows: () => S.big, go: 'bigtext' },
];
// Jumps keep the reviewer's data. pick() opens an item in the wanted status and seeds one only
// when none exists. Reset demo data is the only control that reseeds everything.
const pick = st => {
  let i = S.items.find(x => x.status === st);
  if (!i) { i = { ...seed().find(x => x.status === st), id: 'i' + Date.now() }; S.items.push(i); }
  S.id = i.id;
};
const member = () => { if (!canEdit()) S.role = 'member'; };
const JUMPS = { // never approves, pays, sends or deletes on the reviewer's behalf
  signin: () => { S.role = 'guest'; S.draft = {}; S.errs = {}; S.screen = 'signin'; },
  home: () => { S.screen = 'home'; },
  empty: () => { S.screen = 'home'; }, // listed() shows none while this jump is current
  new: () => { member(); S.draft = {}; S.errs = {}; S.screen = 'new'; },
  'new-error': () => { member(); S.draft = {}; S.errs = { title: 'Give the item a title.' }; S.screen = 'new'; },
  draft: () => { member(); pick('draft'); S.screen = 'detail'; },
  processing: () => { member(); pick('processing'); S.screen = 'detail'; },
  fail: () => { member(); pick('draft'); S.failNext = true; S.screen = 'detail'; }, // reviewer still presses Submit
  failed: () => { member(); pick('failed'); S.failNext = false; S.screen = 'detail'; },
  done: () => { member(); pick('done'); S.screen = 'detail'; },
  delete: () => { member(); pick('done'); S.screen = 'detail'; S.sheet = 'delete'; },
  offline: () => { member(); S.offline = true; pick('draft'); S.screen = 'detail'; },
  guest: () => { S.role = 'guest'; S.screen = 'home'; },
  viewer: () => { S.role = 'viewer'; pick('done'); S.screen = 'detail'; },
  tablet: () => { S.device = 'tablet'; S.orient = 'landscape'; S.screen = 'home'; },
  bigtext: () => { member(); S.big = true; pick('draft'); S.screen = 'detail'; },
};
function jump(key, push = true) {
  if (!JUMPS[key]) return;
  Object.assign(S, { sheet: null, offline: false, errs: {} }); opener = null; // data and view settings stay
  JUMPS[key](); S.jumped = key;
  if (!canEdit()) S.signedInWithEmail = false;
  if (push && location.hash !== '#' + key) history.pushState(null, '', '#' + key);
  render();
}
function renderRails() {
  $('#flow').innerHTML = `<h2>Flow</h2>` + FLOW.map(([t, items]) => `<h3>${t}</h3>${items.map(([k, l]) => `<button data-jump="${k}" aria-current="${S.jumped === k}">${l}</button>`).join('')}`).join('')
    + `<h3>Simulate</h3>
      <button data-ctl="offline" aria-pressed="${S.offline}">No connection</button>
      <button data-ctl="failNext" aria-pressed="${S.failNext}">Next call fails</button>
      <button class="reset" data-ctl="reset">Reset demo data</button>`;
  const confirmed = REQS.filter(r => !r.status);
  const here = confirmed.filter(r => r.shows?.()), gaps = confirmed.filter(r => !r.go);
  const exercises = confirmed.filter(r => r.exercise && r.go);
  const rest = REQS.filter(r => !here.includes(r) && !gaps.includes(r) && !exercises.includes(r));
  const body = r => `<span class="rq-id">${r.id}</span><span>${esc(r.text)}${r.status ? `<span class="rq-st">${r.status}</span>` : ''}${r.how ? `<span class="rq-how">Try: ${esc(r.how)}</span>` : ''}</span>`;
  const row = (r, on) => r.go ? `<button class="rq ${on ? 'on' : ''}" data-jump="${r.go}">${body(r)}</button>` : `<div class="rq gap">${body(r)}</div>`;
  $('#reqs').innerHTML = `<h2>Requirements<span>${here.length} shown here · ${confirmed.length} confirmed${gaps.length ? ` · ${gaps.length} with no evidence yet` : ''}</span></h2>
    <h3>On this screen</h3>${here.map(r => row(r, true)).join('') || '<p class="muted">None.</p>'}
    ${gaps.length ? `<h3>Coverage gaps</h3>${gaps.map(r => row(r, false)).join('')}` : ''}
    ${exercises.length ? `<h3>Exercises to try</h3>${exercises.map(r => row(r, false)).join('')}` : ''}
    <h3>Elsewhere in the prototype</h3>${rest.map(r => row(r, false)).join('')}`;
}
// Control bar: labelled groups of pressed/unpressed pills. Drop a group when it is out of scope.
function renderCtl() {
  const g = (label, ctl, opts, off = false) => `<div class="ctl-g" role="group" aria-label="${label}"><span class="ctl-l">${label}</span>${opts.map(([v, l]) => `<button data-ctl="${ctl}" data-v="${v}" aria-pressed="${S[ctl] === v}"${off ? ' disabled title="Not available in a browser"' : ''}>${l}</button>`).join('')}</div>`;
  $('#ctl').innerHTML = `<div class="ctl-row">${g('Platform', 'platform', PLATFORMS)}${g('Device', 'device', DEVICES)}${g('Orientation', 'orient', ORIENTS, S.device === 'web')}</div>`
    + `<div class="ctl-row">${g('User', 'role', ROLES)}<div class="ctl-g" role="group" aria-label="Accessibility"><span class="ctl-l">Accessibility</span><button data-ctl="big" aria-pressed="${S.big}">Large text</button></div></div>`;
}

// ------------------------------------------------------------- wiring ---
document.addEventListener('click', e => {
  const t = e.target.closest('[data-jump],[data-ctl],[data-a]'); if (!t) return;
  // Rails and controls are redrawn on every render: put keyboard focus back on the same button.
  const refocus = sel => $(sel)?.focus({ preventScroll: true });
  if (t.dataset.jump) { const k = t.dataset.jump, inRail = !!t.closest('#reqs'); jump(k); return S.sheet || refocus(`${inRail ? '#reqs' : '#flow'} [data-jump="${k}"]`); } // a jump into a dialog keeps focus there
  if (t.dataset.ctl) {
    const c = t.dataset.ctl, sel = `[data-ctl="${c}"]${t.dataset.v ? `[data-v="${t.dataset.v}"]` : ''}`;
    if (c === 'reset') { reset(); history.pushState(null, '', location.pathname + location.search); render(); return refocus(sel); }
    if (t.dataset.v) S[c] = t.dataset.v; else S[c] = !S[c]; // groups set a value, toggles flip
    if (c === 'role') {
      S.signedInWithEmail = false;
      S.sheet = null; opener = null; // a dialog opened under another role closes
      if (!signedIn() && NEEDS_SIGN_IN.includes(S.screen)) S.screen = 'signin'; else if (signedIn() && S.screen === 'signin') S.screen = 'home';
    }
    S.jumped = null; render(false); return refocus(sel);
  }
  if (t.disabled) return;
  if (!S.sheet && t.dataset.a !== 'proto') S.jumped = null; // the reviewer has moved on from the jumped state
  A[t.dataset.a]?.(t, e);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); S.jumped = null; FORMS[f.dataset.form](f);
});
// Keep typed values in state, so a redraw (a preview control, the ticker) never loses them.
document.addEventListener('input', e => {
  const f = e.target.closest('form[data-form]'); if (f && e.target.name) S.draft[e.target.name] = e.target.value;
});
document.addEventListener('keydown', e => {
  if (!S.sheet) return;
  if (e.key === 'Escape') return closeSheet();
  if (e.key === 'Tab') { // keep focus inside the sheet
    const f = [...$('#layer').querySelectorAll('button, [href], input, select, textarea, [tabindex="-1"]')].filter(x => !x.disabled);
    const first = f[0], last = f.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
// Back/Forward: a #key re-applies that jump; an address without one goes to the first screen.
// Neither reseeds data, so Back never loses the reviewer's work (only Reset does).
addEventListener('popstate', () => { const k = location.hash.slice(1); if (JUMPS[k]) jump(k, false); else { S.sheet = null; go(signedIn() ? 'home' : 'signin'); } });

reset();
if (JUMPS[location.hash.slice(1)]) jump(location.hash.slice(1), false); else render();
