import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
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
const eventId = parts => `evt-${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16)}`;

function base(type, id, project, taskId) {
  return { schema_version: 1, event_id: id, timestamp: new Date().toISOString(), event_type: type, project, task_id: taskId };
}

// Runs format: workflow-contract.md#runs. Packet format: workflow-contract.md#packet.
export function parseTask(text, taskId, project) {
  const events = [];
  const warnings = [];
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
        warnings.push({ line: lineNumber, message: `unrecognized Runs entry: ${body || '(empty)'}` });
        return;
      }
      // Count repeats of the same entry, so identical runs stay distinct and inserting another entry shifts no IDs.
      const occurrence = (occurrences.get(body) ?? 0) + 1;
      occurrences.set(body, occurrence);
      const [stage, run, outcome, evidence] = fields;
      const [vendor, ...rest] = run.split(/\s+/);
      const setting = rest.join(' ');
      const slash = setting.lastIndexOf('/');
      events.push({
        ...base('run_recorded', eventId(['run', project, taskId, body, occurrence]), project, taskId),
        stage,
        vendor,
        model: known(slash < 0 ? setting : setting.slice(0, slash)),
        effort: known(slash < 0 ? '' : setting.slice(slash + 1)),
        outcome,
        evidence_ref: safeEvidence(evidence),
        usage_source: 'none',
      });
      return;
    }
    const firstPass = inPacket && line.startsWith('Usage:') && line.match(/First pass: verify ([^,\s]+), review ([^\s·]+)/);
    if (!firstPass) return;
    const [, verify, review] = firstPass;
    if (!verifyValues.includes(verify) || !reviewValues.includes(review)) {
      warnings.push({ line: lineNumber, message: `unrecognized First pass values: verify ${verify}, review ${review}` });
      return;
    }
    events.push({
      ...base('first_pass_recorded', eventId(['first_pass', project, taskId, firstPass[0]]), project, taskId),
      first_pass_verify: verify,
      first_pass_review: review,
    });
  });
  return { events, warnings };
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
    mkdirSync(dirname(logFile), { recursive: true });
    appendFileSync(logFile, fresh.map(event => `${JSON.stringify(event)}\n`).join(''));
  }
  return fresh.length;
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

const usage = `Usage:
  node telemetry/telemetry.mjs import <task.md>... [--log <file>]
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
