import { describe, expect, it } from 'vitest'
import { knotFaces } from '../src/utils/machine-knot'

describe('signal sculpture', () => {
  it('projects every face in depth order and changes with rotation', () => {
    const initial = knotFaces()
    const rotated = knotFaces(Math.PI / 2)
    expect(initial).toHaveLength(84 * 7)
    expect(new Set(initial.map((face) => face.id)).size).toBe(initial.length)
    expect(
      initial.every(
        (face, index) => !index || face.depth >= initial[index - 1].depth,
      ),
    ).toBe(true)
    expect(initial.every((face) => !face.points.includes('NaN'))).toBe(true)
    expect(rotated.find((face) => face.id === 0)?.points).not.toBe(
      initial.find((face) => face.id === 0)?.points,
    )
  })
})
