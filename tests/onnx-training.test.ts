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
import { shakyFrames } from '../src/utils/model-challenges'
import { updateWeights } from '../src/utils/onnx-training'

it('matches JS gradients with a real ONNX session across batch sizes', async () => {
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create(
    readFileSync('public/ml/train.onnx'),
  )
  try {
    const js = createNetwork()
    let onnx = createNetwork()
    for (const samples of [
      ...[64, 65, 256, 1024].map((length) => makeSamples('xor', length)),
      shakyFrames(),
    ]) {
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

it('prefers WebGPU and retries the same failed update in real WASM', async () => {
  const { createTrainer } = await import('../src/utils/onnx-training')
  const order: string[] = []
  let released = false
  const trainer = createTrainer('auto', async (provider) => {
    order.push(provider)
    if (provider === 'webgpu')
      return {
        step: async () => {
          throw new Error('device lost')
        },
        release: async () => {
          released = true
        },
      }
    const session = await ort.InferenceSession.create(
      readFileSync('public/ml/train.onnx'),
    )
    return {
      step: (model, samples) => updateWeights(ort, session, model, samples),
      release: () => session.release(),
    }
  })
  try {
    const model = createNetwork()
    const samples = trainingSamples('rings', 64)
    trainStep(model, samples)
    const expected = structuredClone(model)
    trainStep(expected, samples)
    const next = await trainer.step(model, samples)
    expect(order).toEqual(['webgpu', 'wasm'])
    expect(released).toBe(true)
    expect(trainer.provider).toBe('wasm')
    next.output.forEach((w, i) => {
      expect(w).toBeCloseTo(expected.output[i], 5)
    })
  } finally {
    await trainer.release()
  }
})

it('skips unrequested engines and handles session initialization failure', async () => {
  const { createTrainer } = await import('../src/utils/onnx-training')
  for (const choice of ['auto', 'webgpu', 'wasm', 'js'] as const) {
    const order: string[] = []
    const trainer = createTrainer(choice, async (provider) => {
      order.push(provider)
      throw new Error('runtime unavailable')
    })
    const samples = trainingSamples('line', 64)
    const expected = createNetwork()
    trainStep(expected, samples)
    expect(await trainer.step(createNetwork(), samples)).toEqual(expected)
    expect(trainer.provider).toBe('js')
    expect(order).toEqual(
      choice === 'js' ? [] : choice === 'wasm' ? ['wasm'] : ['webgpu', 'wasm'],
    )
    await trainer.release()
  }
})

it('falls back when a load hangs and releases its late session', async () => {
  const { createTrainer } = await import('../src/utils/onnx-training')
  const { vi } = await import('vitest')
  vi.useFakeTimers()
  try {
    const release = vi.fn(async () => {})
    const trainer = createTrainer('auto', async (provider) => {
      if (provider === 'wasm') throw Error('WASM unavailable')
      await new Promise((resolve) => setTimeout(resolve, 60000))
      return { step: async () => createNetwork(), release }
    })
    const result = trainer.step(createNetwork(), trainingSamples('line', 64))
    await vi.advanceTimersByTimeAsync(45000)
    expect(trainer.provider).toBe('js')
    await result
    await vi.advanceTimersByTimeAsync(15000)
    expect(release).toHaveBeenCalledOnce()
    await trainer.release()
  } finally {
    vi.useRealTimers()
  }
})

it('does not let a stuck device update or release block the JavaScript retry', async () => {
  const { createTrainer } = await import('../src/utils/onnx-training')
  const { vi } = await import('vitest')
  vi.useFakeTimers()
  try {
    const trainer = createTrainer('wasm', async () => ({
      step: () => new Promise(() => {}),
      release: () => new Promise(() => {}),
    }))
    const samples = trainingSamples('line', 64)
    const expected = createNetwork()
    trainStep(expected, samples)
    const result = trainer.step(createNetwork(), samples)
    await vi.advanceTimersByTimeAsync(15000)
    expect(trainer.provider).toBe('js')
    expect(await result).toEqual(expected)
    await trainer.release()
  } finally {
    vi.useRealTimers()
  }
})

it('handles updated labels and changed coordinates when reusing a batch', async () => {
  const session = await ort.InferenceSession.create(
    readFileSync('public/ml/train.onnx'),
  )
  try {
    const samples = trainingSamples('line', 64)
    const first = await updateWeights(ort, session, createNetwork(), samples)
    samples[0].label = samples[0].label ? 0 : 1
    samples[1].x += 0.5
    const next = await updateWeights(ort, session, first, samples)
    trainStep(first, samples)
    next.output.forEach((weight, i) => {
      expect(weight).toBeCloseTo(first.output[i], 5)
    })
  } finally {
    await session.release()
  }
})

it('discards an in-flight update when the user switches engines', async () => {
  const { createTrainer } = await import('../src/utils/onnx-training')
  const { vi } = await import('vitest')
  const release = vi.fn(async () => {})
  const ready = Promise.withResolvers<void>()
  const next = Promise.withResolvers<ReturnType<typeof createNetwork>>()
  const trainer = createTrainer('webgpu', async () => ({
    step: () => {
      ready.resolve()
      return next.promise
    },
    release,
  }))
  const pending = trainer.step(createNetwork(), trainingSamples('rings', 64))
  await ready.promise
  await trainer.release()
  next.resolve(createNetwork())
  await expect(pending).rejects.toThrow('Training stopped')
  expect(release).toHaveBeenCalledOnce()
})
