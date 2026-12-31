import { expect, it } from 'vitest'
import { practice, practiceSets } from '../src/utils/sensor-practice'

for (const [id, data] of Object.entries(practiceSets)) {
  it(`fits and tests ${id} entirely from example rows`, () => {
    expect(new Set(data.rows).size).toBeGreaterThanOrEqual(20)
    expect(new Set(data.queries).size).toBeGreaterThanOrEqual(20)
    const guesses = data.queries.map((q) =>
      practice(id, data.rows.join('\n'), q),
    )
    expect(new Set(guesses).size).toBeGreaterThan(1)
    expect(() => practice(id, '', data.queries[0])).toThrow()
    expect(() => practice(id, data.rows.join('\n'), 'abc')).toThrow()
  })
}

import { fitPractice } from '../src/utils/sensor-practice'

for (const [id, set] of Object.entries(practiceSets)) {
  it(`scores separate examples before fitting all ${id} samples`, () => {
    const model = fitPractice(id, set.rows.join('\n'))
    expect(model.total).toBeGreaterThanOrEqual(set.labels.length * 4)
    expect(model.correct / model.total).toBeGreaterThanOrEqual(0.75)
    for (const label of set.labels)
      expect(set.queries.map(model.predict)).toContain(label)
  })
}

it('distinguishes ringing keys from short knocks on fresh sound windows', () => {
  const set = practiceSets.household
  const model = fitPractice('household', set.rows.join('\n'))
  for (const label of set.labels)
    expect(
      new Set(set.rows.filter((s) => s.startsWith(`${label} `))).size,
    ).toBe(24)
  expect(model.total).toBe(8)
  expect(model.correct).toBeGreaterThanOrEqual(7)
  expect(model.predict('3750 250')).toBe('Keys')
  expect(model.predict('430 100')).toBe('Knock')
  expect(() => model.predict('0 500')).toThrow()
  expect(() => model.predict('1800 550')).toThrow()
})
