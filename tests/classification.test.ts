import { describe, expect, it } from 'vitest'
import {
  evaluateRush,
  fitRush,
  rentalDays,
  scoreRush,
} from '../src/utils/classification'

describe('ski rental classifier', () => {
  it('fits on training days and distinguishes high demand', () => {
    const { training, validation, test } = rentalDays()
    expect(
      new Set([...training, ...validation, ...test].map((d) => d.id)).size,
    ).toBe(240)
    const fit = fitRush(training, true)
    expect(scoreRush(fit, { bookings: 90, snow: 20 })).toBeGreaterThan(0.8)
    expect(scoreRush(fit, { bookings: 10, snow: 0 })).toBeLessThan(0.2)
    expect(fitRush(training, false).snow).toBe(0)
  })
  it('counts ties as positive and charges for each wrong decision', () => {
    const rows = [
      { score: 0.5, rush: true },
      { score: 0.6, rush: false },
      { score: 0.3, rush: true },
      { score: 0.1, rush: false },
    ]
    expect(evaluateRush(rows, 0.5)).toEqual({
      tp: 1,
      fp: 1,
      tn: 1,
      fn: 1,
      precision: 0.5,
      recall: 0.5,
      cost: 300,
    })
    expect(evaluateRush(rows, 1).precision).toBeNull()
    expect(evaluateRush(rows, 0).recall).toBe(1)
  })
})
