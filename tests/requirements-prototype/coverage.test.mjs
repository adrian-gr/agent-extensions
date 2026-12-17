import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createContext, runInContext } from 'node:vm';

const source = readFileSync(new URL(
  '../../plugins/requirements-prototype/skills/requirements-prototype/assets/starter/app.js',
  import.meta.url,
), 'utf8');

function starter() {
  const elements = new Map();
  const location = new URL('http://localhost/');
  const select = selector => {
    if (!elements.has(selector)) {
      elements.set(selector, {
        dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
        focus() {}, clientWidth: 1200, clientHeight: 900,
      });
    }
    return elements.get(selector);
  };
  let tick;
  const context = createContext({
    URLSearchParams, location,
    history: {
      pushState: (_, __, url) => { location.href = new URL(url, location); },
      replaceState: (_, __, url) => { location.href = new URL(url, location); },
    },
    document: { querySelector: select, addEventListener() {} },
    addEventListener() {},
    matchMedia: () => ({ matches: true }),
    ResizeObserver: class { observe() {} },
    setInterval(callback) { tick = callback; },
    setTimeout() {},
    clearTimeout() {},
  });
  const run = script => runInContext(script, context);
  run(source);
  return {
    run,
    tick: () => { for (let i = 0; i < 12; i++) tick(); },
    shown: id => select('#reqs').innerHTML
      .split('<h3>On this screen</h3>')[1].split('<h3>')[0]
      .includes(`class="rq-id">${id}</span>`),
  };
}

for (const [id, destination] of [
  ['R1', 'signin'], ['R4', 'new'], ['R6', 'failed'], ['R9', 'tablet'],
]) {
  test(`${id} is not demonstrated by the ${destination} setup`, () => {
    const app = starter();
    app.run(`jump('${destination}')`);
    assert.equal(app.shown(id), false);
  });
}

test('invalid email shows an error and successful sign-in proves R1 on Account', () => {
  const app = starter();
  app.run("jump('signin'); FORMS.signin({ email: { value: 'invalid' } })");
  assert.ok(app.run('S.errs.email'));
  assert.equal(app.shown('R1'), false);
  app.run("FORMS.signin({ email: { value: 'reviewer@example.test' } }); go('account')");
  assert.equal(app.run('S.email'), 'reviewer@example.test');
  assert.equal(app.shown('R1'), true);
  app.run("A.signOut(); jump('new'); go('account')");
  assert.equal(app.shown('R1'), false);
});

test('validation and a saved draft supply distinct evidence', () => {
  const app = starter();
  app.run("jump('new'); FORMS.new({ title: { value: ' ' }, note: { value: 'Note' } })");
  assert.equal(app.shown('R4'), false);
  assert.equal(app.shown('R4a'), true);
  app.run("FORMS.new({ title: { value: 'New draft' }, note: { value: 'Note' } })");
  assert.equal(app.run('item().title'), 'New draft');
  assert.equal(app.shown('R4'), true);
  assert.equal(app.shown('R4a'), false);
  app.run("reset(); jump('draft')");
  assert.equal(app.shown('R4'), false);
});

test('only a completed retry with retained fields proves R6', () => {
  const app = starter();
  app.run("jump('fail'); A.submit()");
  app.tick();
  assert.equal(app.run('item().status'), 'failed');
  assert.equal(app.shown('R6'), false);
  const original = app.run('JSON.stringify([item().id, item().title, item().note])');
  app.run('A.submit()');
  assert.equal(app.shown('R6'), false);
  app.tick();
  assert.equal(app.run('item().status'), 'done');
  assert.equal(app.run('JSON.stringify([item().id, item().title, item().note])'), original);
  assert.equal(app.shown('R6'), true);
  app.run("item().note = 'Lost original note'; render()");
  assert.equal(app.shown('R6'), false);
});

test('seeded views still show visible proof without credit for actions', () => {
  const app = starter();
  app.run("jump('processing')");
  assert.equal(app.shown('R5'), true);
  assert.equal(app.shown('R6'), false);
  app.run("jump('delete')");
  assert.equal(app.shown('R7'), true);
  app.run('A.closeSheet()');
  assert.equal(app.shown('R7'), false);
  assert.equal(app.run('S.items.length'), 4);
});
