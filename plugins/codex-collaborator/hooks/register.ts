import type { Register } from 'claude-code'

import { bandPromptContext, register as band } from './band/register'

// The engine loads one hooks module per plugin.
export const register: Register = (on, options) => {
  band(on, options)

  // Claude Code accepts one prompt.submit registration per plugin.
  on('prompt.submit', async ($, e, next) => {
    const bandLine = await bandPromptContext($).catch(() => undefined)
    return next(bandLine === undefined ? e : { ...e, context: [...(e.context ?? []), bandLine] })
  }).catch(($, e, next) => next(e))
}
