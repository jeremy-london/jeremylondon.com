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

import sharp from 'sharp'
import { cropSettings, thumbnailVector } from '../src/utils/photo-lab'

it('learns and scores both tasks on actual local mountain crops', async () => {
  const source = await Promise.all(
    ['summit', 'summer', 'fall', 'spring'].map((name) =>
      sharp(`public/peak/${name}-sm.webp`)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ),
  )
  const labels: number[][] = [[], []]
  const vectors = Array.from({ length: 48 }, (_, i) => {
    const { data, info } = source[i % 4]
    const crop = cropSettings(i, info.width, info.height)
    const pixels = new Uint8ClampedArray(96 * 64 * 4)
    for (let p = 0; p < 96 * 64; p++) {
      const x = Math.floor(crop.left + ((p % 96) * crop.width) / 96)
      const y = Math.floor(crop.top + (Math.floor(p / 96) * crop.width) / 96)
      const src = 4 * (x + info.width * y)
      for (let c = 0; c < 3; c++) {
        const alpha = y < 0 ? 0 : data[src + 3] / 255
        pixels[p * 4 + c] =
          (y < 0 ? 0 : data[src + c]) * alpha + (1 - alpha) * [247, 225, 201][c]
      }
    }
    labels[0].push(crop.keep)
    labels[1].push(crop.tight)
    return thumbnailVector(pixels, 96)
  })
  for (const group of labels) {
    const fit = trainPhotos(
      vectors,
      group.map((v, i) => (i < 40 ? v : -1)),
    )
    let right = 0
    for (let i = 40; i < 48; i++)
      if (Number(fit.scores[i] >= 0.5) === group[i]) right++
    expect(right).toBeGreaterThanOrEqual(6)
  }
})
