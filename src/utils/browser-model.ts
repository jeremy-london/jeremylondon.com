export type Sample = { x: number; y: number; label: 0 | 1 }
export type Dataset = 'line' | 'xor' | 'rings'
export type Network = { hidden: number[][]; output: number[] }

function randomGenerator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function makeSamples(kind: Dataset): Sample[] {
  const random = randomGenerator(8127)
  return Array.from({ length: 64 }, (_, i) => {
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
      x = random() * 1.8 - 0.9
      y = random() * 1.8 - 0.9
      label = kind === 'line' ? (x + y > 0 ? 1 : 0) : x * y > 0 ? 1 : 0
    }
    return { x, y, label }
  })
}

export function createNetwork(): Network {
  const random = randomGenerator(402)
  const weight = () => (random() * 2 - 1) * 1.2
  return {
    hidden: Array.from({ length: 6 }, () => [weight(), weight(), weight()]),
    output: Array.from({ length: 7 }, weight),
  }
}

function forward(model: Network, x: number, y: number) {
  const hidden = model.hidden.map(([a, b, bias]) =>
    Math.tanh(a * x + b * y + bias),
  )
  const logit = hidden.reduce(
    (sum, h, i) => sum + h * model.output[i],
    model.output[6],
  )
  const probability = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, logit))))
  return { hidden, probability }
}

export function predict(model: Network, x: number, y: number): number {
  return forward(model, x, y).probability
}

/** One full-batch gradient descent step using binary cross-entropy. */
export function trainStep(
  model: Network,
  samples: Sample[],
  rate = 0.12,
): void {
  if (!samples.length) return
  const hiddenGradient = model.hidden.map(() => [0, 0, 0])
  const outputGradient = Array<number>(7).fill(0)
  for (const sample of samples) {
    const { hidden, probability } = forward(model, sample.x, sample.y)
    const error = probability - sample.label
    outputGradient[6] += error
    hidden.forEach((h, i) => {
      outputGradient[i] += error * h
      const delta = error * model.output[i] * (1 - h * h)
      hiddenGradient[i][0] += delta * sample.x
      hiddenGradient[i][1] += delta * sample.y
      hiddenGradient[i][2] += delta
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
