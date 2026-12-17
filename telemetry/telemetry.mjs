import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const defaultLog = fileURLToPath(new URL('.local/events.jsonl', import.meta.url));
const verifyValues = ['yes', 'no', 'pending', 'unavailable'];
const reviewValues = ['yes', 'no', 'n/a'];

const known = value => (!value || value === 'unknown' ? null : value);
const eventId = parts => `evt-${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16)}`;

function base(type, id, project, taskId) {
  return { schema_version: 1, event_id: id, timestamp: new Date().toISOString(), event_type: type, project, task_id: taskId };
}

// Runs format: workflow-contract.md#runs. Packet format: workflow-contract.md#packet.
export function parseTask(text, taskId, project) {
  const events = [];
  const warnings = [];
  let inRuns = false;
  let ordinal = 0;
  text.split(/\r?\n/).forEach((line, index) => {
    const lineNumber = index + 1;
    if (line.trim() === 'Runs:') { inRuns = true; return; }
    const entry = inRuns && line.match(/^\s*- (.*)$/);
    if (inRuns && !entry) inRuns = false;
    if (entry) {
      // Malformed entries still take an ordinal so fixing one never shifts later event IDs.
      ordinal += 1;
      const fields = entry[1].split(' · ').map(field => field.trim());
      if (fields.length < 3 || fields.length > 4 || fields.some(field => !field)) {
        warnings.push({ line: lineNumber, message: `unrecognized Runs entry: ${entry[1]}` });
        return;
      }
      const [stage, run, outcome, evidence] = fields;
      const [vendor, ...rest] = run.split(/\s+/);
      const setting = rest.join(' ');
      const slash = setting.lastIndexOf('/');
      events.push({
        ...base('run_recorded', eventId(['run', project, taskId, ordinal, entry[1]]), project, taskId),
        stage,
        vendor,
        model: known(slash < 0 ? setting : setting.slice(0, slash)),
        effort: known(slash < 0 ? '' : setting.slice(slash + 1)),
        outcome,
        evidence_ref: known(evidence),
        usage_source: 'none',
      });
      return;
    }
    const firstPass = line.match(/First pass: verify ([^,\s]+), review ([^\s·]+)/);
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

export function appendEvents(logFile, events) {
  const seen = new Set();
  if (existsSync(logFile)) {
    readFileSync(logFile, 'utf8').split('\n').forEach((line, index) => {
      if (!line.trim()) return;
      try { seen.add(JSON.parse(line).event_id); } catch {
        throw new Error(`${logFile}:${index + 1}: corrupt log line; fix or remove it before importing`);
      }
    });
  }
  const fresh = events.filter(event => !seen.has(event.event_id) && seen.add(event.event_id));
  if (fresh.length) {
    mkdirSync(dirname(logFile), { recursive: true });
    appendFileSync(logFile, fresh.map(event => `${JSON.stringify(event)}\n`).join(''));
  }
  return fresh.length;
}

function repositoryRoot(file) {
  return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dirname(file), encoding: 'utf8' }).trim();
}

function importTasks(files, logFile) {
  let written = 0;
  let warned = 0;
  for (const file of files.map(path => resolve(path))) {
    const text = readFileSync(file, 'utf8');
    const root = repositoryRoot(file);
    const taskId = relative(root, file).split('\\').join('/');
    const { events, warnings } = parseTask(text, taskId, basename(root));
    for (const warning of warnings) console.error(`${file}:${warning.line}: ${warning.message}`);
    warned += warnings.length;
    written += appendEvents(logFile, events);
  }
  console.log(`Imported ${written} new events from ${files.length} task file(s) into ${logFile} (${warned} warning(s)).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const logAt = args.indexOf('--log');
  const logFile = logAt < 0 ? defaultLog : resolve(args[logAt + 1] ?? '');
  const files = args.filter((arg, index) => index > 0 && arg !== '--log' && index !== logAt + 1);
  try {
    if (args[0] !== 'import' || !files.length || (logAt >= 0 && !args[logAt + 1])) {
      throw new Error('Usage: node telemetry/telemetry.mjs import <task.md>... [--log <file>]');
    }
    importTasks(files, logFile);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
