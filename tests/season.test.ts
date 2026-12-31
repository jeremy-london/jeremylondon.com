import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import code from '../src/utils/season.js?raw'

function load(date: string, preview = '', cache = new Map<string, string>()) {
  const dataset: Record<string, string> = {}
  const formatter = vi.fn(Intl.DateTimeFormat)
  let now = Date.parse(date)
  let tick = () => {}
  runInNewContext(code, {
    window: { addEventListener: vi.fn(), dispatchEvent: vi.fn() },
    Event,
    setTimeout: (fn: () => void) => {
      tick = fn
    },
    clearTimeout: vi.fn(),
    document: { addEventListener: vi.fn(), documentElement: { dataset } },
    Intl: { DateTimeFormat: formatter },
    Date: class extends Date {
      constructor(value?: number) {
        super(value ?? now)
      }
    },
    sessionStorage: {
      getItem: cache.get.bind(cache),
      setItem: cache.set.bind(cache),
    },
    localStorage: { getItem: () => preview },
  })
  return {
    dataset,
    formatter,
    advance(next: string) {
      now = Date.parse(next)
      tick()
    },
  }
}

describe('Denver seasons', () => {
  it.each([
    ['2027-03-01T06:59Z', 'winter'],
    ['2027-03-01T07:00Z', 'spring'],
    ['2027-06-01T06:00Z', 'summer'],
    ['2027-09-01T06:00Z', 'fall'],
    ['2027-12-01T07:00Z', 'winter'],
  ])('chooses %s on the Denver calendar', (date, season) => {
    expect(load(date, 'bad-value').dataset.season).toBe(season)
  })

  it('keeps Auto cached across page loads while allowing previews', () => {
    const cache = new Map<string, string>()
    expect(load('2027-04-15', 'fall', cache).dataset).toMatchObject({
      season: 'fall',
      autoSeason: 'spring',
    })
    const next = load('2027-06-01T05:59Z', '', cache)
    expect(next.dataset.season).toBe('spring')
    expect(next.formatter).not.toHaveBeenCalled()
    expect(load('2027-06-01T06:00Z', '', cache).dataset.season).toBe('summer')
  })
})

it('updates open tabs at Denver midnight while preserving a manual choice', () => {
  for (const pin of ['', 'fall']) {
    const view = load('2028-03-01T06:59Z', pin)
    expect(view.dataset.autoSeason).toBe('winter')
    view.advance('2028-03-01T07:00Z')
    expect(view.dataset.autoSeason).toBe('spring')
    expect(view.dataset.season).toBe(pin || 'spring')
  }
})
