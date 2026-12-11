export type Usage = {
  model: string
  context: number | null
  fiveHour: { percent: number; resetsAt?: string } | null
  week: number | null
}

declare module 'claude-code' {
  interface PluginState {
    usepal: { usage: Usage | null }
  }
}
