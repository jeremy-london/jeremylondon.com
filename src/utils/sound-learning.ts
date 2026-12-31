import { fitClusters, rankClusters } from './sample-clusters'

// Sum linear energy into roughly octave-spaced bands, ignoring rumble.
const edges = [
  65, 97, 135, 195, 240, 400, 650, 900, 1200, 1550, 2000, 2600, 3400, 4500,
  6000, 8000, 11500,
]
export const soundBands = edges.length - 1
export function pulse(spectrum: Float32Array, rate: number) {
  const bands = edges.slice(1).map(() => 0)
  let total = 0,
    peak = 0,
    band = 0
  const step = rate / (spectrum.length * 2)
  for (let i = Math.ceil(edges[0] / step); i < spectrum.length; i++) {
    while (i * step >= edges[band + 1]) band++
    if (band >= bands.length) break
    const power = 10 ** (spectrum[i] / 10)
    bands[band] += power
    total += power
    peak = Math.max(peak, power)
  }
  return { db: 10 * Math.log10(total || 1e-12), bands, peak }
}
export function extract(frames: ReturnType<typeof pulse>[], floor: number) {
  const loudest = Math.max(...frames.map((f) => f.db))
  if (loudest < Math.max(-72, floor + 9)) return null
  const active = frames.filter((f) => f.db >= Math.max(loudest - 18, floor + 6))
  const sums = active[0].bands.map((_, i) =>
    active.reduce((n, f) => n + f.bands[i], 0),
  )
  const energy = sums.reduce((n, x) => n + x, 0)
  const tone = active.reduce((n, f) => n + f.peak, 0) / energy
  return [
    ...sums.map((v) => Math.sqrt(v / energy)),
    tone,
    Math.sqrt(active.length / frames.length),
  ]
}
export function train(groups: number[][][]) {
  return fitClusters(groups)
}

export function classify(model: number[][][], sample: number[]) {
  return rankClusters(model, sample).map(({ index, distance }) => ({
    index,
    distance: Math.sqrt(distance),
  }))
}
