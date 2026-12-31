import { expect, it } from 'vitest'
import {
  emptyPattern,
  formatPattern,
  noteName,
  parsePattern,
  stepSeconds,
} from '../src/utils/live-pattern'

it('starts silent and supports independent tracks and holes', () => {
  const grid = emptyPattern()
  expect(
    grid.every((row) => row.length === 16 && row.every((x) => x === null)),
  ).toBe(true)
  grid[0][6] = 69
  grid[2][15] = 1
  const text = formatPattern(grid)
  expect(text).toContain('A4')
  expect(parsePattern(text)).toEqual(grid)
  expect(noteName(61)).toBe('C#4')
})
it('accepts sparse code and rejects unrecognized data before playback', () => {
  const pattern = parsePattern('lead: . C#4\nhat: x')
  expect(pattern[0][1]).toBe(61)
  expect(pattern[3][0]).toBe(1)
  for (const invalid of [
    'lead: alert()',
    'lead: C10',
    'kick: C3',
    'kick: x\nkick: .',
    `hat: ${'. '.repeat(17)}`,
  ])
    expect(() => parsePattern(invalid)).toThrow()
})
it('swings pairs while keeping the bar duration unchanged', () => {
  expect(stepSeconds(120, 0, 0)).toBe(0.125)
  expect(stepSeconds(120, 0.25, 0) + stepSeconds(120, 0.25, 1)).toBe(0.25)
})
it('expands bounded repeats and rejects overlong or invalid loop counts', () => {
  expect(parsePattern('hat: x*8 .*8')[3].filter(Boolean)).toHaveLength(8)
  for (const source of [
    'hat: x*0',
    'hat: x*17',
    'hat: x*8 x*9',
    'hat: x*1e4',
    'hat: x*1*2',
  ])
    expect(() => parsePattern(source)).toThrow()
})
