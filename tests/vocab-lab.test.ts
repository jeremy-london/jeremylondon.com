// Contract: six local, editable experiments. Preserve text, expose scores and reject bad inputs.
import { expect, it } from 'vitest'
import { vocabLabs } from '../src/utils/vocab-lab'

function lookup(id: string) {
  const lab = vocabLabs.find((item) => item.id === id)
  if (!lab) throw Error(`Missing experiment ${id}`)
  return lab
}
const run = (id: string) => lookup(id).run
it('returns bounded scores and a tutorial on every default and extreme', () => {
  expect(vocabLabs).toHaveLength(6)
  for (const lab of vocabLabs) {
    for (const k of [lab.min, lab.value, lab.max]) {
      const result = lab.run(lab.data, lab.query, k)
      expect(result.items.length).toBeGreaterThan(0)
      expect(result.trace.length).toBeGreaterThanOrEqual(2)
      expect(
        result.items.every((row) => row.score >= 0 && row.score <= 1),
      ).toBe(true)
    }
    expect(() => lab.run('', '', lab.value)).toThrow()
  }
})
it('respects term priority and emits one token per unknown code point', () => {
  expect(run('split')('snow\nsnowboard', 'snowboard🧊', 2).headline).toContain(
    '2 tokens',
  )
  expect(run('split')('snow\nsnowboard', 'snowboard🧊', 1).headline).toContain(
    '7 tokens',
  )
})
it('learns pairs rather than crossing whitespace', () => {
  expect(run('merges')('abc abc', 'abc abc', 2).headline).toContain('3 tokens')
  expect(run('merges')('ab cd', 'abc', 2).headline).toContain('3 tokens')
})
it('learns only selected markup and preserves the text', () => {
  const result = run('markup')('<p>Hello</p>', '<p>🪴</p>', 2)
  expect(result.headline).toContain('3 tokens')
  expect(result.detail).toContain('🪴')
})
it('compares a multilingual vocabulary using Unicode normalization', () => {
  const a = run('languages')('café café', 'café', 5)
  expect(run('languages')('café café', 'cafe\u0301', 5).items).toEqual(a.items)
})
it('finds terms with shared context in unseen vocabulary', () => {
  const result = run('dictionary')('blue sky\nblue water\nred wine', 'sky', 1)
  expect(result.items[0].label).toBe('water')
  expect(() => run('dictionary')('blue sky', 'unknown', 1)).toThrow()
})
it('rejects unknown seeds and softens attention predictions with heat', () => {
  const lab = lookup('sampling')
  expect(() => lab.run(lab.data, 'unseen', 1)).toThrow()
  expect(lab.run(lab.data, lab.query, lab.min).items[0].score).toBeGreaterThan(
    lab.run(lab.data, lab.query, lab.max).items[0].score,
  )
})
it('offers 20 distinct rows and working scenarios in each language workshop', () => {
  for (const lab of vocabLabs) {
    const rows = lab.data.split('\n')
    expect(new Set(rows.filter(Boolean)).size, lab.id).toBeGreaterThanOrEqual(
      20,
    )
    const samples = lab.samples ?? []
    expect(new Set(samples).size, lab.id).toBeGreaterThanOrEqual(20)
    for (const sample of samples) {
      expect(lab.run(lab.data, sample, lab.value).items.length).toBeGreaterThan(
        0,
      )
    }
    const edited = rows.slice(1).reverse().join('\n')
    expect(lab.run(edited, lab.query, lab.value).items.length).toBeGreaterThan(
      0,
    )
  }
})
it('can reach the final supplied vocabulary entry and teach a new one', () => {
  const lab = lookup('split')
  const last = lab.data.split('\n').at(-1) ?? ''
  expect(lab.run(lab.data, last, lab.max).headline).toBe('1 token')
  expect(lab.run(`${lab.data}\npowderday`, 'powderday', lab.max).headline).toBe(
    '1 token',
  )
})
