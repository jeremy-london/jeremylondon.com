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
