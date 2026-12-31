import { expect, it } from 'vitest'
import { readBoard, sky, snowfall } from '../src/utils/snow'

const time = 1798697700
const hourly = {
  time: Array.from(
    { length: 25 },
    (_, i) => Math.floor(time / 3600) * 3600 - (24 - i) * 3600,
  ),
  snowfall: [50, ...Array(24).fill(0.25)],
}
it('counts only the preceding 24 complete hourly accumulations', () => {
  expect(snowfall(hourly, time)).toBe(6)
  expect(
    snowfall({ ...hourly, snowfall: [...Array(24).fill(1), null] }, time),
  ).toBeNull()
  expect(snowfall(hourly, time + 3600)).toBeNull()
})
it('keeps real zeroes, discards invalid rows and refuses outdated or future reports', () => {
  const row = { id: 0, temp: 0, wind: 0, code: 0, cloud: 0, snow: 0 }
  const data = {
    time,
    rows: [row, { ...row, id: 1, temp: null }, { ...row, id: 99 }],
  }
  expect(readBoard(data, time)?.rows).toEqual([row])
  expect(readBoard(data, time + 86401)).toBeNull()
  expect(readBoard(data, time - 3600)).toBeNull()
  expect(readBoard({}, time)).toBeNull()
  expect(readBoard({ ...data, rows: [] }, time)).toBeNull()
})
it('separates snow from freezing rain and fog', () => {
  expect(sky(85)).toBe('Snow')
  expect(sky(66)).toBe('Ice')
  expect(sky(45)).toBe('Fog')
})
