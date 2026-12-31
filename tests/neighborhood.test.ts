import { expect, it } from 'vitest'
import { neighborhood } from '../src/utils/neighborhood'

it('keeps the best match, showing which neighbor suppressed each repeated result', () => {
  const rows = neighborhood(
    ['b', 'a', 'c'],
    'a',
    (x) =>
      Float32Array.from(x === 'a' ? [1, 0] : x === 'b' ? [0.8, 0.6] : [0, 1]),
    0.75,
  )
  expect(rows.map((r) => [r.text, r.duplicate])).toEqual([
    ['a', null],
    ['b', 1],
    ['c', null],
  ])
})

import { distill } from '../src/utils/neighborhood'

it('learns a tiny static table and holds out the last document', () => {
  const run = distill(['dark', 'light', 'light dark'], (s) =>
    s === 'dark'
      ? Float32Array.of(1, 0)
      : s === 'light'
        ? Float32Array.of(0, 1)
        : Float32Array.of(Math.SQRT1_2, Math.SQRT1_2),
  )
  expect(run.words).toBe(2)
  expect(run.loss.at(-1)).toBeLessThan(run.loss[0])
  expect(run.similarity).toBeCloseTo(1)
})
