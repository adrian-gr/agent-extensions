import { expect, test } from 'claude-code/testing'

import { bandContext, parseModels, restore, withBand } from './register'
import type { Band } from './types'

const BAND: Band = { on: true, mode: 'auto', model: '', effort: '', models: [] }

test('withBand puts the current model and effort on the flag line', async () => {
  const prompt = '--fresh --wait --effort low Do X\nbody --model keep'
  expect(withBand(prompt, { ...BAND, model: 'new', effort: 'high' }))
    .toBe('--model new --effort high --fresh --wait Do X\nbody --model keep')
  // A model the prompt names (a recheck's original review model) is not replaced.
  expect(withBand('--fresh --model a Recheck X', { ...BAND, model: 'b', effort: 'high' }))
    .toBe('--effort high --fresh --model a Recheck X')
  // Unset band values leave the prompt's own flags alone.
  expect(withBand(prompt, BAND)).toBe(prompt)
  // A higher effort the prompt asks for (a Controlled review) is not lowered by the band.
  expect(withBand('--fresh --effort high Review X', { ...BAND, effort: 'low' }))
    .toBe('--fresh --effort high Review X')
})

test('withBand rewrites only the leading flags, never flags inside the task text', async () => {
  const prompt = '--fresh Explain why --model x and --effort y fail'
  expect(withBand(prompt, { ...BAND, model: 'new', effort: 'high' }))
    .toBe('--model new --effort high --fresh Explain why --model x and --effort y fail')
  // An effort in the task text is not taken as the asked effort.
  expect(withBand('Use --effort xhigh here', { ...BAND, effort: 'low' })).toBe('--effort low Use --effort xhigh here')
  const nb = { ...BAND, model: 'new' }
  // Quoted, inline and bare values are flags of their own; a named model stays, a bare --model is replaced.
  expect(withBand('--cwd "C:/My --model Dir" Do X', nb)).toBe('--model new --cwd "C:/My --model Dir" Do X')
  expect(withBand('--model=old Do X', nb)).toBe('--model=old Do X')
  expect(withBand('--fresh --model', nb)).toBe('--model new --fresh')
  // The companion lowercases and takes the last --effort; a higher one is still not lowered.
  expect(withBand('--effort HIGH Review X', { ...BAND, effort: 'low' })).toBe('--effort HIGH Review X')
  expect(withBand('--effort low --effort high Review X', { ...BAND, effort: 'medium' })).toBe('--effort low --effort high Review X')
  // CRLF prompts keep their line ends.
  expect(withBand('--fresh\r\nDo X\r\nBody', nb)).toBe('--model new --fresh\r\nDo X\r\nBody')
})

test('only efforts the companion accepts are offered or restored', async () => {
  const cache = JSON.stringify({ models: [{ slug: 'm', visibility: 'list',
    supported_reasoning_levels: [{ effort: 'low' }, { effort: 'xhigh' }, { effort: 'max' }, { effort: 'ultra' }] }] })
  expect(parseModels(cache)).toEqual([{ slug: 'm', efforts: ['low', 'xhigh'] }])
  expect(restore({ effort: 'max' }).effort).toBe('')
  expect(restore({ effort: 'ultra' }).effort).toBe('')
  expect(restore({ effort: 'xhigh' }).effort).toBe('xhigh')
})

test('a rescue dispatch gets the band settings; other agents pass untouched', async ($, on) => {
  const seen: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', (_, e) => {
    seen.push((e as { prompt: string }).prompt)
    return { result: {} }
  })
  // What the band saved earlier, read at session start.
  on('store.get', () => ({ value: { on: true, mode: 'auto', model: 'm1', effort: 'medium' } }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  await $.tool.call({ tool: 'Agent', description: 'd', subagent_type: 'codex:codex-rescue', prompt: '--fresh --wait Do X' })
  await $.tool.call({ tool: 'Agent', description: 'd', subagent_type: 'Explore', prompt: '--fresh Do Y' })
  expect(seen).toEqual(['--model m1 --effort medium --fresh --wait Do X', '--fresh Do Y'])
})

test('a rescue dispatch is refused while the band is off', async ($, on) => {
  let reached = false
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: { on: false, mode: 'auto', model: '', effort: '' } }))
  on('tool.call', () => {
    reached = true
    return { result: {} }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const r = await $.tool.call({ tool: 'Agent', description: 'd', subagent_type: 'codex:codex-rescue', prompt: 'Do X' })
  expect(reached).toBe(false)
  expect(String((r as { deny?: string }).deny)).toContain('off')
})

test('bandContext states the band as drawn', async () => {
  expect(bandContext({ ...BAND, mode: 'standard', model: 'gpt-x', effort: 'medium' }))
    .toContain('codex · on · mode standard · model gpt-x · effort medium.')
  expect(bandContext(BAND)).toContain('codex · on · mode auto · model config default · effort default.')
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
