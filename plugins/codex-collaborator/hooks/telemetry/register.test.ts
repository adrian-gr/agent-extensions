import type { EngineInterface, On, PromptSubmitInput, Register, TurnStepChunk, TurnStepInput, TurnStepResult, TurnUsage } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { register } from '../register'

const HOME = '/synthetic-home'
const ENV = { HOME, USERPROFILE: HOME }
const SESSIONS = `${HOME}/.claude/telemetry/sessions`
const SID = '22222222-2222-4222-8222-222222222222'
const MODEL = 'claude-opus-4-5'
const TURN: TurnStepInput = { turnId: 'turn_fixture', index: 0, model: MODEL, effort: 'high', messageCount: 1 }
const USAGE: TurnUsage = {
  model: MODEL, input_tokens: 4, output_tokens: 8, cache_read_input_tokens: 20,
  cache_creation_input_tokens: 6, ephemeral_5m_input_tokens: 2, ephemeral_1h_input_tokens: 4,
}
const ANSWER = 'synthetic engine response'
const WRITE_DEBUG = { text: 'telemetry: turn.step write_failed', to: 'debug' }
const NO_PROMPT = 'node C:/fixture/codex-companion.mjs task --fresh'
const WITH_PROMPT = `${NO_PROMPT} --prompt-file fixture.txt`
type Fault = 'write' | 'rename' | 'session.id'

function normalizePath(path: string) {
  return path.replaceAll('\\', '/').replace(/^[A-Za-z]:(?=\/)/, '').replace(/\/$/, '')
}

async function requestPath(agent = 'main', input = TURN) {
  const bytes = new TextEncoder().encode(`${agent}\n${input.turnId}\n${input.index}`)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
  return normalizePath(`${SESSIONS}/${SID}/${hash}.json`)
}

function modelResult(input: Pick<TurnStepInput, 'turnId' | 'index'>, usage: TurnUsage | null): TurnStepResult {
  return { turnId: input.turnId, index: input.index, answer: ANSWER, toolUses: [], stopReason: 'end_turn', usage }
}

async function collectStep(stream: AsyncGenerator<TurnStepChunk, TurnStepResult>) {
  const chunks: TurnStepChunk[] = []
  let item = await stream.next()
  while (!item.done) {
    chunks.push(item.value)
    item = await stream.next()
  }
  return { result: item.value, chunks }
}

const step = ($: Engine, input = TURN) => collectStep($.turn.step(input))

function fakeEngine(on: On) {
  const state = {
    enabled: true,
    session: SID,
    usage: USAGE as TurnUsage | null,
    fault: undefined as Fault | undefined,
    beforeWrite: undefined as ((path: string) => Promise<void>) | undefined,
    faults: [] as Fault[],
    files: new Map<string, string>(),
    writes: [] as string[],
    renames: [] as { from: string, to: string }[],
    logs: [] as { text: string, to: string }[],
    turns: [] as Pick<TurnStepInput, 'turnId' | 'index' | 'agentId'>[],
    prompts: [] as PromptSubmitInput[],
  }
  const fail = (operation: Fault) => {
    if (state.fault === operation) {
      state.faults.push(operation)
      // The runtime rejection has no code. Its message must stay out of diagnostics.
      throw new Error('injected failure https://fixture-user:fixture-pass@private.example.test/')
    }
  }
  function sessionId() {
    fail('session.id')
    return state.session
  }
  function fileExists(path: string) {
    const normalized = normalizePath(path)
    return (normalized === normalizePath(SESSIONS) && state.enabled) || state.files.has(normalized)
  }
  async function writeFile(rawPath: string, text: string) {
    const path = normalizePath(rawPath)
    state.writes.push(path)
    await state.beforeWrite?.(path)
    if (state.fault === 'write') state.files.set(path, text.slice(0, 5))
    fail('write')
    state.files.set(path, text)
  }
  mock.env(on, ENV)
  on('session.id', () => ({ value: sessionId() }))
  on('fs.exists', (_, e) => ({ value: fileExists(e.path) }))
  on('fs.remove', (_, e) => {
    state.files.delete(normalizePath(e.path))
    return { value: undefined }
  })
  on('fs.write', async (_, e) => {
    await writeFile(e.path, e.text)
    return { value: undefined }
  })
  on('fs.rename', (_, e) => {
    const from = normalizePath(e.from)
    const to = normalizePath(e.to)
    state.renames.push({ from, to })
    fail('rename')
    const content = state.files.get(from)
    if (content === undefined) throw new Error('rename source missing in filesystem fake')
    state.files.set(to, content)
    state.files.delete(from)
    return { value: undefined }
  })
  on('ui.log', (_, e) => {
    state.logs.push({ text: e.text, to: e.to })
    return { value: undefined }
  })
  async function* turn(e: TurnStepInput) {
    state.turns.push({ turnId: e.turnId, index: e.index, agentId: e.agentId })
    const usage = state.usage
    yield { kind: 'text', index: 0, text: ANSWER } as const
    yield { kind: 'stop', stopReason: 'end_turn', usage } as const
    return modelResult(e, usage)
  }
  function prompt(e: PromptSubmitInput) {
    state.prompts.push(e)
    return { text: e.text, context: e.context }
  }
  on('turn.step', async function* (_, e) { return yield* turn(e) })
  on('prompt.submit', (_, e) => prompt(e))
  return Object.assign(state, { turn, prompt, sessionId, fileExists, writeFile })
}

function expectStep(observed: Awaited<ReturnType<typeof step>>, input: TurnStepInput, usage = USAGE as TurnUsage | null) {
  expect(observed.result).toEqual(modelResult(input, usage))
  expect(observed.chunks).toEqual([
    { kind: 'text', index: 0, text: ANSWER },
    { kind: 'stop', stopReason: 'end_turn', usage },
  ])
}

function expectRecord(text: string | undefined, input = TURN, agent = 'main', usage = USAGE as TurnUsage | null) {
  expect(text).toBeDefined()
  const { at, ...record } = JSON.parse(text!)
  expect(typeof at).toBe('string')
  expect(Number.isFinite(Date.parse(at))).toBe(true)
  expect(record).toEqual({ v: 1, session: SID, agent, turnId: input.turnId,
    index: input.index, model: input.model, effort: input.effort, usage })
}

for (const fault of ['write', 'rename', 'session.id'] as const) {
  test(`FS-1: turn.step passes the stream and result through when ${fault} rejects`, async ($, on) => {
    const state = fakeEngine(on)
    expectStep(await step($), TURN)
    const final = await requestPath()
    expectRecord(state.files.get(final))
    const original = state.files.get(final)
    state.fault = fault
    const input = { ...TURN, index: 1 }
    expectStep(await step($, input), input)
    expect(state.turns.map(turn => turn.index)).toEqual([0, 1])
    expect(state.faults).toEqual([fault])
    expect(state.files.get(final)).toBe(original)
    expect(state.files.has(await requestPath('main', input))).toBe(false)
    expect(state.logs).toEqual([WRITE_DEBUG])
  })
}

test('FS-1: prompt.submit reaches next once unchanged when session.id rejects', async ($, on) => {
  const state = fakeEngine(on)
  expectStep(await step($), TURN)
  expectRecord(state.files.get(await requestPath()))
  const prompt = { text: 'Keep synthetic prompt intact', context: ['existing context'] }
  const healthy = await $.prompt.submit(prompt)
  expect(healthy.context).toContain(`telemetry: claude session ${SID}`)
  state.fault = 'session.id'
  const failed = await $.prompt.submit(prompt)
  expect(state.prompts).toHaveLength(2)
  const [before, after] = state.prompts
  // The band independently adds its own context. Remove only the successful telemetry line.
  const context = before.context?.filter(line => line !== `telemetry: claude session ${SID}`)
  expect(context).toContain('existing context')
  expect(after).toEqual({ ...before, context })
  expect(failed).toEqual({ ...healthy, context })
  expect(state.faults).toEqual(['session.id'])
  expect(state.logs).toEqual([{ text: 'telemetry: prompt.submit failed', to: 'debug' }])
})

function captureHook<Handler>(event: string): Handler {
  let handler: Handler | undefined
  register(((pattern: string, callback: Handler) => {
    if (pattern === event) handler = callback
    return { catch() {} }
  }) as On, {} as Parameters<Register>[1])
  if (!handler) throw new Error(`Missing hook for ${event}`)
  return handler
}

function failingLogger(mode: 'throws' | 'rejects', state: ReturnType<typeof fakeEngine>) {
  let handled = false
  // Observe consumption of a real rejected promise without leaking an unhandled rejection to the runner.
  class DiagnosticRejection extends Promise<never> {
    override then<T = never, U = never>(
      fulfilled?: ((value: never) => T | PromiseLike<T>) | null,
      rejected?: ((reason: unknown) => U | PromiseLike<U>) | null,
    ): Promise<T | U> {
      handled = true
      return super.then(fulfilled, rejected)
    }
  }
  const log = (text: string, options: { to: string }) => {
    state.logs.push({ text, to: options.to })
    const error = new Error('injected diagnostic failure')
    if (mode === 'throws') throw error
    const rejected = new DiagnosticRejection((_, reject) => reject(error))
    Promise.prototype.then.call(rejected, undefined, () => undefined)
    return rejected
  }
  // Override the method at the hook boundary so the test kit cannot normalize a throw into a rejection.
  const engine = {
    env: { get: async (name: keyof typeof ENV) => ENV[name] },
    fs: { exists: async (path: string) => state.fileExists(path), write: state.writeFile },
    session: { id: async () => state.sessionId() },
    state: { get: async () => ({ value: undefined }) },
    ui: { log },
  } as unknown as EngineInterface
  const expectHandled = async () => {
    await Promise.resolve()
    if (mode === 'rejects') expect(handled).toBe(true)
  }
  return { engine, expectHandled }
}

for (const mode of ['throws', 'rejects'] as const) {
  test(`F-4: turn.step preserves the stream and result when ui.log ${mode}`, async (_, on) => {
    const state = fakeEngine(on)
    const { engine, expectHandled } = failingLogger(mode, state)
    state.fault = 'write'
    const hook = captureHook<($: EngineInterface, input: TurnStepInput, next: typeof state.turn) =>
      ReturnType<typeof state.turn>>('turn.step')
    const observed = await collectStep(hook(engine, TURN, state.turn))
    expectStep(observed, TURN)
    expect(state.turns).toHaveLength(1)
    expect(state.faults).toEqual(['write'])
    expect(state.logs).toEqual([WRITE_DEBUG])
    await expectHandled()
  })

  test(`F-4: prompt.submit forwards band context once when ui.log ${mode}`, async (_, on) => {
    const state = fakeEngine(on)
    const { engine, expectHandled } = failingLogger(mode, state)
    state.fault = 'session.id'
    const hook = captureHook<($: EngineInterface, input: PromptSubmitInput, next: typeof state.prompt) =>
      Promise<ReturnType<typeof state.prompt>>>('prompt.submit')
    const prompt = { text: 'Keep synthetic prompt intact', context: ['existing context'] }
    const expected = { ...prompt, context: [...prompt.context,
      'codex-collaborator band: codex · on · mode auto · model config default · effort default.'] }
    expect(await hook(engine, prompt, state.prompt)).toEqual(expected)
    expect(state.prompts).toEqual([expected])
    expect(state.faults).toEqual(['session.id'])
    expect(state.logs).toEqual([{ text: 'telemetry: prompt.submit failed', to: 'debug' }])
    await expectHandled()
  })
}

test('FS-2: overlapping writes use distinct temp names and publish one complete request', async ($, on) => {
  const state = fakeEngine(on)
  let release!: () => void
  const bothWriting = new Promise<void>(resolve => { release = resolve })
  state.beforeWrite = async () => {
    if (state.writes.length === 2) release()
    await bothWriting
  }
  const left = step($)
  const right = step($)
  const results = await Promise.all([left, right])
  for (const result of results) expectStep(result, TURN)
  const final = await requestPath()
  expect(state.writes).toHaveLength(2)
  expect(new Set(state.writes).size).toBe(2)
  for (const temp of state.writes) {
    expect(temp.startsWith(`${final}.`)).toBe(true)
    expect(temp.endsWith('.tmp')).toBe(true)
    expect(state.renames).toContainEqual({ from: temp, to: final })
  }
  expect([...state.files.keys()]).toEqual([final])
  expectRecord(state.files.get(final))
  expect(state.logs).toEqual([])
})

test('FS-2: interrupted temp write followed by retry publishes one whole file', async ($, on) => {
  const state = fakeEngine(on)
  state.fault = 'write'
  expectStep(await step($), TURN)
  expect(state.faults).toEqual(['write'])
  expect(state.renames).toEqual([])
  const final = await requestPath()
  expect(state.files.has(final)).toBe(false)
  state.fault = undefined
  expectStep(await step($), TURN)
  expect(state.writes).toHaveLength(2)
  expect(state.writes[0]).not.toBe(state.writes[1])
  for (const path of state.writes) {
    expect(path.startsWith(`${final}.`)).toBe(true)
    expect(path.endsWith('.tmp')).toBe(true)
  }
  expect(state.renames).toEqual([{ from: state.writes[1], to: final }])
  expect([...state.files.keys()].filter(path => path.endsWith('.json'))).toEqual([final])
  expectRecord(state.files.get(final))
  expect(state.logs).toEqual([WRITE_DEBUG])
})

test('FS-2: main and subagent requests with the same turn and index stay separate', async ($, on) => {
  const state = fakeEngine(on)
  expectStep(await step($), TURN)
  state.usage = null
  const input = { ...TURN, agentId: 'agent_fixture', effort: 3 }
  expectStep(await step($, input), input, null)
  const main = await requestPath()
  const agent = await requestPath(input.agentId, input)
  expect([...state.files.keys()].sort()).toEqual([main, agent].sort())
  expectRecord(state.files.get(main))
  expectRecord(state.files.get(agent), input, input.agentId, null)
})

test('FS-5: missing opt-in directory prevents all telemetry writes', async ($, on) => {
  const state = fakeEngine(on)
  state.enabled = false
  expectStep(await step($), TURN)
  expect(state.writes).toEqual([])
  expect(state.renames).toEqual([])
  expect(state.logs).toEqual([])
  state.enabled = true
  expectStep(await step($), TURN)
  expectRecord(state.files.get(await requestPath()))
})

test('FS-5: invalid identities and settings and nested secrets stay out of sidecars', async ($, on) => {
  const state = fakeEngine(on)
  const secret = 'sk-ant-synthetic-never-a-token'
  const nested = 'ghp_synthetic_never_a_token'
  const credentialUrl = 'https://fixture-user:fixture-pass@private.example.test/'
  state.session = `../${secret}`
  expectStep(await step($), TURN)
  const prompt = await $.prompt.submit({ text: 'ordinary synthetic prompt' })
  expect(JSON.stringify(prompt)).not.toContain(secret)
  state.session = SID
  await step($, { ...TURN, agentId: `../${nested}` })
  await step($, { ...TURN, turnId: credentialUrl })
  await step($, { ...TURN, index: -1 })
  expect(state.writes).toEqual([])

  const injected = { ...USAGE, model: `${MODEL}-${secret}`, extra: { text: nested, url: credentialUrl } }
  state.usage = injected
  const input = { ...TURN, model: injected.model, effort: nested as unknown as TurnStepInput['effort'] }
  await step($, input)
  const final = await requestPath()
  expect([...state.files.keys()]).toEqual([final])
  const text = state.files.get(final)!
  const { at, ...record } = JSON.parse(text)
  expect(typeof at).toBe('string')
  expect(Number.isFinite(Date.parse(at))).toBe(true)
  expect(record).toEqual({ v: 1, session: SID, agent: 'main', turnId: TURN.turnId,
    index: TURN.index, model: null, effort: null, usage: { ...USAGE, model: null } })
  const output = JSON.stringify([state.writes, [...state.files], state.logs])
  for (const raw of [secret, nested, 'fixture-user:fixture-pass']) expect(output).not.toContain(raw)
  expect(JSON.stringify(state.writes)).not.toContain(TURN.turnId)
})

test('FS-7: every telemetry write can fail without changing companion allow and deny outcomes', async ($, on) => {
  const state = fakeEngine(on)
  const commands: string[] = []
  on('tool.call', (_, e) => {
    commands.push((e as { command: string }).command)
    return { result: { synthetic: 'passed' } }
  })
  const decisions = async () => [
    await $.tool.call({ tool: 'Bash', command: NO_PROMPT }),
    await $.tool.call({ tool: 'Bash', command: WITH_PROMPT }),
  ]
  state.enabled = false
  const baseline = await decisions()
  expect(baseline[0].deny).toContain('--prompt-file')
  expect(baseline[1].deny).toBeUndefined()
  expect(commands).toEqual([WITH_PROMPT])

  state.enabled = true
  state.fault = 'write'
  expectStep(await step($), TURN)
  const actual = await decisions()
  expectStep(await step($, { ...TURN, index: 1 }), { ...TURN, index: 1 })
  expect(actual).toEqual(baseline)
  expect(commands).toEqual([WITH_PROMPT, WITH_PROMPT])
  expect(state.faults).toEqual(['write', 'write'])
  expect(state.logs).toEqual([WRITE_DEBUG, WRITE_DEBUG])
})
