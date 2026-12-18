import assert from 'node:assert/strict';
import test from 'node:test';
import { chains, kind, outputSplit, subject, waste } from '../../telemetry/workflow-baseline.mjs';

test('outputSplit gives redacted thinking what visible blocks cannot explain', () => {
  const b = (kind, chars, tool) => ({ kind, chars, tool });
  assert.deepEqual(outputSplit([
    { output: 100, blocks: [b('thinking', 0), b('text', 40), b('tool', 80, 'Bash')] }, // 30 visible, 70 thinking
    { output: 20, blocks: [b('text', 40)] }, // no thinking: visible scaled up to fill the output
    { output: 5, blocks: [b('thinking', 0)] }, // thinking only
    { output: 3, blocks: [] }, // nothing to attribute
    { output: 10, blocks: [b('thinking', 0), b('tool', 80, 'Write')] }, // visible over-estimated: scaled down
  ]), { thinking: 75, text: 30, tool: 30, other: 3, byTool: { Bash: 20, Write: 10 } });
});

const m = n => n * 60_000;

test('kind reads the prompt opening', () => {
  assert.equal(kind('Read-only: do not modify any files. Recheck the corrections'), 'recheck');
  assert.equal(kind('Read-only: Audit the plan in tasks/x.md'), 'audit');
  assert.equal(kind('Use /ponytail. Implement step 2 of tasks/x.md'), 'implement');
  assert.equal(kind('Reply OK.'), 'other');
});

test('subject prefers the task or plan file', () => {
  assert.equal(subject('Review tasks/141d-auth.md step 2', 'c:/repo'), '141d-auth.md');
  assert.equal(subject('Audit workflow-improvements/x7-plan.md', 'c:/repo'), 'x7-plan.md');
  assert.equal(subject('Review the diff', 'c:/repo'), 'c:/repo');
});

test('chains split by subject and gap, and count jobs past the cap', () => {
  const j = (t, k, s = 'a.md', readOnly = true) => ({ t: m(t), cwd: 'c:/r', kind: k, subject: s, readOnly });
  const out = chains([j(0, 'review'), j(5, 'recheck'), j(10, 'recheck'), j(12, 'implement'), j(13, 'review', 'a.md', false), j(15, 'recheck'),
    j(16, 'review', 'b.md'), j(100, 'review')]);
  assert.deepEqual(out.map(c => [c.jobs, c.overCap]), [[4, 2], [1, 0], [1, 0]]);
});

test('waste counts blocked relaunches and repeated prompts in the same checkout', () => {
  const j = (t, hash, blocked = false, cwd = 'c:/r') => ({ t: m(t), cwd, hash, blocked });
  assert.deepEqual(waste([j(0, 'x', true), j(2, 'y'), j(3, 'y'), j(4, 'y', false, 'c:/other'), j(30, 'z', true)]),
    { blocked: 1, duplicates: 1 });
});
