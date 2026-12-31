import { expect, it } from 'vitest'
import { fitTokens, tokenize } from '../src/utils/tiny-attention'

it('learns earlier cues despite identical final tokens', () => {
  const m = fitTokens('snow means white . sky means blue . '.repeat(5))
  expect(m.loss).toBeLessThan(m.initial)
  for (const [prompt, next] of [
    ['snow means', 'white'],
    ['sky means', 'blue'],
  ]) {
    const p = m.predict(prompt, 1)
    expect(p.attention.reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(p.chances.reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(m.words[p.chances.indexOf(Math.max(...p.chances))]).toBe(next)
    expect(Math.max(...m.predict(prompt, 0.5).chances)).toBeGreaterThan(
      Math.max(...p.chances),
    )
  }
})
it('caps context, ignores capitalization, rejects invalid data', () => {
  expect(tokenize('Hello, GR3!')).toEqual(['hello', ',', 'gr3', '!'])
  expect(() => fitTokens('one')).toThrow()
  expect(() => fitTokens('x y '.repeat(200))).toThrow()
  const m = fitTokens('a b c d a b c d')
  expect(m.predict('a b c d a b c d', 1).attention.length).toBe(6)
  expect(() => m.predict('missing', 1)).toThrow()
  expect(() => m.predict('a', 0)).toThrow()
})

it('reveals only preceding keys and self, on every row of the visible context', () => {
  const m = fitTokens('a b c d a b c d')
  const result = m.predict('c d a b c d a b', 0.7)
  expect(result.rows).toHaveLength(6)
  result.rows.forEach((row, i) => {
    const check = m.predict(result.recent.slice(0, i + 1).join(' '), 0.7)
    expect(row.attention).toHaveLength(i + 1)
    expect(row.attention).toEqual(check.attention)
    expect(row.chances).toEqual(check.chances)
  })
  expect(result.rows[5].chances).toEqual(result.chances)
})
