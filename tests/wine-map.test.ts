import { expect, it } from 'vitest'
import {
  aromaCoordinates,
  parseLabel,
  rotatePoint,
} from '../src/utils/wine-map'

it('projects onto sensory directions with signed scores and preserves depth', () => {
  const axes = [
    new Float32Array([1, 0, 0]),
    new Float32Array([0, 1, 0]),
    new Float32Array([0, 0, 1]),
  ]
  const v = aromaCoordinates(new Float32Array([0.6, -0.8, 0]), axes)
  expect(v[0]).toBeCloseTo(0.6)
  expect(v[1]).toBeCloseTo(-0.8)
  expect(rotatePoint([1, 0, 0], 0, 0)).toEqual([1, 0, 0])
  expect(rotatePoint([1, 0, 0], 90, 0)[2]).toBeCloseTo(1)
})

it('extracts explicit fields without confusing the founding year with vintage', () => {
  expect(
    parseLabel(
      'Established 1982\nProduced by Pine Light Cellars\nVintage 2021\nRegion: Grand Valley',
    ),
  ).toEqual({
    producer: 'Pine Light Cellars',
    vintage: '2021',
    region: 'Grand Valley',
  })
  expect(parseLabel('Unknown\nEstablished 2008')).toEqual({
    producer: null,
    vintage: null,
    region: null,
  })
  expect(parseLabel('Foothill Winery\n2022\nNapa Valley')).toEqual({
    producer: 'Foothill Winery',
    vintage: '2022',
    region: 'Napa Valley',
  })
})
