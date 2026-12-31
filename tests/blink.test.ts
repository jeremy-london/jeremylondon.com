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
it('learns a 64-dimensional head on the compact Potion table', () => {
  const potion = encoder(
    readFileSync('public/ml/potion/vocab.txt', 'utf8'),
    readFileSync('public/ml/potion/model.safetensors'),
  )
  const groups = [
    ['rent boots', 'helmet size', 'return my board'],
    ['pass price', 'buy tickets', 'refund my ticket'],
  ].map((group) => group.map(potion))
  const model = trainHead(groups)
  expect(model.weights).toHaveLength(64)
  expect(score(model, potion('What size boots do I need?'))).toBeLessThan(0.5)
  expect(score(model, potion('I need a ticket refund'))).toBeGreaterThan(0.5)
  expect(() => score(model, embed('boots'))).toThrow()
})
it('tunes a separate adapter without modifying the frozen embedding table', () => {
  const groups = [
    ['boots', 'rental'],
    ['refund', 'ticket'],
  ].map((g) => g.map(embed))
  const tuned = trainHead(groups, true)
  expect(tuned.scale.some((value) => value !== 1)).toBe(true)
  expect(groups[0][0]).toEqual(embed('boots'))
  expect(score(tuned, embed('boots'))).toBeLessThan(0.5)
})
