import { expect, it } from 'vitest'
import { learn, plan } from '../src/utils/energy'
import {
  addressCases,
  batch,
  forest,
  urlScore,
  urls,
} from '../src/utils/signals'

it('isolates unusual telemetry in fewer splits', () => {
  const score = forest(64)
  expect(score([900, 80])).toBeGreaterThan(score([45, 8]))
  expect(score([900, 80])).toBeLessThanOrEqual(1)
})
it('uses reserved names for offline examples', () => {
  for (const [s] of urls)
    expect(new URL(s).hostname.endsWith('.invalid')).toBe(true)
  expect(urlScore(urls[1][0])).toBeGreaterThan(urlScore(urls[0][0]))
})
it('recovers heating response and compares plans on identical inputs', () => {
  const model = learn()
  expect(model.error).toBeLessThan(0.15)
  const { best, base } = plan(68, 38, 10, 45)
  expect(best.penalty).toBe(0)
  expect(best.cost).toBeLessThanOrEqual(base.cost)
  expect(best.temps).toHaveLength(13)
  expect(best.cost).toBe(
    best.rates.reduce((s, r, i) => s + r * 3 * best.on[i], 0),
  )
})
it('reports an infeasible cold start', () => {
  expect(plan(74, 5, 10, 45).best.penalty).toBeGreaterThan(0)
})
it('offers a balanced evaluation set with ambiguous addresses', () => {
  for (const label of [0, 1])
    expect(
      urls.filter((row) => row[1] === label).length,
    ).toBeGreaterThanOrEqual(10)
  expect(
    urls.some(([url, y]) =>
      urls.some(([other, z]) => y !== z && urlScore(url) === urlScore(other)),
    ),
  ).toBe(true)
})

it('changes both models on new training rows without using test addresses', () => {
  const baseline = batch.map(forest(64))
  expect(batch.map(forest(64, true))).not.toEqual(baseline)
  expect(batch.map(forest(64))).toEqual(baseline)
  for (const [s] of addressCases) {
    expect(new URL(s).hostname.endsWith('.invalid')).toBe(true)
    expect(urls.map(([a]) => a)).not.toContain(s)
  }
  expect(urls.some(([a]) => urlScore(a, true) !== urlScore(a))).toBe(true)
})
