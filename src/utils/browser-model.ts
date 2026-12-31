export type Sample = { x: number; y: number; label: 0 | 1 }
export type Dataset = 'line' | 'xor' | 'rings' | 'shutter'
export type Network = { hidden: number[][]; output: number[] }

function randomGenerator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// Each axis spans six stops. The toy camera assumes constant image-plane speed.
export function pixelTravel(x: number, y: number) {
  return 2 ** (3 * (x - y))
}

export function makeSamples(
  kind: Dataset,
  count = 64,
  seed = 8127,
  mirror = false,
): Sample[] {
  const random = randomGenerator(seed)
  let u = 0,
    v = 0
  return Array.from({ length: count }, (_, i) => {
    let x: number
    let y: number
    let label: 0 | 1
    if (kind === 'rings') {
      label = (i % 2) as 0 | 1
      const angle = random() * Math.PI * 2
      const radius = label ? 0.72 + random() * 0.22 : 0.12 + random() * 0.3
      x = Math.cos(angle) * radius
      y = Math.sin(angle) * radius
    } else {
      // Reflect training coordinates across both axes to cover every quadrant
      // even with tiny batches. Evaluation draws each point independently.
      if (!mirror || i % 4 === 0) {
        u = random() * 2 - 1
        v = random() * 2 - 1
      }
      x = mirror && i % 2 === 1 ? -u : u
      y = mirror && i % 4 >= 2 ? -v : v
      if (kind === 'shutter') label = pixelTravel(x, y) <= 1 ? 1 : 0
      else label = kind === 'line' ? (x + y > 0 ? 1 : 0) : x * y > 0 ? 1 : 0
    }
    return { x, y, label }
  })
}

export function trainingSamples(kind: Dataset, count: number) {
  return makeSamples(kind, count, 8127, true)
}

export const hiddenSize = 16
export const learningRate = 0.34
// Include diagonal interaction and squared radius alongside raw coordinates.
export const features = (x: number, y: number) => [
  x,
  y,
  2 * x * y,
  x * x + y * y,
  1,
]

export function createNetwork(): Network {
  const random = randomGenerator(402)
  const weight = () => (random() * 2 - 1) * 1.2
  return {
    hidden: Array.from({ length: hiddenSize }, () =>
      Array.from({ length: 5 }, weight),
    ),
    output: Array.from({ length: hiddenSize + 1 }, weight),
  }
}

function forward(model: Network, x: number, y: number) {
  const input = features(x, y)
  const hidden = model.hidden.map(([a, b, c, d, bias]) =>
    Math.tanh(a * x + b * y + c * input[2] + d * input[3] + bias),
  )
  const logit = hidden.reduce(
    (sum, h, i) => sum + h * model.output[i],
    model.output[hiddenSize],
  )
  const probability = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, logit))))
  return { hidden, probability, input }
}

export function predict(model: Network, x: number, y: number): number {
  return forward(model, x, y).probability
}

/** One full-batch gradient descent step using binary cross-entropy. */
export function trainStep(
  model: Network,
  samples: Sample[],
  rate = learningRate,
): void {
  if (!samples.length) return
  const hiddenGradient = model.hidden.map(() => [0, 0, 0, 0, 0])
  const outputGradient = Array<number>(hiddenSize + 1).fill(0)
  for (const sample of samples) {
    const { hidden, probability, input } = forward(model, sample.x, sample.y)
    const error = probability - sample.label
    outputGradient[hiddenSize] += error
    hidden.forEach((h, i) => {
      outputGradient[i] += error * h
      const delta = error * model.output[i] * (1 - h * h)
      hiddenGradient[i][0] += delta * sample.x
      hiddenGradient[i][1] += delta * sample.y
      hiddenGradient[i][2] += delta * input[2]
      hiddenGradient[i][3] += delta * input[3]
      hiddenGradient[i][4] += delta
    })
  }
  const scale = rate / samples.length
  model.hidden.forEach((neuron, i) => {
    neuron.forEach((_, j) => {
      neuron[j] -= hiddenGradient[i][j] * scale
    })
  })
  model.output.forEach((_, i) => {
    model.output[i] -= outputGradient[i] * scale
  })
}

export function evaluateNetwork(model: Network, samples: Sample[]) {
  if (!samples.length) return { accuracy: 0, loss: 0 }
  let correct = 0
  let loss = 0
  for (const { x, y, label } of samples) {
    const p = Math.max(1e-9, Math.min(1 - 1e-9, predict(model, x, y)))
    if ((p >= 0.5 ? 1 : 0) === label) correct++
    loss -= label * Math.log(p) + (1 - label) * Math.log(1 - p)
  }
  return { accuracy: correct / samples.length, loss: loss / samples.length }
}

// Keep the batch held by an in-flight GPU step intact while editing.
export function reviseSamples(
  current: readonly Sample[],
  index: number,
  edit: Sample | 'earlier' | 'later' | 'remove',
) {
  const samples = current.slice()
  if (!Number.isInteger(index) || !samples[index])
    throw Error('Choose an existing sample.')
  if (edit === 'remove') {
    if (samples.length === 1) throw Error('Keep at least one sample.')
    samples.splice(index, 1)
    index = Math.min(index, samples.length - 1)
  } else if (typeof edit === 'string') {
    const adjacent = index + (edit === 'earlier' ? -1 : 1)
    if (!samples[adjacent]) throw Error('That sample is already at the edge.')
    ;[samples[index], samples[adjacent]] = [samples[adjacent], samples[index]]
    index = adjacent
  } else {
    if (
      ![edit.x, edit.y].every((n) => Number.isFinite(n) && Math.abs(n) <= 1) ||
      ![0, 1].includes(edit.label)
    )
      throw Error('Choose a class and enter x and y between -1 and 1.')
    samples[index] = edit
  }
  return { samples, index }
}
