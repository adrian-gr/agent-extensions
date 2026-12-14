import { expect, test } from 'claude-code/testing'

import { withBand } from './register'

const BAND = { on: true, mode: 'auto', model: '', effort: '', models: [] } as const

test('withBand puts the current model and effort on the flag line', async () => {
  const prompt = '--fresh --wait --model old-model --effort low Do X\nbody --model keep'
  expect(withBand(prompt, { ...BAND, model: 'new', effort: 'high' }))
    .toBe('--model new --effort high --fresh --wait Do X\nbody --model keep')
  // Unset band values leave the prompt's own flags alone.
  expect(withBand(prompt, BAND)).toBe(prompt)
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
