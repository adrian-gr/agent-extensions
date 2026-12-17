import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { appendEvents, findingEvent, parseTask } from '../../telemetry/telemetry.mjs';

const cli = fileURLToPath(new URL('../../telemetry/telemetry.mjs', import.meta.url));

const task = `# Sample

Runs:
- implementation · codex gpt-5/medium · completed · job-1
- review · claude unknown/unknown · failed
- implementation · codex gpt-5/high · cancelled · https://example.test/run/3
- implementation · codex gpt-5/high · resumed · job-4

## Packet: sample — Standard
Usage: codex gpt-5/medium × 3 · First pass: verify no, review n/a · Human minutes: not recorded
`;

const common = ['schema_version', 'event_id', 'timestamp', 'event_type', 'project', 'task_id'];
const runKeys = [...common, 'stage', 'vendor', 'model', 'effort', 'outcome', 'evidence_ref', 'usage_source'].sort();
const firstPassKeys = [...common, 'first_pass_verify', 'first_pass_review'].sort();

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'telemetry-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const runs = events => events.filter(event => event.event_type === 'run_recorded');
const lines = file => readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));

test('AC-1: one linked run event per Runs line, outcomes kept apart', () => {
  const { events, warnings } = parseTask(task, 'tasks/sample.md', 'demo');
  assert.deepEqual(warnings, []);
  const recorded = runs(events);
  assert.deepEqual(recorded.map(event => event.outcome), ['completed', 'failed', 'cancelled', 'resumed']);
  assert.ok(recorded.every(event => event.task_id === 'tasks/sample.md' && event.project === 'demo'));
  assert.deepEqual(
    [recorded[0].stage, recorded[0].vendor, recorded[0].model, recorded[0].effort, recorded[0].evidence_ref],
    ['implementation', 'codex', 'gpt-5', 'medium', 'job-1']);
  assert.equal(recorded[2].evidence_ref, 'https://example.test/run/3');
});

test('AC-2: re-import adds nothing; one appended line adds one event', t => {
  const log = join(scratch(t), 'nested', 'events.jsonl');
  assert.equal(appendEvents(log, parseTask(task, 'tasks/sample.md', 'demo').events), 5);
  assert.equal(appendEvents(log, parseTask(task, 'tasks/sample.md', 'demo').events), 0);
  const longer = task.replace('job-4\n', 'job-4\n- review · claude opus/high · completed\n');
  assert.equal(appendEvents(log, parseTask(longer, 'tasks/sample.md', 'demo').events), 1);
  assert.equal(lines(log).length, 6);
});

test('AC-2: identical runs on separate lines stay separate events', () => {
  const twice = 'Runs:\n- review · claude opus/high · failed\n- review · claude opus/high · failed\n';
  const ids = parseTask(twice, 'tasks/t.md', 'demo').events.map(event => event.event_id);
  assert.equal(new Set(ids).size, 2);
});

test('AC-3: unknown or absent values are null, no usage figures', () => {
  const [, failed] = runs(parseTask(task, 'tasks/sample.md', 'demo').events);
  assert.equal(failed.model, null);
  assert.equal(failed.effort, null);
  assert.equal(failed.evidence_ref, null);
  assert.equal(failed.usage_source, 'none');
  const [bare] = runs(parseTask('Runs:\n- review · claude · completed\n', 't.md', 'demo').events);
  assert.deepEqual([bare.vendor, bare.model, bare.effort], ['claude', null, null]);
});

test('AC-4: malformed lines are reported with their line number; others import', () => {
  const text = 'Title\n\nRuns:\n- review · claude opus/high · completed\n- just a note\n- implementation ·  · failed\n';
  const { events, warnings } = parseTask(text, 'tasks/t.md', 'demo');
  assert.equal(runs(events).length, 1);
  assert.deepEqual(warnings.map(warning => warning.line), [5, 6]);
});

test('AC-5: Packet first pass becomes one task-level event; Usage is not imported', () => {
  const firstPass = parseTask(task, 'tasks/sample.md', 'demo').events.filter(event => event.event_type === 'first_pass_recorded');
  assert.equal(firstPass.length, 1);
  assert.deepEqual([firstPass[0].first_pass_verify, firstPass[0].first_pass_review], ['no', 'n/a']);
  assert.equal(parseTask('Runs:\n- review · claude opus/high · completed\n', 't.md', 'demo').events.length, 1);
  const bad = parseTask('## Packet: t — Standard\nUsage: x · First pass: verify maybe, review yes · Human minutes: 3\n', 't.md', 'demo');
  assert.equal(bad.events.length, 0);
  assert.equal(bad.warnings.length, 1);
});

test('AC-8, AC-9: events hold only allow-listed fields with common metadata', () => {
  for (const event of parseTask(task, 'tasks/sample.md', 'demo').events) {
    assert.deepEqual(Object.keys(event).sort(), event.event_type === 'run_recorded' ? runKeys : firstPassKeys);
    assert.equal(event.schema_version, 1);
    assert.match(event.event_id, /^evt-[0-9a-f]{16}$/);
    assert.ok(!Number.isNaN(Date.parse(event.timestamp)));
  }
});

test('CLI import links runs by repository path and reports malformed lines', t => {
  const repo = scratch(t);
  execFileSync('git', ['init', '-q', repo]);
  mkdirSync(join(repo, 'tasks'));
  writeFileSync(join(repo, 'tasks', 'sample.md'), `${task}\nRuns:\n- broken\n`);
  const log = join(repo, 'out', 'events.jsonl');
  const run = () => spawnSync(process.execPath, [cli, 'import', join(repo, 'tasks', 'sample.md'), '--log', log], { encoding: 'utf8' });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stderr, /sample\.md:13:/);
  const events = lines(log);
  assert.equal(events.length, 5);
  assert.ok(events.every(event => event.task_id === 'tasks/sample.md'));
  assert.equal(run().status, 0);
  assert.equal(lines(log).length, 5);
});

test('CLI exits 1 on a missing task file', t => {
  const result = spawnSync(process.execPath, [cli, 'import', join(scratch(t), 'missing.md')], { encoding: 'utf8' });
  assert.equal(result.status, 1);
});

const finding = {
  task: 'tasks/sample.md', lane: 'standard', phase: 'review', category: 'verification',
  severity: 'major', problem: 'A required invalid-input case was not covered.', disposition: 'open',
};
const findingKeys = [...common, 'finding_id', 'lane', 'phase', 'category', 'severity', 'problem', 'disposition'].sort();

test('AC-6: a new finding gets a stable ID and only allow-listed fields', () => {
  const event = findingEvent(finding, [], 'demo');
  assert.equal(event.event_type, 'finding_recorded');
  assert.match(event.finding_id, /^finding-[0-9a-f-]{36}$/);
  assert.deepEqual(Object.keys(event).sort(), findingKeys);
  assert.equal(event.task_id, 'tasks/sample.md');
});

test('AC-6: missing fields, unknown category and long text are rejected', () => {
  const { severity, ...missing } = finding;
  assert.throws(() => findingEvent(missing, [], 'demo'), /--severity/);
  assert.throws(() => findingEvent({ ...finding, category: 'vibes' }, [], 'demo'), /--category/);
  assert.throws(() => findingEvent({ ...finding, problem: 'x'.repeat(201) }, [], 'demo'), /200/);
});

test('AC-7: later events append under the same finding ID and keep history', t => {
  const log = join(scratch(t), 'events.jsonl');
  const created = findingEvent(finding, [], 'demo');
  appendEvents(log, [created]);
  const before = readFileSync(log, 'utf8');
  const update = findingEvent({ id: created.finding_id, 'root-cause': 'Plan skipped the edge case.', 'root-cause-status': 'confirmed', disposition: 'fixed' }, lines(log), 'demo');
  assert.equal(update.event_type, 'finding_updated');
  assert.equal(update.finding_id, created.finding_id);
  assert.equal(update.task_id, created.task_id);
  appendEvents(log, [update]);
  assert.ok(readFileSync(log, 'utf8').startsWith(before));
  assert.equal(lines(log).length, 2);
  const stored = lines(log)[1];
  assert.deepEqual([stored.disposition, stored.root_cause, stored.root_cause_status], ['fixed', 'Plan skipped the edge case.', 'confirmed']);
  const dispositionOnly = findingEvent({ id: created.finding_id, disposition: 'deferred' }, lines(log), 'demo');
  assert.equal(dispositionOnly.disposition, 'deferred');
  assert.ok(!('root_cause' in dispositionOnly));
  const causeOnly = findingEvent({ id: created.finding_id, 'root-cause': 'Hypothesis only.', 'root-cause-status': 'hypothesis' }, lines(log), 'demo');
  assert.deepEqual([causeOnly.root_cause, causeOnly.root_cause_status], ['Hypothesis only.', 'hypothesis']);
  assert.ok(!('disposition' in causeOnly));
  assert.throws(() => findingEvent({ id: 'finding-missing', disposition: 'fixed' }, lines(log), 'demo'), /finding-missing/);
  assert.throws(() => findingEvent({ id: created.finding_id }, lines(log), 'demo'), /--disposition/);
});

test('CLI finding writes one event, and a rejected one writes nothing', t => {
  const log = join(scratch(t), 'events.jsonl');
  const run = options => spawnSync(process.execPath,
    [cli, 'finding', ...Object.entries(options).flatMap(([key, value]) => [`--${key}`, value]), '--log', log], { encoding: 'utf8' });
  const bad = run({ ...finding, category: 'vibes' });
  assert.equal(bad.status, 1);
  assert.throws(() => readFileSync(log));
  const good = run(finding);
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /finding-[0-9a-f-]{36}/);
  assert.equal(lines(log).length, 1);
});

// Regression tests for reviews/telemetry-phase-1-baseline-final.md.

test('F-1: a First pass line outside the Packet is not imported', () => {
  const notes = '## Notes\nExample: Usage: x · First pass: verify yes, review no · Human minutes: 1\n';
  assert.deepEqual(parseTask(notes, 't.md', 'demo'), { events: [], warnings: [] });
  const later = `${task}\n## Notes\nUsage: x · First pass: verify yes, review yes · Human minutes: 1\n`;
  const firstPass = parseTask(later, 't.md', 'demo').events.filter(event => event.event_type === 'first_pass_recorded');
  assert.deepEqual(firstPass.map(event => event.first_pass_verify), ['no']);
});

test('F-2: appending to the first of two Runs blocks adds exactly one event', t => {
  const log = join(scratch(t), 'events.jsonl');
  const two = 'Runs:\n- review · claude opus/high · completed\n\nLater\n\nRuns:\n- implementation · codex gpt-5/medium · failed\n';
  appendEvents(log, parseTask(two, 't.md', 'demo').events);
  const grown = two.replace('completed\n', 'completed\n- recheck · codex gpt-5/high · completed\n');
  assert.equal(appendEvents(log, parseTask(grown, 't.md', 'demo').events), 1);
});

test('F-3: an empty bullet is reported and the block keeps going', () => {
  const text = 'Runs:\n- review · claude opus/high · completed\n-\n- implementation · codex gpt-5/medium · failed\n';
  const { events, warnings } = parseTask(text, 't.md', 'demo');
  assert.equal(runs(events).length, 2);
  assert.deepEqual(warnings.map(warning => warning.line), [3]);
});

test('F-4: credentials in evidence links are not stored', () => {
  const text = 'Runs:\n- review · codex gpt-5/high · completed · https://user:pw@ci.example.test/artifacts/9?X-Amz-Signature=abc&token=s#frag\n';
  const [event] = runs(parseTask(text, 't.md', 'demo').events);
  assert.equal(event.evidence_ref, 'https://ci.example.test/artifacts/9');
});

test('F-5: a whitespace-only finding text is rejected', () => {
  assert.throws(() => findingEvent({ ...finding, problem: '   ' }, [], 'demo'), /--problem/);
});

test('F-6: the default log is per repository and must be git-ignored there', t => {
  const repo = scratch(t);
  execFileSync('git', ['init', '-q', repo]);
  mkdirSync(join(repo, 'tasks'));
  writeFileSync(join(repo, 'tasks', 'sample.md'), task);
  const run = () => spawnSync(process.execPath, [cli, 'import', join(repo, 'tasks', 'sample.md')], { encoding: 'utf8' });
  const refused = run();
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /--log/);
  assert.throws(() => readFileSync(join(repo, 'telemetry', '.local', 'events.jsonl')));
  writeFileSync(join(repo, '.gitignore'), 'telemetry/.local/\n');
  const accepted = run();
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(lines(join(repo, 'telemetry', '.local', 'events.jsonl')).length, 5);
});

// Regression tests for reviews/telemetry-phase-1-baseline-recheck.md.

test('F-9: credentials in Markdown links and autolinks are not stored', () => {
  const text = [
    'Runs:',
    '- review · codex gpt-5/high · completed · [CI artifact](https://ci.example.test/a?token=synthetic-secret)',
    '- review · codex gpt-5/high · failed · <https://u:p@ci.example.test/b#sig=synthetic-secret>',
    '- review · codex gpt-5/high · cancelled · see https://ci.example.test/c?token=synthetic-secret',
  ].join('\n');
  const refs = runs(parseTask(text, 't.md', 'demo').events).map(event => event.evidence_ref);
  assert.deepEqual(refs, ['https://ci.example.test/a', 'https://ci.example.test/b', 'https://ci.example.test/c']);
  assert.ok(!JSON.stringify(parseTask(text, 't.md', 'demo').events).includes('synthetic-secret'));
});

test('F-10: Packet and Runs examples inside code fences are not imported', () => {
  const text = [
    '## Notes', '```markdown', '## Packet: example — Standard',
    'Usage: x · First pass: verify yes, review yes · Human minutes: 1',
    'Runs:', '- review · claude opus/high · completed', '```', '~~~', 'Runs:', '- review · claude opus/high · failed', '~~~',
  ].join('\n');
  assert.deepEqual(parseTask(text, 't.md', 'demo'), { events: [], warnings: [] });
  const after = parseTask(`${text}\n\n${task}`, 't.md', 'demo').events;
  assert.equal(runs(after).length, 4);
  assert.equal(after.filter(event => event.event_type === 'first_pass_recorded').length, 1);
});

test('Phase 2 A-7: import warnings name the line, never its body', t => {
  const repo = scratch(t);
  execFileSync('git', ['init', '-q', repo]);
  writeFileSync(join(repo, 'secret.md'), 'Runs:\n- broken sk-ant-synthetic-never-a-token\n'
    + '## Packet: p\nUsage: x · First pass: verify ghp_synthetic, review n/a\n');
  const result = spawnSync(process.execPath, [cli, 'import', join(repo, 'secret.md'), '--log', join(repo, 'out', 'e.jsonl')], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /secret\.md:2: /);
  assert.match(result.stderr, /secret\.md:4: /);
  assert.doesNotMatch(result.stderr, /sk-ant|ghp_|broken/);
});

test('Phase 2 A-11: usage after import leaves import output alone and links each legacy run once', t => {
  const repo = scratch(t);
  execFileSync('git', ['init', '-q', repo]);
  const file = join(repo, 'sample.md');
  writeFileSync(file, task);
  const log = join(repo, 'out', 'events.jsonl');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--log', log], { encoding: 'utf8' });
  const imported = run('import', file);
  assert.equal(imported.stdout.trim(), `Imported 5 new events from 1 task file(s) into ${log} (0 warning(s)).`);
  const used = run('usage', file, '--sidecars', join(repo, 'none'), '--codex-sessions', join(repo, 'none'));
  assert.equal(used.status, 0, used.stderr);
  assert.match(used.stdout, /^Imported 0 new events from 1 task file\(s\)/);
  const events = lines(log);
  const links = events.filter(event => event.type === 'usage_link');
  assert.deepEqual(links.map(link => link.reason), Array(4).fill('no_identifier'));
  assert.deepEqual(links.map(link => link.run_event_id), runs(events).map(event => event.event_id));
  assert.equal(events.filter(event => event.type === 'usage_recorded').length, 0);
  assert.equal(run('import', file).stdout.trim(), `Imported 0 new events from 1 task file(s) into ${log} (0 warning(s)).`);
});

test('Phase 2 A-20: the README states that the latest snapshot per key wins and superseded ones are excluded', () => {
  const readme = readFileSync(new URL('../../telemetry/README.md', import.meta.url), 'utf8');
  assert.match(readme, /latest snapshot per key wins/i);
  assert.match(readme, /superseded snapshots[^.]*excluded from totals/i);
});
