import type { EngineInterface, Register, TurnStepInput, TurnStepResult } from 'claude-code'

// Telemetry Phase 2 (telemetry/README.md#claude-usage): one file per model request, written only
// while ~/.claude/telemetry/sessions exists (opt-in; `telemetry.mjs enable` creates it owner-only,
// so every file inherits that). Recording never changes what the engine returns or the prompt:
// each failure is caught and logged to the debug log with a fixed line. Registers no tool.call hook.

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const NAME = /^[A-Za-z0-9_-]{1,64}$/
const MODEL = /^claude-(opus|sonnet|haiku|fable)(-[0-9]+){1,3}(\[1m\])?$/
const LEVELS: unknown[] = ['low', 'medium', 'high', 'xhigh', 'max']
const COUNTERS = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens',
  'ephemeral_5m_input_tokens', 'ephemeral_1h_input_tokens'] as const

const model = (value: unknown) => (typeof value === 'string' && MODEL.test(value) ? value : null)
const effort = (value: unknown) =>
  LEVELS.includes(value) || (typeof value === 'number' && Number.isFinite(value) && value >= 0) ? value : null
const count = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0

async function sessionsDir($: EngineInterface) {
  const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
  return home ? `${home.replaceAll('\\', '/').replace(/\/$/, '')}/.claude/telemetry/sessions` : undefined
}

// A diagnostic is best-effort: a log call that throws or rejects never reaches the hook (F-4).
function note($: EngineInterface, text: string) {
  try {
    Promise.resolve($.ui.log(text, { to: 'debug' })).catch(() => undefined)
  } catch {
    // Nothing else to tell: the hook carries on.
  }
}

// The file name is a hash, so no raw identifier reaches a path.
async function hash(text: string) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function record($: EngineInterface, e: TurnStepInput, result: TurnStepResult) {
  const dir = await sessionsDir($)
  if (!dir || !(await $.fs.exists(dir))) return
  const session = await $.session.id()
  const agent = e.agentId ?? 'main'
  if (typeof session !== 'string' || !UUID.test(session) || typeof agent !== 'string' || !NAME.test(agent)
    || typeof e.turnId !== 'string' || !NAME.test(e.turnId) || !Number.isSafeInteger(e.index) || e.index < 0) return
  const reported = result.usage as Record<string, unknown> | null
  const usage = reported && {
    ...Object.fromEntries(COUNTERS.filter(field => count(reported[field])).map(field => [field, reported[field]])),
    model: model(reported.model),
  }
  const final = `${dir}/${session}/${await hash(`${agent}\n${e.turnId}\n${e.index}`)}.json`
  // A unique temp name per attempt: overlapping writes of one request never share a file.
  const temp = `${final}.${Date.now().toString(36)}${Math.random().toString(36).slice(2)}.tmp`
  await $.fs.write(temp, JSON.stringify({ v: 1, session, agent, turnId: e.turnId, index: e.index,
    model: model(e.model), effort: effort(e.effort), usage, at: new Date().toISOString() }))
  await $.fs.rename(temp, final)
}

// The session ID beside each prompt lets the launcher write `claude session <id>` in Runs lines.
// A plugin registers `prompt.submit` once, so the band's hook calls this (DEC-8). It never throws.
export async function telemetryLine($: EngineInterface): Promise<string | undefined> {
  try {
    const dir = await sessionsDir($)
    const session = dir && (await $.fs.exists(dir)) ? await $.session.id() : undefined
    return session && UUID.test(session) ? `telemetry: claude session ${session}` : undefined
  } catch {
    note($, 'telemetry: prompt.submit failed')
    return undefined
  }
}

// Loaded through hooks/register.ts beside the band: one hooks module per plugin.
export const register: Register = on => {
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    try {
      await record($, e, result)
    } catch {
      note($, 'telemetry: turn.step write_failed')
    }
    return result
  })

}
