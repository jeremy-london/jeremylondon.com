import { expect, it } from 'vitest'
import { features, trainPhotos, tsne } from '../src/utils/photo-lab'

const red = features(
  [{ index: 8, score: 0.9 }],
  new Uint8ClampedArray([255, 0, 0, 255]),
)
const blue = features(
  [{ index: 2, score: 0.9 }],
  new Uint8ClampedArray([0, 0, 255, 255]),
)
it('learns from marks, reserves two photographs, scores unmarked shots', () => {
  const xs = [blue, red, blue, red, blue, red, blue, red]
  const model = trainPhotos(xs, [0, 1, 0, 1, 0, 1, -1, -1])
  expect(model.correct).toBe(2)
  expect(model.scores[6]).toBeLessThan(0.5)
  expect(model.scores[7]).toBeGreaterThan(0.5)
  expect(() => trainPhotos(xs, [])).toThrow()
})
it('maps up to 50 shots deterministically even when some are identical', () => {
  const xs = Array.from({ length: 50 }, (_, i) => (i % 2 ? blue : red))
  const map = tsne(xs)
  expect(map).toHaveLength(50)
  expect(map).toEqual(tsne(xs))
  expect(map.flat().every((x) => x >= 0 && x <= 1)).toBe(true)
})
