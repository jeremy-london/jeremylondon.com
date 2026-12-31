import { expect, it } from 'vitest'
import { memory, powder, visitor } from '../src/utils/village'

it('piles snow up in three steps, leaving missing data alone', () => {
  expect([null, 0, 0.2, 3, 8].map(powder)).toEqual([0, 0, 1, 2, 3])
})
it('matches local hour and season, with a special powder visitor', () => {
  expect(visitor('summer', 3, 0)).toBe('owl')
  expect(visitor('summer', 13, 0)).not.toBe(visitor('winter', 13, 0))
  expect(visitor('summer', 3, 6)).toBe('yeti')
})
it('records the snowiest qualifying mountain on the Denver calendar date', () => {
  const time = Date.parse('2026-12-31T05:30:00Z') / 1000
  const rows = [
    { id: 0, snow: 1 },
    { id: 2, snow: 7 },
  ]
  expect(memory({ time, rows }, time)).toEqual({
    date: '2026-12-30',
    id: 2,
    snow: 7,
  })
  expect(memory({ time, rows }, time + 7201)).toBeNull()
  expect(memory({ time, rows: rows.slice(0, 1) }, time)).toBeNull()
})
