import { expect, it } from 'vitest'
import { trace } from '../src/components/neuron-trace'
import {
  createNetwork,
  predict,
  trainingSamples,
  trainStep,
} from '../src/utils/browser-model'

it('traces every hidden contribution to the actual prediction through training', () => {
  const model = createNetwork()
  const samples = trainingSamples('xor', 64)
  for (let t = 0; t < 30; t++) {
    const sample = samples[t]
    const state = trace(model, sample)
    expect(state.hidden).toHaveLength(16)
    const sum = state.contributions.reduce((a, b) => a + b, model.output[16])
    expect(1 / (1 + Math.exp(-sum))).toBeCloseTo(
      predict(model, sample.x, sample.y),
      10,
    )
    trainStep(model, samples)
  }
})
