import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const verifyValues = ['yes', 'no', 'pending', 'unavailable'];
const reviewValues = ['yes', 'no', 'n/a'];
// Design §4.2 categories; lane, severity and disposition follow the workflow contract.
const findingChoices = {
  lane: ['lightweight', 'standard', 'controlled'],
  category: ['definition', 'investigation', 'implementation', 'verification', 'architecture-security',
    'review', 'context-skills', 'orchestration', 'environment-tooling'],
  severity: ['blocker', 'major', 'minor', 'nit'],
  disposition: ['open', 'fixed', 'disputed', 'deferred'],
  'root-cause-status': ['hypothesis', 'confirmed'],
};
const maxText = 200;

const known = value => (!value || value === 'unknown' ? null : value);

// Store only the scheme, host and path of any URL in the field (bare, Markdown link or autolink):
// credentials, query and fragment may hold secrets, and the surrounding text is dropped.
function safeEvidence(value) {
  const found = known(value)?.match(/[a-z][a-z+.-]*:\/\/[^\s)>\]]+/i);
  if (!found) return known(value);
  try {
    const url = new URL(found[0]);
    return `${url.protocol}//${url.host}${url.pathname}`;
  } catch {
    return null;
  }
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const AGENT = /^[A-Za-z0-9_-]{1,64}$/;

// Field 4 identifiers (workflow-contract.md#runs): `codex thread <uuid>`, `claude session <uuid>`
// or `claude session <uuid> agent <id>`, `; `-separated at the start of the original field, read
// before safeEvidence. Reading stops at the first other segment (the evidence suffix, F-9). Any
// malformed identifier in that leading sequence invalidates the whole field, so none of it is kept.
export function parseIdentifiers(evidence) {
  const ids = [];
  for (const segment of (evidence ?? '').split('; ').map(part => part.trim())) {
    if (!/^(codex thread|claude session)(\s|$)/.test(segment)) break;
    const codex = segment.match(/^codex thread (\S+)$/);
    const claude = segment.match(/^claude session (\S+)(?: agent (\S+))?$/);
    if (codex && UUID.test(codex[1])) ids.push({ key: `codex:${codex[1]}`, agent: null });
    else if (claude && UUID.test(claude[1]) && (claude[2] === undefined || AGENT.test(claude[2]))) {
      ids.push({ key: `claude:${claude[1]}`, agent: claude[2] ?? null });
    } else return { invalid: true, ids: [] };
  }
  return { invalid: false, ids };
}

const eventId = parts => `evt-${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16)}`;

function base(type, id, project, taskId) {
  return { schema_version: 1, event_id: id, timestamp: new Date().toISOString(), event_type: type, project, task_id: taskId };
}

// Runs format: workflow-contract.md#runs. Packet format: workflow-contract.md#packet.
// With { runs: true } it also returns each run's identifiers, for `usage`.
export function parseTask(text, taskId, project, { runs: withRuns = false } = {}) {
  const events = [];
  const warnings = [];
  const runs = [];
  let inRuns = false;
  let inPacket = false;
  let fence = null;
  const occurrences = new Map();
  text.split(/\r?\n/).forEach((line, index) => {
    const lineNumber = index + 1;
    // Examples inside code fences are documentation, not records.
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      return;
    }
    if (marker) { fence = marker; inRuns = false; return; }
    if (/^## /.test(line)) inPacket = /^## Packet\b/.test(line);
    if (line.trim() === 'Runs:') { inRuns = true; return; }
    const entry = inRuns && line.match(/^\s*-(?:\s+(.*))?$/);
    if (inRuns && !entry) inRuns = false;
    if (entry) {
      const body = (entry[1] ?? '').trim();
      const fields = body.split(' · ').map(field => field.trim());
      if (fields.length < 3 || fields.length > 4 || fields.some(field => !field)) {
        // The line number locates it; the body may hold anything, so it is not echoed.
        warnings.push({ line: lineNumber, message: body ? 'unrecognized Runs entry' : 'empty Runs entry' });
        return;
      }
      // Count repeats of the same entry, so identical runs stay distinct and inserting another entry shifts no IDs.
      const occurrence = (occurrences.get(body) ?? 0) + 1;
      occurrences.set(body, occurrence);
      const [stage, run, outcome, evidence] = fields;
      const [vendor, ...rest] = run.split(/\s+/);
      const setting = rest.join(' ');
      const slash = setting.lastIndexOf('/');
      const identifiers = parseIdentifiers(evidence);
      const id = eventId(['run', project, taskId, body, occurrence]);
      runs.push({ event_id: id, ...identifiers });
      events.push({
        ...base('run_recorded', id, project, taskId),
        stage,
        vendor,
        model: known(slash < 0 ? setting : setting.slice(0, slash)),
        effort: known(slash < 0 ? '' : setting.slice(slash + 1)),
        outcome,
        evidence_ref: identifiers.invalid ? null : safeEvidence(evidence),
        usage_source: 'none',
      });
      return;
    }
    const firstPass = inPacket && line.startsWith('Usage:') && line.match(/First pass: verify ([^,\s]+), review ([^\s·]+)/);
    if (!firstPass) return;
    const [, verify, review] = firstPass;
    if (!verifyValues.includes(verify) || !reviewValues.includes(review)) {
      warnings.push({ line: lineNumber, message: 'unrecognized First pass values' });
      return;
    }
    events.push({
      ...base('first_pass_recorded', eventId(['first_pass', project, taskId, firstPass[0]]), project, taskId),
      first_pass_verify: verify,
      first_pass_review: review,
    });
  });
  return withRuns ? { events, warnings, runs } : { events, warnings };
}

export function readLog(logFile) {
  if (!existsSync(logFile)) return [];
  return readFileSync(logFile, 'utf8').split('\n').flatMap((line, index) => {
    if (!line.trim()) return [];
    try { return [JSON.parse(line)]; } catch {
      throw new Error(`${logFile}:${index + 1}: corrupt log line; fix or remove it before writing`);
    }
  });
}

export function appendEvents(logFile, events) {
  const seen = new Set(readLog(logFile).map(event => event.event_id));
  const fresh = events.filter(event => !seen.has(event.event_id) && seen.add(event.event_id));
  if (fresh.length) {
    if (!existsSync(dirname(logFile))) makePrivateDir(dirname(logFile));
    appendFileSync(logFile, fresh.map(event => `${JSON.stringify(event)}\n`).join(''), { mode: 0o600 });
  }
  return fresh.length;
}

const windows = process.platform === 'win32';
const system32 = name => join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', name);

// DEC-6, DEC-7: a folder the tool creates is the owner's alone (Windows: no inherited entries,
// only the user, SYSTEM and Administrators, inherited by everything inside it).
export function makePrivateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!windows) return chmodSync(dir, 0o700);
  const account = execFileSync(system32('whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' });
  const sid = account.match(/S-1-[\d-]+/)?.[0];
  if (!sid) throw new Error('could not read the current user SID');
  // /reset drops explicit grants an existing folder may hold; the second call removes inheritance.
  execFileSync(system32('icacls.exe'), [dir, '/reset'], { stdio: 'ignore' });
  execFileSync(system32('icacls.exe'), [dir, '/inheritance:r', '/grant:r', `*${sid}:(OI)(CI)F`,
    '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F'], { stdio: 'ignore' });
  if (broaderAccess([dir]).length) throw new Error(`${dir}: refused (permissive_acl): access stays broader than the owner`);
}

// The existing paths among these whose access goes beyond the owner: POSIX group or other bits;
// Windows allow entries for anyone but the user, SYSTEM and Administrators (read by SID, not by name).
export function broaderAccess(paths) {
  const existing = [...new Set(paths)].filter(path => existsSync(path));
  if (!existing.length) return [];
  if (!windows) return existing.filter(path => statSync(path).mode & 0o077).map(path => ({ path, reason: 'permissive_mode' }));
  const script = "$ErrorActionPreference = 'Stop'; "
    + '$me = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value; '
    + "$allowed = @($me, 'S-1-5-18', 'S-1-5-32-544'); "
    + '$found = @(foreach ($path in ($env:TELEMETRY_PATHS | ConvertFrom-Json)) { '
    + '$rules = (Get-Acl -LiteralPath $path).GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]); '
    + "if (@($rules | Where-Object { $_.AccessControlType -eq 'Allow' -and $allowed -notcontains $_.IdentityReference.Value }).Count) { $path } }); "
    + 'ConvertTo-Json -Compress -InputObject $found';
  let out;
  try {
    out = execFileSync(system32('WindowsPowerShell\\v1.0\\powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', script],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TELEMETRY_PATHS: JSON.stringify(existing) } }).trim();
  } catch {
    // An access check that cannot run refuses, never passes (F-3).
    throw new Error(`${existing.join(', ')}: refused (acl_unreadable): could not read the access rules`);
  }
  return [out ? JSON.parse(out) : []].flat().map(path => ({ path, reason: 'permissive_acl' }));
}

function checked(options, name, required) {
  const value = options[name]?.trim();
  if (!value) {
    if (required) throw new Error(`Missing --${name}`);
    return undefined;
  }
  if (findingChoices[name] && !findingChoices[name].includes(value)) {
    throw new Error(`Invalid --${name} ${value}; use one of: ${findingChoices[name].join(', ')}`);
  }
  if (value.length > maxText) throw new Error(`--${name} is longer than ${maxText} characters; keep it short`);
  return value;
}

// New finding without options.id; a later disposition or root cause with it (append-only history).
export function findingEvent(options, existingEvents, project) {
  const id = `evt-${randomBytes(8).toString('hex')}`;
  if (!options.id) {
    const fields = Object.fromEntries(['task', 'lane', 'phase', 'category', 'severity', 'problem', 'disposition']
      .map(name => [name, checked(options, name, true)]));
    const { task, ...rest } = fields;
    return { ...base('finding_recorded', id, project, task), finding_id: `finding-${randomUUID()}`, ...rest };
  }
  const original = existingEvents.find(event => event.event_type === 'finding_recorded' && event.finding_id === options.id);
  if (!original) throw new Error(`Unknown finding ${options.id}`);
  const disposition = checked(options, 'disposition', false);
  const rootCause = checked(options, 'root-cause', false);
  const status = checked(options, 'root-cause-status', Boolean(rootCause));
  if (!disposition && !rootCause) throw new Error('Give --disposition or --root-cause with --root-cause-status');
  return {
    ...base('finding_updated', id, original.project, original.task_id),
    finding_id: original.finding_id,
    ...(disposition && { disposition }),
    ...(rootCause && { root_cause: rootCause, root_cause_status: status }),
  };
}

function repositoryRoot(directory) {
  return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: directory, encoding: 'utf8' }).trim();
}

// DEC-2: by default each repository keeps its own log, which must be git-ignored there.
function defaultLog(root) {
  const log = join(root, 'telemetry', '.local', 'events.jsonl');
  try {
    execFileSync('git', ['check-ignore', '-q', log], { cwd: root, stdio: 'ignore' });
  } catch {
    throw new Error(`${log} is not git-ignored in ${root}. Add telemetry/.local/ to its .gitignore or pass --log <file>.`);
  }
  return log;
}

function importTasks(files, explicitLog) {
  let written = 0;
  let warned = 0;
  const logs = new Set();
  for (const file of files.map(path => resolve(path))) {
    const text = readFileSync(file, 'utf8');
    const root = repositoryRoot(dirname(file));
    const logFile = explicitLog ?? defaultLog(root);
    logs.add(logFile);
    const taskId = relative(root, file).split('\\').join('/');
    const { events, warnings } = parseTask(text, taskId, basename(root));
    for (const warning of warnings) console.error(`${file}:${warning.line}: ${warning.message}`);
    warned += warnings.length;
    written += appendEvents(logFile, events);
  }
  console.log(`Imported ${written} new events from ${files.length} task file(s) into ${[...logs].join(', ')} (${warned} warning(s)).`);
}

function usageEvent(type, id, project, fields) {
  return { schema_version: 1, event_id: id, timestamp: new Date().toISOString(), type, project, ...fields };
}

// One link per identifier a run names; a run with none, or with an invalid field, gets one unkeyed link.
function linkEvents(runs, project, taskId) {
  return runs.flatMap(run => {
    const targets = run.invalid ? [{ key: null, agent: null, reason: 'invalid_identifier' }]
      : run.ids.length ? run.ids.map(id => ({ ...id, reason: null }))
        : [{ key: null, agent: null, reason: 'no_identifier' }];
    return targets.map(({ key, agent, reason }) => usageEvent('usage_link',
      eventId(['usage_link', run.event_id, key, agent, reason]), project,
      { task_id: taskId, run_event_id: run.event_id, key, agent, reason }));
  });
}

function usageSources(options) {
  const home = homedir();
  const codexHome = resolve(options['codex-home'] ?? process.env.CODEX_HOME ?? join(home, '.codex'));
  return {
    sidecars: resolve(options.sidecars ?? join(home, '.claude', 'telemetry', 'sessions')),
    codexSessions: resolve(options['codex-sessions'] ?? join(codexHome, 'sessions')),
    codexHome,
  };
}

// `usage` (A-11, A-17): imports like `import`, then links each run to the keys it names and
// appends a snapshot per key when it differs from that key's latest one.
function usageTasks(files, explicitLog, options) {
  const sources = usageSources(options);
  const tasks = files.map(path => {
    const file = resolve(path);
    const root = repositoryRoot(dirname(file));
    const taskId = relative(root, file).split('\\').join('/');
    return { file, project: basename(root), taskId, log: explicitLog ?? defaultLog(root), text: readFileSync(file, 'utf8') };
  });
  const logs = [...new Set(tasks.map(task => task.log))];
  const access = broaderAccess([...logs.flatMap(log => [log, dirname(log)]), sources.sidecars]);
  const refused = access.filter(({ path }) => path !== sources.sidecars);
  if (refused.length) {
    throw new Error(refused.map(({ path, reason }) => `${path}: refused (${reason}): access is broader than the owner; restrict it or pass another --log`).join('\n'));
  }
  for (const { path, reason } of access.filter(({ path }) => path === sources.sidecars)) {
    console.error(`${path}: warning (${reason}): sidecar folder access is broader than the owner; recreate it with \`enable\``);
  }
  let written = 0;
  let warned = 0;
  let links = 0;
  let snapshots = 0;
  const stats = { duplicates: 0, orphans: 0, invalid: 0, unknown: 0 };
  for (const log of logs) {
    const keys = new Set();
    for (const task of tasks.filter(item => item.log === log)) {
      const { events, warnings, runs } = parseTask(task.text, task.taskId, task.project, { runs: true });
      for (const warning of warnings) console.error(`${task.file}:${warning.line}: ${warning.message}`);
      warned += warnings.length;
      written += appendEvents(log, events);
      const linked = linkEvents(runs, task.project, task.taskId);
      links += appendEvents(log, linked);
      for (const link of linked) if (link.key) keys.add(`${task.project}\n${link.key}`);
    }
    snapshots += appendSnapshots(log, [...keys], sources, stats);
  }
  console.log(`Imported ${written} new events from ${files.length} task file(s) into ${logs.join(', ')} (${warned} warning(s)).`);
  console.log(`Usage: ${links} new link(s), ${snapshots} new snapshot(s); ${stats.duplicates} duplicate request record(s), `
    + `${stats.orphans} orphaned .tmp file(s), ${stats.invalid} invalid request record(s), ${stats.unknown} unknown record type(s) skipped.`);
}

// Semantics of each counter: telemetry/providers.md.
const CODEX_COUNTERS = ['input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
  'output_tokens', 'reasoning_output_tokens', 'total_tokens'];
const CODEX_EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh'];
const count = value => (Number.isSafeInteger(value) && value >= 0 ? value : null);
const fill = (fields, value) => Object.fromEntries(fields.map(field => [field, value]));

function unavailable(provider, fields, reason) {
  return { provider, rows: provider === 'claude' ? {} : null, totals: fill(fields, null), models: [],
    coverage: provider === 'claude' ? 'unverified' : 'unknown', missing: fill(fields, reason), reason };
}

// Distinct (model, effort) pairs in order of appearance; a value outside the recognized set is null with a reason.
function settings(pairs, validModel, validEffort, missing) {
  const seen = new Map();
  for (const [model, effort] of pairs) {
    const pair = { model: validModel(model) ? model : null, effort: validEffort(effort) ? effort : null };
    if (pair.model === null) missing.model = 'unrecognized_value';
    if (pair.effort === null) missing.effort = 'invalid_value';
    seen.set(JSON.stringify(pair), pair);
  }
  return [...seen.values()];
}

function codexModels(codexHome) {
  try {
    return new Set(JSON.parse(readFileSync(join(codexHome, 'models_cache.json'), 'utf8')).models
      .map(model => model?.slug).filter(slug => typeof slug === 'string'));
  } catch { return new Set(); }
}

// A thread's rollout: its last cumulative token_count is the total; turn_context gives the settings.
// Record types a rollout carries that hold no usage; any other type is counted as unknown (AC-5).
const CODEX_TYPES = new Set(['session_meta', 'turn_context', 'event_msg', 'response_item', 'compacted']);

function codexSnapshot(thread, { codexSessions, codexHome }, stats) {
  const failed = reason => unavailable('codex', CODEX_COUNTERS, reason);
  let files;
  try {
    files = existsSync(codexSessions) ? readdirSync(codexSessions, { recursive: true })
      .filter(name => /^rollout-.*\.jsonl$/.test(basename(name)) && basename(name).endsWith(`-${thread}.jsonl`)) : [];
  } catch { return failed('unreadable'); }
  if (!files.length) return failed('not_found');
  if (files.length > 1) return failed('ambiguous');
  let text;
  try { text = readFileSync(join(codexSessions, files[0]), 'utf8'); } catch { return failed('unreadable'); }
  let id = null;
  let last = null;
  const pairs = [];
  for (const line of text.split(/\r?\n/)) {
    let record;
    try { record = JSON.parse(line); } catch { continue; }
    if (!CODEX_TYPES.has(record?.type)) { stats.unknown += 1; continue; }
    const payload = record?.payload;
    if (record?.type === 'session_meta') id = payload?.id;
    else if (record?.type === 'turn_context') pairs.push([payload?.model, payload?.effort]);
    else if (record?.type === 'event_msg' && payload?.type === 'token_count' && payload.info?.total_token_usage) {
      last = payload.info.total_token_usage;
    }
  }
  if (id !== thread) return failed('id_mismatch');
  const missing = {};
  const totals = Object.fromEntries(CODEX_COUNTERS.map(field => [field, count(last?.[field])]));
  for (const field of CODEX_COUNTERS) if (totals[field] === null) missing[field] = 'not_reported';
  const slugs = codexModels(codexHome);
  const models = settings(pairs, model => slugs.has(model), effort => CODEX_EFFORTS.includes(effort), missing);
  return { provider: 'codex', rows: null, totals, models, coverage: 'unknown', missing, reason: null };
}

const CLAUDE_COUNTERS = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens',
  'ephemeral_5m_input_tokens', 'ephemeral_1h_input_tokens'];
const CLAUDE_MODEL = /^claude-(opus|sonnet|haiku|fable)(-[0-9]+){1,3}(\[1m\])?$/;
const CLAUDE_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];

const named = value => typeof value === 'string' && AGENT.test(value);

function validRequest(record, session) {
  return record?.v === 1 && record.session === session && named(record.agent) && named(record.turnId)
    && Number.isSafeInteger(record.index) && record.index >= 0 && (record.usage === null || typeof record.usage === 'object');
}

// A session's request files (written by the codex-collaborator telemetry module): one row per agent,
// each request counted once by (agent, turnId, index); a request without usage adds no tokens (A-14).
function claudeSnapshot(session, { sidecars }, stats) {
  const failed = reason => unavailable('claude', CLAUDE_COUNTERS, reason);
  const dir = join(sidecars, session);
  let names;
  try { names = existsSync(dir) ? readdirSync(dir).sort() : null; } catch { return failed('unreadable'); }
  if (!names) return failed('not_found');
  const requests = new Map();
  for (const name of names) {
    if (name.endsWith('.tmp')) { stats.orphans += 1; continue; }
    if (!name.endsWith('.json')) continue;
    let text;
    try { text = readFileSync(join(dir, name), 'utf8'); } catch { return failed('unreadable'); }
    let record;
    try { record = JSON.parse(text); } catch { record = null; }
    if (!validRequest(record, session)) { stats.invalid += 1; continue; }
    const id = `${record.agent}\n${record.turnId}\n${record.index}`;
    if (requests.has(id)) { stats.duplicates += 1; continue; }
    requests.set(id, record);
  }
  if (!requests.size) return failed('not_found');
  // No prototype: a valid agent such as `constructor` or `__proto__` is a row like any other (F-5).
  const rows = Object.create(null);
  const pairs = [];
  for (const record of requests.values()) {
    const row = rows[record.agent] ??= { ...fill(CLAUDE_COUNTERS, null), requests: 0, requests_without_usage: 0 };
    row.requests += 1;
    pairs.push([record.model, record.effort]);
    if (!record.usage) { row.requests_without_usage += 1; continue; }
    for (const field of CLAUDE_COUNTERS) {
      const value = count(record.usage[field]);
      if (value !== null) row[field] = (row[field] ?? 0) + value;
    }
  }
  const missing = {};
  const totals = Object.fromEntries(CLAUDE_COUNTERS.map(field => {
    const values = Object.values(rows).map(row => row[field]).filter(value => value !== null);
    if (!values.length) missing[field] = 'not_reported';
    return [field, values.length ? values.reduce((sum, value) => sum + value, 0) : null];
  }));
  const models = settings(pairs, model => typeof model === 'string' && CLAUDE_MODEL.test(model),
    effort => CLAUDE_LEVELS.includes(effort) || (typeof effort === 'number' && Number.isFinite(effort) && effort >= 0), missing);
  return { provider: 'claude', rows, totals, models, coverage: 'unverified', missing, reason: null };
}

// Per-turn view of one session's request files, for finding what a turn spent (read-only; nothing is
// logged). Each request counts once by (agent, turnId, index), as in claudeSnapshot. Peak context is
// the largest input + cache read + cache write of one request; max_write and max_output name the
// request index where the most new context entered and the most output was generated.
export function turnReport(sidecars, session) {
  if (!UUID.test(session ?? '')) throw new Error('Give --session <session uuid>');
  const dir = join(sidecars, session);
  if (!existsSync(dir)) throw new Error(`${dir}: not found`);
  const seen = new Set();
  const turns = new Map();
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.json')) continue;
    let record;
    try { record = JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { continue; }
    if (!validRequest(record, session)) continue;
    const id = `${record.agent}\n${record.turnId}\n${record.index}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const turn = turns.get(record.turnId) ?? { turn: record.turnId, first_at: record.at ?? null, agents: new Set(),
      requests: 0, input: 0, output: 0, cache_read: 0, cache_write: 0, peak_context: 0,
      max_write: null, max_output: null };
    turns.set(record.turnId, turn);
    turn.requests += 1;
    turn.agents.add(record.agent);
    if (record.at && (!turn.first_at || record.at < turn.first_at)) turn.first_at = record.at;
    const u = record.usage;
    if (!u) continue;
    const [input, output, read, write] = ['input_tokens', 'output_tokens', 'cache_read_input_tokens',
      'cache_creation_input_tokens'].map(field => count(u[field]) ?? 0);
    turn.input += input;
    turn.output += output;
    turn.cache_read += read;
    turn.cache_write += write;
    turn.peak_context = Math.max(turn.peak_context, input + read + write);
    const at = `${record.agent}#${record.index}`;
    if (!turn.max_write || write > turn.max_write.tokens) turn.max_write = { at, tokens: write };
    if (!turn.max_output || output > turn.max_output.tokens) turn.max_output = { at, tokens: output };
  }
  return [...turns.values()].sort((a, b) => String(a.first_at).localeCompare(String(b.first_at)))
    .map(turn => ({ ...turn, agents: [...turn.agents].sort() }));
}

// Key order does not matter when comparing snapshots.
const canon = value => JSON.stringify(value, (_, item) => (item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item));
const snapshotContent = ({ event_id, previous_event_id, timestamp, ...content }) => canon(content);

const snapshotOf = { codex: codexSnapshot, claude: claudeSnapshot };

// A key gets a new snapshot only when it differs from that key's latest one (A-13). The new one is
// chained to it, so a state that returns to an earlier value becomes current again.
function appendSnapshots(log, entries, sources, stats) {
  const events = readLog(log);
  const fresh = [];
  for (const entry of entries) {
    const [project, key] = entry.split('\n');
    const [provider, id] = key.split(':');
    const content = snapshotOf[provider]?.(id, sources, stats);
    if (!content) continue;
    const latest = events.filter(event => event.type === 'usage_recorded' && event.key === key).at(-1);
    const body = { key, ...content };
    if (latest && snapshotContent(latest) === canon({ schema_version: 1, type: 'usage_recorded', project, ...body })) continue;
    const previous = latest?.event_id ?? null;
    fresh.push(usageEvent('usage_recorded', eventId(['usage', key, canon(body), previous]), project,
      { previous_event_id: previous, ...body }));
  }
  return appendEvents(log, fresh);
}

// Totals over the latest snapshot per key (AC-4, AC-6). A key named by more than one run is shared,
// derived across every task imported so far, and still counts once.
export function summarize(events) {
  const latest = new Map();
  const links = new Map();
  for (const event of events) {
    if (event.type === 'usage_recorded') latest.set(event.key, event);
    else if (event.type === 'usage_link' && event.key) links.set(event.key, (links.get(event.key) ?? new Set()).add(event.run_event_id));
  }
  const keys = {};
  const total = {};
  for (const [key, event] of latest) {
    const { provider, totals, rows, models, coverage, missing, reason } = event;
    keys[key] = { provider, shared: (links.get(key)?.size ?? 0) > 1, totals, rows, models, coverage, missing, reason };
    for (const [field, value] of Object.entries(totals ?? {})) {
      total[field] = typeof value === 'number' ? (total[field] ?? 0) + value : (total[field] ?? null);
    }
  }
  return { keys, total };
}

const defaultSessions = () => join(homedir(), '.claude', 'telemetry', 'sessions');

// The folder and each ancestor below the home (or temp) folder it sits in must not be a link, a
// dangling one included, or permissions and deletions could land outside it (F-1).
// shortcut: ancestors above the home or temp folder are trusted (macOS /var is a link); check them
// too if --dir is ever used outside both.
function refuseLink(path) {
  const stops = new Set([homedir(), tmpdir()].map(dir => resolve(dir)));
  for (let current = resolve(path); !stops.has(current); current = dirname(current)) {
    let stat = null;
    try { stat = lstatSync(current); } catch { /* not there yet */ }
    if (stat?.isSymbolicLink()) throw new Error(`${path}: refused: a link at ${current}`);
    if (dirname(current) === current) break;
  }
}

// DEC-5 retention: removes request files and orphaned temp files older than the given days, only
// where the module writes them (`<session>/<hash>.json[.<suffix>.tmp]`, F-2). Any link inside the
// folder stops the command before anything is removed.
const REQUEST_FILE = /^[0-9a-f]{64}\.json(\.[0-9a-z]+\.tmp)?$/;
function prune(dir, days) {
  if (!/^\d+$/.test(days ?? '')) throw new Error('Give --older-than <whole days>');
  refuseLink(dir);
  if (!existsSync(dir)) return 0;
  const cutoff = Date.now() - Number(days) * 86_400_000;
  const files = [];
  const walk = folder => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isSymbolicLink() || lstatSync(path).isSymbolicLink()) throw new Error(`${path}: refused: a link inside ${dir}`);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile() && REQUEST_FILE.test(entry.name) && UUID.test(basename(folder)) && dirname(folder) === dir
        && statSync(path).mtimeMs < cutoff) files.push(path);
    }
  };
  walk(dir);
  for (const path of files) rmSync(path);
  return files.length;
}

const usage = `Usage:
  node telemetry/telemetry.mjs import <task.md>... [--log <file>]
  node telemetry/telemetry.mjs usage <task.md>... [--log <file>] [--sidecars <dir>]
    [--codex-sessions <dir>] [--codex-home <dir>]
  node telemetry/telemetry.mjs report --session <id> [--sidecars <dir>]
  node telemetry/telemetry.mjs enable|disable [--dir <dir>]
  node telemetry/telemetry.mjs prune --older-than <days> [--dir <dir>]
  node telemetry/telemetry.mjs finding --task <path> --lane <lane> --phase <phase> --category <category>
    --severity <severity> --problem <text> --disposition <disposition> [--log <file>]
  node telemetry/telemetry.mjs finding --id <finding-id> [--disposition <d>]
    [--root-cause <text> --root-cause-status hypothesis|confirmed] [--log <file>]`;

function parseArgs(args) {
  const positional = [];
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    if (!args[index].startsWith('--')) { positional.push(args[index]); continue; }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${args[index]}\n${usage}`);
    options[args[index].slice(2)] = value;
    index += 1;
  }
  return { positional, options };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { positional: [command, ...files], options } = parseArgs(process.argv.slice(2));
    const explicitLog = options.log ? resolve(options.log) : undefined;
    if (command === 'import' && files.length) {
      importTasks(files, explicitLog);
    } else if (command === 'usage' && files.length) {
      usageTasks(files, explicitLog, options);
    } else if (command === 'report' && !files.length) {
      const rows = turnReport(usageSources(options).sidecars, options.session);
      console.table(rows.map(({ turn, first_at, agents, max_write, max_output, ...counts }) => ({
        turn: turn.slice(0, 8), first_at, agents: agents.join(','), ...counts,
        max_write: max_write && `${max_write.tokens} @${max_write.at}`,
        max_output: max_output && `${max_output.tokens} @${max_output.at}`,
      })));
    } else if (command === 'enable' && !files.length) {
      const dir = resolve(options.dir ?? defaultSessions());
      refuseLink(dir);
      makePrivateDir(dir);
      console.log(`Claude usage collection is on: ${dir} (owner-only).`);
    } else if (command === 'disable' && !files.length) {
      const dir = resolve(options.dir ?? defaultSessions());
      refuseLink(dir);
      rmSync(dir, { recursive: true, force: true });
      console.log(`Claude usage collection is off: removed ${dir}.`);
    } else if (command === 'prune' && !files.length) {
      const dir = resolve(options.dir ?? defaultSessions());
      console.log(`Removed ${prune(dir, options['older-than'])} file(s) older than ${options['older-than']} day(s) from ${dir}.`);
    } else if (command === 'finding' && !files.length) {
      const root = repositoryRoot(process.cwd());
      const logFile = explicitLog ?? defaultLog(root);
      const event = findingEvent(options, readLog(logFile), basename(root));
      appendEvents(logFile, [event]);
      console.log(`Recorded ${event.event_type} for ${event.finding_id} in ${logFile}.`);
    } else {
      throw new Error(usage);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
