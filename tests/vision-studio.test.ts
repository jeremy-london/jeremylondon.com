import { describe, expect, it } from 'vitest'
import {
  DirectionFilter,
  predictImage,
  trainImages,
  visionFeatures,
} from '../src/utils/vision-studio'

describe('local image lessons', () => {
  it('keeps colors for bananas and normalizes lighting for shapes', () => {
    const pixels = new Uint8ClampedArray([50, 50, 50, 255, 100, 100, 100, 255])
    const lit = new Uint8ClampedArray([90, 90, 90, 255, 140, 140, 140, 255])
    expect(visionFeatures(pixels, true)).not.toEqual(visionFeatures(lit, true))
    expect(visionFeatures(pixels, false)).toEqual(visionFeatures(lit, false))
  })
  it('requires two samples per class and measures separation from the runner up', () => {
    expect(trainImages([[[1], [2]], []])).toBeNull()
    expect(trainImages([[[1], [2]], [[3]]])).toBeNull()
    const model =
      trainImages([
        [[0], [2]],
        [[8], [10]],
      ]) ?? []
    expect(predictImage(model, [9]).index).toBe(1)
    expect(predictImage(model, [1]).index).toBe(0)
    expect(predictImage(model, [5]).margin).toBe(0)
  })
  it('suppresses ambiguous, transient and repeated gestures', () => {
    const filter = new DirectionFilter()
    expect(filter.update('up', 0.5)).toBeNull()
    expect(filter.update('up', 0.01)).toBeNull()
    expect(filter.update('up', 0.5)).toBeNull()
    expect(filter.update('up', 0.5)).toBe('up')
    expect(filter.update('up', 0.5)).toBeNull()
    expect(filter.update('left', 0.8)).toBeNull()
    expect(filter.update('left', 0.8)).toBe('left')
  })
})

it('distinguishes two classes even when their means coincide', () => {
  const model =
    trainImages([
      [[-8], [-7], [7], [8]],
      [[-2], [-1], [1], [2]],
    ]) ?? []
  expect(predictImage(model, [7.4]).index).toBe(0)
  expect(predictImage(model, [-1.8]).index).toBe(1)
})

import { checkClusters, duplicateClass } from '../src/utils/sample-clusters'

it('detects duplicates across labels and excludes the last views during validation', () => {
  const groups = [
    [[0], [1], [2], [3], [97]],
    [[100], [101], [102], [103], [104]],
  ]
  expect(duplicateClass(groups, [103])).toBe(1)
  expect(duplicateClass(groups, [99])).toBe(-1)
  expect(checkClusters(groups)).toEqual({
    correct: 1,
    total: 2,
    misses: [1, 0],
  })
  expect(checkClusters(groups.map((group) => group.slice(1)))).toBeNull()
})
