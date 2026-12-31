import { expect, it } from 'vitest'
import { readChannel } from '../src/utils/jam-radio'
import { emptyPattern, formatPattern } from '../src/utils/live-pattern'

const riff = Array(16).fill(null)
riff[15] = 0
const clip = { band: 'Garage', riff }
const loop = {
  pattern: formatPattern(emptyPattern()),
  draft: 'unfinished',
  bpm: 100,
  swing: 0,
  volume: 20,
  bank: 8,
  muted: [false, true, false, false],
}
it('round-trips a visitor riff and a custom loop with draft edits', () => {
  for (const item of [clip, { loop }])
    expect(readChannel(JSON.stringify(item))).toEqual(item)
})
it('distinguishes a free channel from invalid storage', () => {
  expect(readChannel(null)).toBeNull()
  for (const bad of ['', 'null', '{', ' '.repeat(12000)])
    expect(() => readChannel(bad)).toThrow()
})
it('does not trust stored notes, transport controls or extra fields', () => {
  for (const bad of [
    { ...clip, riff: [1] },
    { ...clip, band: 'unknown' },
    { ...clip, riff: Array(16).fill(6) },
    { ...clip, play: true },
    { loop: { ...loop, bpm: 999 } },
    { loop: { ...loop, draft: 7 } },
  ])
    expect(() => readChannel(JSON.stringify(bad))).toThrow()
})
