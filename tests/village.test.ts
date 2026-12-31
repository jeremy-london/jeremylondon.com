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

import { firstMeeting, remember } from '../src/utils/meetings'

it('keeps the first meeting per resident and ignores damaged dates', () => {
  const values = new Map<string, string>()
  const store = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, v: string) => {
      values.set(key, v)
    },
  }
  expect(firstMeeting(store, 'owl')).toBeNull()
  expect(remember(store, 'owl', 1000)).toBe(true)
  expect(remember(store, 'owl', 5000)).toBe(false)
  expect(firstMeeting(store, 'owl')).toBe(1000)
  expect(firstMeeting(store, 'bear')).toBeNull()
  for (const key of values.keys()) values.set(key, 'not a date')
  expect(firstMeeting(store, 'owl')).toBeNull()
  expect(remember(store, 'owl', 7000)).toBe(true)
})
