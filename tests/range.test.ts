import { expect, it } from 'vitest'
import { spacing, trailNodes } from '../src/utils/range'

const posts = (count: number) =>
  Array.from({ length: count }, (_, i) => count - i)

it('keeps the active post centered and only projects nearby points', () => {
  for (const width of [320, 768, 1440, 3440]) {
    expect(spacing(width)).toBeGreaterThanOrEqual(56)
    for (const position of [-159, 0, 158, 159, 10001]) {
      const nodes = trailNodes(position, posts(159), width, 400)
      expect(nodes.length).toBeLessThan(35)
      expect(nodes.find((n) => n.position === position)?.x).toBeCloseTo(
        width / 2,
      )
      expect(nodes.every((n) => n.y > 130 && n.y < 378)).toBe(true)
      expect(nodes.every((node, i) => !i || node.x - nodes[i - 1].x > 42)).toBe(
        true,
      )
    }
  }
})
it('never shows duplicate markers on short filtered trails', () => {
  for (const count of [0, 1, 2, 3, 5]) {
    const points = trailNodes(-1, posts(count), 1024, 410)
    expect(points).toHaveLength(count)
    expect(
      new Set(points.map((n) => ((n.position % count) + count) % count)).size,
    ).toBe(count)
  }
})

it('hides returning endpoints while the filtered trail wraps', () => {
  for (const count of [2, 3, 4, 5]) {
    const seam = count % 2 ? 0.5 : 0.75
    const before = trailNodes(seam - 0.001, posts(count), 900, 390)
    const after = trailNodes(seam + 0.001, posts(count), 900, 390)
    expect(before[0].opacity).toBeLessThan(0.01)
    expect(after[count - 1].opacity).toBeLessThan(0.01)
    expect(
      trailNodes(0, posts(count), 900, 390).every((node) => node.opacity === 1),
    ).toBe(true)
  }
})

it('retains the original publication number through filtering, reordering and wraparound', () => {
  const all = posts(159)
  const center = (numbers: number[], stop: number) =>
    trailNodes(stop, numbers, 1024, 410).find((n) => n.position === stop)
      ?.number
  expect(center(all, 0)).toBe(159)
  expect(center(all, -1)).toBe(1)
  expect(center(all, 159)).toBe(159)
  const filtered = all.filter((n) => [7, 38, 119].includes(n))
  expect(center(filtered, 0)).toBe(119)
  expect(center(filtered, -1)).toBe(7)
  expect(center(filtered.reverse(), 0)).toBe(7)
  expect(center([38, 7, 119], 3)).toBe(38)
  expect(center([38], 0)).toBe(38)
  expect(center([], 0)).toBeUndefined()
})
