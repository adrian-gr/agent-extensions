// Workflow telemetry (workflow-improvements/AI_WORKFLOW_TELEMETRY_AND_CONTINUOUS_IMPROVEMENT.md).
// Derives one flat row per agent run from logs Claude Code and Codex already keep, and stores the rows in a
// directory outside any repository. Nothing is written during the work: skills and task files carry no run
// records. No prompts, transcripts or code are stored: only identifiers, settings, counts and task paths.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { codexPrompt, kind, lines, walk } from './workflow-baseline.mjs';

const SCHEMA = 1;
export const RUN_COLUMNS = ['schema_version', 'run_id', 'parent_run_id', 'project', 'task_id', 'lane', 'phase', 'skill',
  'step', 'attempt', 'workflow_version', 'claude_code_version', 'vendor', 'model', 'effort', 'started_at', 'ended_at',
  'duration_s', 'outcome', 'input_tokens', 'cache_read_tokens', 'cache_write_tokens', 'output_tokens', 'reasoning_tokens',
  'requests', 'source', 'coverage'];
export const FINDING_COLUMNS = ['schema_version', 'finding_id', 'recorded_at', 'project', 'task_id', 'phase', 'category',
  'severity', 'problem', 'found_by_vendor', 'disposition', 'root_cause', 'root_cause_status'];
// One row per completed task, from its Packet (plugins/task/references/record.md#packet).
export const TASK_COLUMNS = ['schema_version', 'project', 'task_id', 'lane', 'candidate', 'first_pass_verify',
  'first_pass_review', 'spec_minutes', 'review_minutes', 'rework_minutes', 'imported_at'];
// Phase from a prompt's or skill argument's opening words (workflow-baseline.mjs kind()).
const PHASES = { implement: 'implementation', recovery: 'diagnosis', review: 'review', recheck: 'recheck', audit: 'audit' };
// The `engineering` skills that do the work of a `task` phase, so the two workflows can be compared.
const ENGINEERING_PHASES = { 'engineering:define': 'definition', 'engineering:investigate': 'investigation',
  'engineering:implement': 'implementation', 'engineering:code-check': 'review' };
// Phase of a skill that does task work, null for any other skill.
const taskPhase = skill => (skill.startsWith('task:') ? skill.slice(5) : ENGINEERING_PHASES[skill] ?? null);
const TOKENS = ['input_tokens','cache_read_tokens', 'cache_write_tokens', 'output_tokens', 'reasoning_tokens'];
// Design §4.2 categories; severity and disposition follow the workflow contract.
const CHOICES = {
  category: ['definition', 'investigation', 'implementation', 'verification', 'architecture-security',
    'review', 'context-skills', 'orchestration', 'environment-tooling'],
  severity: ['blocker', 'major', 'minor', 'nit'],
  disposition: ['open', 'fixed', 'disputed', 'deferred'],
  'root-cause-status': ['hypothesis', 'confirmed'],
  'found-by': ['claude', 'codex', 'human'],
};

// ---------- where things live
const configFile = () => process.env.AGENT_TELEMETRY_CONFIG ?? join(homedir(), '.agent-telemetry.json');

export function dataDir() {
  if (process.env.AGENT_TELEMETRY_DIR) return process.env.AGENT_TELEMETRY_DIR;
  try { return JSON.parse(readFileSync(configFile(), 'utf8')).dir; } catch {
    throw new Error('No telemetry directory configured. Run: node telemetry/telemetry.mjs config --dir <path outside any repository>');
  }
}

export function sources(options = {}) {
  return {
    claude: options['claude-dir'] ?? join(homedir(), '.claude', 'projects'),
    jobs: options['jobs-dir'] ?? join(homedir(), '.claude', 'plugins', 'data', 'codex-openai-codex', 'state'),
    codex: options['codex-dir'] ?? join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions'),
  };
}

function insideRepository(path) {
  let existing = path;
  while (!existsSync(existing) && dirname(existing) !== existing) existing = dirname(existing);
  try {
    return execFileSync('git', ['-C', existing, 'rev-parse', '--is-inside-work-tree'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() === 'true';
  } catch { return false; }
}

// The data stays the owner's (design §8). Windows: no inherited entries; only the user, SYSTEM and Administrators.
function makePrivateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform !== 'win32') return chmodSync(dir, 0o700);
  const sys = name => join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', name);
  const sid = execFileSync(sys('whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' }).match(/S-1-[\d-]+/)?.[0];
  if (!sid) throw new Error('could not read the current user SID');
  execFileSync(sys('icacls.exe'), [dir, '/inheritance:r', '/grant:r', `*${sid}:(OI)(CI)F`,
    '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F'], { stdio: 'ignore' });
}

export function configure(dir) {
  const target = resolve(dir);
  if (insideRepository(target)) throw new Error(`${target} is inside a Git repository; choose a directory outside any repository.`);
  if (!existsSync(target)) makePrivateDir(target);
  writeFileSync(configFile(), `${JSON.stringify({ dir: target })}\n`);
  return target;
}

// ---------- rows: append-only files, the latest row per id wins
const read = file => (existsSync(file) ? lines(file) : []);
export const latest = (rows, key) => [...new Map(rows.map(row => [typeof key === 'function' ? key(row) : row[key], row])).values()];
const taskKey = row => `${row.project}|${row.task_id}`;
const ordered = (row, columns) => Object.fromEntries(columns.map(column => [column, row[column] ?? null]));
const append = (file, rows) => {
  if (rows.length) appendFileSync(file, rows.map(row => `${JSON.stringify(row)}\n`).join(''), { mode: 0o600 });
  return rows.length;
};

// ---------- Claude: one run per skill invocation, one `main` run for requests no skill made, one per subagent
const iso = ms => (Number.isFinite(ms) ? new Date(ms).toISOString() : null);
const sum = values => (values.some(Number.isFinite) ? values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0) : null);
const texts = row => (typeof row.message?.content === 'string' ? [row.message.content]
  : (Array.isArray(row.message?.content) ? row.message.content : []).map(block => block.text ?? '').filter(Boolean));
const TASK_PATH = /(?:^|[\s"'`(])((?:[\w.-]+[\\/])*tasks[\\/][\w.-]+\.md)/;
export const taskPath = text => text?.match(TASK_PATH)?.[1].replaceAll('\\', '/') ?? null;
const stepOf = text => text?.match(/\b(step \d+|all|final|recheck|one cycle)\b/i)?.[1].toLowerCase() ?? null;

function laneOf(cwd, task) {
  try {
    return readFileSync(join(cwd, task), 'utf8')
      .match(/^\s*(?:-\s*)?Lane:\s*(lightweight|standard|controlled)\b/im)?.[1].toLowerCase() ?? null;
  } catch { return null; }
}

function claudeUsage(requests) {
  const u = requests.map(r => r.message.usage);
  const started = Date.parse(requests[0].timestamp);
  const ended = Date.parse(requests.at(-1).timestamp);
  return {
    input_tokens: sum(u.map(x => x.input_tokens)), cache_read_tokens: sum(u.map(x => x.cache_read_input_tokens)),
    cache_write_tokens: sum(u.map(x => x.cache_creation_input_tokens)), output_tokens: sum(u.map(x => x.output_tokens)),
    reasoning_tokens: sum(u.map(x => x.output_tokens_details?.thinking_tokens)), requests: requests.length,
    model: [...new Set(requests.map(r => r.message.model).filter(Boolean))].join('+') || null,
    effort: [...new Set(requests.map(r => r.effort).filter(Boolean))].join('+') || null,
    coverage: u.every(x => Number.isFinite(x.input_tokens) && Number.isFinite(x.output_tokens)) ? 'complete' : 'partial',
    started_at: iso(started), ended_at: iso(ended), duration_s: Number.isFinite(ended - started) ? Math.round((ended - started) / 1000) : null,
  };
}

// A file's requests, each counted once across all files (a resumed session repeats earlier entries).
function requestsOf(rows, seen) {
  const found = new Map();
  for (const row of rows) {
    const id = row.message?.id ?? row.requestId;
    if (row.type !== 'assistant' || !row.message?.usage || !id || (seen.has(id) && !found.has(id))) continue;
    seen.add(id);
    found.set(id, row);
  }
  return [...found.values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

// The one task a session works on, for runs that don't name it: follow-up turns, a definition that creates its file.
// Taken from the skill runs' arguments, else the first prompt, else the task files edited in the session of a skill
// that does task work (taskPhase).
// Several tasks at one level: null, as the work can't be told apart. `from` is when the task work starts.
function sessionTask(rows, runs, cwd) {
  const from = Math.min(...runs.filter(run => run.task_id || taskPhase(run.skill) !== null).map(run => run.t));
  const only = tasks => (new Set(tasks).size === 1 ? tasks[0] : null);
  const named = runs.map(run => run.task_id).filter(Boolean);
  if (named.length) return { task: only(named), from };
  const prompt = rows.find(row => row.type === 'user' && !row.isMeta && texts(row).length);
  const prompted = [...(prompt ? texts(prompt).join('\n') : '').matchAll(new RegExp(TASK_PATH, 'g'))].map(m => m[1].replaceAll('\\', '/'));
  if (prompted.length) return { task: only(prompted), from: -Infinity };
  if (!Number.isFinite(from)) return { task: null, from };
  const root = `${cwd.replaceAll('\\', '/')}/`.toLowerCase();
  const edited = rows.flatMap(row => (Array.isArray(row.message?.content) ? row.message.content : []))
    .filter(block => block.type === 'tool_use' && ['Edit', 'Write'].includes(block.name))
    .map(block => String(block.input?.file_path ?? '').replaceAll('\\', '/'))
    .filter(path => path.toLowerCase().startsWith(root)).map(path => path.slice(root.length))
    .filter(path => /^tasks\/[\w.-]+\.md$/.test(path) && !/template/i.test(path));
  return { task: only(edited), from };
}

export function claudeRuns(file, seen = new Set()) {
  const rows = lines(file);
  const session = basename(file, '.jsonl');
  const cwd = rows.find(row => row.cwd)?.cwd ?? '';
  const base = { vendor: 'claude', source: 'claude-transcript', project: basename(cwd.replaceAll('\\', '/')) || null,
    claude_code_version: rows.findLast(row => row.version)?.version ?? null };
  const invocations = [];
  const args = []; // slash-command args and Skill tool args, matched to invocations by skill name
  const versions = []; // "Base directory for this skill: …/cache/<marketplace>/<plugin>/<version>/skills/<dir>"
  for (const row of rows) {
    const t = Date.parse(row.timestamp);
    if (row.invokedSkill?.name) invocations.push({ skill: row.invokedSkill.name, t });
    for (const block of Array.isArray(row.message?.content) ? row.message.content : []) {
      if (block.type === 'tool_use' && block.name === 'Skill') args.push({ skill: block.input?.skill, text: block.input?.args ?? '', t });
    }
    for (const text of texts(row)) {
      const command = text.match(/<command-name>\/?([^<]+)<\/command-name>[\s\S]*?<command-args>([\s\S]*?)<\/command-args>/);
      if (command) args.push({ skill: command[1].trim(), text: command[2], t });
      const loaded = text.match(/Base directory for this skill: .*?[\\/]cache[\\/][^\\/]+[\\/]([^\\/]+)[\\/]([^\\/]+)[\\/]skills[\\/]([^\\/\s]+)/);
      if (loaded) versions.push({ skill: `${loaded[1]}:${loaded[3]}`, version: `${loaded[1]}@${loaded[2]}`, t });
    }
  }
  const runs = invocations.map((inv, n) => {
    const given = args.filter(a => a.skill === inv.skill && a.t <= inv.t + 1000).at(-1)?.text ?? '';
    const task = taskPath(given);
    return { ...base, run_id: `claude:${session}:${n + 1}`, skill: inv.skill, t: inv.t,
      phase: taskPhase(inv.skill) ?? PHASES[kind(given)] ?? null, task_id: task, step: stepOf(given),
      lane: task ? laneOf(cwd, task) : null,
      workflow_version: versions.find(v => v.skill === inv.skill && v.t >= inv.t - 1000)?.version ?? null };
  });
  const main = { ...base, run_id: `claude:${session}:main` };
  const owner = request => runs.filter(run => run.skill === request.attributionSkill && run.t <= Date.parse(request.timestamp)).at(-1) ?? main;
  const groups = new Map();
  for (const request of requestsOf(rows, seen)) {
    const run = owner(request);
    groups.set(run, [...(groups.get(run) ?? []), request]);
  }
  const { task, from } = sessionTask(rows, runs, cwd);
  if (task) {
    const lane = laneOf(cwd, task);
    // `main` is one row, so it counts for the task only when all of it came after the task work started.
    const mainStart = Date.parse(groups.get(main)?.[0].timestamp);
    for (const run of runs) if (!run.task_id && run.t >= from) Object.assign(run, { task_id: task, lane });
    if (mainStart >= from) Object.assign(main, { task_id: task, lane });
  }
  const out = [...groups].map(([run, requests]) => ({ ...run, ...claudeUsage(requests) }));
  for (const sub of walk(join(dirname(file), session, 'subagents')).filter(path => /agent-[^\\/]+\.jsonl$/.test(path))) {
    const requests = requestsOf(lines(sub), seen);
    if (!requests.length) continue;
    let meta = {};
    try { meta = JSON.parse(readFileSync(sub.replace(/\.jsonl$/, '.meta.json'), 'utf8')); } catch { /* no metadata */ }
    const parent = runs.filter(run => run.t <= Date.parse(requests[0].timestamp)).at(-1) ?? main;
    out.push({ ...base, run_id: `claude:${session}:${basename(sub, '.jsonl')}`, parent_run_id: parent.run_id,
      skill: meta.agentType ?? null, phase: 'subagent', task_id: parent.task_id, step: parent.step, lane: parent.lane,
      workflow_version: parent.workflow_version, ...claudeUsage(requests) });
  }
  return out;
}

// ---------- Codex: one run per rollout Claude Code started; job state, while the plugin keeps it, names the parent

function codexJobs(dir) {
  const jobs = new Map();
  const list = path => { try { return readdirSync(path); } catch { return []; } };
  for (const workspace of list(dir)) {
    const files = [join(dir, workspace, 'state.json'),
      ...list(join(dir, workspace, 'jobs')).filter(name => name.endsWith('.json')).map(name => join(dir, workspace, 'jobs', name))];
    for (const file of files) {
      let data;
      try { data = JSON.parse(readFileSync(file, 'utf8')); } catch { continue; }
      for (const job of data.jobs ?? [data]) if (job?.threadId) jobs.set(job.threadId, { ...jobs.get(job.threadId), ...job });
    }
  }
  return jobs;
}

export function codexRun(file, jobs, claude) {
  const rows = lines(file);
  const meta = rows.find(row => row.type === 'session_meta')?.payload;
  if (!meta?.id || meta.originator !== 'Claude Code') return null;
  const prompt = codexPrompt(rows); // read for phase, task and step only; never stored
  const settings = rows.find(row => row.type === 'turn_context')?.payload ?? {};
  const total = rows.findLast(row => row.payload?.type === 'token_count' && row.payload.info?.total_token_usage)?.payload.info.total_token_usage;
  const end = rows.findLast(row => ['task_complete', 'turn_aborted'].includes(row.payload?.type));
  const job = jobs.get(meta.id);
  const started = Date.parse(meta.timestamp);
  const ended = Date.parse(end?.timestamp ?? rows.at(-1)?.timestamp);
  const parent = job?.sessionId ? claude.filter(run => run.run_id.startsWith(`claude:${job.sessionId}:`)
    && !run.run_id.includes(':agent-') && Date.parse(run.started_at) <= started).sort((a, b) => a.started_at.localeCompare(b.started_at)).at(-1) : undefined;
  const task = taskPath(prompt) ?? taskPath(job?.summary);
  const cwd = meta.cwd ?? '';
  const n = value => (Number.isSafeInteger(value) && value >= 0 ? value : null);
  const input = n(total?.input_tokens);
  const cached = n(total?.cached_input_tokens);
  return {
    vendor: 'codex', source: 'codex-rollout', run_id: `codex:${meta.id}`, parent_run_id: parent?.run_id ?? null,
    project: basename(cwd.replaceAll('\\', '/')) || null, task_id: task, lane: task ? laneOf(cwd, task) : null,
    phase: PHASES[kind(prompt)] ?? null, skill: 'codex-companion', step: stepOf(prompt),
    workflow_version: parent?.workflow_version ?? null, model: settings.model ?? null, effort: settings.effort ?? null,
    started_at: iso(started), ended_at: iso(ended), duration_s: Number.isFinite(ended - started) ? Math.round((ended - started) / 1000) : null,
    outcome: job?.status ?? (end ? (end.payload.type === 'task_complete' ? 'completed' : 'aborted') : null),
    // Codex reports cached input inside input, and reasoning inside output: split so the columns don't overlap.
    input_tokens: input !== null && cached !== null ? input - cached : input, cache_read_tokens: cached, cache_write_tokens: null,
    output_tokens: n(total?.output_tokens), reasoning_tokens: n(total?.reasoning_output_tokens), requests: null,
    coverage: total ? 'complete' : 'missing',
  };
}

// ---------- collect, attempts, report, export
// Reads every log each time: a request repeated by a resumed session belongs to the session that started first,
// which only holds if that session's file is read too. Ordered by first timestamp (then path), never by mtime.
const firstTime = file => readFileSync(file, 'utf8').match(/"timestamp":"([^"]+)"/)?.[1] ?? '';
export function collect(src) {
  const seen = new Set();
  const sessions = walk(src.claude).filter(file => !/[\\/]subagents[\\/]/.test(file))
    .map(file => [firstTime(file), file]).sort(([a, x], [b, y]) => a.localeCompare(b) || x.localeCompare(y)).map(([, file]) => file);
  const claude = sessions.flatMap(file => claudeRuns(file, seen));
  const jobs = codexJobs(src.jobs);
  const codex = walk(src.codex).filter(file => /rollout-[^\\/]*\.jsonl$/.test(file))
    .map(file => codexRun(file, jobs, claude)).filter(Boolean);
  return [...claude, ...codex].map(run => ordered({ ...run, schema_version: SCHEMA }, RUN_COLUMNS));
}

// A value once known is kept: host data disappears over time (pruned job state, moved task files),
// so a later collect may see less, and its nulls must not erase what an earlier one stored. A Claude run's task is
// the exception: it comes from the transcript itself, and a session that moves on to a second task loses it.
export function store(dir, runs) {
  const file = join(dir, 'runs.jsonl');
  const known = new Map(latest(read(file), 'run_id').map(run => [run.run_id, run]));
  const merged = runs.map(run => {
    const previous = known.get(run.run_id);
    const dropped = run.vendor === 'claude' && !run.task_id ? ['task_id', 'lane'] : [];
    return previous ? ordered(Object.fromEntries(RUN_COLUMNS.map(c => [c, run[c] ?? (dropped.includes(c) ? null : previous[c])])), RUN_COLUMNS) : run;
  });
  return append(file, merged.filter(run => !known.has(run.run_id) || JSON.stringify(known.get(run.run_id)) !== JSON.stringify(run)));
}

// attempt: the nth run of the same task, phase, step and vendor, so retries and corrections can be counted.
// A codex-collaborator run continues the phase that called it, and the Codex job it starts is counted itself.
export function withAttempts(runs) {
  const counts = new Map();
  return [...runs].sort((a, b) => String(a.started_at).localeCompare(String(b.started_at))).map(run => {
    if (!run.task_id || !run.phase || run.phase === 'subagent' || run.skill?.startsWith('codex-collaborator:')) return { ...run, attempt: null };
    const key = [run.project, run.task_id, run.phase, run.step, run.vendor].join('|');
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return { ...run, attempt: counts.get(key) };
  });
}

export const loadRuns = dir => withAttempts(latest(read(join(dir, 'runs.jsonl')), 'run_id'));
export const loadFindings = dir => latest(read(join(dir, 'findings.jsonl')), 'finding_id');
export const loadTasks = dir => latest(read(join(dir, 'tasks.jsonl')), taskKey);

export function finding(dir, options) {
  const check = (name, required) => {
    const value = options[name]?.trim();
    if (!value) { if (required) throw new Error(`Missing --${name}`); return null; }
    if (CHOICES[name] && !CHOICES[name].includes(value)) throw new Error(`Invalid --${name} ${value}; use one of: ${CHOICES[name].join(', ')}`);
    if (value.length > 200) throw new Error(`--${name} is longer than 200 characters; keep it short`);
    return value;
  };
  let row;
  if (options.id) {
    const previous = loadFindings(dir).find(item => item.finding_id === options.id);
    if (!previous) throw new Error(`Unknown finding ${options.id}`);
    const cause = check('root-cause', false);
    const status = check('root-cause-status', Boolean(cause));
    const disposition = check('disposition', false);
    if (!cause && !disposition) throw new Error('Give --disposition or --root-cause with --root-cause-status');
    row = { ...previous, disposition: disposition ?? previous.disposition, root_cause: cause ?? previous.root_cause,
      root_cause_status: status ?? previous.root_cause_status };
  } else {
    row = { finding_id: `finding-${randomUUID()}`, project: check('project', false), task_id: check('task', true),
      phase: check('phase', true), category: check('category', true), severity: check('severity', true),
      problem: check('problem', true), found_by_vendor: check('found-by', false), disposition: check('disposition', true) };
  }
  row = ordered({ ...row, schema_version: SCHEMA, recorded_at: new Date().toISOString() }, FINDING_COLUMNS);
  append(join(dir, 'findings.jsonl'), [row]);
  return row;
}

// "Human minutes:" parts, in any order; a part left out is unknown (null), not 0. Anything else is reported, not dropped.
function humanMinutes(packet) {
  const text = packet.match(/Human minutes:[ \t]*([^\r\n]*)/)?.[1].trim() ?? '';
  if (!text || /^not recorded\b/.test(text)) return {};
  if (!/^(spec|review|rework) \d+( \/ (spec|review|rework) \d+)*$/.test(text)) {
    return { warning: `Human minutes "${text.slice(0, 60)}" not imported; write the parts you know, for example "review 120" or "spec 10 / review 5 / rework 0"` };
  }
  return Object.fromEntries([...text.matchAll(/(\w+) (\d+)/g)].map(m => [m[1], Number(m[2])]));
}

// A completed task's Packet: Candidate, First pass and Human minutes. Nothing else of the task file is stored.
export function importTask(dir, file) {
  const path = resolve(file);
  // shortcut: task files sit directly in <project>/tasks/, as taskPath() assumes; widen both together if that changes.
  if (basename(dirname(path)) !== 'tasks') throw new Error(`${file} is not in a tasks/ folder`);
  const root = dirname(dirname(path));
  const task = `tasks/${basename(path)}`;
  const packet = readFileSync(path, 'utf8').split(/^(?=## )/m).find(section => /^## Packet\b/.test(section));
  if (!packet) throw new Error(`${file} has no Packet; import a task once it is complete`);
  const pass = packet.match(/^First pass: verify ([^,\s]+), review (\S+)/m);
  if (pass && (!['yes', 'no', 'pending', 'unavailable'].includes(pass[1]) || !['yes', 'no', 'n/a'].includes(pass[2]))) {
    throw new Error(`${file}: unrecognized First pass values "${pass[0]}"`);
  }
  const minutes = humanMinutes(packet);
  const row = ordered({ schema_version: SCHEMA, project: basename(root), task_id: task,
    lane: laneOf(root, task) ?? packet.match(/^## Packet:.*—\s*(lightweight|standard|controlled)\b/im)?.[1].toLowerCase() ?? null,
    candidate: packet.match(/^Candidate: ([0-9a-f]{7,40})\b/m)?.[1] ?? null,
    first_pass_verify: pass?.[1] ?? null, first_pass_review: pass?.[2] ?? null,
    spec_minutes: minutes.spec, review_minutes: minutes.review, rework_minutes: minutes.rework }, TASK_COLUMNS);
  const tasksFile = join(dir, 'tasks.jsonl');
  const known = loadTasks(dir).find(item => taskKey(item) === taskKey(row));
  const same = known && TASK_COLUMNS.every(c => c === 'imported_at' || known[c] === row[c]);
  if (!same) append(tasksFile, [{ ...row, imported_at: new Date().toISOString() }]);
  return { row, written: !same, warning: minutes.warning ? `${file}: ${minutes.warning}` : null };
}

const median = values => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
};

// Markdown table of sums per group, with run count, complete-coverage count and medians (design §5).
export function table(rows, keys, total = null) {
  const groups = new Map();
  for (const row of rows) {
    const key = keys.map(k => row[k] ?? '—').join('\u0000');
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const head = [...keys, 'runs', 'complete', ...TOKENS.map(t => t.replace('_tokens', '')), 'median_output', 'median_s', ...(total ? ['share_output'] : [])];
  const body = [...groups].map(([key, group]) => {
    const output = sum(group.map(r => r.output_tokens));
    return [...key.split('\u0000'), group.length, group.filter(r => r.coverage === 'complete').length,
      ...TOKENS.map(t => sum(group.map(r => r[t])) ?? '—'), median(group.map(r => r.output_tokens)) ?? '—',
      median(group.map(r => r.duration_s)) ?? '—',
      ...(total ? [output === null ? '—' : `${Math.round((100 * output) / (total(group[0]) || 1))}%`] : [])];
  });
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...body.map(cells => `| ${cells.join(' | ')} |`)].join('\n');
}

export function report(dir, options = {}) {
  const inWindow = row => (!options.since || String(row.started_at ?? row.recorded_at) >= options.since)
    && (!options.until || String(row.started_at ?? row.recorded_at) < options.until);
  const forTask = row => !options.task || (row.task_id && options.task.replaceAll('\\', '/').endsWith(row.task_id));
  const allRuns = loadRuns(dir);
  const runs = allRuns.filter(row => inWindow(row) && forTask(row));
  const findings = loadFindings(dir).filter(row => inWindow(row) && forTask(row));
  // A task falls in the window of its last run (else of its import), and its cost counts all its runs.
  const lastRun = task => allRuns.filter(r => taskKey(r) === taskKey(task)).map(r => r.ended_at).filter(Boolean).sort().at(-1);
  const tasks = loadTasks(dir).filter(row => forTask(row) && inWindow({ started_at: lastRun(row) ?? row.imported_at }));
  const vendorOutput = vendor => sum(runs.filter(r => r.vendor === vendor).map(r => r.output_tokens)) ?? 0;
  const sections = [
    `# Workflow telemetry\n\n${runs.length} runs, ${runs.filter(r => r.coverage === 'complete').length} with complete usage; ${findings.length} findings. Token columns are per provider: never add Claude and Codex rows.`,
    `## By task\n\n${table(runs.filter(r => r.task_id), ['project', 'task_id', 'lane', 'vendor'])}`,
    `## By phase (share of the vendor's output)\n\n${table(runs, ['vendor', 'phase'], row => vendorOutput(row.vendor))}`,
    `## By model and effort\n\n${table(runs, ['vendor', 'model', 'effort'])}`,
    `## Repeated runs (attempt > 1)\n\n${table(runs.filter(r => r.attempt > 1), ['task_id', 'phase', 'step', 'vendor'])}`,
    `## Completed tasks (imported Packets)\n\n${taskTable(tasks, allRuns)}`,
    ...(options.by ? [`## By ${options.by}\n\n${table(runs, [options.by, 'vendor'])}`] : []),
    `## Findings\n\n${findingTable(findings, ['category', 'severity'])}\n\n${findingTable(findings, ['found_by_vendor', 'disposition'])}`,
  ];
  return sections.join('\n\n');
}

// Per lane: first-pass rates over the tasks that report yes or no, human minutes, and each vendor's output per task.
function taskTable(tasks, runs) {
  const output = (task, vendor) => sum(runs.filter(r => r.vendor === vendor && taskKey(r) === taskKey(task)).map(r => r.output_tokens));
  const known = (group, column) => group.filter(t => ['yes', 'no'].includes(t[column]));
  const groups = new Map();
  for (const task of tasks) groups.set(task.lane ?? '—', [...(groups.get(task.lane ?? '—') ?? []), task]);
  const head = ['lane', 'tasks', 'verify_yes', 'verify_known', 'review_yes', 'review_known', 'median_human_min',
    'median_claude_output', 'median_codex_output'];
  const body = [...groups].map(([lane, group]) => [lane, group.length,
    known(group, 'first_pass_verify').filter(t => t.first_pass_verify === 'yes').length, known(group, 'first_pass_verify').length,
    known(group, 'first_pass_review').filter(t => t.first_pass_review === 'yes').length, known(group, 'first_pass_review').length,
    median(group.map(t => sum([t.spec_minutes, t.review_minutes, t.rework_minutes]))) ?? '—',
    median(group.map(t => output(t, 'claude'))) ?? '—', median(group.map(t => output(t, 'codex'))) ?? '—']);
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...body.map(cells => `| ${cells.join(' | ')} |`)].join('\n');
}

function findingTable(rows, keys) {
  const counts = new Map();
  for (const row of rows) { const key = keys.map(k => row[k] ?? '—').join(' | '); counts.set(key, (counts.get(key) ?? 0) + 1); }
  return [`| ${keys.join(' | ')} | findings |`, `|${keys.map(() => '---').join('|')}|---|`, ...[...counts].map(([k, n]) => `| ${k} | ${n} |`)].join('\n');
}

const csvCell = value => (value === null || value === undefined ? '' : /[",\n\r]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));
export const csv = (rows, columns) => [columns.join(','), ...rows.map(row => columns.map(c => csvCell(row[c])).join(','))].join('\r\n') + '\r\n';

export function exportCsv(dir, out = dir) {
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'runs.csv'), csv(loadRuns(dir), RUN_COLUMNS));
  writeFileSync(join(out, 'findings.csv'), csv(loadFindings(dir), FINDING_COLUMNS));
  writeFileSync(join(out, 'tasks.csv'), csv(loadTasks(dir), TASK_COLUMNS));
  return [join(out, 'runs.csv'), join(out, 'findings.csv'), join(out, 'tasks.csv')];
}

// ---------- command line
const usage = `Usage:
  node telemetry/telemetry.mjs config [--dir <path outside any repository>]
  node telemetry/telemetry.mjs collect [--claude-dir <dir>] [--codex-dir <dir>] [--jobs-dir <dir>]
  node telemetry/telemetry.mjs finding --task <path> --phase <phase> --category <c> --severity <s> --problem <text>
    --disposition <d> [--found-by claude|codex|human] [--project <name>]
  node telemetry/telemetry.mjs finding --id <finding-id> [--disposition <d>] [--root-cause <text> --root-cause-status <s>]
  node telemetry/telemetry.mjs import <tasks/task.md>...
  node telemetry/telemetry.mjs report [--task <path>] [--since YYYY-MM-DD] [--until YYYY-MM-DD] [--by <column>]
  node telemetry/telemetry.mjs export [--out <dir>]`;

function parseArgs(args) {
  const [command, ...rest] = args;
  const options = {};
  const files = [];
  for (let i = 0; i < rest.length; i += 1) {
    if (!rest[i].startsWith('--')) { files.push(rest[i]); continue; }
    if (rest[i + 1] === undefined || rest[i + 1].startsWith('--')) throw new Error(usage);
    options[rest[i].slice(2)] = rest[i + 1];
    i += 1;
  }
  if (files.length && command !== 'import') throw new Error(usage);
  return { command, options, files };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { command, options, files } = parseArgs(process.argv.slice(2));
    if (command === 'config') {
      console.log(options.dir ? `Telemetry directory: ${configure(options.dir)}` : `Telemetry directory: ${dataDir()}`);
    } else if (command === 'collect') {
      const dir = dataDir();
      const runs = collect(sources(options));
      console.log(`Read ${runs.length} runs; ${store(dir, runs)} new or changed, written to ${join(dir, 'runs.jsonl')}.`);
    } else if (command === 'finding') {
      const row = finding(dataDir(), options);
      console.log(`Recorded ${row.finding_id}.`);
    } else if (command === 'import' && files.length) {
      const dir = dataDir();
      let written = 0;
      for (const file of files) {
        try {
          const result = importTask(dir, file);
          written += result.written ? 1 : 0;
          if (result.warning) console.error(`Warning: ${result.warning}`);
        } catch (error) {
          // A task without a Packet isn't complete yet: skip it, so `import tasks/*.md` works.
          console.error(error.message);
          if (!/has no Packet/.test(error.message)) process.exitCode = 1;
        }
      }
      console.log(`Imported ${written} new or changed task(s) into ${join(dir, 'tasks.jsonl')}.`);
    } else if (command === 'report') {
      console.log(report(dataDir(), options));
    } else if (command === 'export') {
      console.log(`Wrote ${exportCsv(dataDir(), options.out ? resolve(options.out) : undefined).join(', ')}.`);
    } else {
      throw new Error(usage);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
