import { describe, expect, it } from 'vitest'

import { projectSurface, surfaceResponse } from '../src/utils/decision-surface'

describe('model response illustration', () => {
  it('has a stronger response near its primary center', () => {
    expect(surfaceResponse(0.68, 0.55)).toBeGreaterThan(
      surfaceResponse(0.22, 0.28),
    )
    expect(surfaceResponse(0.22, 0.28)).toBeGreaterThan(surfaceResponse(0, 1))
  })

  it('projects the sampled height into the plot', () => {
    const low = projectSurface(0.5, 0.5, 0)
    const high = projectSurface(0.5, 0.5, 1)
    expect(high.x).toBe(low.x)
    expect(high.y).toBeLessThan(low.y)
  })
})
