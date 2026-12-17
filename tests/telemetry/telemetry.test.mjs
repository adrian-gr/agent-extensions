import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { appendEvents, parseTask } from '../../telemetry/telemetry.mjs';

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
  const bad = parseTask('Usage: x · First pass: verify maybe, review yes · Human minutes: 3\n', 't.md', 'demo');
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
