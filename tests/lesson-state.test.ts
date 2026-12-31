import { expect, it } from 'vitest'
import { energyState, motionState } from '../src/utils/lesson-state'
import { cabinCases, cameraSweep } from '../src/utils/model-challenges'
import { collect, newStamp } from '../src/utils/passport'

it('celebrates only transitions into completed stamps', () => {
  const book = new Set<string>()
  for (const key of ['article:a', 'article:b', 'winter', 'spring', 'summer'])
    collect(book, key)
  expect(newStamp(book, 'article:b')).toBeUndefined()
  expect(newStamp(book, 'article:c')).toBe('reader')
  expect(newStamp(book, 'article:d')).toBeUndefined()
  expect(newStamp(book, 'fall')).toBe('seasons')
  expect(newStamp(book, 'photo')).toBe('photo')
  expect(newStamp(book, 'photo')).toBeUndefined()
  expect(newStamp(book, 'bad')).toBeUndefined()
})
it('keeps every step of a camera sequence and rejects corrupt motion', () => {
  const ticks = [...cameraSweep, 1, -1]
  expect(motionState(ticks)).toEqual(ticks)
  for (const bad of [[0, 3], [null], ['1'], Array(20001).fill(1), {}])
    expect(() => motionState(bad)).toThrow()
})
it('allows every cabin preset and rejects unsafe inputs', () => {
  for (const { values } of cabinCases) {
    const s = { preset: values.join(','), values }
    expect(energyState(s)).toEqual(s)
    expect(() => energyState({ ...s, values: [74, 4, 40, 90] })).toThrow()
    expect(() => energyState({ ...s, preset: 'missing' })).toThrow()
  }
})
