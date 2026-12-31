import type * as Ort from 'onnxruntime-web'
import {
  features,
  hiddenSize,
  learningRate,
  type Network,
  type Sample,
  trainStep,
} from './browser-model'

// Reuse the CPU input tensors across epochs. Check the raw values as well as
// batch length so relabeling a point cannot accidentally train stale data.
function prepareBatch(ort: typeof Ort, samples: Sample[]) {
  const n = samples.length
  const input = new Float32Array(n * 5)
  const labels = new Float32Array(n)
  samples.forEach(({ x, y, label }, i) => {
    input.set(features(x, y), i * 5)
    labels[i] = label
  })
  return {
    matches: (rows: Sample[]) =>
      rows.length === n &&
      rows.every(
        ({ x, y, label }, i) =>
          Math.fround(x) === input[i * 5] &&
          Math.fround(y) === input[i * 5 + 1] &&
          label === labels[i],
      ),
    tensors: {
      x: new ort.Tensor('float32', input, [n, 5]),
      y: new ort.Tensor('float32', labels, [n, 1]),
      ratePerSample: new ort.Tensor(
        'float32',
        Float32Array.of(learningRate / n),
        [1],
      ),
    },
  }
}
const batches = new WeakMap<
  Ort.InferenceSession,
  ReturnType<typeof prepareBatch>
>()

export async function updateWeights(
  ort: typeof Ort,
  session: Ort.InferenceSession,
  model: Network,
  samples: Sample[],
) {
  if (!samples.length) return model
  let batch = batches.get(session)
  if (!batch?.matches(samples)) {
    batch = prepareBatch(ort, samples)
    batches.set(session, batch)
  }
  const h = model.hidden
  const packed = new Float32Array(hiddenSize * 5)
  for (let i = 0; i < hiddenSize; i++)
    for (let j = 0; j < 5; j++) packed[j * hiddenSize + i] = h[i][j]
  const feeds = {
    ...batch.tensors,
    hidden: new ort.Tensor('float32', packed, [5, hiddenSize]),
    output: new ort.Tensor(
      'float32',
      Float32Array.from(model.output.slice(0, hiddenSize)),
      [hiddenSize, 1],
    ),
    bias: new ort.Tensor(
      'float32',
      Float32Array.of(model.output[hiddenSize]),
      [1, 1],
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

// A suspended driver or stalled fetch may never reject. A late session still
// owns device buffers, even after training has moved to the next provider.
function deadline<T>(
  operation: Promise<T>,
  ms: number,
  onLate?: (value: T) => void,
) {
  return new Promise<T>((resolve, reject) => {
    let expired = false
    const id = setTimeout(() => {
      expired = true
      reject(new Error('Training engine timed out'))
    }, ms)
    operation.then(
      (value) => {
        clearTimeout(id)
        if (expired) onLate?.(value)
        else resolve(value)
      },
      (error) => {
        clearTimeout(id)
        reject(error)
      },
    )
  })
}

export async function loadTrainer(provider: 'wasm' | 'webgpu') {
  if (typeof WebAssembly === 'undefined')
    throw new Error('WebAssembly unavailable')
  if (provider === 'webgpu') {
    const { gpu } = navigator as Navigator & {
      gpu?: { requestAdapter(): Promise<unknown> }
    }
    if (!gpu || !(await deadline(gpu.requestAdapter(), 2000)))
      throw new Error('WebGPU unavailable')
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
    release: () => {
      batches.delete(session)
      return session.release()
    },
  }
}

export type Engine = 'auto' | 'webgpu' | 'wasm' | 'js'

// Retry a failed update from the last committed weights. Keep the user's
// requested engine separate from the provider that actually trained the model.
export function createTrainer(choice: Engine, load = loadTrainer) {
  let provider: Exclude<Engine, 'auto'> = choice === 'auto' ? 'webgpu' : choice
  let session: Awaited<ReturnType<typeof loadTrainer>> | undefined
  let closed = false
  async function releaseSession(
    current: Awaited<ReturnType<typeof loadTrainer>>,
  ) {
    try {
      await deadline(current.release(), 500)
    } catch {
      console.warn('ONNX session release failed')
    }
  }
  const dispose = async () => {
    const current = session
    session = undefined
    if (current) await releaseSession(current)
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
          session ??= await deadline(load(provider), 15000, (late) => {
            void releaseSession(late)
          })
          if (closed) {
            await dispose()
            break
          }
          const next = await deadline(session.step(model, samples), 5000)
          if (closed) break
          return next
        } catch {
          await dispose()
          if (closed) break
          provider = provider === 'webgpu' ? 'wasm' : 'js'
        }
      }
      throw new Error('Training stopped')
    },
  }
}
