import type * as Ort from 'onnxruntime-web'
import {
  features,
  hiddenSize,
  learningRate,
  type Network,
  type Sample,
  trainStep,
} from './browser-model'

export async function updateWeights(
  ort: typeof Ort,
  session: Ort.InferenceSession,
  model: Network,
  samples: Sample[],
) {
  const tensor = (values: number[], rows: number, cols: number) =>
    new ort.Tensor('float32', Float32Array.from(values), [rows, cols])
  const n = samples.length
  const h = model.hidden
  const feeds = {
    x: tensor(
      samples.flatMap(({ x, y }) => features(x, y)),
      n,
      5,
    ),
    y: tensor(
      samples.map((s) => s.label),
      n,
      1,
    ),
    hidden: tensor(
      h[0].flatMap((_, i) => h.map((row) => row[i])),
      5,
      hiddenSize,
    ),
    output: tensor(model.output.slice(0, hiddenSize), hiddenSize, 1),
    bias: tensor([model.output[hiddenSize]], 1, 1),
    ratePerSample: new ort.Tensor(
      'float32',
      Float32Array.of(learningRate / n),
      [1],
    ),
  }
  const result = await session.run(feeds)
  const weights = result.nextHidden.data as Float32Array
  const next = {
    hidden: h.map((row, i) => row.map((_, j) => weights[j * hiddenSize + i])),
    output: [
      ...(result.nextOutput.data as Float32Array),
      Number(result.nextBias.data[0]),
    ],
  }
  if (![...next.hidden.flat(), ...next.output].every(Number.isFinite))
    throw new Error('Invalid weights')
  return next
}

export async function loadTrainer(provider: 'wasm' | 'webgpu') {
  if (provider === 'webgpu') {
    const { gpu } = navigator as Navigator & {
      gpu?: { requestAdapter(): Promise<unknown> }
    }
    if (!(await gpu?.requestAdapter())) throw new Error('WebGPU unavailable')
  }
  const ort =
    provider === 'webgpu'
      ? await import('onnxruntime-web/webgpu')
      : await import('onnxruntime-web/wasm')
  // Vite prebundles dependencies in development, moving import.meta.url
  // away from the package's WASM files. Production resolves them at build.
  if (import.meta.env.DEV) {
    const asset =
      provider === 'webgpu'
        ? await import(
            'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
          )
        : await import('onnxruntime-web/ort-wasm-simd-threaded.wasm?url')
    ort.env.wasm.wasmPaths = {
      wasm: new URL(asset.default, location.href).href,
    }
  }
  ort.env.wasm.numThreads = 1
  const session = await ort.InferenceSession.create('/ml/train.onnx', {
    executionProviders: [provider],
  })
  return {
    step: (model: Network, samples: Sample[]) =>
      updateWeights(ort, session, model, samples),
    release: () => session.release(),
  }
}

export type Engine = 'auto' | 'webgpu' | 'wasm' | 'js'

// Retry a failed update from the last committed weights. Keep the user's
// requested engine separate from the provider that actually trained the model.
export function createTrainer(choice: Engine, load = loadTrainer) {
  let provider: Exclude<Engine, 'auto'> = choice === 'auto' ? 'webgpu' : choice
  let session: Awaited<ReturnType<typeof loadTrainer>> | undefined
  let closed = false
  const dispose = async () => {
    const current = session
    session = undefined
    await current
      ?.release()
      .catch(() => console.warn('ONNX session release failed'))
  }
  return {
    get provider() {
      return provider
    },
    async release() {
      closed = true
      await dispose()
    },
    async step(model: Network, samples: Sample[]): Promise<Network> {
      while (!closed) {
        if (provider === 'js') {
          const next = {
            hidden: model.hidden.map((row) => row.slice()),
            output: model.output.slice(),
          }
          trainStep(next, samples)
          return next
        }
        try {
          session ??= await load(provider)
          if (closed) {
            await dispose()
            break
          }
          return await session.step(model, samples)
        } catch {
          await dispose()
          provider = provider === 'webgpu' ? 'wasm' : 'js'
        }
      }
      throw new Error('Training stopped')
    },
  }
}
