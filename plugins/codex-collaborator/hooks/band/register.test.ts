import { expect, test } from 'claude-code/testing'

import { bandContext, bandGap, parseModels, restore } from './register'
import type { Band } from './types'

const BAND: Band = { on: true, mode: 'auto', model: '', effort: '', models: [] }

const N = 'node "C:/x/codex/1.0.6/scripts/codex-companion.mjs" task'

test('bandGap asks for the band model and effort on a companion task call', async () => {
  const b = { ...BAND, model: 'new', effort: 'high' }
  expect(bandGap(`${N} --fresh --prompt-file p.txt`, b)).toContain('--model new --effort high')
  expect(bandGap(`${N} --fresh --model new --effort high --prompt-file p.txt`, b)).toBe('')
  // Unset band values ask for nothing.
  expect(bandGap(`${N} --fresh --prompt-file p.txt`, BAND)).toBe('')
  // A model the call names (a recheck's original review model) is kept.
  expect(bandGap(`${N} --model a --effort high --prompt-file p.txt`, b)).toBe('')
  // A bare --model is not a model.
  expect(bandGap(`${N} --model --effort high --prompt-file p.txt`, b)).toContain('--model new')
  // A higher effort asked (a Controlled review) is not lowered; quoted, inline or upper case; the last one counts.
  const low = { ...BAND, effort: 'low' }
  expect(bandGap(`${N} --effort "high" --prompt-file p.txt`, low)).toBe('')
  expect(bandGap(`${N} --effort=HIGH --prompt-file p.txt`, low)).toBe('')
  expect(bandGap(`${N} --effort high --effort minimal --prompt-file p.txt`, low)).toContain('--effort low')
})

test('bandGap reads only the companion argument line, and needs --prompt-file', async () => {
  const b = { ...BAND, model: 'new' }
  // A prompt in the same command can't pass for flags.
  expect(bandGap(`cat > p.txt <<'EOF'\nuse --model new\nEOF\n${N} --prompt-file p.txt`, b)).toContain('--model new')
  expect(bandGap(`${N} --fresh Do X with --model new`, b)).toContain('--prompt-file')
  // Other subcommands and other commands are not task dispatches.
  expect(bandGap('node "C:/x/codex-companion.mjs" status', b)).toBe('')
  expect(bandGap('git status', b)).toBe('')
})

test('only efforts the companion accepts are offered or restored', async () => {
  const cache = JSON.stringify({ models: [{ slug: 'm', visibility: 'list',
    supported_reasoning_levels: [{ effort: 'low' }, { effort: 'xhigh' }, { effort: 'max' }, { effort: 'ultra' }] }] })
  expect(parseModels(cache)).toEqual([{ slug: 'm', efforts: ['low', 'xhigh'] }])
  expect(restore({ effort: 'max' }).effort).toBe('')
  expect(restore({ effort: 'ultra' }).effort).toBe('')
  expect(restore({ effort: 'xhigh' }).effort).toBe('xhigh')
})

test('restore drops a saved banned model, so the band never asks for it', async () => {
  expect(restore({ model: 'gpt-astra', effort: 'high' }).model).toBe('')
  expect(restore({ model: 'gpt-sol' }).model).toBe('gpt-sol')
})

test('a companion call passes when it carries the band; other Bash passes untouched', async ($, on) => {
  const called: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', (_, e) => {
    called.push((e as { command: string }).command)
    return { result: {} }
  })
  // What the band saved earlier, read at session start.
  on('store.get', () => ({ value: { on: true, mode: 'auto', model: 'm1', effort: 'medium' } }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const short = await $.tool.call({ tool: 'Bash', command: `${N} --fresh --prompt-file p.txt` })
  expect(String((short as { deny?: string }).deny)).toContain('--model m1 --effort medium')
  // The input auto mode judges is left as sent.
  await $.tool.call({ tool: 'Bash', command: `${N} --fresh --model m1 --effort medium --prompt-file p.txt` })
  await $.tool.call({ tool: 'Bash', command: 'git status' })
  expect(called).toEqual([`${N} --fresh --model m1 --effort medium --prompt-file p.txt`, 'git status'])
})

test('a companion call is refused while the band is off', async ($, on) => {
  let reached = false
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: { on: false, mode: 'auto', model: '', effort: '' } }))
  on('tool.call', () => {
    reached = true
    return { result: {} }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const r = await $.tool.call({ tool: 'Bash', command: `${N} --fresh --prompt-file p.txt` })
  expect(reached).toBe(false)
  expect(String((r as { deny?: string }).deny)).toContain('off')
})

test('bandContext states the band as drawn', async () => {
  expect(bandContext({ ...BAND, mode: 'standard', model: 'gpt-x', effort: 'medium' }))
    .toContain('codex · on · mode standard · model gpt-x · effort medium.')
  expect(bandContext(BAND)).toContain('codex · on · mode auto · model config default · effort default.')
  // The skill loads by consequence, not for every change.
  expect(bandContext(BAND)).toContain('not for a Lightweight change')
  expect(bandContext({ ...BAND, on: false })).toBe('codex-collaborator band: codex · off. Do not dispatch to Codex.')
})

test('each prompt carries the band beside any context already attached', async ($, on) => {
  const seen: (readonly string[] | undefined)[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: { on: true, mode: 'critical', model: 'm1', effort: 'high' } }))
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.prompt.submit({ text: 'implement step 2' })
  expect(seen).toHaveLength(1)
  expect(seen[0]?.at(-1)).toContain('codex · on · mode controlled · model m1 · effort high.') // saved 'critical' migrated
})

test('restore migrates critical to controlled and drops unknown modes', async () => {
  expect(restore({ mode: 'critical' as never }).mode).toBe('controlled')
  expect(restore({ mode: 'standard' }).mode).toBe('standard')
  expect(restore({ mode: 'bogus' as never }).mode).toBe('auto')
  expect(restore({}).mode).toBe('auto')
})
