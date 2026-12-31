import { expect, it } from 'vitest'
import { analysis, estimate, holdout, training } from '../src/utils/review'

it('stores numeric summaries only and excludes the final 32 from neighbors', () => {
  expect(holdout).toHaveLength(32)
  expect(training.length).toBeGreaterThan(90)
  for (const r of [...training, ...holdout]) {
    expect(r).toHaveLength(4)
    expect(r.every(Number.isInteger)).toBe(true)
    expect([0, 1]).toContain(r[3])
  }
  for (const row of holdout) {
    const { nearest, score } = estimate(row)
    expect(nearest).toHaveLength(11)
    expect(
      nearest.every((r) => training.includes(r) && !holdout.includes(r)),
    ).toBe(true)
    expect(score).toBe(nearest.reduce((s, r) => s + r[3], 0) / 11)
  }
})
it('accounts for every outcome when changing threshold', () => {
  const low = analysis(1),
    high = analysis(11)
  expect(low.flagged).toBeGreaterThan(high.flagged)
  for (const result of [low, high]) {
    expect(result.flagged + result.misses + result.correctPass).toBe(32)
    expect(result.hits + result.falseAlarms).toBe(result.flagged)
  }
})

it('can fit the nearest opposing examples without seeing the audit period', async () => {
  const { closeCalls } = await import('../src/utils/review')
  expect(new Set(closeCalls).size).toBe(48)
  expect(
    closeCalls.every((row) => training.includes(row) && !holdout.includes(row)),
  ).toBe(true)
  expect(closeCalls.filter((row) => row[3])).toHaveLength(24)
  const result = analysis(5, closeCalls)
  expect(result.results).toHaveLength(32)
  expect(result.results).not.toEqual(analysis(5).results)
  expect(
    estimate([4, 20, 5], closeCalls).nearest.every((row) =>
      closeCalls.includes(row),
    ),
  ).toBe(true)
})
