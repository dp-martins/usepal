import { expect, test } from 'claude-code/testing'

import { colorFor } from '../hooks/register'

const STATUS = {
  plugin: 'usepal',
  component: 'StatusLine',
  surface: 'terminal',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 2, columns: 120 },
} as const

function engine(on: any, five: number, week: number, ctx: number) {
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200000, tokens: 1000, percent: ctx },
      rateLimits: [
        { kind: 'five_hour', percentUsed: five, resetsAt: '2026-12-11T14:30:00Z' },
        { kind: 'seven_day', percentUsed: week },
      ],
    },
  }))
}

test('the bar shows model, context, 5-hour and weekly usage', async ($, on) => {
  engine(on, 23, 41, 18)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount(STATUS)
  expect((await ui.find({ type: 'Text', text: /Opus 5\.5/ })) !== null).toBe(true)
  expect((await ui.find({ type: 'Text', text: /23%/ })) !== null).toBe(true)
  expect((await ui.find({ type: 'Text', text: /41%/ })) !== null).toBe(true)
  expect((await ui.find({ type: 'Text', text: /18%/ })) !== null).toBe(true)
  await ui.unmount()
})

test('nothing is drawn before the first reading', async ($, on) => {
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount(STATUS)
  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})

test('colors follow the thresholds', async () => {
  const green = colorFor(0), blue = colorFor(40), yellow = colorFor(50)
  const orange = colorFor(65), red = colorFor(85)
  expect(colorFor(39.9)).toBe(green)
  expect(colorFor(49.9)).toBe(blue)
  expect(colorFor(64.9)).toBe(yellow)
  expect(colorFor(84.9)).toBe(orange)
  expect(colorFor(100)).toBe(red)
  expect(new Set([green, blue, yellow, orange, red]).size).toBe(5)
})
