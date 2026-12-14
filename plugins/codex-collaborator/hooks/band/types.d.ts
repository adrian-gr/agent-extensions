export type Mode = 'auto' | 'lightweight' | 'standard' | 'critical'

export type JobStatus = 'running' | 'background' | 'done' | 'failed'

// One dispatch to the Codex rescue subagent.
export type Job = {
  id: number
  agentId?: string
  stage: string
  readOnly: boolean
  model: string
  effort: string
  thread: 'fresh' | 'resume' | ''
  started: number
  ended?: number
  status: JobStatus
}

export type Tokens = { input: number; output: number; cacheRead: number; cacheWrite: number }

export type Band = {
  session: string
  mode: Mode
  details: boolean
  jobs: Job[]
  nextJob: number
  cost: number
  turnCosts: number[]
  turns: number
  tokens: Tokens
  busyMs: number
}

declare module 'claude-code' {
  interface PluginState {
    'codex-collaborator': { band: Band }
  }
}
