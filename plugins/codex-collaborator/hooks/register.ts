import type { Register } from 'claude-code'

import { register as band } from './band/register'
import { register as telemetry } from './telemetry/register'

// The engine loads one hooks module per plugin: this one registers both.
export const register: Register = (on, options) => {
  band(on, options)
  telemetry(on, options)
}
