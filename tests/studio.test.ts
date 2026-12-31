import { expect, it } from 'vitest'
import { printPixels } from '../src/utils/print-film'
import { fret, linePath, vote } from '../src/utils/sketches'

it('keeps the board line on the piste as the turn count changes', () => {
  for (const n of [2, 4, 7]) {
    const points = linePath(n)
    expect(points[0]).toEqual([170, 14])
    expect(
      points.every(([x, y]) => x > 32 && x < 308 && y >= 14 && y <= 226),
    ).toBe(true)
  }
})
it('halves vibrating length and doubles pitch at the octave', () => {
  expect(fret(12).hz).toBeCloseTo(164.82)
  expect(fret(12).length).toBeCloseTo(0.5)
})
it('changes the decision with the number of neighbors', () => {
  expect(vote(1)).toBe('Board')
  expect(vote(3)).toBe('Camera')
  expect(vote(5)).toBe('Camera')
})

const source = new Uint8ClampedArray([120, 50, 10, 255, 70, 40, 18, 255])
it('leaves original untouched, makes Silver monochrome and preserves alpha', () => {
  const pixels = new Uint8ClampedArray(source)
  printPixels(pixels, 0, 0, 0)
  expect(pixels).toEqual(source)
  printPixels(pixels, 2, 0, 0)
  expect(pixels[4]).toBe(pixels[6])
  expect(pixels[7]).toBe(255)
})
it('changes exposure by one stop and produces repeatable grain', () => {
  const light = source.slice()
  printPixels(light, 0, 1, 0)
  expect(light[0]).toBeGreaterThan(source[0])
  const a = source.slice(),
    b = source.slice()
  printPixels(a, 1, 0, 45)
  printPixels(b, 1, 0, 45)
  expect(a).toEqual(b)
  expect(a).not.toEqual(source)
})
