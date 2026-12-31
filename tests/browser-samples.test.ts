import { expect, it } from 'vitest'
import { reviseSamples, trainingSamples } from '../src/utils/browser-model'

it('relabels, reorders and removes the selected training point without mutating the active batch', () => {
  const initial = trainingSamples('line', 64)
  const point = { x: 0.5, y: -1, label: 1 as const }
  const saved = reviseSamples(initial, 1, point)
  expect(initial[1]).not.toEqual(point)
  expect(saved.samples[1]).toEqual(point)
  const moved = reviseSamples(saved.samples, 1, 'earlier')
  expect(moved.index).toBe(0)
  expect(moved.samples[0]).toEqual(point)
  expect(reviseSamples(moved.samples, 0, 'later')).toEqual(saved)
  const removed = reviseSamples(moved.samples, 63, 'remove')
  expect(removed.samples.length).toBe(63)
  expect(removed.index).toBe(62)
})
it('prevents empty batches, invalid points and out-of-bounds moves', () => {
  const set = trainingSamples('rings', 1)
  for (const action of ['earlier', 'later', 'remove'] as const)
    expect(() => reviseSamples(set, 0, action)).toThrow()
  expect(() => reviseSamples(set, 2, 'remove')).toThrow()
  for (const x of [NaN, Infinity, -1.01, 3])
    expect(() => reviseSamples(set, 0, { x, y: 0, label: 0 })).toThrow()
})
