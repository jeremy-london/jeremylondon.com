import { expect, it } from 'vitest'
import { type Entry, match, pagePath } from '../src/utils/discover'
import { missions, run } from '../src/utils/missions'

it('uses directory URLs without changing lesson or fragment parameters', () => {
  expect(pagePath('/challenges')).toBe('/challenges/')
  expect(pagePath('/lab/vision?lesson=tilt')).toBe('/lab/vision/?lesson=tilt')
  expect(pagePath('/passport#powder')).toBe('/passport/#powder')
  expect(pagePath('/#work')).toBe('/#work')
  expect(pagePath('/blog/')).toBe('/blog/')
})

it('matches words across categories, accents and titles', () => {
  const docs: Entry[] = [
    ['Après', '/lab/wine', 'Lab', 'tasting notes'],
    ['Wine', '/blog/wine', 'Writing', 'après'],
  ]
  expect(match(docs, 'APRES lab')[0][1]).toBe('/lab/wine')
  expect(match(docs, 'après')[0][0]).toBe('Après')
  expect(match(docs, 'unrelated')).toEqual([])
})
it('each mission is achievable with a stronger model and uses distinct test points', () => {
  for (const m of missions) {
    const good = run(m, 80, 96)
    expect(good.accuracy).toBeGreaterThanOrEqual(m.goal)
    expect(good.accuracy).toBeGreaterThan(run(m, 8, 4).accuracy)
    expect(good.test).toHaveLength(200)
    expect(
      good.test.some((p) => good.train.some((q) => p.x === q.x && p.y === q.y)),
    ).toBe(false)
  }
})
