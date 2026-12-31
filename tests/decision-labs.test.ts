import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { encoder } from '../src/utils/blink'
import { audit, matchTopic, packs, records } from '../src/utils/decision-labs'

const embed = encoder(
  readFileSync('public/ml/blink/vocab.txt', 'utf8'),
  readFileSync('public/ml/blink/model.safetensors'),
)
it('matches both packs and defers on weak signals and ties', () => {
  for (const pack of packs) {
    expect(matchTopic(embed, pack.query, pack.labels).winner).toBe(0)
    expect(
      matchTopic(embed, 'Penguins in Antarctica', pack.labels).winner,
    ).toBe(null)
    expect(
      matchTopic(embed, pack.query, [pack.labels[0], pack.labels[0]]).winner,
    ).toBe(null)
  }
})
it('computes costs at both threshold extremes', () => {
  const all = audit(0, 5),
    none = audit(100, 5)
  expect(all.missed).toBe(0)
  expect(none.extra).toBe(0)
  expect(all.extra + none.missed).toBe(records.length)
  expect(none.cost).toBe(5 * none.missed)
  expect(all.cost).toBe(all.extra)
})
