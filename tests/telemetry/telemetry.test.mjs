import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, appendFileSync, existsSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import test from 'node:test';
import {
  RUN_COLUMNS, TASK_COLUMNS, collect, configure, csv, exportCsv, finding, importTask, loadFindings, loadRuns, loadTasks, report, store,
} from '../../telemetry/telemetry.mjs';

const SECRET = 'PROMPT-SECRET-never-stored';
const S1 = '11111111-1111-4111-8111-111111111111';
const TH1 = '01aaaaaa-0000-7000-8000-000000000001';
const TH2 = '01aaaaaa-0000-7000-8000-000000000002';
const TH3 = '01aaaaaa-0000-7000-8000-000000000003';
const at = minute => new Date(Date.UTC(2026, 11, 19, 10, minute)).toISOString();
const jsonl = (file, rows) => { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, rows.map(r => `${JSON.stringify(r)}\n`).join('')); };

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'telemetry-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const usage = (input, output, thinking) => ({ input_tokens: input, output_tokens: output, cache_read_input_tokens: 100,
  cache_creation_input_tokens: 5, output_tokens_details: { thinking_tokens: thinking } });
const request = (id, minute, skill, u, extra = {}) => ({ type: 'assistant', timestamp: at(minute), requestId: `req-${id}`,
  attributionSkill: skill, effort: 'medium', version: '2.1.352', cwd: extra.cwd,
  message: { id: `msg-${id}`, model: 'claude-opus-5-5', usage: u, content: extra.content ?? [] } });

// A project with a task file, one Claude session (three skill runs, unattributed work, a subagent), Codex rollouts and job state.
function fixture(t) {
  const root = scratch(t);
  const project = join(root, 'demo-project');
  mkdirSync(join(project, 'tasks'), { recursive: true });
  writeFileSync(join(project, 'tasks', 't1.md'), '# T1\n\nLane: Standard   Base: abc\n');
  const claude = join(root, 'claude');
  const session = join(claude, 'demo', `${S1}.jsonl`);
  jsonl(session, [
    { type: 'user', timestamp: at(0), cwd: project, message: { content: `<command-name>/task:investigation</command-name>\n<command-args>tasks/t1.md ${SECRET}</command-args>` } },
    { type: 'user', timestamp: at(0), cwd: project, invokedSkill: { name: 'task:investigation' } },
    { type: 'user', timestamp: at(0), cwd: project, isMeta: true, message: { content: [{ type: 'text', text: 'Base directory for this skill: C:\\u\\.claude\\plugins\\cache\\mkt\\task\\1.2.3\\skills\\investigation\n\n# Investigate' }] } },
    request('a', 1, 'task:investigation', usage(1, 10, 4), { cwd: project }),
    request('a', 1, 'task:investigation', usage(1, 10, 4), { cwd: project }), // the same request in a second row
    request('b', 2, undefined, usage(2, 20, 0), { cwd: project }),
    request('c', 3, undefined, usage(1, 1, 0), { cwd: project, content: [{ type: 'tool_use', name: 'Skill', input: { skill: 'task:implementation', args: 'tasks/t1.md step 1' } }] }),
    { type: 'user', timestamp: at(3), cwd: project, invokedSkill: { name: 'task:implementation' } },
    request('d', 4, 'task:implementation', usage(3, 30, 0), { cwd: project }),
    { type: 'user', timestamp: at(10), cwd: project, message: { content: '<command-name>/task:implementation</command-name><command-args>tasks/t1.md step 1</command-args>' } },
    { type: 'user', timestamp: at(10), cwd: project, invokedSkill: { name: 'task:implementation' } },
    request('e', 11, 'task:implementation', usage(4, 40, 0), { cwd: project }),
  ]);
  const agent = join(claude, 'demo', S1, 'subagents', 'agent-x1');
  jsonl(`${agent}.jsonl`, [request('f', 5, undefined, usage(5, 50, 0))]);
  writeFileSync(`${agent}.meta.json`, JSON.stringify({ agentType: 'Explore' }));

  const codex = join(root, 'codex');
  const rollout = (thread, originator, rows) => jsonl(join(codex, '2026', '12', '19', `rollout-2026-12-19T10-06-00-${thread}.jsonl`), [
    { type: 'session_meta', timestamp: at(6), payload: { id: thread, timestamp: at(6), cwd: project, originator } }, ...rows]);
  rollout(TH1, 'Claude Code', [
    { type: 'turn_context', timestamp: at(6), payload: { model: 'gpt-x', effort: 'high' } },
    { type: 'response_item', timestamp: at(6), payload: { type: 'message', role: 'user', content: [{ text: `Read-only: review tasks/t1.md step 1. ${SECRET}` }] } },
    { type: 'event_msg', timestamp: at(8), payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 100, cached_input_tokens: 60, output_tokens: 20, reasoning_output_tokens: 5 } } } },
    { type: 'event_msg', timestamp: at(9), payload: { type: 'task_complete' } },
  ]);
  rollout(TH2, 'Claude Code', [
    { type: 'response_item', timestamp: at(6), payload: { type: 'message', role: 'user', content: [{ text: 'Implement tasks/t1.md step 2' }] } },
  ]);
  rollout(TH3, 'codex_cli_rs', []);
  const jobs = join(root, 'jobs');
  mkdirSync(join(jobs, 'demo-abc', 'jobs'), { recursive: true });
  writeFileSync(join(jobs, 'demo-abc', 'jobs', 'task-1.json'), JSON.stringify({ threadId: TH1, sessionId: S1, status: 'completed', summary: SECRET }));
  return { root, project, session, src: { claude, codex, jobs } };
}

const byId = runs => Object.fromEntries(runs.map(run => [run.run_id, run]));

test('Claude: one run per skill invocation, unattributed requests in main, subagent under the active run', t => {
  const { src, project } = fixture(t);
  const runs = byId(collect(src));
  const inv = runs[`claude:${S1}:1`];
  assert.deepEqual([inv.phase, inv.task_id, inv.lane, inv.workflow_version, inv.project], ['investigation', 'tasks/t1.md', 'standard', 'task@1.2.3', basename(project)]);
  assert.deepEqual([inv.requests, inv.input_tokens, inv.output_tokens, inv.reasoning_tokens, inv.cache_read_tokens], [1, 1, 10, 4, 100]);
  assert.deepEqual([runs[`claude:${S1}:main`].requests, runs[`claude:${S1}:main`].output_tokens], [2, 21]);
  assert.deepEqual([runs[`claude:${S1}:2`].step, runs[`claude:${S1}:2`].output_tokens, runs[`claude:${S1}:3`].output_tokens], ['step 1', 30, 40]);
  const agent = runs[`claude:${S1}:agent-x1`];
  assert.deepEqual([agent.parent_run_id, agent.skill, agent.phase, agent.task_id], [`claude:${S1}:2`, 'Explore', 'subagent', 'tasks/t1.md']);
});

test('Codex: Claude Code rollouts only, cached input split out, parent from job state, missing usage stays null', t => {
  const { src } = fixture(t);
  const runs = byId(collect(src));
  const job = runs[`codex:${TH1}`];
  assert.deepEqual([job.phase, job.task_id, job.step, job.model, job.effort, job.outcome, job.parent_run_id],
    ['review', 'tasks/t1.md', 'step 1', 'gpt-x', 'high', 'completed', `claude:${S1}:2`]);
  assert.deepEqual([job.input_tokens, job.cache_read_tokens, job.output_tokens, job.reasoning_tokens, job.coverage], [40, 60, 20, 5, 'complete']);
  const bare = runs[`codex:${TH2}`];
  assert.deepEqual([bare.phase, bare.coverage, bare.input_tokens, bare.output_tokens, bare.parent_run_id], ['implementation', 'missing', null, null, null]);
  assert.equal(runs[`codex:${TH3}`], undefined);
});

test('store is idempotent; a grown session appends one row and the latest wins; attempts count repeats', t => {
  const { src, session } = fixture(t);
  const dir = scratch(t);
  assert.equal(store(dir, collect(src)), 7);
  assert.equal(store(dir, collect(src)), 0);
  appendFileSync(session, `${JSON.stringify(request('g', 12, 'task:implementation', usage(1, 5, 0)))}\n`);
  assert.equal(store(dir, collect(src)), 1);
  const runs = byId(loadRuns(dir));
  assert.equal(runs[`claude:${S1}:3`].output_tokens, 45);
  assert.deepEqual([runs[`claude:${S1}:2`].attempt, runs[`claude:${S1}:3`].attempt, runs[`claude:${S1}:main`].attempt], [1, 2, null]);
  const stored = readFileSync(join(dir, 'runs.jsonl'), 'utf8');
  assert.ok(!stored.includes(SECRET), 'no prompt, argument or job summary text is stored');
  assert.deepEqual(Object.keys(JSON.parse(stored.split('\n')[0])), RUN_COLUMNS);
});

test('config refuses a directory inside a Git repository and saves one outside', t => {
  const root = scratch(t);
  process.env.AGENT_TELEMETRY_CONFIG = join(root, 'config.json');
  t.after(() => delete process.env.AGENT_TELEMETRY_CONFIG);
  assert.throws(() => configure(join(process.cwd(), 'telemetry', 'data')), /inside a Git repository/);
  assert.equal(existsSync(join(root, 'config.json')), false);
  const dir = configure(join(root, 'data'));
  assert.ok(existsSync(dir));
  assert.equal(JSON.parse(readFileSync(join(root, 'config.json'), 'utf8')).dir, dir);
});

test('findings: validated, updates append and the latest wins', t => {
  const dir = scratch(t);
  const base = { task: 'tasks/t1.md', phase: 'review', category: 'verification', severity: 'major', problem: 'Edge case untested', disposition: 'open', 'found-by': 'codex' };
  assert.throws(() => finding(dir, { ...base, category: 'nope' }), /Invalid --category/);
  assert.equal(existsSync(join(dir, 'findings.jsonl')), false);
  const { finding_id } = finding(dir, base);
  finding(dir, { id: finding_id, disposition: 'fixed' });
  assert.throws(() => finding(dir, { id: finding_id, 'root-cause': 'No test mapped' }), /Missing --root-cause-status/);
  const [row] = loadFindings(dir);
  assert.deepEqual([row.disposition, row.found_by_vendor, row.category], ['fixed', 'codex', 'verification']);
});

test('report groups by any column with counts and coverage; export writes CSV with fixed columns', t => {
  const dir = scratch(t);
  const run = (id, version, output) => Object.fromEntries(RUN_COLUMNS.map(c => [c, null]).concat(Object.entries({
    schema_version: 1, run_id: id, vendor: 'claude', phase: 'review', task_id: 'tasks/t1.md', workflow_version: version,
    started_at: at(id.length), output_tokens: output, coverage: 'complete' })));
  writeFileSync(join(dir, 'runs.jsonl'), [run('a', 'task@1.0.0', 10), run('bb', 'task@1.1.0', 6), run('ccc', 'task@1.1.0', 4)]
    .map(r => `${JSON.stringify(r)}\n`).join(''));
  const text = report(dir, { by: 'workflow_version' });
  assert.match(text, /\| task@1\.0\.0 \| claude \| 1 \| 1 \|/);
  assert.match(text, /\| task@1\.1\.0 \| claude \| 2 \| 2 \|/);
  assert.match(report(dir, { task: 'C:/p/tasks/t1.md' }), /3 runs/);
  const [runsCsv] = exportCsv(dir, join(dir, 'out'));
  assert.equal(readFileSync(runsCsv, 'utf8').split('\r\n')[0], RUN_COLUMNS.join(','));
  assert.equal(csv([{ a: 'x, "y"', b: null }], ['a', 'b']), 'a,b\r\n"x, ""y""",\r\n');
});

const packet = (verify, minutes) => `# T1\n\nLane: Standard   Base: abc\n\n## Packet: T1 — Standard\nCandidate: 0123abcd\n\n| AC | Check |\n|---|---|\n| ${SECRET} | x |\n\n`
  + `Review: codex, gpt-x/high, approve\nFirst pass: verify ${verify}, review no · Human minutes: ${minutes}\n\n### For the human\n- none\n`;

test('import reads the Packet into one task row; re-import adds nothing, a change appends and the latest wins', t => {
  const { project } = fixture(t);
  const dir = scratch(t);
  const file = join(project, 'tasks', 't1.md');
  assert.throws(() => importTask(dir, file), /has no Packet/);
  writeFileSync(file, packet('yes', 'not recorded'));
  assert.equal(importTask(dir, file).written, true);
  assert.equal(importTask(dir, file).written, false);
  writeFileSync(file, packet('no', 'spec 10 / review 5 / rework 0'));
  assert.equal(importTask(dir, file).written, true);
  const [row] = loadTasks(dir);
  assert.deepEqual([row.project, row.task_id, row.lane, row.candidate, row.first_pass_verify, row.first_pass_review, row.spec_minutes, row.rework_minutes],
    [basename(project), 'tasks/t1.md', 'standard', '0123abcd', 'no', 'no', 10, 0]);
  const stored = readFileSync(join(dir, 'tasks.jsonl'), 'utf8');
  assert.equal(stored.trim().split('\n').length, 2);
  assert.ok(!stored.includes(SECRET), 'nothing but the Packet values is stored');
  assert.deepEqual(Object.keys(JSON.parse(stored.split('\n')[0])), TASK_COLUMNS);
  writeFileSync(file, packet('maybe', 'not recorded'));
  assert.throws(() => importTask(dir, file), /unrecognized First pass/);
  assert.throws(() => importTask(dir, join(project, 't1.md')), /not in a tasks\/ folder/);
});

test('report shows first pass, human minutes and per-vendor output per completed task', t => {
  const { src, project } = fixture(t);
  const dir = scratch(t);
  store(dir, collect(src));
  const file = join(project, 'tasks', 't1.md');
  writeFileSync(file, packet('yes', 'spec 10 / review 5 / rework 1'));
  importTask(dir, file);
  // Claude runs on t1: 10 + 30 + 40 output, follow-ups in main 21, subagent 50; Codex: 20 (TH2 reports none).
  assert.match(report(dir), /\| standard \| 1 \| 1 \| 1 \| 0 \| 1 \| 16 \| 151 \| 20 \|/);
  assert.match(report(dir, { since: '2027-01-01' }), /\| lane \| tasks [^\n]*\n\|[-|]+\|$/m);
  const files = exportCsv(dir, join(dir, 'out'));
  assert.equal(readFileSync(files[2], 'utf8').split('\r\n')[0], TASK_COLUMNS.join(','));
});

test('Human minutes: known parts are kept, unknown ones stay null, an unreadable value warns', t => {
  const { project } = fixture(t);
  const dir = scratch(t);
  const file = join(project, 'tasks', 't1.md');
  const load = minutes => {
    writeFileSync(file, packet('yes', minutes));
    const { row, warning } = importTask(dir, file);
    return [row.spec_minutes, row.review_minutes, row.rework_minutes, warning && /Human minutes/.test(warning)];
  };
  assert.deepEqual(load('review 120'), [null, 120, null, null]);
  assert.match(report(dir), /\| standard \| 1 \| 1 \| 1 \| 0 \| 1 \| 120 \|/);
  assert.deepEqual(load('rework 3 / spec 10'), [10, null, 3, null]);
  assert.deepEqual(load('not recorded'), [null, null, null, null]);
  assert.deepEqual(load('120'), [null, null, null, true]);
  assert.deepEqual(load('review 120 / lunch 30'), [null, null, null, true]);
});

// One session's rows as collect sees them; `lane` comes from tasks/t1.md (Standard).
const S3 = '33333333-3333-4333-8333-333333333333';
const say = (minute, project, text) => ({ type: 'user', timestamp: at(minute), cwd: project, message: { content: text } });
const invoke = (minute, project, skill, args) => [
  say(minute, project, `<command-name>/${skill}</command-name><command-args>${args}</command-args>`),
  { type: 'user', timestamp: at(minute), cwd: project, invokedSkill: { name: skill } }];
const tasksOf = (src, rows) => {
  jsonl(join(src.claude, 'demo', `${S3}.jsonl`), rows);
  return Object.fromEntries(collect(src).filter(run => run.run_id.includes(S3)).map(run => [run.run_id.split(':')[2], [run.task_id, run.lane]]));
};
const edit = path => ({ content: [{ type: 'tool_use', name: 'Edit', input: { file_path: path } }] });
const T1 = ['tasks/t1.md', 'standard'];
const NONE = [null, null];

test('follow-up turns count for the session\'s only task, not for one of several or for work before it', t => {
  const { src, project: p } = fixture(t);
  const u = usage(1, 1, 0);
  const one = [...invoke(20, p, 'task:review', 'tasks/t1.md final'), request('p', 21, 'task:review', u), request('q', 22, undefined, u)];
  assert.deepEqual(tasksOf(src, one), { 1: T1, main: T1 });
  assert.deepEqual(tasksOf(src, [...one, ...invoke(23, p, 'task:review', 'tasks/t2.md final'), request('r', 24, 'task:review', u)]),
    { 1: T1, 2: ['tasks/t2.md', null], main: NONE });
  assert.deepEqual(tasksOf(src, [say(18, p, 'Unrelated question'), request('o', 19, undefined, u), ...one]), { 1: T1, main: NONE });
});

test('a definition without a path gets the task file it edited; a pasted handoff gets the one it names', t => {
  const { src, project: p } = fixture(t);
  const u = usage(1, 1, 0);
  const define = [...invoke(20, p, 'task:definition', 'Customers cannot scan again'), request('p', 21, 'task:definition', u, edit(join(p, 'tasks', 'TASK_TEMPLATE.md')))];
  assert.deepEqual(tasksOf(src, define), { 1: NONE });
  const edited = [...define, request('q', 22, undefined, u, edit(join(p, 'tasks', 't1.md')))];
  assert.deepEqual(tasksOf(src, edited), { 1: T1, main: T1 });
  assert.deepEqual(tasksOf(src, [...edited, request('r', 23, undefined, u, edit(join(p, 'tasks', 't2.md')))]), { 1: NONE, main: NONE });
  assert.deepEqual(tasksOf(src, [say(20, p, 'Finish the merge work. Read `tasks/t1.md`.'), request('p', 21, undefined, u)]), { main: T1 });
  assert.deepEqual(tasksOf(src, [say(20, p, 'Compare tasks/t1.md and tasks/t2.md'), request('p', 21, undefined, u)]), { main: NONE });
  assert.deepEqual(tasksOf(src, [say(20, p, 'Tidy up'), request('p', 21, undefined, u, edit(join(p, 'tasks', 't1.md')))]), { main: NONE });
});

const MATCHING = { 'engineering:define': 'task:definition', 'engineering:investigate': 'task:investigation',
  'engineering:implement': 'task:implementation', 'engineering:code-check': 'task:review' };

test('engineering skills get the phase of the matching task skill, whatever their arguments say', t => {
  const { src, project: p } = fixture(t);
  const phaseOf = (skill, args) => {
    jsonl(join(src.claude, 'demo', `${S3}.jsonl`), [...invoke(20, p, skill, args), request('p', 21, skill, usage(1, 1, 0))]);
    return byId(collect(src))[`claude:${S3}:1`].phase;
  };
  for (const [skill, matching] of Object.entries(MATCHING)) {
    for (const args of ['', 'Implement tasks/t1.md step 1', 'Review tasks/t1.md']) assert.equal(phaseOf(skill, args), matching.slice(5), `${skill} ${args}`);
  }
  // Any other skill keeps the phase guessed from its arguments.
  assert.equal(phaseOf('engineering:proactive', 'Implement the export'), 'implementation');
  assert.equal(phaseOf('engineering:proactive', ''), null);
});

test('engineering skills that name no task are credited like the matching task skill; proactive is not', t => {
  const { src, project: p } = fixture(t);
  const u = usage(1, 1, 0);
  const editing = skill => [...invoke(20, p, skill, 'Customers cannot scan again'), request('p', 21, skill, u, edit(join(p, 'tasks', 't1.md'))), request('q', 22, undefined, u)];
  // The run without a path marks where the task work starts, so the follow-up before the named run counts too.
  const namedLater = skill => [...editing(skill), ...invoke(23, p, 'task:review', 'tasks/t1.md final'), request('r', 24, 'task:review', u)];
  const afterOther = skill => [say(18, p, 'Unrelated question'), request('o', 19, undefined, u), ...editing(skill)];
  const twoTasks = skill => [...editing(skill), request('r', 23, undefined, u, edit(join(p, 'tasks', 't2.md')))];
  for (const [skill, matching] of Object.entries(MATCHING)) {
    assert.deepEqual(tasksOf(src, editing(skill)), { 1: T1, main: T1 }, skill);
    assert.deepEqual(tasksOf(src, namedLater(skill)), { 1: T1, 2: T1, main: T1 }, skill);
    for (const rows of [editing, namedLater, afterOther, twoTasks]) assert.deepEqual(tasksOf(src, rows(skill)), tasksOf(src, rows(matching)), `${skill} ${rows.name}`);
  }
  assert.deepEqual(tasksOf(src, editing('engineering:proactive')), { 1: NONE, main: NONE });
  assert.deepEqual(tasksOf(src, namedLater('engineering:proactive')), { 1: NONE, 2: T1, main: NONE });
});

test('a session that moves on to a second task drops the task stored for its follow-ups', t => {
  const { src, project: p, session } = fixture(t);
  const dir = scratch(t);
  store(dir, collect(src));
  assert.deepEqual([byId(loadRuns(dir))[`claude:${S1}:main`].task_id], ['tasks/t1.md']);
  appendFileSync(session, [...invoke(30, p, 'task:review', 'tasks/t2.md final'), request('z', 31, 'task:review', usage(1, 1, 0))].map(r => `${JSON.stringify(r)}\n`).join(''));
  store(dir, collect(src));
  const main = byId(loadRuns(dir))[`claude:${S1}:main`];
  assert.deepEqual([main.task_id, main.lane], NONE);
});

test('a codex-collaborator run is not a repeat of the phase that called it', t => {
  const { src, project: p } = fixture(t);
  const dir = scratch(t);
  const u = usage(1, 1, 0);
  jsonl(join(src.claude, 'demo', `${S3}.jsonl`), [...invoke(20, p, 'task:review', 'tasks/t1.md final'), request('p', 21, 'task:review', u),
    ...invoke(22, p, 'codex-collaborator:codex-collaborator', 'review tasks/t1.md final'), request('q', 23, 'codex-collaborator:codex-collaborator', u)]);
  store(dir, collect(src));
  const runs = byId(loadRuns(dir));
  assert.deepEqual([runs[`claude:${S3}:1`].attempt, runs[`claude:${S3}:2`].attempt], [1, null]);
});

test('a later collect keeps values the hosts no longer have: pruned job state, a moved task file', t => {
  const { src, project } = fixture(t);
  const dir = scratch(t);
  store(dir, collect(src));
  rmSync(join(src.jobs, 'demo-abc', 'jobs', 'task-1.json'));
  rmSync(join(project, 'tasks', 't1.md'));
  appendFileSync(join(src.claude, 'demo', `${S1}.jsonl`), `${JSON.stringify(request('g', 12, 'task:implementation', usage(1, 5, 0)))}\n`);
  store(dir, collect(src));
  const runs = byId(loadRuns(dir));
  const job = runs[`codex:${TH1}`];
  assert.deepEqual([job.parent_run_id, job.outcome, job.lane], [`claude:${S1}:2`, 'completed', 'standard']);
  assert.deepEqual([runs[`claude:${S1}:3`].output_tokens, runs[`claude:${S1}:3`].lane], [45, 'standard']);
});

test('a resumed session\'s repeated requests stay with the session that started first, whatever the file times', t => {
  const { src } = fixture(t);
  const S2 = '22222222-2222-4222-8222-222222222222';
  const resumed = join(src.claude, 'demo', `${S2}.jsonl`);
  // Starts later, repeats request d of S1, adds its own request h; its file is made to look older than S1's.
  jsonl(resumed, [{ type: 'user', timestamp: at(20), cwd: 'x' }, request('d', 4, undefined, usage(3, 30, 0)), request('h', 21, undefined, usage(1, 7, 0))]);
  utimesSync(resumed, new Date(2020, 0, 1), new Date(2020, 0, 1));
  const runs = byId(collect(src));
  assert.equal(runs[`claude:${S1}:2`].output_tokens, 30);
  assert.equal(runs[`claude:${S2}:main`].output_tokens, 7);
});
