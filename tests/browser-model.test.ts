import { describe, expect, it } from 'vitest'
import {
  createNetwork,
  evaluateNetwork,
  makeSamples,
  predict,
  trainStep,
} from '../src/utils/browser-model'

describe('browser model', () => {
  it('creates repeatable, bounded datasets and predictions', () => {
    for (const kind of ['line', 'xor', 'rings'] as const) {
      const samples = makeSamples(kind)
      expect(samples).toEqual(makeSamples(kind))
      expect(samples).toHaveLength(64)
      expect(
        samples.every(
          ({ x, y, label }) =>
            Math.abs(x) <= 1 &&
            Math.abs(y) <= 1 &&
            (label === 0 || label === 1),
        ),
      ).toBe(true)
    }
    const p = predict(createNetwork(), 0.3, -0.4)
    expect(p).toBeGreaterThan(0)
    expect(p).toBeLessThan(1)
  })

  it('learns a nonlinear XOR pattern', () => {
    const model = createNetwork()
    const samples = makeSamples('xor')
    const before = evaluateNetwork(model, samples)
    for (let i = 0; i < 1800; i++) trainStep(model, samples)
    const after = evaluateNetwork(model, samples)
    expect(after.loss).toBeLessThan(before.loss)
    expect(after.accuracy).toBeGreaterThan(0.9)
  })

  it('handles an empty training set', () => {
    const model = createNetwork()
    const copy = structuredClone(model)
    trainStep(model, [])
    expect(model).toEqual(copy)
    expect(evaluateNetwork(model, [])).toEqual({ accuracy: 0, loss: 0 })
  })
})
