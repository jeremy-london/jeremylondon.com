import { expect, it } from 'vitest'
import { estimate, fitEffort, parseTab } from '../src/utils/tab-effort'

const shape =
  'e|--10---|\nB|--6----|\nG|--0----|\nD|-------|\nA|-------|\nE|-------|'
it('groups aligned strings, keeps double digits together and excludes open strings from reach', () => {
  const tab = parseTab(shape)
  expect(tab).toHaveLength(1)
  expect(tab[0].notes.map((n) => n.fret)).toEqual([10, 6, 0])
  const result = estimate(tab, 90, 1)
  expect(result.steps[0].span).toBe(4)
  expect(result.steps[0].flags.join(' ')).toMatch(/reach/i)
})
it('separates attacks and increases demand at higher tempo', () => {
  const tab = parseTab(
    'e|-1--8-|\nB|------|\nG|------|\nD|------|\nA|------|\nE|------|',
  )
  expect(tab).toHaveLength(2)
  const slow = estimate(tab, 60, 1)
  const fast = estimate(tab, 180, 4)
  expect(fast.score).toBeGreaterThan(slow.score)
  expect(fast.steps[1].shift).toBe(7)
  expect(fast.steps[1].flags.join(' ')).toMatch(/tempo/i)
})
it('reports malformed input and excessive frets', () => {
  for (const input of [
    '',
    shape.slice(0, -4),
    shape.replace('10', '25'),
    shape.replace('10', 'h9'),
    shape.repeat(1000),
  ])
    expect(() => parseTab(input)).toThrow()
})
it('identifies consecutive one-string crossings as a possible sweep', () => {
  const tab = parseTab(
    'e|-------|\nB|-------|\nG|-----5-|\nD|---5---|\nA|-5-----|\nE|-------|',
  )
  expect(estimate(tab, 120, 2).steps[2].flags.join(' ')).toMatch(/sweep/i)
})
it('learns from the player’s own labels', () => {
  const parsed = parseTab(shape)
  const base = estimate(parsed, 100, 2)
  const tuned = estimate(
    parsed,
    100,
    2,
    fitEffort([[...base.steps[0].features, 0]]),
  )
  expect(tuned.score).toBeLessThan(base.score)
})

it('distinguishes wider skips at the same tempo without calling them sweeps', () => {
  const scores = [1, 2, 3, 4].map((gap) => {
    const text = ['e', 'B', 'G', 'D', 'A', 'E']
      .map((s, i) => `${s}|${i === 0 ? '2---' : i === gap ? '--2-' : '----'}|`)
      .join('\n')
    const step = estimate(parseTab(text), 96, 2).steps[1]
    expect(step.flags.includes('Possible sweep')).toBe(false)
    expect(step.skipped).toBe(gap - 1)
    return step.score
  })
  expect(new Set(scores).size).toBe(4)
  expect(scores).toEqual([...scores].sort((a, b) => a - b))
})
