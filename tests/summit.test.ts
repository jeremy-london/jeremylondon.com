import { expect, it } from 'vitest'
import { transition } from '../src/utils/summit'

it('finishes the descent before opening the town', () => {
  expect(transition(0).rider).toBe(0)
  expect(transition(0.3).rider).toBe(1)
  expect(transition(0.54).rider).toBe(0)
  expect(transition(0.54).zoom).toBeLessThan(0.1)
  expect(transition(0.9).zoom).toBe(1)
})

it('keeps scroll progress bounded and reversible through overscroll', () => {
  let previous = 0
  for (let i = -10; i <= 110; i++) {
    const { zoom, distance, rider } = transition(i / 100)
    expect(zoom).toBeGreaterThanOrEqual(previous)
    previous = zoom
    for (const value of [zoom, distance, rider]) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  }
})
