import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { encoder, score, splitExamples, trainHead } from '../src/utils/blink'

const read = (name: string) => readFileSync(`public/ml/blink/${name}`)
const bytes = read('model.safetensors')
const embed = encoder(read('vocab.txt').toString(), bytes)
it('normalizes WordPiece vectors and ignores case and accents', () => {
  const v = embed('Café!')
  expect(v).toEqual(embed('cafe!'))
  expect(v.length).toBe(256)
  expect(v.reduce((sum, x) => sum + x * x, 0)).toBeCloseTo(1)
  expect(() => embed('  ')).toThrow()
  expect(() => encoder('a', bytes)).toThrow()
})
it('reserves final examples and rejects repeated labels or shortcuts', () => {
  expect(splitExamples(['a\nb\nc', 'd\ne\nf'])).toEqual([
    ['a', 'b', 'c'],
    ['d', 'e', 'f'],
  ])
  expect(() => splitExamples(['a\nb\nc', 'd\ne\nA '])).toThrow()
  expect(() => splitExamples(['a\nb', 'c\nd\ne'])).toThrow()
})
it('learns a direction in the actual frozen Blink space', () => {
  const fit = trainHead(
    [
      ['boots size', 'rent skis', 'ski helmet'],
      ['buy tickets', 'lift pass refund', 'ticket price'],
    ].map((g) => g.map(embed)),
  )
  expect(score(fit, embed('Where can I rent boots?'))).toBeLessThan(0.5)
  expect(score(fit, embed('How much is a day pass?'))).toBeGreaterThan(0.5)
})
