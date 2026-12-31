import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import code from '../src/utils/season.js?raw'

function load(date: string, preview = '', cache = new Map<string, string>()) {
  const dataset: Record<string, string> = {}
  const formatter = vi.fn(Intl.DateTimeFormat)
  runInNewContext(code, {
    document: { documentElement: { dataset } },
    Intl: { DateTimeFormat: formatter },
    Date: class extends Date {
      constructor() {
        super(date)
      }
    },
    sessionStorage: {
      getItem: cache.get.bind(cache),
      setItem: cache.set.bind(cache),
    },
    localStorage: { getItem: () => preview },
  })
  return { dataset, formatter }
}

describe('Denver seasons', () => {
  it.each([
    ['2027-03-01T06:59Z', 'winter'],
    ['2027-03-01T07:00Z', 'spring'],
    ['2027-06-01T06:00Z', 'summer'],
    ['2027-09-01T06:00Z', 'fall'],
    ['2027-12-01T07:00Z', 'winter'],
  ])('chooses %s in local time', (date, season) => {
    expect(load(date, 'bad-value').dataset.season).toBe(season)
  })

  it('keeps Auto cached across page loads while allowing previews', () => {
    const cache = new Map<string, string>()
    expect(load('2027-04-15', 'fall', cache).dataset).toMatchObject({
      season: 'fall',
      autoSeason: 'spring',
    })
    const next = load('2027-06-30', '', cache)
    expect(next.dataset.season).toBe('spring')
    expect(next.formatter).not.toHaveBeenCalled()
  })
})
