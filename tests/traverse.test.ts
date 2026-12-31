import { expect, it } from 'vitest'
import { indexOfStop } from '../src/utils/range'
import { approach, closestStop, hitStop, swipeEnd } from '../src/utils/traverse'

it('reaches every post from either end without wrapping the camera', () => {
  for (const length of [1, 2, 3, 19, 159]) {
    for (let cycle = -2; cycle <= 2; cycle++) {
      const origin = cycle * length
      for (let index = 0; index < length; index++) {
        expect(indexOfStop(origin + index, length)).toBe(index)
        const next = closestStop(origin, index, length)
        expect(indexOfStop(next, length)).toBe(index)
        expect(Math.abs(next - origin)).toBeLessThanOrEqual(length / 2)
      }
    }
  }
  expect(closestStop(158, 0, 159)).toBe(159)
  expect(closestStop(0, 158, 159)).toBe(-1)
  expect(indexOfStop(10, 0)).toBe(-1)
})

it('snaps at rest and bounds momentum in either direction', () => {
  expect(swipeEnd(3.49, 0)).toBe(3)
  expect(swipeEnd(-7.8, 0)).toBe(-8)
  expect(swipeEnd(3.25, 0.01)).toBe(4)
  expect(swipeEnd(-3.25, -0.01)).toBe(-4)
  expect(swipeEnd(2, 100)).toBe(5)
  expect(swipeEnd(2, -100)).toBe(-1)
})

it('picks only nearby posts on the projected run', () => {
  const nodes = [
    { x: 105, y: 33, position: -1 },
    { x: 125, y: 38, position: 0 },
  ]
  expect(hitStop(nodes, 100, 30)).toBe(-1)
  expect(hitStop(nodes, 120, 35)).toBe(0)
  expect(hitStop(nodes, 190, 190)).toBeUndefined()
  expect(hitStop([], 0, 0)).toBeUndefined()
})

it('limits large jumps but keeps the current camera on adjacent steps', () => {
  expect(approach(0, 80)).toBe(77)
  expect(approach(0, -80)).toBe(-77)
  expect(approach(2.5, 3)).toBe(2.5)
  expect(approach(-1, 0)).toBe(-1)
})
