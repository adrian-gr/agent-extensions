// codex-collaborator band: a menu above the prompt for the Claude–Codex workflow.
// Mode switch (Auto / Lightweight / Standard / Critical), one button per workflow stage,
// and what the session has spent: Claude's cost, tokens and time, plus the Codex jobs it dispatched.
// Modelled on the Ponytail band (MIT, github.com/DietrichGebert/ponytail) and shares its slot with it.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Band, Job, Mode, Tokens } from './types'

const MODES: Mode[] = ['auto', 'lightweight', 'standard', 'critical']
const SKILL = 'codex-collaborator:codex-collaborator'
const RESCUE = 'codex:codex-rescue'
const NO_TOKENS: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }

const EMPTY: Band = {
  session: '',
  mode: 'auto',
  details: false,
  jobs: [],
  nextJob: 1,
  cost: 0,
  turnCosts: [],
  turns: 0,
  tokens: NO_TOKENS,
  busyMs: 0,
}

const band = atom({ plugin: 'codex-collaborator', key: 'band' } as const, EMPTY)
// State saved by an older version of the band lacks newer fields.
const load = async ($: EngineInterface): Promise<Band> => ({ ...EMPTY, ...(await read($, band)) })

// ---- formatting ----

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const elapsed = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

const totalTokens = (t: Tokens) => t.input + t.output + t.cacheRead + t.cacheWrite
const fmtTokens = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n)

type Usage = { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number }
const addTokens = (t: Tokens, u: Usage): Tokens => ({
  input: t.input + (u.input_tokens || 0),
  output: t.output + (u.output_tokens || 0),
  cacheRead: t.cacheRead + (u.cache_read_input_tokens || 0),
  cacheWrite: t.cacheWrite + (u.cache_creation_input_tokens || 0),
})

// ---- reading a Codex dispatch ----

// The skill writes the stage into the Agent call's description; the prompt carries the flags.
export function stageOf(description: string, prompt: string): string {
  const text = `${description} ${prompt.slice(0, 400)}`.toLowerCase()
  if (/adversarial|cross-vendor|review/.test(text)) return 'Review'
  if (/plan audit|audit/.test(text)) return 'Plan audit'
  if (/investigat|diagnos|recovery/.test(text)) return 'Investigate'
  if (/implement|step \d|correction|fix/.test(text)) return 'Implement'
  return 'Codex job'
}

export function flagsOf(prompt: string) {
  const flag = (name: string) => prompt.match(new RegExp(`--${name}[ =]([\\w.:-]+)`))?.[1] ?? ''
  return {
    model: flag('model'),
    effort: flag('effort'),
    thread: /--fresh\b/.test(prompt) ? ('fresh' as const) : /--resume\b/.test(prompt) ? ('resume' as const) : ('' as const),
    readOnly: /Read-only: do not modify any files\./i.test(prompt),
  }
}

const setJob = (jobs: Job[], id: number, change: Partial<Job>) => jobs.map(j => (j.id === id ? { ...j, ...change } : j))

// ---- desktop metrics row ----

type Col = { key: string; label: string; value: string; sub: string; tone?: 'warning' | 'success' | 'error' }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fit = (s: string, max: number) => (s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s)
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
// The image cannot read the app's theme, so it follows the system's.
const STYLE = `.l,.s{fill:#87867f;font:12px ${FONT}}.v{fill:#1f1e1d;font:600 16px ${FONT}}.d{stroke:#1f1e1d;stroke-opacity:.12}.warning{fill:#a86400}.success{fill:#2e7d32}.error{fill:#c62828}@media (prefers-color-scheme:dark){.v{fill:#ecebe6}.d{stroke:#fff;stroke-opacity:.14}.warning{fill:#e3a03d}.success{fill:#6abf69}.error{fill:#ef6a5a}}`

function metricsSvg(cols: Col[], width = 720): string {
  const height = 64
  const colW = width / Math.max(1, cols.length)
  let body = `<line class="d" x1="0" y1="0.5" x2="${width}" y2="0.5"/>`
  cols.forEach((c, i) => {
    const x = i * colW + (i === 0 ? 0 : 12)
    const tone = c.tone ? ` ${c.tone}` : ''
    if (i > 0) body += `<line class="d" x1="${i * colW}" y1="14" x2="${i * colW}" y2="${height - 2}"/>`
    body += `<text class="l" x="${x}" y="24">${esc(c.label)}</text>`
    body += `<text class="v${tone}" x="${x}" y="44">${esc(fit(c.value, Math.floor((colW - 16) / 9)))}</text>`
    if (c.sub) body += `<text class="s" x="${x}" y="61">${esc(fit(c.sub, Math.floor((colW - 16) / 6.2)))}</text>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${STYLE}</style>${body}</svg>`
}

// ---- the mod ----

// The same commands a person types, so the skill stays the only workflow logic.
const run = ($: EngineInterface, command: string, args = '') => $.command.run({ command, args })

async function start($: EngineInterface) {
  const session = await $.session.id()
  const mode = ((await $.store.get('mode')) as Mode | undefined) ?? 'auto'
  const details = (await $.store.get('details')) === true
  const cost = (await $.session.usage().catch(() => undefined))?.cost?.usd ?? 0
  // A new session (or /clear, /resume) starts its job list and counters over; mode and layout stay.
  await update($, band, b => (b.session === session ? { ...EMPTY, ...b, mode, details } : { ...EMPTY, session, mode, details, cost }))
}

export const register: Register = (on, _options) => {
  on('session.start', async ($, e, next) => {
    await start($)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: ['clear', 'resume', 'branch'] }, async ($, e, next) => {
    const result = await next(e)
    await start($).catch(() => {})
    return result
  }).catch(($, e, next) => next(e))

  // Each start of the Codex rescue subagent becomes a job; its own turn.complete (same agentId) ends it.
  on('agent.spawn', async ($, e, next) => {
    if (e.subagentType !== RESCUE) return next(e)
    const started = await $.clock.now()
    const ran = await next(e)
    const job: Job = {
      id: 0,
      agentId: ran.agentId,
      stage: stageOf(e.description, e.prompt),
      ...flagsOf(e.prompt),
      started,
      status: ran.deny !== undefined ? 'failed' : e.background ? 'background' : 'running',
      ...(ran.deny !== undefined ? { ended: started } : {}),
    }
    await update($, band, x => {
      const b = { ...EMPTY, ...x }
      return { ...b, nextJob: b.nextJob + 1, jobs: [...b.jobs, { ...job, id: b.nextJob }].slice(-20) }
    })
    return ran
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const used = e.usage as Usage | undefined
    if (e.agentId !== undefined) {
      // Subagent work, the rescue wrapper included. Its cost is already in the session total.
      const now = await $.clock.now()
      const failed = e.reason === 'error' || e.reason === 'refusal' || e.isAborted
      await update($, band, x => {
        const b = { ...EMPTY, ...x }
        const open = b.jobs.find(j => j.agentId === e.agentId && j.ended === undefined)
        return {
          ...b,
          tokens: used ? addTokens(b.tokens, used) : b.tokens,
          jobs: open ? setJob(b.jobs, open.id, { status: failed ? 'failed' : 'done', ended: now }) : b.jobs,
        }
      })
      return next(e)
    }

    const usage = await $.session.usage()
    const turns = await $.session.turns()
    await update($, band, x => {
      const b = { ...EMPTY, ...x }
      const cost = usage.cost?.usd ?? b.cost
      // A cost below the previous total means the engine started its ledger over.
      const turn = cost >= b.cost ? cost - b.cost : cost
      return {
        ...b,
        cost,
        turns,
        turnCosts: [...b.turnCosts, turn].slice(-20),
        tokens: used ? addTokens(b.tokens, used) : b.tokens,
        busyMs: b.busyMs + (e.durationMs || 0),
      }
    })
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Other mods (Ponytail) share this slot: draw theirs below ours instead of replacing it.
    const below = await next(e).catch(() => undefined)

    const b = await load($)
    const now = await $.clock.now()
    const modeLine = b.mode === 'auto' ? '' : `Mode: ${cap(b.mode)}. `
    const ask = (text: string) => () => run($, SKILL, modeLine + text)

    const investigate = ask('Investigate the current task with Codex, read-only. Report findings; do not plan or implement.')
    const audit = ask('Have Codex audit the current plan, read-only. Do not implement.')
    const implement = ask('Hand the next approved step to Codex. If no step is approved, stop and ask.')
    const review = ask('Get a cross-vendor review of the current changes. Review only; do not fix.')
    const status = () => run($, 'codex:status').catch(() => $.ui.toast('Run /codex:status yourself: the Codex plugin did not answer'))

    const setMode = async (mode: Mode) => {
      await update($, band, x => ({ ...x, mode }))
      await $.store.set('mode', mode)
    }
    const toggle = async () => {
      await update($, band, x => ({ ...x, details: !x.details }))
      await $.store.set('details', !b.details)
    }

    const running = b.jobs.filter(j => j.status === 'running' || j.status === 'background')
    const done = b.jobs.filter(j => j.status === 'done').length
    const failed = b.jobs.filter(j => j.status === 'failed').length
    const last = b.jobs[b.jobs.length - 1]
    const jobTime = (j: Job) => elapsed((j.ended ?? now) - j.started)
    const lastCost = b.turnCosts[b.turnCosts.length - 1]
    const avg = b.turns > 0 ? b.cost / b.turns : 0
    const codexMs = b.jobs.reduce((sum, j) => sum + ((j.ended ?? now) - j.started), 0)

    const { Box, Text, Button } = $.ui.resolve(e)
    const width = e.surface === 'terminal' ? e.props.bodyColumns : undefined
    const stack = (mine: NonNullable<typeof below>) => (below ? <Box flexDirection="column">{mine}{below}</Box> : mine)

    const actions = [
      <Button key="investigate" plain label="Investigate" onPress={investigate} />,
      <Button key="audit" plain label="Plan audit" onPress={audit} />,
      <Button key="implement" plain label="Implement" onPress={implement} />,
      <Button key="review" plain label="Review" onPress={review} />,
      <Button key="status" plain label="Status" onPress={status} />,
    ]

    const current = running[0]
    const jobText = current
      ? `◐ Codex · ${current.stage} · ${jobTime(current)}`
      : last
        ? `${last.status === 'failed' ? '✗' : '✓'} ${last.stage} · ${jobTime(last)}`
        : 'no Codex jobs yet'
    const jobColor = running.length > 0 ? 'warning' : last?.status === 'failed' ? 'error' : last ? 'success' : undefined

    if (!b.details) {
      return stack(
        <Box flexDirection="row" alignItems="center" gap={2} width={width}>
          <Button key="mode" plain onPress={toggle}>
            <Text color={b.mode === 'auto' ? 'inactive' : 'suggestion'}>◆</Text> codex · {b.mode}
          </Button>
          <Text color={jobColor} dimColor={!last}>{jobText}</Text>
          <Text>${b.cost.toFixed(2)}</Text>
          <Box flexGrow={1} />
          {actions}
          <Button key="details" plain label="Details" onPress={toggle} />
        </Box>
      )
    }

    const flags = last ? [last.readOnly ? 'read-only' : 'write', last.model, last.effort && `effort ${last.effort}`, last.thread].filter(Boolean).join(' · ') : ''
    const cols: Col[] = [
      { key: 'cost', label: 'claude cost', value: `$${b.cost.toFixed(2)}`, sub: lastCost === undefined ? '' : `last $${lastCost.toFixed(2)} · ⌀ $${avg.toFixed(2)}` },
      { key: 'tokens', label: 'tokens', value: fmtTokens(totalTokens(b.tokens)), sub: `${b.turns} ${b.turns === 1 ? 'turn' : 'turns'} · ${elapsed(b.busyMs)}` },
      {
        key: 'jobs', label: 'codex jobs', value: String(b.jobs.length),
        sub: `${done} done${failed ? ` · ${failed} failed` : ''}${running.length ? ` · ${running.length} running` : ''}`,
        tone: failed ? 'error' : undefined,
      },
      { key: 'last', label: running.length ? 'running' : 'last job', value: last ? `${(running[0] ?? last).stage} · ${jobTime(running[0] ?? last)}` : '—', sub: flags, tone: running.length ? 'warning' : undefined },
      { key: 'time', label: 'codex time', value: elapsed(codexMs), sub: 'wall clock of dispatches' },
    ]

    let metrics = (
      <Box flexDirection="column">
        <Text dimColor wrap="truncate-end">{'─'.repeat(e.props.bodyColumns)}</Text>
        <Box flexDirection="row" gap={2}>
          {cols.map(c => (
            <Box key={c.key} flexDirection="column" {...(width === undefined ? { flexGrow: 1 } : { width: Math.max(10, Math.floor(width / cols.length) - 2) })}>
              <Text dimColor>{c.label}</Text>
              <Text bold color={c.tone}>{c.value}</Text>
              <Text dimColor wrap="truncate-end">{c.sub}</Text>
            </Box>
          ))}
        </Box>
      </Box>
    )
    // Text glyphs make broken lines in the desktop's proportional font; an SVG draws real ones.
    if (e.surface === 'desktop') {
      const { Svg } = $.ui.resolve(e)
      metrics = <Svg source={metricsSvg(cols)} alt={cols.map(c => `${c.label} ${c.value}`).join(', ')} />
    }

    return stack(
      <Box flexDirection="column" width={width} gap={e.surface === 'desktop' ? 1 : 0}>
        <Box flexDirection="row" alignItems="center" gap={1}>
          {MODES.map(mode => (
            <Button
              key={`mode-${mode}`}
              label={mode}
              {...(mode === b.mode ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })}
              onPress={() => setMode(mode)}
            />
          ))}
          <Box flexGrow={1} />
          {actions}
          <Button key="details" plain label="Compact" onPress={toggle} />
        </Box>
        {metrics}
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
