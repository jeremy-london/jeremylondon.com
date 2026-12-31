import { readFileSync } from 'node:fs'
import * as ort from 'onnxruntime-web/wasm'
import { expect, it } from 'vitest'
import {
  cases,
  decision,
  infer,
  scenarios,
  tokenizer,
} from '../src/utils/tamev'

const encode = tokenizer(readFileSync('public/ml/tamev/vocab.txt', 'utf8'))
it('uses BERT boundaries and case normalization', () => {
  expect(encode('Héllo world!', 128)).toEqual([101, 7592, 2088, 999, 102])
  expect(encode('a '.repeat(60), 48)).toHaveLength(48)
})
it('returns a boolean for Noul and computes ordered expectation', () => {
  expect(decision('noul', [0.51, 0.49])).toBe(true)
  expect(decision('noul', [0.49, 0.51])).toBe(false)
  expect(decision('noul', [0.5, 0.5])).toBe(false)
  expect(() => decision('noul', [0.5, 0.3, 0.2])).toThrow()
  expect(decision('score', [0.2, 0.4, 0.4])).toBeCloseTo(2.2)
})
it('runs each starter through the local WASM graph', async () => {
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(
    readFileSync('public/ml/tamev/model_int8_web.onnx'),
  )
  try {
    for (const c of cases) {
      const p = await infer(
        ort,
        session,
        encode,
        c.state,
        c.question,
        c.options,
      )
      const answer = decision(c.mode, p)
      if (c.mode === 'choice') expect(answer).toBe(1)
      if (c.mode === 'noul') expect(answer).toBe(true)
      if (c.mode === 'score') expect(answer).toBeGreaterThan(4)
      expect(p).toHaveLength(c.options.length)
      expect(p.reduce((a, b) => a + b)).toBeCloseTo(1)
    }
    const reversed = [
      'I hated this camera.',
      'My guitar is perfectly in tune.',
      'Snow covers the entire mountain.',
    ]
    for (const [i, c] of scenarios[1].slice(0, reversed.length).entries()) {
      expect(c.options).toEqual(['Yes', 'No'])
      const p = await infer(
        ort,
        session,
        encode,
        reversed[i],
        c.question,
        c.options,
      )
      expect(decision('noul', p)).toBe(i !== 0)
    }
    expect(scenarios.map((group) => group.length)).toEqual([20, 20, 20])
    for (const group of scenarios) {
      for (const c of group.slice(1)) {
        const p = await infer(
          ort,
          session,
          encode,
          c.state,
          c.question,
          c.options,
        )
        expect(p).toHaveLength(c.options.length)
        expect(p.reduce((a, b) => a + b)).toBeCloseTo(1)
        const answer = decision(c.mode, p)
        if (c.mode === 'choice' && group.indexOf(c) < 3) expect(answer).toBe(0)
        if (c.mode === 'noul' && group.indexOf(c) < 3)
          expect(answer).toBe(false)
        if (c.name === 'Wine sentiment') expect(answer).toBeLessThan(2.5)
        if (c.name === 'Concert review') expect(answer).toBeCloseTo(3, 0)
        expect(p.every((x) => x > 0 && x <= 1)).toBe(true)
      }
    }
  } finally {
    await session.release()
  }
}, 20000)
