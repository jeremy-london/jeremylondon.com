import { score, trainHead } from './blink'

// Square-root transform keeps secondary categories in the distance metric.
export function features(
  categories: { index: number; score: number }[],
  pixels: Uint8ClampedArray,
) {
  const values = new Float32Array(1001 + 64)
  if (!categories.length) throw Error('Empty classifier result')
  for (const { index, score } of categories) {
    if (index >= 0 && index < 1001)
      values[index] = Math.sqrt(Math.max(0, score))
  }
  for (let i = 0; i < pixels.length; i += 4) {
    const bucket =
      (pixels[i] >> 6) * 16 + (pixels[i + 1] >> 6) * 4 + (pixels[i + 2] >> 6)
    values[1001 + bucket] += 4 / pixels.length
  }
  for (let i = 1001; i < values.length; i++)
    values[i] = Math.sqrt(values[i]) * 0.65
  const norm = Math.hypot(...values)
  return values.map((v) => v / norm)
}

export function trainPhotos(xs: Float32Array[], labels: number[]) {
  const groups = [0, 1].map((label) => xs.filter((_, i) => labels[i] === label))
  if (groups.some((g) => g.length < 3))
    throw Error('Mark at least three frames on each side.')
  const head = trainHead(groups.map((group) => group.slice(0, -1)))
  const scores = xs.map((x) => score(head, x))
  const held = [labels.lastIndexOf(0), labels.lastIndexOf(1)]
  return {
    scores,
    held,
    correct: held.filter((i, label) => Number(scores[i] >= 0.5) === label)
      .length,
  }
}

// Exact t-SNE is tractable for a contact sheet of at most 50 thumbnails.
export function tsne(xs: Float32Array[]) {
  const n = xs.length
  const entropy = Math.log(Math.min(6, (n - 1) / 2))
  const conditional = xs.map((x, i) => {
    const distances = xs.map((y, j) =>
      i === j ? Infinity : x.reduce((sum, v, k) => sum + (v - y[k]) ** 2, 0),
    )
    const min = Math.min(...distances)
    let low = 0,
      high = 1e5
    let probs: number[] = []
    for (let step = 0; step < 36; step++) {
      const beta = (low + high) / 2
      const weights = distances.map((d) => Math.exp(-beta * (d - min)))
      const total = weights.reduce((s, v) => s + v, 0)
      probs = weights.map((w) => w / total)
      const h = probs.reduce((s, v) => (v ? s - v * Math.log(v) : s), 0)
      if (h > entropy) low = beta
      else high = beta
    }
    return probs
  })
  const p = conditional.map((row, i) =>
    row.map((v, j) => (v + conditional[j][i]) / (2 * n)),
  )
  const points = xs.map((_, i) => [
    0.001 * Math.cos(i * 2.4),
    0.001 * Math.sin(i * 2.4),
  ])
  const velocity = xs.map(() => [0, 0])
  const q = new Float64Array(n * n)
  for (let step = 0; step < 320; step++) {
    let total = 0
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        const dx = points[i][0] - points[j][0],
          dy = points[i][1] - points[j][1]
        const w = 1 / (1 + dx * dx + dy * dy)
        q[i * n + j] = q[j * n + i] = w
        total += 2 * w
      }
    }
    for (let i = 0; i < n; i++) {
      let gx = 0,
        gy = 0
      for (let j = 0; j < n; j++) {
        const w = q[i * n + j]
        const grad = 4 * ((step < 60 ? 3 : 1) * p[i][j] - w / total) * w
        gx += grad * (points[i][0] - points[j][0])
        gy += grad * (points[i][1] - points[j][1])
      }
      velocity[i][0] = 0.75 * velocity[i][0] - n * 0.3 * gx
      velocity[i][1] = 0.75 * velocity[i][1] - n * 0.3 * gy
    }
    points.forEach((point, i) => {
      point[0] += velocity[i][0]
      point[1] += velocity[i][1]
    })
  }
  for (let k = 0; k < 2; k++) {
    const coords = points.map((p) => p[k])
    const low = Math.min(...coords),
      span = Math.max(...coords) - low
    for (const point of points) point[k] = span ? (point[k] - low) / span : 0.5
  }
  return points
}
