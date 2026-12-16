export type Mode = 'auto' | 'lightweight' | 'standard' | 'controlled'

// A Codex model from ~/.codex/models_cache.json and the efforts it takes.
export type CodexModel = { slug: string; efforts: string[] }

// '' for model or effort: leave the flag unset so the Codex config applies.
export type Band = {
  on: boolean
  mode: Mode
  model: string
  effort: string
  models: CodexModel[]
}

declare module 'claude-code' {
  interface PluginState {
    'codex-collaborator': { band: Band }
  }
}
