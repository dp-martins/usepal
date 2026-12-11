import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

import type { Usage } from '../types'

const usage = atom({ plugin: 'usepal', key: 'usage' } as const, null)

// green < 40 ≤ blue < 50 ≤ yellow < 65 ≤ orange < 85 ≤ red
export function colorFor(pct: number): string {
  if (pct < 40) return '#00d700'
  if (pct < 50) return '#0087ff'
  if (pct < 65) return '#ffd700'
  if (pct < 85) return '#ff8700'
  return '#ff0000'
}

export function bar(pct: number, width = 8): string {
  const filled = Math.max(0, Math.min(width, Math.round((pct * width) / 100)))
  return '▓'.repeat(filled) + '░'.repeat(width - filled)
}

export function prettyModel(id: string): string {
  // claude-opus-5-5 -> Opus 5.5; anything else is shown as given
  const m = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(id)
  const [, family, major, minor] = m ?? []
  if (!family || !major || !minor) return id
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${major}.${minor}`
}

export function clock(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function windowOf(limits: SessionRateLimit[], kind: string) {
  return limits.find(l => l.kind === kind) ?? null
}

async function refresh($: EngineInterface) {
  const [u, model] = await Promise.all([$.session.usage(), $.session.model()])
  const five = windowOf(u.rateLimits, 'five_hour')
  const week = windowOf(u.rateLimits, 'seven_day')
  const value: Usage = {
    model: prettyModel(model),
    context: u.context.percent ?? null,
    fiveHour: five ? { percent: five.percentUsed, resetsAt: five.resetsAt } : null,
    week: week ? week.percentUsed : null,
  }
  await update($, usage, () => value)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  on('session.measure', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const u = await read($, usage)
    if (u === null || e.props.maxRows < 1) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const wide = e.props.columns >= 80
    const sep = <Text dimColor> │ </Text>

    const meter = (label: string, pct: number, suffix?: string) => (
      <Text>
        <Text dimColor>{label} </Text>
        <Text color={colorFor(pct)}>
          {wide ? `${bar(pct)} ` : ''}
          {Math.round(pct)}%
        </Text>
        {suffix ? <Text dimColor> {suffix}</Text> : null}
      </Text>
    )

    const parts = [<Text>{u.model}</Text>]
    if (u.context !== null) parts.push(meter('ctx', u.context))
    if (u.fiveHour) {
      const r = u.fiveHour.resetsAt
      parts.push(meter('5h', u.fiveHour.percent, r ? `↻${clock(r)}` : undefined))
    }
    if (u.week !== null) parts.push(meter('week', u.week))

    const row = (
      <Box width={e.props.columns} justifyContent="flex-end">
        <Text wrap="truncate-end">
          {parts.flatMap((p, i) => (i === 0 ? [p] : [sep, p]))}
        </Text>
      </Box>
    )

    // Keep whatever is drawn beneath (the person's own status line command,
    // other mods) above the bar.
    const beneath = await next(e)
    if (!e.props.text) {
      return (
        <Box flexDirection="column">
          {beneath}
          {row}
        </Box>
      )
    }
    return (
      <Box flexDirection="column">
        {beneath}
        {e.props.maxRows > 1 ? row : null}
      </Box>
    )
  })
}
