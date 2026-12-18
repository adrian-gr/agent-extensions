import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync,
  rmSync, statSync, symlinkSync, utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import * as telemetry from '../../telemetry/telemetry.mjs';

const cli = fileURLToPath(new URL('../../telemetry/telemetry.mjs', import.meta.url));
const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], {
  cwd: dirname(cli), encoding: 'utf8',
}).trim();
const windows = process.platform === 'win32';
const thread = '11111111-1111-4111-8111-111111111111';
const session = '22222222-2222-4222-8222-222222222222';
const other = '33333333-3333-4333-8333-333333333333';
const codexKey = `codex:${thread}`;
const claudeKey = `claude:${session}`;
const at = '2026-01-02T03:04:05.000Z';
const tokenFields = ['input_tokens', 'output_tokens', 'cache_read_input_tokens',
  'cache_creation_input_tokens', 'ephemeral_5m_input_tokens', 'ephemeral_1h_input_tokens'];
const codexTotals = { input_tokens: 70, cached_input_tokens: 20, cache_write_input_tokens: 5,
  output_tokens: 23, reasoning_output_tokens: 9, total_tokens: 93 };
const fixture = name => readFileSync(new URL(`./fixtures/phase2/${name}`, import.meta.url), 'utf8');
const requests = JSON.parse(fixture('claude-requests.json'));
const jsonLines = text => text.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
const rollout = jsonLines(fixture('rollout.jsonl'));
const hash = text => createHash('sha256').update(text).digest('hex');
const claudeCounters = (...values) => Object.fromEntries(tokenFields.map((field, i) => [field, values[i] ?? null]));
const nullReasons = counters => Object.fromEntries(Object.keys(counters).map(field => [field, 'not_reported']));
const ofType = (events, type) => events.filter(event =>
  (type.startsWith('usage_') ? event.type : event.event_type) === type);
const stored = (s, key) => ofType(s.events(), 'usage_recorded').filter(event => event.key === key);
const latest = (s, key) => {
  const event = stored(s, key).at(-1);
  assert.ok(event, `missing usage_recorded for ${key}`);
  return event;
};
const runLine = (evidence, stage = 'review') =>
  `- ${stage} · claude claude-opus-4-5/high · completed${evidence ? ` · ${evidence}` : ''}`;
const runs = (...lines) => `Runs:\n${lines.join('\n')}\n`;
const codexId = id => `codex thread ${id}`;
const claudeId = id => `claude session ${id}`;

const windowsExe = name => join(process.env.SystemRoot, 'System32', name);
const icacls = (...args) => execFileSync(windowsExe('icacls.exe'), args, { encoding: 'utf8' });
function currentSid() {
  const account = execFileSync(windowsExe('whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' });
  const sid = account.match(/S-1-[\d-]+/)?.[0];
  assert.ok(sid, 'whoami did not return a user SID');
  return sid;
}

function aclCommand(path, script, env = {}) {
  return execFileSync(windowsExe('WindowsPowerShell\\v1.0\\powershell.exe'), ['-NoProfile', '-NonInteractive',
    '-Command', `$ErrorActionPreference = 'Stop'; ${script}`,
  ], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, ...env, TELEMETRY_TEST_ACL_PATH: path } });
}

function aclRules(path) {
  // Resolve SIDs rather than matching localized account names in icacls output.
  return JSON.parse(aclCommand(path,
    'ConvertTo-Json -Compress -InputObject @((Get-Acl -LiteralPath $env:TELEMETRY_TEST_ACL_PATH).GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier]) | ForEach-Object { @{ sid=$_.IdentityReference.Value; inherited=$_.IsInherited; flags=[int]$_.InheritanceFlags; propagation=[int]$_.PropagationFlags; allow=[int]$_.AccessControlType; rights=[int]$_.FileSystemRights } })'));
}

function scratch(t, project = 'phase2-fixture') {
  const root = mkdtempSync(join(tmpdir(), 'telemetry-phase2-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  if (windows) {
    icacls(root, '/inheritance:r', '/grant:r', `*${currentSid()}:(OI)(CI)F`,
      '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F');
  }
  const repo = join(root, project);
  const log = join(root, 'events.jsonl');
  const sidecars = join(root, 'sidecars');
  const codexSessions = join(root, 'codex-sessions');
  const codexHome = join(root, 'codex-home');
  for (const dir of [repo, sidecars, codexSessions, codexHome]) mkdirSync(dir, { mode: 0o700 });
  writeFileSync(join(codexHome, 'models_cache.json'), fixture('models_cache.json'));
  const home = join(root, 'home');
  mkdirSync(home, { mode: 0o700 });
  const env = { ...process.env, HOME: home, USERPROFILE: home, GIT_DIR: gitDir, GIT_WORK_TREE: repo };
  delete env.CODEX_HOME;
  const command = (...args) => {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: repo, env, encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    return result;
  };
  return {
    root, log, home, sidecars, codexSessions, command,
    task(name, body) {
      const path = join(repo, name);
      writeFileSync(path, body);
      return path;
    },
    usage: (...files) => command('usage', ...files, '--log', log, '--sidecars', sidecars,
      '--codex-sessions', codexSessions, '--codex-home', codexHome),
    events: () => jsonLines(readFileSync(log, 'utf8')),
  };
}

function ok(result) {
  assert.equal(result.status, 0, result.stderr);
  return result;
}

function writeRollout(s, id = thread, records = rollout, day = '02') {
  const dir = join(s.codexSessions, '2026', '01', day);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `rollout-2026-01-${day}T03-04-05-${id}.jsonl`);
  writeFileSync(file, records.map(record => JSON.stringify(record)).join('\n') + '\n');
  return file;
}

function sidecar(s, request, sid = session, name) {
  const dir = join(s.sidecars, sid);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const { agent, turnId, index } = request;
  const file = join(dir, name ?? `${hash(`${agent}\n${turnId}\n${index}`)}.json`);
  writeFileSync(file, JSON.stringify({ v: 1, session: sid, ...request, at }));
  return file;
}

function assertLinks(s, expected) {
  const events = s.events();
  const links = ofType(events, 'usage_link');
  const runEvents = ofType(events, 'run_recorded');
  const sorted = rows => rows.map(row => JSON.stringify(row)).sort();
  assert.deepEqual(sorted(links.map(({ task_id, key, agent, reason }) => [task_id, key, agent, reason])),
    sorted(expected));
  assert.equal(new Set(links.map(link => link.event_id)).size, links.length);
  for (const link of links) {
    assert.ok(link.event_id);
    assert.equal(Object.hasOwn(link, 'shared'), false);
    assert.equal(runEvents.find(run => run.event_id === link.run_event_id)?.task_id, link.task_id);
  }
  return links;
}

test('FS-2: three cumulative Codex snapshots contribute only the last total', t => {
  const s = scratch(t);
  writeRollout(s);
  const task = s.task('codex.md', runs(runLine(codexId(thread))));
  ok(s.usage(task));
  assertLinks(s, [['codex.md', codexKey, null, null]]);
  assert.equal(stored(s, codexKey).length, 1);
  const event = latest(s, codexKey);
  assert.equal(event.previous_event_id, null);
  assert.equal(event.provider, 'codex');
  assert.equal(event.reason, null);
  assert.equal(event.coverage, 'unknown');
  assert.deepEqual(event.totals, codexTotals);
  assert.deepEqual(event.models, [{ model: 'gpt-fixture-5', effort: 'high' }]);
  assert.deepEqual(event.missing, {});
});

test('F-8: an unknown Codex rollout type is counted without storing its payload', t => {
  const s = scratch(t);
  const marker = 'synthetic-unknown-record-payload';
  writeRollout(s, thread, [...rollout,
    { type: 'response_item', payload: { type: 'message' } },
    { type: 'compacted', payload: {} },
    { type: 'future_record', payload: { ...rollout.at(-1).payload, marker,
      info: { total_token_usage: { input_tokens: 999 } } } },
  ]);
  const task = s.task('unknown-type.md', runs(runLine(codexId(thread))));
  const { stdout, stderr } = ok(s.usage(task));
  assert.deepEqual(latest(s, codexKey).totals, codexTotals);
  for (const output of [stdout, stderr, readFileSync(s.log, 'utf8')]) assert.ok(!output.includes(marker));
  assert.equal(stdout.trimEnd().split(/\r?\n/).at(-1),
    'Usage: 1 new link(s), 1 new snapshot(s); 0 duplicate request record(s), '
    + '0 orphaned .tmp file(s), 0 invalid request record(s), 1 unknown record type(s) skipped.');
});

test('F-5: constructor and __proto__ have distinct agent rows and contribute to totals', t => {
  const s = scratch(t);
  sidecar(s, { ...requests[0], agent: 'constructor' });
  sidecar(s, { ...requests[1], agent: '__proto__' });
  ok(s.usage(s.task('agent-rows.md', runs(runLine(claudeId(session))))));
  const event = latest(s, claudeKey);
  const row = counters => ({ ...counters, requests: 1, requests_without_usage: 0 });
  assert.deepEqual(event.rows, {
    constructor: row(claudeCounters(4, 8, 20, 6, 2, 4)),
    ['__proto__']: row(claudeCounters(7, 3, 5, 4, 4, 0)),
  });
  assert.deepEqual(event.totals, claudeCounters(11, 11, 25, 10, 6, 4));
});

for (const [field, value] of [['agent', ['main']], ['turnId', ['turn_fixture']]]) {
  test(`F-5: a non-string ${field} is counted as invalid and contributes no usage`, t => {
    const s = scratch(t);
    sidecar(s, requests[1]);
    sidecar(s, { ...requests[0], [field]: value });
    const task = s.task('invalid-identity.md', runs(runLine(claudeId(session))));
    const { stdout } = ok(s.usage(task));
    const event = latest(s, claudeKey);
    assert.deepEqual(Object.keys(event.rows), ['agent_fixture']);
    assert.deepEqual(event.totals, claudeCounters(7, 3, 5, 4, 4, 0));
    assert.match(stdout, /\b1 invalid request record\(s\)/);
  });
}

test('F-6: sharing requires distinct runs even when a run links multiple agents', t => {
  const s = scratch(t);
  sidecar(s, requests[0]);
  const first = s.task('first.md', runs(runLine(`${claudeId(session)} agent a; ${claudeId(session)} agent b`)));
  ok(s.usage(first));
  const links = assertLinks(s, [['first.md', claudeKey, 'a', null], ['first.md', claudeKey, 'b', null]]);
  assert.equal(links[0].run_event_id, links[1].run_event_id);
  const single = telemetry.summarize(s.events());
  const second = s.task('second.md', runs(runLine(claudeId(session))));
  ok(s.usage(second));
  const shared = telemetry.summarize(s.events());
  assert.equal(single.keys[claudeKey].shared, false);
  assert.equal(shared.keys[claudeKey].shared, true);
  assert.deepEqual(shared.total, single.total);
});

test('FS-3: rows partition requests and shared keys count once across separate imports', t => {
  const s = scratch(t);
  for (const request of requests) sidecar(s, request);
  sidecar(s, requests[0], session, `${'a'.repeat(64)}.json`);
  sidecar(s, requests[0], session, `${'b'.repeat(64)}.json.fixture.tmp`);
  sidecar(s, requests[2], other);
  writeRollout(s);
  const first = s.task('first.md', runs(runLine(
    `${claudeId(session)}; ${codexId(thread)}; https://user:pass@ci.example.test/result?token=synthetic`)));
  const result = ok(s.usage(first));
  assert.equal(result.stdout.trimEnd().split(/\r?\n/).at(-1),
    'Usage: 2 new link(s), 2 new snapshot(s); 1 duplicate request record(s), '
    + '1 orphaned .tmp file(s), 0 invalid request record(s), 0 unknown record type(s) skipped.');
  const before = readFileSync(s.log, 'utf8');
  assert.equal(telemetry.summarize(s.events()).keys[claudeKey].shared, false);
  assert.equal(ofType(s.events(), 'run_recorded')[0].evidence_ref, 'https://ci.example.test/result');
  ok(s.usage(first));
  assert.equal(readFileSync(s.log, 'utf8'), before);
  const second = s.task('second.md', runs(runLine(`${claudeId(session)} agent agent_fixture`),
    runLine(claudeId(session), 'recheck'), runLine(claudeId(other), 'all null')));
  ok(s.usage(second));
  const links = assertLinks(s, [
    ['first.md', claudeKey, null, null], ['first.md', codexKey, null, null],
    ['second.md', claudeKey, 'agent_fixture', null], ['second.md', claudeKey, null, null],
    ['second.md', `claude:${other}`, null, null],
  ]);
  const mainLink = links.find(link => link.key === claudeKey && link.task_id === 'first.md');
  const agentLink = links.find(link => link.agent === 'agent_fixture');
  assert.notEqual(mainLink.run_event_id, agentLink.run_event_id);
  assert.equal(stored(s, claudeKey).length, 1);
  const event = latest(s, claudeKey);
  assert.equal(event.provider, 'claude');
  assert.equal(event.coverage, 'unverified');
  assert.equal(event.reason, null);
  assert.ok(event.models.some(({ model, effort }) => model === 'claude-haiku-4-5' && effort === 3));
  assert.ok(event.models.some(({ model, effort }) => model === 'claude-opus-4-5' && effort === 'high'));
  assert.deepEqual(Object.keys(event.rows).sort(), ['agent_empty', 'agent_fixture', 'main']);
  const row = (agent, counters, count, withoutUsage) => {
    const actual = event.rows[agent];
    assert.deepEqual(Object.fromEntries(tokenFields.map(field => [field, actual[field]])), counters);
    assert.equal(actual.requests, count);
    assert.equal(actual.requests_without_usage, withoutUsage);
  };
  row('main', claudeCounters(4, 8, 20, 6, 2, 4), 2, 1);
  row('agent_fixture', claudeCounters(7, 3, 5, 4, 4, 0), 1, 0);
  row('agent_empty', claudeCounters(), 1, 1);
  const totals = claudeCounters(11, 11, 25, 10, 6, 4);
  assert.deepEqual(event.totals, totals);
  for (const field of tokenFields) {
    assert.equal(event.totals[field], Object.values(event.rows)
      .reduce((sum, item) => sum + (item[field] ?? 0), 0));
  }
  const empty = latest(s, `claude:${other}`);
  assert.equal(empty.reason, null);
  assert.deepEqual(empty.totals, claudeCounters());
  assert.deepEqual(empty.missing, nullReasons(claudeCounters()));
  assert.equal(empty.rows.main.requests, 1);
  assert.equal(empty.rows.main.requests_without_usage, 1);
  for (const field of tokenFields) assert.equal(empty.rows.main[field], null);
  const summary = telemetry.summarize(s.events());
  assert.deepEqual(summary.keys[claudeKey], {
    provider: 'claude', shared: true, totals, rows: event.rows, models: event.models,
    coverage: 'unverified', missing: event.missing, reason: null,
  });
  assert.equal(summary.keys[codexKey].shared, false);
  assert.deepEqual(summary.total, { ...codexTotals, ...totals, input_tokens: 81, output_tokens: 34 });
  assert.match(ok(s.command('import', first, second, '--log', s.log)).stdout, /^Imported 0 new events\b/);
});

test('FS-3: a grown session appends one snapshot and supersedes its earlier counters', t => {
  const s = scratch(t);
  sidecar(s, requests[0]);
  const task = s.task('growth.md', runs(runLine(claudeId(session))));
  ok(s.usage(task));
  const before = latest(s, claudeKey);
  sidecar(s, { ...requests[0], index: 1 });
  ok(s.usage(task));
  const after = latest(s, claudeKey);
  assert.equal(stored(s, claudeKey).length, 2);
  assert.notEqual(after.event_id, before.event_id);
  assert.equal(after.previous_event_id, before.event_id);
  assert.deepEqual(after.totals, claudeCounters(8, 16, 40, 12, 4, 8));
  assert.equal(telemetry.summarize(s.events()).total.input_tokens, 8);
});

test('FS-3: coverage alone supersedes the previous snapshot', t => {
  const s = scratch(t);
  writeRollout(s);
  const task = s.task('coverage.md', runs(runLine(codexId(thread))));
  ok(s.usage(task));
  const initial = latest(s, codexKey);
  // Current adapters emit fixed coverage labels. Seed previous derived state to isolate the comparison.
  const seed = { ...initial, coverage: 'unverified', event_id: 'evt-0000000000000001' };
  writeFileSync(s.log, s.events().map(event =>
    JSON.stringify(event.event_id === initial.event_id ? seed : event)).join('\n') + '\n');
  ok(s.usage(task));
  const snapshots = stored(s, codexKey);
  assert.equal(snapshots.length, 2);
  const after = snapshots[1];
  assert.equal(after.previous_event_id, seed.event_id);
  assert.notEqual(after.event_id, initial.event_id);
  const { event_id, previous_event_id, timestamp, ...content } = after;
  const { event_id: oldId, previous_event_id: oldPrevious, timestamp: oldTimestamp, ...oldContent } = seed;
  assert.deepEqual(content, { ...oldContent, coverage: 'unknown' });
});

for (const reason of ['id_mismatch', 'ambiguous', 'not_found']) {
  test(`FS-4: Codex ${reason} keeps the requested key empty`, t => {
    const s = scratch(t);
    writeRollout(s);
    if (reason === 'id_mismatch') writeRollout(s, other);
    if (reason === 'ambiguous') {
      const candidates = structuredClone(rollout);
      candidates[0].payload.id = other;
      writeRollout(s, other, candidates);
      writeRollout(s, other, candidates, '03');
    }
    // Missing source, with no expiry evidence: retention remains unknown.
    const task = s.task('lookup.md', runs(runLine(codexId(other)), runLine(codexId(thread), 'control')));
    ok(s.usage(task));
    const key = `codex:${other}`;
    assertLinks(s, [['lookup.md', key, null, null], ['lookup.md', codexKey, null, null]]);
    assert.equal(latest(s, key).reason, reason);
    assert.deepEqual(latest(s, key).totals, Object.fromEntries(Object.keys(codexTotals).map(field => [field, null])));
    assert.deepEqual(latest(s, codexKey).totals, codexTotals);
  });
}

test('FS-4: Windows unreadable rollout leaves its linked counters null', t => {
  if (!windows) return t.skip('Windows ACL fault injection only');
  const s = scratch(t);
  const path = writeRollout(s);
  const sid = `*${currentSid()}`;
  icacls(path, '/deny', `${sid}:(RD)`);
  try {
    assert.throws(() => readFileSync(path, 'utf8'), error => ['EACCES', 'EPERM'].includes(error.code));
    const task = s.task('unreadable.md', runs(runLine(codexId(thread))));
    ok(s.usage(task));
    assertLinks(s, [['unreadable.md', codexKey, null, null]]);
    const event = latest(s, codexKey);
    assert.equal(event.reason, 'unreadable');
    assert.deepEqual(event.totals, Object.fromEntries(Object.keys(codexTotals).map(field => [field, null])));
  } finally {
    icacls(path, '/remove:d', sid);
  }
});

for (const mixed of [false, true]) {
  test(`F-7: an unreadable Claude request makes the session unreadable ${mixed ? 'with a readable peer' : 'by itself'}`, t => {
    if (!windows && process.getuid() === 0) return t.skip('root can read files with mode 000');
    const s = scratch(t);
    const path = sidecar(s, requests[0], session, `${'b'.repeat(64)}.json`);
    if (mixed) sidecar(s, requests[1], session, `${'a'.repeat(64)}.json`);
    const sid = windows ? `*${currentSid()}` : null;
    const mode = statSync(path).mode & 0o777;
    try {
      if (windows) icacls(path, '/deny', `${sid}:(R)`);
      else chmodSync(path, 0);
      assert.ok(readdirSync(dirname(path)).includes(basename(path)));
      assert.throws(() => readFileSync(path, 'utf8'), { code: /^(EACCES|EPERM)$/ });
      ok(s.usage(s.task('unreadable-request.md', runs(runLine(claudeId(session))))));
      const event = latest(s, claudeKey);
      assert.equal(event.reason, 'unreadable');
      assert.deepEqual(event.totals, claudeCounters());
    } finally {
      if (windows) icacls(path, '/remove:d', sid);
      else chmodSync(path, mode);
    }
  });
}

test('F-7: readable malformed JSON is counted as invalid and other requests still count', t => {
  const s = scratch(t);
  sidecar(s, requests[0]);
  const malformed = sidecar(s, requests[1]);
  writeFileSync(malformed, '{');
  const task = s.task('malformed-request.md', runs(runLine(claudeId(session))));
  const { stdout } = ok(s.usage(task));
  const event = latest(s, claudeKey);
  assert.equal(event.reason, null);
  assert.deepEqual(event.totals, claudeCounters(4, 8, 20, 6, 2, 4));
  assert.match(stdout, /\b1 invalid request record\(s\)/);
});

const evidenceUrl = 'https://user:pass@ci.example.test/job?token=synthetic#fragment';
const evidenceRef = 'https://ci.example.test/job';
for (const [name, evidence, key, reason, ref] of [
  ['a valid identifier after a URL is ignored', `${evidenceUrl}; ${codexId(thread)}`, null, 'no_identifier', evidenceRef],
  ['a malformed identifier after a URL is ignored', `${claudeId(session)}; ${evidenceUrl}; codex thread invalid`, claudeKey, null, evidenceRef],
  ['a malformed leading identifier invalidates the field', `${claudeId(session)}; codex thread invalid; ${evidenceUrl}`, null, 'invalid_identifier', null],
  ['a semicolon without a space does not separate identifiers', `${claudeId(session)};${codexId(thread)}`, null, 'invalid_identifier', null],
]) {
  test(`F-9: ${name}`, t => {
    const s = scratch(t);
    const task = s.task('identifier-prefix.md', runs(runLine(evidence)));
    ok(s.usage(task));
    assertLinks(s, [['identifier-prefix.md', key, null, reason]]);
    assert.equal(ofType(s.events(), 'run_recorded')[0].evidence_ref, ref);
  });
}

test('FS-4: absent identifiers and any invalid identifier yield unkeyed links', t => {
  const s = scratch(t);
  writeRollout(s);
  const task = s.task('missing-ids.md', runs(runLine('old-job'), runLine(
    `${codexId(thread)}; ${claudeId(session)} agent bad/agent; https://ci.example.test/job`),
  runLine(codexId(thread.toUpperCase().replace(/^1/, 'A'))), runLine()));
  writeFileSync(s.log, '', { mode: 0o600 });
  ok(s.command('import', task, '--log', s.log));
  ok(s.usage(task));
  const links = assertLinks(s, [
    ['missing-ids.md', null, null, 'no_identifier'],
    ['missing-ids.md', null, null, 'invalid_identifier'],
    ['missing-ids.md', null, null, 'invalid_identifier'],
    ['missing-ids.md', null, null, 'no_identifier'],
  ]);
  assert.equal(ofType(s.events(), 'usage_recorded').length, 0);
  const imported = ofType(s.events(), 'run_recorded');
  assert.equal(imported.length, 4);
  assert.deepEqual(imported.map(run => links.find(link => link.run_event_id === run.event_id)?.reason),
    ['no_identifier', 'invalid_identifier', 'invalid_identifier', 'no_identifier']);
  assert.equal(imported[1].evidence_ref, null);
});

test('FS-4: available, not_found, available restores usage with a new chained ID', t => {
  const s = scratch(t);
  const file = sidecar(s, requests[0]);
  const task = s.task('restore.md', runs(runLine(claudeId(session))));
  ok(s.usage(task));
  const available = latest(s, claudeKey);
  const hidden = join(s.root, 'temporarily-unavailable.json');
  renameSync(file, hidden);
  ok(s.usage(task));
  const missing = latest(s, claudeKey);
  assert.equal(missing.reason, 'not_found');
  assert.deepEqual(missing.totals, claudeCounters());
  assert.equal(missing.previous_event_id, available.event_id);
  renameSync(hidden, file);
  ok(s.usage(task));
  const restored = latest(s, claudeKey);
  assert.equal(stored(s, claudeKey).length, 3);
  assert.equal(restored.reason, null);
  assert.deepEqual(restored.totals, available.totals);
  assert.equal(restored.previous_event_id, missing.event_id);
  assert.equal(new Set([available.event_id, missing.event_id, restored.event_id]).size, 3);
  assert.equal(telemetry.summarize(s.events()).total.input_tokens, 4);
});

test('FS-4: unrecognized models and invalid effort leave the linked counters intact', t => {
  const s = scratch(t);
  const records = structuredClone(rollout);
  records[1].payload.model = 'gpt-unlisted-fixture';
  records[1].payload.effort = 'max';
  delete records.at(-1).payload.info.total_token_usage.cache_write_input_tokens;
  writeRollout(s, thread, records);
  sidecar(s, { ...requests[0], model: 'claude-alias', effort: -1,
    usage: { ...requests[0].usage, model: 'claude-alias' } });
  const task = s.task('settings.md', runs(runLine(`${codexId(thread)}; ${claudeId(session)}`)));
  ok(s.usage(task));
  assertLinks(s, [['settings.md', codexKey, null, null], ['settings.md', claudeKey, null, null]]);
  for (const [key, totals] of [
    [codexKey, { ...codexTotals, cache_write_input_tokens: null }],
    [claudeKey, claudeCounters(4, 8, 20, 6, 2, 4)],
  ]) {
    const event = latest(s, key);
    assert.equal(event.reason, null);
    assert.deepEqual(event.totals, totals);
    assert.deepEqual(event.models, [{ model: null, effort: null }]);
    assert.equal(event.missing.model, 'unrecognized_value');
    assert.equal(event.missing.effort, 'invalid_value');
  }
  assert.equal(latest(s, codexKey).missing.cache_write_input_tokens, 'not_reported');
});

test('FS-4: omitted source flags resolve under the synthetic home', t => {
  const s = scratch(t);
  const sidecars = join(s.home, '.claude', 'telemetry', 'sessions');
  const codexHome = join(s.home, '.codex');
  const codexSessions = join(codexHome, 'sessions');
  for (const dir of [sidecars, codexSessions]) mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeFileSync(join(codexHome, 'models_cache.json'), fixture('models_cache.json'));
  sidecar({ sidecars }, requests[0]);
  writeRollout({ codexSessions });
  const task = s.task('defaults.md', runs(runLine(`${claudeId(session)}; ${codexId(thread)}`)));
  ok(s.command('usage', task, '--log', s.log));
  assert.deepEqual(latest(s, claudeKey).totals, claudeCounters(4, 8, 20, 6, 2, 4));
  assert.deepEqual(latest(s, codexKey).models, [{ model: 'gpt-fixture-5', effort: 'high' }]);
  assert.deepEqual(latest(s, codexKey).totals, codexTotals);
});

test('FS-5: importer projects safe fields and reports malformed Runs without their bodies', t => {
  const s = scratch(t);
  const secret = 'sk-ant-synthetic-never-a-token';
  const nested = 'ghp_synthetic_never_a_token';
  const url = 'https://fixture-user:fixture-pass@ci.example.test/kept';
  const badTurn = '../private-fixture-turn';
  const badAgent = '../private-fixture-agent';
  const records = structuredClone(rollout);
  records[1].payload.model = `gpt-fixture-5-${secret}`;
  records[1].payload.effort = nested;
  records[2].payload.info.total_token_usage.extra = { text: nested, url };
  records.push({ type: 'response_item', payload: { type: 'message', content: [{ text: secret }] } });
  writeRollout(s, thread, records);
  sidecar(s, { ...requests[0], model: `claude-opus-4-5-${secret}`, effort: nested,
    usage: { ...requests[0].usage, model: `claude-opus-4-5-${secret}`,
      extra: { text: nested, url } }, prompt: secret });
  sidecar(s, { ...requests[1], turnId: badTurn });
  sidecar(s, { ...requests[1], agent: badAgent });
  sidecar(s, { ...requests[1], index: -1 });
  sidecar(s, { ...requests[1], session: other });
  const task = s.task('private.md', runs(runLine(`${codexId(thread)}; ${claudeId(session)}; ${url}`),
    runLine(`claude session ${secret}; ${url}`), `- malformed ${secret} ${nested} ${url}`));
  const result = s.usage(task);
  const output = [result.stdout, result.stderr, existsSync(s.log) ? readFileSync(s.log, 'utf8') : ''].join('\n');
  for (const raw of [secret, nested, 'fixture-user:fixture-pass', badTurn, badAgent]) {
    assert.ok(!output.includes(raw), `private fixture value reached output: ${raw}`);
  }
  ok(result);
  assert.ok(result.stderr.split(/\r?\n/).some(line =>
    line.startsWith(`${task}:4: `) && line.length > `${task}:4: `.length), result.stderr);
  assert.equal(latest(s, claudeKey).totals.input_tokens, 4);
  assert.deepEqual(Object.keys(latest(s, claudeKey).rows), ['main']);
  assert.deepEqual(latest(s, codexKey).totals, codexTotals);
  const [good, invalid] = ofType(s.events(), 'run_recorded');
  assert.equal(good.evidence_ref, 'https://ci.example.test/kept');
  assert.equal(invalid.evidence_ref, null);
});

function assertRefused(s, task, path, reason) {
  const original = readFileSync(s.log, 'utf8');
  const result = s.usage(task);
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(path), result.stderr);
  assert.ok(result.stderr.includes(reason), result.stderr);
  assert.equal(readFileSync(s.log, 'utf8'), original);
}

test('FS-5: POSIX refuses a permissive destination file and folder', t => {
  if (windows) return t.skip('POSIX mode only');
  const s = scratch(t);
  const task = s.task('private.md', runs(runLine()));
  writeFileSync(s.log, '', { mode: 0o644 });
  chmodSync(s.log, 0o644);
  assertRefused(s, task, s.log, 'permissive_mode');
  chmodSync(s.log, 0o600);
  chmodSync(s.root, 0o755);
  assertRefused(s, task, s.root, 'permissive_mode');
});

test('FS-5: Windows refuses a destination file and folder granting Everyone read', t => {
  if (!windows) return t.skip('Windows ACL only');
  const s = scratch(t);
  const task = s.task('private.md', runs(runLine()));
  writeFileSync(s.log, '');
  icacls(s.log, '/grant', '*S-1-1-0:(R)');
  assertRefused(s, task, s.log, 'permissive_acl');
  icacls(s.log, '/remove:g', '*S-1-1-0');
  icacls(s.root, '/grant', '*S-1-1-0:(R)');
  assertRefused(s, task, s.root, 'permissive_acl');
});

test('FS-5: POSIX enable makes a private opt-in directory and disable removes it', t => {
  if (windows) return t.skip('POSIX mode only');
  const s = scratch(t);
  const dir = join(s.root, 'enabled');
  ok(s.command('enable', '--dir', dir));
  assert.equal(statSync(dir).mode & 0o777, 0o700);
  ok(s.usage(s.task('new-log.md', runs(runLine()))));
  assert.equal(statSync(s.log).mode & 0o777, 0o600);
  ok(s.command('disable', '--dir', dir));
  assert.equal(existsSync(dir), false);
});

test('FS-5: Windows enable grants only inheritable owner, SYSTEM and Administrators access', t => {
  if (!windows) return t.skip('Windows ACL only');
  const s = scratch(t);
  icacls(s.root, '/grant', '*S-1-1-0:(OI)(CI)R');
  const dir = join(s.root, 'enabled');
  ok(s.command('enable', '--dir', dir));
  const entries = aclRules(dir);
  assert.deepEqual(entries.map(entry => entry.sid).sort(), [
    currentSid(), 'S-1-5-18', 'S-1-5-32-544',
  ].sort());
  for (const entry of entries) {
    assert.equal(entry.inherited, false);
    assert.equal(entry.flags, 3);
    assert.equal(entry.propagation, 0);
    assert.equal(entry.allow, 0);
    assert.equal(entry.rights, 2032127); // FileSystemRights.FullControl
  }
  ok(s.command('disable', '--dir', dir));
  assert.equal(existsSync(dir), false);
});

test('F-3: Windows enable repairs or refuses an existing explicit Everyone grant', t => {
  if (!windows) return t.skip('Windows ACL only');
  const s = scratch(t);
  const everyone = 'S-1-1-0';
  icacls(s.sidecars, '/grant', `*${everyone}:(R)`);
  try {
    const hasEveryoneGrant = entries => entries.some(entry => entry.sid === everyone && entry.allow === 0);
    assert.ok(hasEveryoneGrant(aclRules(s.sidecars)));
    const result = s.command('enable', '--dir', s.sidecars);
    const entries = aclRules(s.sidecars);
    if (hasEveryoneGrant(entries)) assert.doesNotMatch(result.stdout, /owner-only/i);
    if (result.status === 0) {
      const allowed = [currentSid(), 'S-1-5-18', 'S-1-5-32-544'];
      assert.deepEqual([...new Set(entries.map(entry => entry.sid))].sort(), allowed.sort());
    } else {
      assert.match(result.stderr, /\bpermissive_acl\b/);
    }
  } finally {
    icacls(s.sidecars, '/remove:g', `*${everyone}`);
  }
});

test('F-3: Windows usage refuses an unreadable destination ACL before writing a log', t => {
  if (!windows) return t.skip('Windows ACL only');
  const s = scratch(t);
  const dir = join(s.root, 'destination');
  const log = join(dir, 'events.jsonl');
  const sid = `*${currentSid()}`;
  const ownerRights = '*S-1-3-4';
  mkdirSync(dir);
  const readAcl = () => aclCommand(dir,
    '[Convert]::ToBase64String((Get-Acl -LiteralPath $env:TELEMETRY_TEST_ACL_PATH).GetSecurityDescriptorBinaryForm())').trim();
  const original = readAcl();
  const originalRules = aclRules(dir);
  const task = s.task('unreadable-acl.md', runs(runLine()));
  // An OWNER RIGHTS ACE replaces the owner's implicit READ_CONTROL.
  icacls(dir, '/grant', `${ownerRights}:(WDAC)`);
  try {
    icacls(dir, '/deny', `${sid}:(RC)`);
    assert.throws(readAcl, error => error.status !== 0 && /UnauthorizedAccessException/.test(error.stderr));
    const result = s.command('usage', task, '--log', log, '--sidecars', s.sidecars);
    assert.deepEqual([result.status === 0, existsSync(log)], [false, false], result.stdout + result.stderr);
  } finally {
    // icacls must read the denied DACL to edit it. Restore the saved DACL with WRITE_DAC alone.
    aclCommand(dir, `
Add-Type @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class TestDacl {
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  private static extern SafeFileHandle CreateFile(string path, uint access, uint share, IntPtr security,
    uint disposition, uint flags, IntPtr template);
  [DllImport("advapi32.dll", SetLastError = true)]
  private static extern bool SetKernelObjectSecurity(SafeFileHandle handle, uint information, byte[] descriptor);
  public static void Restore(string path, byte[] descriptor) {
    const uint WriteDac = 0x40000, ShareAll = 7, OpenExisting = 3, BackupSemantics = 0x02000000;
    const uint DaclSecurityInformation = 4;
    using (var handle = CreateFile(path, WriteDac, ShareAll, IntPtr.Zero, OpenExisting, BackupSemantics, IntPtr.Zero)) {
      if (handle.IsInvalid || !SetKernelObjectSecurity(handle, DaclSecurityInformation, descriptor))
        throw new Win32Exception(Marshal.GetLastWin32Error());
    }
  }
}
'@
[TestDacl]::Restore($env:TELEMETRY_TEST_ACL_PATH, [Convert]::FromBase64String($env:TELEMETRY_TEST_ACL_BACKUP))
`, { TELEMETRY_TEST_ACL_BACKUP: original });
    assert.deepEqual(aclRules(dir), originalRules);
  }
});

test('F-12: Windows usage warns about broader sidecar access and records the snapshot', t => {
  if (!windows) return t.skip('Windows ACL only');
  const s = scratch(t);
  sidecar(s, requests[0]);
  const task = s.task('open-sidecars.md', runs(runLine(claudeId(session))));
  icacls(s.sidecars, '/grant', '*S-1-1-0:(OI)(CI)R');
  const { stderr } = ok(s.usage(task));
  assert.ok(stderr.split(/\r?\n/).includes(
    `${s.sidecars}: warning (permissive_acl): sidecar folder access is broader than the owner; recreate it with \`enable\``,
  ), stderr);
  const snapshot = latest(s, claudeKey);
  assert.equal(snapshot.reason, null);
  assert.deepEqual(snapshot.totals, claudeCounters(4, 8, 20, 6, 2, 4));
});

test('FS-5: prune removes only old request files and orphaned temps', t => {
  const s = scratch(t);
  const old = sidecar(s, requests[0]);
  const oldTemp = sidecar(s, requests[0], session, `${'b'.repeat(64)}.json.fixture.tmp`);
  const fresh = sidecar(s, requests[1]);
  const freshTemp = sidecar(s, requests[1], session, `${'c'.repeat(64)}.json.fixture.tmp`);
  const note = join(dirname(old), 'keep.txt');
  const outside = writeRollout(s);
  writeFileSync(note, 'keep');
  writeFileSync(s.log, '');
  const past = new Date(Date.now() - 10 * 86_400_000);
  for (const path of [old, oldTemp, note, outside, s.log]) utimesSync(path, past, past);
  ok(s.command('prune', '--older-than', '2', '--dir', s.sidecars));
  assert.deepEqual(readdirSync(dirname(old)).sort(), [fresh, freshTemp, note].map(path => basename(path)).sort());
  assert.equal(readFileSync(s.log, 'utf8'), '');
  assert.deepEqual(jsonLines(readFileSync(outside, 'utf8')), rollout);
});

function assertLinkRefusal(result) {
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /\brefused\b[^\r\n]*\blink\b/i);
}

test('F-12: prune refuses direct and nested links before deleting any old request', t => {
  const s = scratch(t);
  ok(s.command('prune', '--older-than', '2', '--dir', s.sidecars));
  const target = join(s.root, 'outside');
  mkdirSync(target);
  const outside = join(target, `${'b'.repeat(64)}.json`);
  const past = new Date(Date.now() - 10 * 86_400_000);
  // Sorts before the linked session, so the eligible file can be found before the link.
  const inside = sidecar(s, requests[0], thread);
  writeFileSync(outside, 'keep');
  for (const path of [inside, outside]) utimesSync(path, past, past);
  const original = readFileSync(inside, 'utf8');
  const link = join(s.sidecars, session);
  symlinkSync(target, link, windows ? 'junction' : 'dir');
  const direct = s.command('prune', '--older-than', '2', '--dir', link);
  const nested = s.command('prune', '--older-than', '2', '--dir', s.sidecars);
  assertLinkRefusal(direct);
  assertLinkRefusal(nested);
  assert.equal(readFileSync(outside, 'utf8'), 'keep');
  assert.equal(readFileSync(inside, 'utf8'), original);
});

for (const command of ['enable', 'disable', 'prune']) {
  for (const explicit of [false, true]) {
    test(`F-1: ${command} refuses a linked ancestor with ${explicit ? 'explicit --dir' : 'the default path'}`, t => {
      const s = scratch(t);
      const target = join(s.root, 'outside');
      const sidecars = join(target, 'sessions');
      const file = sidecar({ sidecars }, requests[0]);
      const original = readFileSync(file, 'utf8');
      const past = new Date(Date.now() - 10 * 86_400_000);
      utimesSync(file, past, past);
      if (windows) icacls(sidecars, '/grant', '*S-1-1-0:(R)');
      else chmodSync(sidecars, 0o750);
      const access = () => windows ? icacls(sidecars) : statSync(sidecars).mode & 0o777;
      const before = access();
      const parent = join(s.home, '.claude');
      mkdirSync(parent);
      const link = join(parent, 'telemetry');
      symlinkSync(target, link, windows ? 'junction' : 'dir');
      const args = command === 'prune' ? ['--older-than', '2'] : [];
      if (explicit) args.push('--dir', join(link, 'sessions'));
      assertLinkRefusal(s.command(command, ...args));
      assert.equal(readFileSync(file, 'utf8'), original);
      assert.equal(access(), before);
    });
  }
}

test('F-2: prune keeps unrelated old json and tmp files', t => {
  const s = scratch(t);
  const request = sidecar(s, requests[0]);
  const temp = `${request}.fixture.tmp`;
  writeFileSync(temp, 'orphan');
  const filename = basename(request);
  const unrelated = [
    join(s.sidecars, session, 'settings.json'),
    join(s.sidecars, 'notes.tmp'),
    join(s.sidecars, session, 'sub', filename),
    join(s.sidecars, 'not-a-uuid', filename),
    join(s.sidecars, session, `${'D'.repeat(64)}.json`),
  ];
  for (const path of unrelated) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, 'keep');
  }
  const past = new Date(Date.now() - 10 * 86_400_000);
  for (const path of [request, temp, ...unrelated]) utimesSync(path, past, past);
  ok(s.command('prune', '--older-than', '2', '--dir', s.sidecars));
  for (const path of [request, temp]) assert.equal(existsSync(path), false, path);
  for (const path of unrelated) assert.equal(readFileSync(path, 'utf8'), 'keep', path);
});

test('FS-7: the declared telemetry module registers no tool.call hook', () => {
  const hooks = new URL('../../plugins/codex-collaborator/hooks/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('claude-band.json', hooks), 'utf8'));
  assert.deepEqual(manifest.modules, ['./register.ts']);
  const entry = readFileSync(new URL(manifest.modules[0], hooks), 'utf8');
  assert.match(entry, /^import\s*\{[^}]*\bregister as band\b[^}]*\}\s*from\s*['"]\.\/band\/register['"]/m);
  assert.match(entry, /^import\s*\{[^}]*\bregister as telemetry\b[^}]*\}\s*from\s*['"]\.\/telemetry\/register['"]/m);
  assert.match(entry, /^\s*band\s*\(\s*on\s*,\s*options\s*\)/m);
  assert.match(entry, /^\s*telemetry\s*\(\s*on\s*,\s*options\s*\)/m);

  // Claude's module loader requires literal on() patterns. Include globs and negations.
  const onPatterns = source =>
    [...source.matchAll(/\bon\s*\(\s*(['"`])([^'"`]+)\1\s*,/g)].map(match => match[2]);
  const selectsEvent = (pattern, event) => {
    const negated = pattern.startsWith('!');
    const name = negated ? pattern.slice(1) : pattern;
    const matches = name === '*' || name === event.split('.')[0] + '.*' || name === event;
    return negated ? !matches : matches;
  };
  const patterns = onPatterns(readFileSync(new URL('./telemetry/register.ts', hooks), 'utf8'));
  assert.deepEqual(patterns.filter(pattern => selectsEvent(pattern, 'tool.call')), []);
  assert.deepEqual(patterns, ['turn.step']);

  const band = readFileSync(new URL('./band/register.tsx', hooks), 'utf8');
  const selectsPromptSubmit = pattern => selectsEvent(pattern, 'prompt.submit');
  assert.deepEqual(onPatterns(entry).filter(selectsPromptSubmit), ['prompt.submit']);
  assert.deepEqual(onPatterns(band).filter(selectsPromptSubmit), []);
  assert.doesNotMatch(band, /\.\.\/telemetry\//);
});

test('FS-6: Phase 1 import preserves stdout, fields and stable legacy IDs', t => {
  const s = scratch(t);
  const body = fixture('legacy.md');
  const task = s.task('legacy.md', body);
  const cmd = () => s.command('import', task, '--log', s.log);
  const first = ok(cmd());
  assert.equal(first.stdout.trimEnd(), `Imported 5 new events from 1 task file(s) into ${s.log} (0 warning(s)).`);
  assert.equal(first.stderr, '');
  const events = s.events();
  const runEvents = ofType(events, 'run_recorded');
  const id = parts => `evt-${hash(JSON.stringify(parts)).slice(0, 16)}`;
  const common = ['schema_version', 'event_id', 'timestamp', 'event_type', 'project', 'task_id'];
  const raw = body.split(/\r?\n/).filter(line => line.startsWith('- ')).map(line => line.slice(2));
  assert.deepEqual(runEvents.map(event => event.event_id), raw.map(line =>
    id(['run', 'phase2-fixture', 'legacy.md', line, 1])));
  assert.deepEqual(runEvents.map(event =>
    [event.stage, event.vendor, event.model, event.effort, event.outcome, event.evidence_ref, event.usage_source]), [
    ['implementation', 'codex', 'gpt-5', 'medium', 'completed', 'job-1', 'none'],
    ['review', 'claude', null, null, 'failed', null, 'none'],
    ['implementation', 'codex', 'gpt-5', 'high', 'cancelled', 'https://ci.example.test/run/3', 'none'],
    ['implementation', 'codex', 'gpt-5', 'high', 'resumed', 'job-4', 'none'],
  ]);
  for (const event of runEvents) assert.deepEqual(Object.keys(event).sort(), [...common,
    'stage', 'vendor', 'model', 'effort', 'outcome', 'evidence_ref', 'usage_source'].sort());
  const [firstPass] = ofType(events, 'first_pass_recorded');
  assert.deepEqual(Object.keys(firstPass).sort(), [...common, 'first_pass_verify', 'first_pass_review'].sort());
  assert.deepEqual([firstPass.event_id, firstPass.first_pass_verify, firstPass.first_pass_review],
    [id(['first_pass', 'phase2-fixture', 'legacy.md', 'First pass: verify no, review n/a']), 'no', 'n/a']);
  for (const event of events) {
    assert.equal(event.schema_version, 1);
    assert.equal(event.project, 'phase2-fixture');
    assert.equal(event.task_id, 'legacy.md');
    assert.ok(Number.isFinite(Date.parse(event.timestamp)));
  }
  const before = readFileSync(s.log, 'utf8');
  assert.equal(ok(cmd()).stdout.trimEnd(), `Imported 0 new events from 1 task file(s) into ${s.log} (0 warning(s)).`);
  assert.equal(readFileSync(s.log, 'utf8'), before);
});

test('FS-6: enriching a line adds one run and leaves the old event IDs intact', t => {
  const s = scratch(t);
  const body = fixture('legacy.md');
  const task = s.task('legacy.md', body);
  const cmd = () => s.command('import', task, '--log', s.log);
  ok(cmd());
  const original = s.events();
  s.task('legacy.md', body.replace(' · job-1', ` · ${codexId(thread)}; job-1`));
  assert.match(ok(cmd()).stdout, /^Imported 1 new events\b/);
  const events = s.events();
  assert.deepEqual(events.slice(0, -1), original);
  assert.equal(events.at(-1).event_type, 'run_recorded');
  assert.equal(events.at(-1).outcome, 'completed');
  assert.ok(original.every(event => event.event_id !== events.at(-1).event_id));
});

test('report: groups requests by turn, counts each once and names the largest write and output', t => {
  const s = scratch(t);
  const usage = (input, output, read, write) => ({ input_tokens: input, output_tokens: output,
    cache_read_input_tokens: read, cache_creation_input_tokens: write });
  const base = { agent: 'main', model: 'claude-opus-5-5', effort: 'medium' };
  sidecar(s, { ...base, turnId: 'turn-a', index: 0, usage: usage(2, 100, 1000, 500) });
  sidecar(s, { ...base, turnId: 'turn-a', index: 1, usage: usage(1, 900, 2000, 50) });
  sidecar(s, { ...base, turnId: 'turn-a', index: 1, usage: usage(1, 900, 2000, 50) }, session, `${'c'.repeat(64)}.json`);
  sidecar(s, { ...base, agent: 'sub1', turnId: 'turn-a', index: 0, usage: null });
  sidecar(s, { ...base, turnId: 'turn-b', index: 0, usage: usage(3, 10, 4000, 0) });
  const [a, b] = telemetry.turnReport(s.sidecars, session);
  assert.deepEqual(a, {
    turn: 'turn-a', first_at: at, agents: ['main', 'sub1'], requests: 3, input: 3, output: 1000,
    cache_read: 3000, cache_write: 550, peak_context: 2051,
    max_write: { at: 'main#0', tokens: 500 }, max_output: { at: 'main#1', tokens: 900 } });
  assert.equal(b.turn, 'turn-b');
  assert.throws(() => telemetry.turnReport(s.sidecars, 'not-a-uuid'), /--session/);
  const cli = ok(s.command('report', '--session', session, '--sidecars', s.sidecars));
  assert.match(cli.stdout, /turn-a/);
});
