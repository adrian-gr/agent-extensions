import type { Register } from 'claude-code'

import { bandPromptContext, register as band } from './band/register'
import { register as telemetry, telemetryLine } from './telemetry/register'

// The engine loads one hooks module per plugin: this one registers both.
export const register: Register = (on, options) => {
  band(on, options)
  telemetry(on, options)

  // Claude Code accepts one prompt.submit registration per plugin.
  on('prompt.submit', async ($, e, next) => {
    const bandLine = await bandPromptContext($).catch(() => undefined)
    const sessionLine = await telemetryLine($)
    const lines = [bandLine, sessionLine].filter(line => line !== undefined)
    return next(lines.length ? { ...e, context: [...(e.context ?? []), ...lines] } : e)
  }).catch(($, e, next) => next(e))
}
