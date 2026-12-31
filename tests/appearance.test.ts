import { expect, it, vi } from 'vitest'
import { connectAppearance, togglePreference } from '../src/utils/appearance'

it.each(['light', 'dark', 'spring', 'summer', 'fall', 'winter'])(
  'pins and releases %s even when it is already the natural setting',
  (choice) => {
    const pinned = togglePreference('auto', choice)
    expect(pinned).toBe(choice)
    expect(togglePreference(pinned, choice)).toBe('auto')
  },
)
it('switches directly between overrides', () => {
  expect(togglePreference('dark', 'light')).toBe('light')
  expect(togglePreference('winter', 'summer')).toBe('summer')
})

it('syncs manual choices and clearing across two live windows without echoing', async () => {
  const a = new EventTarget(),
    b = new EventTarget()
  const received: string[] = []
  const left = connectAppearance(a, () => {
    received.push('echo')
  })
  const right = connectAppearance(b, (key, choice) =>
    received.push(`${key}=${choice}`),
  )
  try {
    for (const [name, detail] of [
      ['theme', 'light'],
      ['season', 'summer'],
      ['theme', 'auto'],
      ['season', 'auto'],
    ]) {
      a.dispatchEvent(new CustomEvent(`set-${name}`, { detail }))
    }
    await vi.waitFor(() =>
      expect(received).toEqual([
        'theme=light',
        'season=summer',
        'theme=auto',
        'season=auto',
      ]),
    )
  } finally {
    left()
    right()
  }
})
