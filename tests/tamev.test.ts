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
it('abstains on low confidence and computes ordered expectation', () => {
  expect(decision('null', [0.4, 0.35, 0.25], 0.6)).toBe(null)
  expect(decision('score', [0.2, 0.4, 0.4], 0.6)).toBeCloseTo(2.2)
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
      const answer = decision(c.mode, p, 0.5)
      if (c.mode === 'choice') expect(answer).toBe(1)
      if (c.mode === 'null') expect(answer).toBeNull()
      if (c.mode === 'score') expect(answer).toBeGreaterThan(4)
      expect(p).toHaveLength(c.options.length)
      expect(p.reduce((a, b) => a + b)).toBeCloseTo(1)
    }
    expect(scenarios.map((group) => group.length)).toEqual([3, 3, 3])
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
        expect(p).toHaveLength(c.mode === 'score' ? 5 : 3)
        expect(p.reduce((a, b) => a + b)).toBeCloseTo(1)
        const answer = decision(c.mode, p, 0.5)
        if (c.mode === 'choice') expect(answer).toBe(0)
        if (c.mode === 'null') expect(answer).toBeNull()
        if (c.name === 'Wine sentiment') expect(answer).toBeLessThan(2.5)
        if (c.name === 'Concert review') expect(answer).toBeCloseTo(3, 0)
        expect(p.every((x) => x > 0 && x <= 1)).toBe(true)
      }
    }
  } finally {
    await session.release()
  }
}, 20000)
