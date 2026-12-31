import { describe, expect, it } from 'vitest'
import { examples } from '../src/utils/agent-router'
import { packs } from '../src/utils/decision-labs'
import { decode, encode } from '../src/utils/lab-project'
import {
  agentSetup,
  decisionSetup,
  extractSetup,
  reviewSetup,
  safetySetup,
  searchSetup,
  signalsSetup,
  tokensSetup,
  zeroSetup,
} from '../src/utils/language-saves'
import { scenarios } from '../src/utils/tamev'

const cases = [
  [
    'agent',
    agentSetup,
    {
      request: 'Find a guitar tuning',
      banks: examples.map((group) => group.join('\n')),
    },
    { banks: ['one'] },
  ],
  [
    'decision',
    decisionSetup(scenarios.map((a) => a.length)),
    {
      mode: 1,
      preset: 2,
      state: 'Clouds',
      question: 'Snow?',
      options: 'Yes\nNo',
    },
    { options: 'No\nYes' },
  ],
  [
    'extract',
    extractSetup(20),
    { note: '<img src=x>\n- [ ] Label the shots', preset: 0 },
    { preset: 20 },
  ],
  [
    'review',
    reviewSetup,
    { files: 1, added: 44, removed: 3, cut: 11, challenge: true, custom: true },
    { files: 101 },
  ],
  [
    'safety',
    safetySetup,
    { threshold: 44, cost: 1, reveal: false, challenge: true, expanded: false },
    { reveal: 'true' },
  ],
  [
    'search',
    searchSetup,
    { query: 'Near misses', notes: 'some text\nsecond note', cut: 67 },
    { query: 'one\ntwo' },
  ],
  [
    'signals',
    signalsSetup(32),
    {
      trees: 8,
      threshold: 64,
      cutoff: 0,
      selected: 31,
      challenge: true,
      expanded: true,
    },
    { trees: 3 },
  ],
  [
    'tokens',
    tokensSetup,
    {
      notes: 'Full notes',
      prompt: 'A saved prompt',
      seed: 'A',
      count: 2,
      temperature: 1.15,
      topK: 3,
      selected: 1,
      trained: true,
    },
    { temperature: 1.16 },
  ],
  [
    'zero-shot',
    zeroSetup(packs.length),
    { pack: 1, message: 'camera', topics: ['snow', 'photo', 'guitar'] },
    { pack: packs.length },
  ],
] as const
for (const [id, validate, example, invalid] of cases)
  describe(id, () => {
    it('retains complete edited state through a file round trip', () => {
      expect(validate(decode(id, encode(id, validate(example))))).toEqual(
        example,
      )
    })
    it('rejects invalid, unknown, missing or cross-project fields before changing the page', () => {
      expect(() => validate({ ...example, ...invalid })).toThrow()
      expect(() => validate({ ...example, extra: 2 })).toThrow()
      expect(() => validate({})).toThrow()
      expect(() => validate(null)).toThrow()
      expect(() => decode(id, encode('other', example))).toThrow()
    })
  })
it('accepts all decision scenarios and rejects off-by-one indices', () => {
  const validate = decisionSetup(scenarios.map((a) => a.length))
  scenarios.forEach((group, mode) => {
    group.forEach(({ state, question, options }, preset) => {
      const save = {
        state,
        question,
        options: options.join('\n'),
        mode,
        preset,
      }
      expect(validate(save)).toEqual(save)
      expect(() => validate({ ...save, preset: group.length })).toThrow()
    })
  })
})
it('holds imported text to the input limits', () => {
  expect(() =>
    extractSetup(20)({ preset: 0, note: 'x'.repeat(20001) }),
  ).toThrow()
  expect(() =>
    searchSetup({ query: 'hello', notes: 'a'.repeat(4001), cut: 30 }),
  ).toThrow()
  expect(() =>
    zeroSetup(2)({
      pack: 0,
      message: 'q',
      topics: ['a', 'b', 'x'.repeat(161)],
    }),
  ).toThrow()
  expect(() =>
    agentSetup({ request: 'hi', banks: ['x'.repeat(24100), 'b', 'c'] }),
  ).toThrow()
})
it('rejects fractional indices even when close to a valid number', () => {
  expect(() =>
    extractSetup(20)({ preset: 1.000000001, note: 'test' }),
  ).toThrow()
})
