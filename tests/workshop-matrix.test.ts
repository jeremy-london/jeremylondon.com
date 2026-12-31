import { expect, it } from 'vitest'
import { extendLines, restoreRows } from '../src/utils/workshop'
import { workshops } from '../src/utils/workshops'

for (const lab of workshops) {
  it(`${lab.id} handles every scenario at the minimum, initial and maximum settings on both datasets`, () => {
    const extended = extendLines(lab.data, lab.extraData ?? '')
    expect(extended.length).toBeGreaterThan(lab.data.length)
    expect(extendLines(extended, lab.extraData ?? '')).toBe(extended)
    expect(new Set(lab.samples).size).toBeGreaterThanOrEqual(20)
    // Rain and ship are introduced only when the challenge extends the corpus.
    if (lab.id === 'sampling' || lab.id === 'workflow') {
      expect(() =>
        lab.run(lab.data, lab.extraQuery ?? lab.query, lab.value),
      ).toThrow(lab.id === 'sampling' ? /rain/ : /ship/)
    }
    for (const data of [lab.data, extended]) {
      const scenarios = new Set([lab.query, ...(lab.samples ?? [])])
      if (data === extended && lab.extraQuery) scenarios.add(lab.extraQuery)
      for (const query of scenarios) {
        for (const setting of new Set([lab.min, lab.value, lab.max])) {
          const output = lab.run(data, query, setting)
          expect(output.headline.trim()).toBeTruthy()
          expect(output.trace.length).toBeGreaterThan(0)
          expect(JSON.stringify(output)).not.toMatch(
            /\b(NaN|Infinity|undefined)\b/,
          )
          expect(
            output.items.every(
              (item) => item.label.trim() && item.score >= 0 && item.score <= 1,
            ),
          ).toBe(true)
        }
      }
    }
  }, 20000)
}

it('restores missing occurrences in position without replacing edits or reordering kept rows', () => {
  const loaded = ['first', 'repeat', 'repeat', 'test']
  expect(restoreRows(['first', 'repeat', 'test'], loaded)).toEqual(loaded)
  expect(restoreRows(['repeat', 'first', 'repeat', 'extra'], loaded)).toEqual([
    'repeat',
    'first',
    'repeat',
    'test',
    'extra',
  ])
  expect(restoreRows(loaded, loaded)).toEqual(loaded)
})

it('recovers original order when the removed row also occurs later', () => {
  const loaded = ['A', 'B', 'A']
  expect(restoreRows(['B', 'A'], loaded)).toEqual(loaded)
})
