import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { examples, fitRouter } from '../src/utils/agent-router'
import { encoder, score, splitExamples, trainHead } from '../src/utils/blink'
import {
  agentPractice,
  extendInbox,
  guestExamples,
  guestPractice,
  packingPractice,
  searchPractice,
} from '../src/utils/language-practice'
import { distill, neighborhood } from '../src/utils/neighborhood'
import { policyLabs } from '../src/utils/policy-lab'
import { fitTokens } from '../src/utils/tiny-attention'
import { vocabLabs } from '../src/utils/vocab-lab'
import { extendLines } from '../src/utils/workshop'

it('keeps user rows and includes each new challenge only once', () => {
  expect(extendLines('first\nfirst', 'first\nsecond')).toBe(
    'first\nfirst\nsecond',
  )
  expect(() => extendLines('first', 'second', 8)).toThrow()
})
it.each([...vocabLabs, ...policyLabs])('runs new examples in $id', (lab) => {
  const data = extendLines(lab.data, lab.extraData ?? '')
  expect(data.length).toBeGreaterThan(lab.data.length)
  expect(extendLines(data, lab.extraData ?? '')).toBe(data)
  expect(lab.extraQuery).toBeTruthy()
  const output = lab.run(
    data,
    lab.extraQuery ?? '',
    lab.extraValue ?? lab.value,
  )
  expect(output.items.length).toBeGreaterThan(0)
  expect(output.items.every((i) => Number.isFinite(i.score))).toBe(true)
})
const embed = (name: string) =>
  encoder(
    readFileSync(`public/ml/${name}/vocab.txt`, 'utf8'),
    readFileSync(`public/ml/${name}/model.safetensors`),
  )
it('trains the tool router on tricky prompts and routes unseen requests', () => {
  const router = fitRouter(
    examples.map((bank, i) => extendLines(bank.join('\n'), agentPractice[i])),
    embed('blink'),
  )
  expect(router.validation.every((v) => v.expected === v.prediction)).toBe(true)
  expect(
    router.decide('camera shutter for a guitar show at 750 px/s').choice,
  ).toBe(2)
  expect(router.decide('Weather tomorrow').choice).toBeNull()
})
it.each(['blink', 'potion'])(
  'tests both sorting modes and search distillation with %s',
  (name) => {
    const encode = embed(name)
    const rows = splitExamples(
      guestExamples.map((group, i) => {
        const batch = extendInbox(group.slice(1).join('\n'), guestPractice[i])
        expect(batch.split('\n').at(-1)).toEqual(group.at(-1))
        expect(extendInbox(batch, guestPractice[i])).toBe(batch)
        return batch
      }),
    )
    const train = rows.map((group) => group.slice(0, -1).map(encode))
    for (const adapt of [false, true]) {
      const model = trainHead(train, adapt)
      rows.forEach((group, index) => {
        expect(Number(score(model, encode(group.at(-1) ?? '')) >= 0.5)).toBe(
          index,
        )
      })
    }
    const lines = searchPractice.split('\n')
    expect(neighborhood(lines, 'photo backup', encode, 0.8)).toHaveLength(
      lines.length,
    )
    const result = distill(lines, encode)
    expect(result.loss.at(-1)).toBeLessThan(result.loss[0])
    expect(result.similarity).not.toBeNull()
  },
)
it('learns a packing sequence and predicts a new combination', () => {
  const starter = readFileSync('src/pages/lab/tokens.astro', 'utf8').split(
    '`',
  )[1]
  const model = fitTokens(extendLines(starter, packingPractice))
  expect(model.loss).toBeLessThan(model.initial)
  const query = 'i take my strings'
  expect(packingPractice.toLowerCase()).not.toContain(query)
  expect(
    model.predict(query, 1).chances.reduce((a, b) => a + b, 0),
  ).toBeCloseTo(1)
})
