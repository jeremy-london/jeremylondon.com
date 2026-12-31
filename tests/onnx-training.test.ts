import { readFileSync } from 'node:fs'
import * as ort from 'onnxruntime-web'
import { expect, it } from 'vitest'
import {
  createNetwork,
  evaluateNetwork,
  makeSamples,
  trainingSamples,
  trainStep,
} from '../src/utils/browser-model'
import { updateWeights } from '../src/utils/onnx-training'

it('matches JS gradients with a real ONNX session across batch sizes', async () => {
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(
    readFileSync('public/ml/train.onnx'),
  )
  try {
    const js = createNetwork()
    let onnx = createNetwork()
    for (const length of [64, 65, 256, 1024]) {
      const samples = makeSamples('xor', length)
      trainStep(js, samples)
      onnx = await updateWeights(ort, session, onnx, samples)
      const expected = [...js.hidden.flat(), ...js.output]
      const actual = [...onnx.hidden.flat(), ...onnx.output]
      expect(actual.length).toBe(expected.length)
      actual.forEach((weight, i) => {
        expect(weight).toBeCloseTo(expected[i], 5)
      })
    }
  } finally {
    await session.release()
  }
})
it('generalizes beyond the training batch on the three generated patterns', () => {
  for (const kind of ['line', 'xor', 'rings'] as const) {
    const model = createNetwork()
    const train = makeSamples(kind, 256)
    const holdout = makeSamples(kind, 256, 991)
    expect(train).not.toEqual(holdout)
    for (let i = 0; i < 350; i++) trainStep(model, train)
    expect(evaluateNetwork(model, holdout).accuracy).toBeGreaterThan(0.9)
  }
})

it('learns with limited data and generalizes to independent points in WASM', async () => {
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(
    readFileSync('public/ml/train.onnx'),
  )
  try {
    for (const kind of ['xor', 'line', 'rings', 'shutter'] as const) {
      const train = trainingSamples(kind, 64)
      let model = createNetwork()
      for (let i = 0; i < 600; i++)
        model = await updateWeights(ort, session, model, train)
      const unseen = [22, 574, 890].flatMap((seed) =>
        makeSamples(kind, 1024, seed),
      )
      expect(evaluateNetwork(model, unseen).accuracy, kind).toBeGreaterThan(
        0.975,
      )
    }
  } finally {
    await session.release()
  }
}, 15000)

it('labels simulated Ricoh shots by pixel travel during exposure', () => {
  for (const { x, y, label } of makeSamples('shutter', 512)) {
    const pixelsPerSecond = 250 * 2 ** (x * 3)
    const seconds = 1 / (250 * 2 ** (y * 3))
    expect(label).toBe(Number(pixelsPerSecond * seconds <= 1))
  }
})
