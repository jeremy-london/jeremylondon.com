import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'
import code from '../src/utils/daylight.js?raw'

function load(time: string, stored = '') {
  const dataset: Record<string, string> = {}
  const listeners: Record<string, (event: { detail: string }) => void> = {}
  let now = Date.parse(time)
  const addEventListener = (
    name: string,
    handler: (typeof listeners)[string],
  ) => {
    listeners[name] = handler
  }
  const setTimeout = vi.fn((_callback: () => void, _delay: number) => 1)
  const localStorage = {
    getItem: () => stored,
    setItem: vi.fn(),
    removeItem: vi.fn(),
  }
  runInNewContext(code, {
    document: { documentElement: { dataset, style: {} }, addEventListener },
    window: { addEventListener },
    Date: class extends Date {
      static now() {
        return now
      }
    },
    localStorage,
    setTimeout,
    clearTimeout: vi.fn(),
  })
  return {
    dataset,
    setTimeout,
    localStorage,
    sync: (detail: string) => listeners['sync-theme']({ detail }),
    select: (detail: string) => listeners['set-theme']({ detail }),
    advance() {
      const timer = setTimeout.mock.calls.at(-1)
      if (!timer) throw new Error('No scheduled daylight transition')
      const [run, delay] = timer
      now += delay
      run()
      return new Date(now).toISOString()
    },
  }
}

it('switches at estimated Denver sunrise and sunset across UTC midnight', () => {
  const view = load('2027-06-21T10:00Z')
  expect(view.dataset.theme).toBe('dark')
  expect(view.advance()).toMatch(/^2027-06-21T11:3/)
  expect(view.dataset.theme).toBe('light')
  expect(view.advance()).toMatch(/^2027-06-22T02:3/)
  expect(view.dataset.theme).toBe('dark')
  expect(view.advance()).toMatch(/^2027-06-22T11:3/)
})

it('uses winter Denver daylight, even at year end', () => {
  const view = load('2027-12-31T23:00Z')
  expect(view.dataset.theme).toBe('light')
  expect(view.advance()).toMatch(/^2027-12-31T23:4/)
  expect(view.advance()).toMatch(/^2028-01-01T14:2/)
})

it('keeps manual preferences until Auto is selected', () => {
  const view = load('2027-06-21T19:00Z', 'dark')
  expect(view.dataset.theme).toBe('dark')
  expect(view.setTimeout).not.toHaveBeenCalled()
  view.select('light')
  expect(view.localStorage.setItem).toHaveBeenCalledWith('theme', 'light')
  view.select('auto')
  expect(view.localStorage.removeItem).toHaveBeenCalledWith('theme')
  expect(view.dataset.themePreference).toBe('auto')
  expect(view.setTimeout).toHaveBeenCalledOnce()
})

it('applies a remote choice and restores Denver daylight without writing back', () => {
  const view = load('2027-06-21T19:00Z')
  view.sync('dark')
  expect(view.dataset.theme).toBe('dark')
  view.sync('auto')
  expect(view.dataset.theme).toBe('light')
  expect(view.localStorage.setItem).not.toHaveBeenCalled()
  expect(view.localStorage.removeItem).not.toHaveBeenCalled()
})
