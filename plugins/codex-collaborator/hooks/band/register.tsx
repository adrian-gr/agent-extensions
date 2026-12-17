// codex-collaborator band: settings for the Claude–Codex workflow above the prompt.
// On/off, mode (Auto / Lightweight / Standard / Controlled), Codex model and effort.
// Each prompt carries them (prompt.submit); the skill reads them when it loads (skill.prompt); each rescue dispatch is refused
// while off (tool.call) and gets the current model and effort as it starts (agent.spawn), so a change mid-chat applies to the
// next prompt and dispatch.
// Shares the AbovePrompt slot with other bands (Ponytail's).

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Band, CodexModel, Mode } from './types'

const MODES: Mode[] = ['auto', 'lightweight', 'standard', 'controlled']
const DEFAULT = '' // no --model / --effort: the Codex config applies
// shortcut: mirrors the ban in references/models.md rule 1; update both together.
const BANNED = /astra/i

const EMPTY: Band = { on: true, mode: 'auto', model: DEFAULT, effort: DEFAULT, models: [] }
const band = atom({ plugin: 'codex-collaborator', key: 'band' } as const, EMPTY)
const load = async ($: EngineInterface): Promise<Band> => ({ ...EMPTY, ...(await read($, band)) })

// shortcut: the efforts codex-companion accepts (normalizeReasoningEffort), in rising order;
// models_cache.json also lists max/ultra, which the companion rejects. Update when the companion does.
const EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh']

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// The models Codex lists for this account, from its own cache; none when it cannot be read.
export function parseModels(json: string): CodexModel[] {
  type Raw = { slug: string; visibility?: string; supported_reasoning_levels?: { effort: string }[] }
  const raw = (JSON.parse(json) as { models?: Raw[] }).models ?? []
  return raw
    .filter(m => m.visibility === 'list' && !BANNED.test(m.slug))
    .map(m => ({ slug: m.slug, efforts: (m.supported_reasoning_levels ?? []).map(l => l.effort).filter(e => EFFORTS.includes(e)) }))
}

async function codexModels($: EngineInterface): Promise<CodexModel[]> {
  const home = (await $.env.get('CODEX_HOME')) ?? `${(await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))}/.codex`
  return parseModels(await $.fs.read(`${home}/models_cache.json`)).slice(0, 20)
}

// What the skill is told when it loads.
export function settingsText(b: Band): string {
  if (!b.on) {
    return 'The developer turned codex-collaborator off in its band above the prompt. Do not dispatch to Codex. Say it is off and that the band turns it back on, then stop.'
  }
  const lines = [
    `Mode: ${b.mode === 'auto' ? 'Auto (choose by consequence, section 1)' : `${cap(b.mode)} (the developer's choice, a floor: raise it when the consequence calls for more, section 1)`}.`,
    `Codex model: ${b.model || 'config default (leave --model unset)'}.`,
    `Codex effort: ${b.effort || 'per-stage default (references/models.md)'}.`,
  ]
  return `\n\n## Band settings\n\nSet by the developer in the band; a model or effort named here is an explicit choice (references/models.md rule 4), passed as \`--model\` / \`--effort\` on every rescue dispatch, except where the prompt names a higher effort or a \`--model\` (a recheck passes its original review's model, rule 3). Rule 1 still applies.\n\n${lines.join('\n')}`
}

// What the model reads beside each prompt: the band as drawn, and what "on" asks of it.
export function bandContext(b: Band): string {
  if (!b.on) return 'codex-collaborator band: codex · off. Do not dispatch to Codex.'
  return `codex-collaborator band: codex · on · mode ${b.mode} · model ${b.model || 'config default'} · effort ${b.effort || 'default'}. ` +
    'Load the codex-collaborator skill, and follow its mode, before any Codex dispatch or cross-vendor review, for Standard or Controlled work, or when the developer asks; not for a Lightweight change.'
}

// A rescue prompt with the band's current effort and model in its leading flags (the run of
// --flags that opens the first line); flags inside the task text stay. An unset band value keeps the
// prompt's own. A higher effort already asked wins, so a Controlled review that asks for high is never
// lowered. A --model already there wins too: a recheck must run on its original review's model.
// One leading flag: a companion value flag (valueOptions) with its value, inline or spaced, quoted or
// not; or any other --flag, a bare --model included.
const FLAG = /^--(?:(?:model|effort|cwd|prompt-file)(?:=\S+|[ \t]+(?:"[^"]*"|\S+))|\S+)(?=\s|$)/

export function withBand(prompt: string, b: Band): string {
  const [line = '', ...rest] = prompt.split('\n')
  const cr = line.endsWith('\r') ? '\r' : ''
  let text = line.slice(0, line.length - cr.length).trimStart()
  const flags: string[] = []
  for (let m = text.match(FLAG); m; m = text.match(FLAG)) {
    flags.push(m[0])
    text = text.slice(m[0].length).trimStart()
  }
  const name = (f: string) => f.match(/^--[^\s=]+/)?.[0]
  // The companion takes the last --effort, unquoted, and lowercases it.
  const asked = flags.filter(f => name(f) === '--effort').at(-1)?.replace(/^--effort[=\s]*/, '').replace(/^"(.*)"$/, '$1').toLowerCase()
  const effort = asked && EFFORTS.indexOf(asked) > EFFORTS.indexOf(b.effort) ? '' : b.effort
  const model = flags.some(f => /^--model[=\s]+\S/.test(f)) ? '' : b.model
  if (!effort && !model) return prompt
  const kept = flags.filter(f => !(effort && name(f) === '--effort') && !(model && name(f) === '--model'))
  const head = [...(model ? ['--model', model] : []), ...(effort ? ['--effort', effort] : []), ...kept, text]
  return [head.filter(Boolean).join(' ') + cr, ...rest].join('\n')
}

// Saved settings from an older version: 'critical' became 'controlled'; an unknown mode falls back to
// auto, an effort the companion rejects (max, ultra) to the default, and a banned model to the default.
export function restore(saved: Partial<Band>): Partial<Band> {
  const mode = (saved.mode as string) === 'critical' ? 'controlled' : saved.mode
  const effort = saved.effort && EFFORTS.includes(saved.effort) ? saved.effort : DEFAULT
  const model = saved.model && !BANNED.test(saved.model) ? saved.model : DEFAULT
  return { ...saved, mode: mode && MODES.includes(mode) ? mode : 'auto', effort, model }
}

async function start($: EngineInterface) {
  const saved = restore(((await $.store.get('settings')) ?? {}) as Partial<Band>)
  const models = await codexModels($).catch(() => [])
  // An effort the saved model no longer lists falls back to the default.
  const fits = models.find(m => m.slug === saved.model)?.efforts.includes(saved.effort ?? '') ?? true
  await update($, band, () => ({ ...EMPTY, ...saved, effort: fits ? saved.effort : DEFAULT, models }))
}

async function save($: EngineInterface, change: Partial<Band>) {
  await update($, band, b => ({ ...EMPTY, ...b, ...change }))
  const { on, mode, model, effort } = await load($)
  await $.store.set('settings', { on, mode, model, effort })
}

const OFF = 'codex-collaborator is off in its band above the prompt. Do not dispatch to Codex; tell the developer the band turns it back on.'

export const register: Register = (on, _options) => {
  on('session.start', async ($, e, next) => {
    await start($)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('skill.prompt', async ($, e, next) => {
    if (!e.skill.endsWith('codex-collaborator')) return next(e)
    const r = await next(e)
    const b = await load($)
    return { text: b.on ? r.text + settingsText(b) : settingsText(b) }
  }).catch(($, e, next) => next(e))

  // Every prompt carries the band, so Claude knows it without the skill loaded.
  on('prompt.submit', async ($, e, next) => {
    const b = await load($)
    return next({ ...e, context: [...(e.context ?? []), bandContext(b)] })
  }).catch(($, e, next) => next(e))

  // At dispatch, not skill load: a band change mid-chat reaches the next Codex job.
  on('tool.call', { tool: 'Agent' }, async ($, e, next) => {
    if (e.subagent_type !== 'codex:codex-rescue') return next(e)
    const b = await load($)
    if (!b.on) return { deny: OFF }
    return next(e)
  }).catch(($, e, next) => next(e))

  // The flags go in once the call is allowed: a rewrite at tool.call changes the input auto mode
  // judged, and it refuses the call until it is sent again as rewritten. The band is checked again here:
  // it may have been turned off while the call waited for approval, or a resumed rescue agent skips tool.call.
  // A resumed run's prompt is pinned, so it keeps the flags it started with.
  on('agent.spawn', async ($, e, next) => {
    if (e.subagentType !== 'codex:codex-rescue') return next(e)
    const b = await load($)
    if (!b.on) return { deny: OFF }
    return next({ ...e, prompt: withBand(e.prompt, b) })
  }).catch(($, e, next) => next.called || e.subagentType !== 'codex:codex-rescue' ? next(e)
    : { deny: 'The codex-collaborator band could not be read, so its model and effort are unknown. Tell the developer; do not dispatch again until it is fixed.' })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Other mods (Ponytail) share this slot: draw theirs below ours instead of replacing it.
    const below = await next(e).catch(() => undefined)
    const b = await load($)
    const { Box, Text, Button, Select } = $.ui.resolve(e)
    const width = e.surface === 'terminal' ? e.props.bodyColumns : undefined

    const toggle = <Button key="power" plain onPress={() => save($, { on: !b.on })}>
      <Text color={b.on ? 'suggestion' : 'inactive'}>◆</Text> codex · {b.on ? 'on' : 'off'}
    </Button>

    const current = b.models.find(m => m.slug === b.model)
    const efforts = current?.efforts ?? [...new Set(b.models.flatMap(m => m.efforts))]
    const row = !b.on ? toggle : (
      <Box flexDirection="row" alignItems="center" gap={1} width={width}>
        {toggle}
        {MODES.map(mode => (
          <Button
            key={`mode-${mode}`}
            label={mode}
            {...(mode === b.mode ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })}
            onPress={() => save($, { mode })}
          />
        ))}
        <Box flexGrow={1} />
        <Select
          key="model"
          label="model"
          value={b.model}
          options={[{ value: DEFAULT, label: 'config default' }, ...b.models.map(m => ({ value: m.slug }))]}
          onSelect={model => {
            const fits = b.models.find(m => m.slug === model)?.efforts.includes(b.effort) ?? true
            void save($, { model, effort: fits ? b.effort : DEFAULT })
          }}
        />
        <Select
          key="effort"
          label="effort"
          value={b.effort}
          options={[{ value: DEFAULT, label: 'default' }, ...efforts.map(value => ({ value }))]}
          onSelect={effort => void save($, { effort })}
        />
      </Box>
    )
    return below ? <Box flexDirection="column">{row}{below}</Box> : row
  }).catch(($, e, next) => next(e))
}
