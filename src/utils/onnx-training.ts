import type * as Ort from 'onnxruntime-web'
import {
  features,
  hiddenSize,
  learningRate,
  type Network,
  type Sample,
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
  if (provider === 'webgpu' && !('gpu' in navigator))
    throw new Error('WebGPU unavailable')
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
