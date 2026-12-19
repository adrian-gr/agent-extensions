// Read-only measurement of the Claude + Codex workflow from local session logs, so a before/after
// comparison uses one method. Prints counts only: no prompts, transcripts, paths or identifiers.
//   node telemetry/workflow-baseline.mjs [--since 2026-12-04] [--until 2026-12-19] [--json]
//     [--claude-dir ~/.claude/projects] [--codex-dir ~/.codex/sessions] [--chains]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MIN = 60_000;
const CHAIN_GAP = 30 * MIN; // review jobs on one subject further apart than this start a new chain
const RELAUNCH_GAP = 10 * MIN; // a blocked or duplicate job counts only if the next one follows within this
const CAP = 2; // the contract allows a review (or audit) and one recheck before developer judgment

export const walk = dir => {
  try {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.jsonl') ? [join(dir, e.name)] : [])
  } catch { return [] }
}
export const lines = file => readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return l ? [JSON.parse(l)] : [] } catch { return [] } })
const text = c => typeof c === 'string' ? c : JSON.stringify(c ?? '')
const quartiles = xs => {
  const a = xs.filter(x => x != null).sort((x, y) => x - y)
  return a.length ? [0.25, 0.5, 0.75].map(q => a[Math.floor(a.length * q)]) : null
}
const inc = (m, k, n = 1) => { m[k] = (m[k] ?? 0) + n }

// shortcut: classifies by keywords in the prompt's opening, so a prompt that names another phase first
// is misfiled; upgrade to a stage field in the prompt envelope if the mix matters.
export function kind(prompt) {
  const head = prompt.slice(0, 400)
  for (const [k, re] of [['recheck', /re-?check/i], ['audit', /\baudit\b/i], ['review', /\breview\b/i],
    ['recovery', /diagnos/i], ['implement', /implement|correct|\bfix|negative tests/i]]) if (re.test(head)) return k
  return 'other'
}

// The task or plan file a prompt is about, else its checkout: what one review chain reviews.
export function subject(prompt, cwd) {
  return prompt.match(/[\w./-]*(?:tasks\/[\w.-]+\.md|[\w.-]+-plan\.md)/)?.[0].split('/').pop() ?? cwd
}

// Jobs: { t, cwd, kind, subject, readOnly } sorted by t. Returns review chains with how many jobs exceed CAP.
// Only read-only jobs count: a write job that names review findings is a correction, not a review.
// shortcut: a prompt that names no task or plan file falls back to its checkout, so unrelated reviews in one
// repo within CHAIN_GAP merge; check them with --chains, and name the subject in prompts if that misleads.
export function chains(jobs) {
  const open = new Map(), out = []
  for (const j of jobs) {
    if (!j.readOnly || !['review', 'recheck', 'audit'].includes(j.kind)) continue
    const key = `${j.cwd}\n${j.subject}`, c = open.get(key)
    if (c && j.t - c.last <= CHAIN_GAP) { c.n++; c.last = j.t } else { const n = { key, start: j.t, last: j.t, n: 1 }; open.set(key, n); out.push(n) }
  }
  return out.map(c => ({ start: c.start, jobs: c.n, overCap: Math.max(0, c.n - CAP) }))
}

// Jobs: { t, cwd, hash, blocked } sorted by t. A blocked job or a repeated prompt counts when another job
// in the same checkout starts within RELAUNCH_GAP after it.
export function waste(jobs) {
  let blocked = 0, duplicates = 0
  jobs.forEach((j, i) => {
    const next = jobs.slice(i + 1).find(n => n.cwd === j.cwd)
    if (j.blocked && next && next.t - j.t <= RELAUNCH_GAP) blocked++
    if (jobs.slice(0, i).some(p => p.cwd === j.cwd && p.hash === j.hash && j.t - p.t <= RELAUNCH_GAP)) duplicates++
  })
  return { blocked, duplicates }
}

// A content block as outputSplit reads it: thinking text is usually redacted in transcripts, so its chars are ~0.
const block = c => c.type === 'tool_use' ? { kind: 'tool', tool: c.name, chars: JSON.stringify(c.input ?? {}).length }
  : { kind: c.type === 'thinking' || c.type === 'redacted_thinking' ? 'thinking' : c.type === 'text' ? 'text' : 'other',
    chars: (c.text ?? c.thinking ?? '').length }

// Responses: { output, blocks } with output = the response's output_tokens. Splits output tokens into thinking,
// visible text and tool-call arguments. Visible blocks are sized at CHARS_PER_TOKEN; a response with a thinking
// block gets whatever its visible blocks can't explain, and the visible share is scaled so each response sums
// to its output_tokens.
// shortcut: chars/4 is a rough token size and code runs denser, so treat the split as an estimate; upgrade to
// count_tokens on the visible text if a decision hinges on a few percent.
const CHARS_PER_TOKEN = 4
export function outputSplit(responses) {
  const r = { thinking: 0, text: 0, tool: 0, other: 0, byTool: {} }
  for (const { output, blocks } of responses) {
    const visible = blocks.filter(b => b.kind === 'text' || b.kind === 'tool')
    const est = visible.reduce((s, b) => s + b.chars / CHARS_PER_TOKEN, 0)
    const thinks = blocks.some(b => b.kind === 'thinking')
    const think = !thinks ? 0 : est ? Math.max(0, output - est) : output
    r.thinking += think
    if (!est) { r.other += output - think; continue }
    const scale = (output - think) / est
    for (const b of visible) {
      const n = b.chars / CHARS_PER_TOKEN * scale
      r[b.kind] += n
      if (b.kind === 'tool') inc(r.byTool, b.tool, n)
    }
  }
  for (const k of ['thinking', 'text', 'tool', 'other']) r[k] = Math.round(r[k])
  for (const k in r.byTool) r.byTool[k] = Math.round(r.byTool[k])
  return r
}

function claude(dir, since, until) {
  const r = { sessions: 0, prompts: 0, sessionsWithCodex: 0, companionCalls: 0, companionFlags: {}, rescueCalls: 0,
    bandDenials: 0, skillReads: 0, skillReadChars: 0, skills: {}, usage: { main: {}, subagent: {} } }
  const seen = new Set(), ids = new Set() // a resumed session's file repeats earlier entries: count each once
  const responses = new Map(), entryIds = new Set() // message id -> output and blocks; one API response spans entries
  for (const file of walk(dir)) {
    const entries = lines(file), sub = /[\\/]subagents[\\/]/.test(file)
    for (const e of entries) { // usage: every assistant response in the window, once per message id
      const m = e.message, t = Date.parse(e.timestamp)
      if (e.type !== 'assistant' || !m?.usage || !m.id || !(t >= since && t < until)) continue
      if (!seen.has(m.id)) {
        seen.add(m.id)
        const side = sub || e.isSidechain ? 'subagent' : 'main', u = r.usage[side]
        inc(u, 'responses')
        for (const k of ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']) inc(u, k, m.usage[k] ?? 0)
        responses.set(m.id, { side, session: e.sessionId, output: m.usage.output_tokens ?? 0, blocks: [],
          input: (m.usage.input_tokens ?? 0) + (m.usage.cache_read_input_tokens ?? 0) + (m.usage.cache_creation_input_tokens ?? 0) })
      }
      if (e.uuid && entryIds.has(e.uuid)) continue
      if (e.uuid) entryIds.add(e.uuid)
      if (Array.isArray(m.content)) responses.get(m.id).blocks.push(...m.content.map(block))
    }
    if (sub) continue
    const first = Math.min(...entries.map(e => Date.parse(e.timestamp)).filter(Number.isFinite))
    if (!(first >= since && first < until)) continue
    r.sessions++
    let codex = false
    const calls = {}
    for (const e of entries) {
      if (e.isSidechain || !Array.isArray(e.message?.content)) {
        if (e.type === 'user' && !e.isSidechain && typeof e.message?.content === 'string' && !/^<(local-command|system-reminder)/.test(e.message.content.trim())) r.prompts++
        continue
      }
      let prompt = false
      for (const c of e.message.content) {
        if (c.type === 'tool_use') {
          calls[c.id] = c
          if (ids.has(c.id)) continue
          ids.add(c.id)
          const cmd = c.name === 'Bash' ? c.input.command ?? '' : ''
          if (/codex-companion\.mjs"?\s+task\b/.test(cmd)) {
            r.companionCalls++; codex = true
            for (const f of ['--write', '--fresh', '--resume-last', '--model', '--effort']) if (cmd.includes(f)) inc(r.companionFlags, f)
            if (c.input.run_in_background) inc(r.companionFlags, 'background')
          }
          if (c.name === 'Agent' && c.input.subagent_type === 'codex:codex-rescue') { r.rescueCalls++; codex = true }
          if (c.name === 'Skill') inc(r.skills, c.input.skill)
        }
        if (c.type === 'text' && e.type === 'user' && !/^<system-reminder|^\[Request interrupted/.test(c.text ?? '')) prompt = true
        if (c.type === 'tool_result' && !ids.has(`r${c.tool_use_id}`)) {
          ids.add(`r${c.tool_use_id}`)
          const call = calls[c.tool_use_id], out = text(c.content)
          if (call?.name === 'Bash' && /codex-companion/.test(call.input.command ?? '') && c.is_error && /band|prompt-file|--effort|--model/.test(out)) r.bandDenials++
          if (call?.name === 'Read' && /SKILL\.md|[\\/]references[\\/]|workflow-contract/.test(call.input.file_path ?? '')) { r.skillReads++; r.skillReadChars += out.length }
        }
      }
      if (prompt) r.prompts++
    }
    if (codex) r.sessionsWithCodex++
  }
  const all = [...responses.values()], sessions = {}
  r.outputSplit = { main: outputSplit(all.filter(x => x.side === 'main')), subagent: outputSplit(all.filter(x => x.side === 'subagent')) }
  for (const x of all) if (x.side === 'main' && x.session) {
    const s = sessions[x.session] ??= { input: 0, output: 0 }
    s.input += x.input; s.output += x.output
  }
  // Input here is every request's full prompt (fresh + cache read + cache write), so it grows with turns × context size.
  r.perSession = { input: quartiles(Object.values(sessions).map(s => s.input)), output: quartiles(Object.values(sessions).map(s => s.output)) }
  return r
}

const said = (entries, role) => entries.filter(e => e.type === 'response_item' && e.payload?.type === 'message' && e.payload.role === role)
  .map(e => (e.payload.content ?? []).map(c => c.text ?? '').join(''))

// A rollout's prompt. The first user message can carry AGENTS.md ahead of it, and the rescue route wraps it in <task>.
export function codexPrompt(entries) {
  return said(entries, 'user').map(u => u.replace(/^# AGENTS\.md[\s\S]*?<\/INSTRUCTIONS>\s*/, '').replace(/^<task>\s*/, '').trim())
    .find(u => u && !u.startsWith('<')) ?? ''
}

function codex(dir, since, until) {
  const jobs = []
  for (const file of walk(dir)) {
    const entries = lines(file), meta = entries.find(e => e.type === 'session_meta')?.payload
    const t = Date.parse(meta?.timestamp)
    if (!(t >= since && t < until)) continue
    const ctx = entries.find(e => e.type === 'turn_context')?.payload ?? {}
    const tokens = entries.filter(e => e.payload?.type === 'token_count' && e.payload.info).at(-1)?.payload
    const prompt = codexPrompt(entries)
    const final = said(entries, 'assistant').at(-1) ?? ''
    const cwd = String(meta.cwd ?? '').replaceAll('\\', '/').toLowerCase()
    jobs.push({ t, cwd, project: basename(cwd), origin: meta.originator, model: ctx.model ?? null, effort: ctx.effort ?? null,
      readOnly: ctx.sandbox_policy?.type === 'read-only', kind: kind(prompt), subject: subject(prompt, cwd),
      hash: createHash('sha256').update(prompt).digest('hex'), promptChars: prompt.length,
      blocked: /^\W*Outcome:\W*blocked/i.test(final) && /Files changed:\W*none/i.test(final),
      minutes: (Date.parse(entries.at(-1).timestamp) - t) / MIN, usage: tokens?.info.total_token_usage ?? null,
      limits: [tokens?.rate_limits?.primary?.used_percent ?? null, tokens?.rate_limits?.secondary?.used_percent ?? null] })
  }
  return jobs.sort((a, b) => a.t - b.t)
}

export function report({ claudeDir, codexDir, since, until }) {
  const all = codex(codexDir, since, until), jobs = all.filter(j => j.origin === 'Claude Code')
  const by = (xs, f) => xs.reduce((m, x) => (inc(m, f(x)), m), {})
  const sum = (xs, k) => xs.reduce((s, j) => s + (j.usage?.[k] ?? 0), 0)
  const ch = chains(jobs), w = waste(jobs), writes = jobs.filter(j => !j.readOnly)
  return {
    window: { since: new Date(since).toISOString(), until: new Date(until).toISOString() },
    claude: claude(claudeDir, since, until),
    codex: {
      rollouts: all.length, byOrigin: by(all, j => j.origin), models: by(all, j => j.model), efforts: by(all, j => j.effort),
      claudeStarted: jobs.length, readOnly: jobs.length - writes.length, write: writes.length,
      byKind: by(jobs, j => j.kind), byProject: by(jobs, j => j.project),
      tokens: { input: sum(jobs, 'input_tokens'), cachedInput: sum(jobs, 'cached_input_tokens'), output: sum(jobs, 'output_tokens'),
        reasoning: sum(jobs, 'reasoning_output_tokens'), missing: jobs.filter(j => !j.usage).length },
      quartiles: { inputTokens: quartiles(jobs.map(j => j.usage?.input_tokens)), outputTokens: quartiles(jobs.map(j => j.usage?.output_tokens)),
        promptChars: quartiles(jobs.map(j => j.promptChars)), minutes: quartiles(jobs.map(j => j.minutes)) },
      peakLimitPercent: { fiveHour: Math.max(0, ...all.map(j => j.limits[0] ?? 0)), weekly: Math.max(0, ...all.map(j => j.limits[1] ?? 0)) },
    },
    gates: {
      reviewChains: ch.length, overCapJobs: ch.reduce((s, c) => s + c.overCap, 0), chainsOverCap: ch.filter(c => c.overCap).length,
      blockedRelaunches: w.blocked, writeJobs: writes.length, duplicates: w.duplicates,
      wastedJobs: w.blocked + w.duplicates, chains: ch.filter(c => c.overCap).map(c => ({ start: new Date(c.start).toISOString().slice(0, 16), jobs: c.jobs })),
    },
  }
}

function print(r, showChains) {
  const g = r.gates, c = r.codex, l = r.claude, pct = (a, b) => b ? `${a}/${b} (${Math.round(a / b * 100)}%)` : `${a}/0`
  const rows = [
    ['Window', `${r.window.since.slice(0, 10)} to ${r.window.until.slice(0, 10)}`],
    ['Claude sessions', l.sessions], ['  with Codex dispatch', pct(l.sessionsWithCodex, l.sessions)],
    ['  companion task calls / rescue subagent calls', `${l.companionCalls} / ${l.rescueCalls}`],
    ['  band denials', l.bandDenials], ['  skill/reference reads (chars)', `${l.skillReads} (${l.skillReadChars})`],
    ['  output tokens main / subagent', `${l.usage.main.output_tokens ?? 0} / ${l.usage.subagent.output_tokens ?? 0}`],
    ...['main', 'subagent'].flatMap(side => {
      const s = l.outputSplit[side], u = l.usage[side], out = s.thinking + s.text + s.tool + s.other
      const top = Object.entries(s.byTool).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ')
      const share = n => `${n} (${out ? Math.round(n / out * 100) : 0}%)`
      return [[`  ${side} out: thinking / text / tool args / other`, [s.thinking, s.text, s.tool, s.other].map(share).join(' / ')],
        [`  ${side} tool args by tool (est.)`, top || '-'],
        [`  ${side} in: fresh / cache read / cache write`, `${u.input_tokens ?? 0} / ${u.cache_read_input_tokens ?? 0} / ${u.cache_creation_input_tokens ?? 0}`]]
    }),
    ['  per-session in / out quartiles', `${JSON.stringify(l.perSession.input)} / ${JSON.stringify(l.perSession.output)}`],
    ['Codex rollouts / Claude-started', `${c.rollouts} / ${c.claudeStarted}`],
    ['  read-only / write', `${c.readOnly} / ${c.write}`], ['  by kind', JSON.stringify(c.byKind)],
    ['  output tokens / input (cached)', `${c.tokens.output} / ${c.tokens.input} (${c.tokens.cachedInput})`],
    ['  peak limit 5h / weekly', `${c.peakLimitPercent.fiveHour}% / ${c.peakLimitPercent.weekly}%`],
    ['Jobs past review cap', pct(g.overCapJobs, c.claudeStarted)], ['  chains over cap / all chains', `${g.chainsOverCap} / ${g.reviewChains}`],
    ['Blocked then relaunched', pct(g.blockedRelaunches, g.writeJobs)], ['Duplicate prompts', g.duplicates],
    ['Wasted jobs', pct(g.wastedJobs, c.claudeStarted)],
  ]
  for (const [k, v] of rows) console.log(`${k.padEnd(48)} ${v}`)
  if (showChains) for (const ch of g.chains) console.log(`  chain ${ch.start}  ${ch.jobs} jobs`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
  const home = process.env.USERPROFILE ?? process.env.HOME
  const until = Date.parse(arg('until', new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)))
  const since = Date.parse(arg('since', new Date(until - 14 * 86_400_000).toISOString().slice(0, 10)))
  if (!Number.isFinite(since) || !Number.isFinite(until)) { console.error('--since and --until take dates like 2026-12-04'); process.exit(2) }
  const r = report({ claudeDir: arg('claude-dir', join(home, '.claude', 'projects')), codexDir: arg('codex-dir', join(home, '.codex', 'sessions')), since, until })
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2)); else print(r, process.argv.includes('--chains'))
}
