import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { encoder } from '../src/utils/blink'
import {
  audit,
  contactCases,
  matchTopic,
  packs,
  records,
  trainRedaction,
} from '../src/utils/decision-labs'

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
it('gives each zero-shot pack 20 distinct runnable requests and audits 20+ messages', () => {
  expect(records.length).toBeGreaterThanOrEqual(20)
  for (const pack of packs) {
    expect(new Set(pack.requests).size).toBeGreaterThanOrEqual(20)
    const winners = new Set(
      pack.requests.map(
        (query) => matchTopic(embed, query, pack.labels).winner,
      ),
    )
    for (const i of [0, 1, 2]) expect(winners.has(i)).toBe(true)
  }
})

it('trains on extra contact examples while keeping the audit batch fixed', () => {
  const trained = trainRedaction(true)
  expect(trained.map((x) => x.text).sort()).toEqual(
    records.map((x) => x.text).sort(),
  )
  expect(trained).not.toEqual(records)
  expect(trainRedaction(false)).toEqual(records)
  expect(audit(50, 5, trained).hits).toBe(
    trained.filter((x) => x.sensitive && x.score >= 50).length,
  )
  expect(
    contactCases
      .flat()
      .some((text) => records.some((row) => row.text === text)),
  ).toBe(false)
})
