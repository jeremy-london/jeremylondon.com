import { describe, expect, it } from 'vitest'
import { advance, newGame } from '../src/utils/orbit-game'
import { classify, extract, pulse, train } from '../src/utils/sound-learning'

describe('sound training', () => {
  const tone = (bin: number, db = -26) =>
    pulse(new Float32Array(512).fill(-100).fill(db, bin, bin + 2), 48000)
  const sample = (bin: number, db = -26) =>
    extract(
      Array.from({ length: 50 }, () => tone(bin, db)),
      -70,
    ) ?? []
  it('rejects room noise', () => {
    expect(extract([tone(40, -85)], -70)).toBeNull()
  })
  it('distinguishes frequency bands across volume changes', () => {
    const model = train([
      [sample(20), sample(21)],
      [sample(80), sample(82)],
      [sample(165), sample(167)],
    ])
    expect(classify(model, sample(81, -44))[0].index).toBe(1)
    expect(classify(model, sample(20, -35))[0].index).toBe(0)
  })
})
describe('orbital trail', () => {
  it('blocks reversals, grows, and places fresh food off the trail', () => {
    const game = newGame()
    game.food = game.trail[0] + 1
    const next = advance(game, 'left')
    expect(next.trail[0]).toBe(game.food)
    expect(next.trail.length).toBe(game.trail.length + 1)
    expect(next.trail).not.toContain(next.food)
  })
  it('wraps the edge and ends on self collision', () => {
    const game = newGame()
    game.trail = [14, 13, 12]
    expect(advance(game, 'right').trail[0]).toBe(0)
    game.trail = [17, 16, 1, 2, 3]
    expect(advance(game, 'up').over).toBe(true)
  })
})

it('retains separate sound clusters for soft and loud variations', () => {
  const model = train([
    [[0], [0.1], [0.9], [1]],
    [[0.35], [0.4], [0.6], [0.65]],
  ])
  expect(classify(model, [0.95])[0].index).toBe(0)
  expect(classify(model, [0.4])[0].index).toBe(1)
})

it('keeps low E and A fundamentals in different bands at mobile sample rates', () => {
  for (const rate of [44100, 48000]) {
    const vector = (frequency: number) => {
      const bins = new Float32Array(2048).fill(-110)
      bins[Math.round((frequency * 4096) / rate)] = -23
      return extract([pulse(bins, rate)], -70)
    }
    expect(vector(82)).not.toEqual(vector(110))
  }
})
