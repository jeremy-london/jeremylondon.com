export function visionFeatures(rgba: Uint8ClampedArray, color: boolean) {
  const features: number[] = []
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i],
      g = rgba[i + 1],
      b = rgba[i + 2]
    if (color) features.push(r / 255, g / 255, b / 255)
    else features.push((r + 2 * g + b) / 4)
  }
  if (color) return features
  const mean = features.reduce((sum, v) => sum + v, 0) / features.length
  const spread = Math.sqrt(
    features.reduce((sum, v) => sum + (v - mean) ** 2, 0) / features.length,
  )
  return features.map((v) => (v - mean) / Math.max(12, spread))
}

export function trainImages(classes: number[][][]) {
  if (classes.length < 2 || classes.some((samples) => samples.length < 2))
    return null
  return classes.map((samples) =>
    samples[0].map(
      (_, i) => samples.reduce((sum, v) => sum + v[i], 0) / samples.length,
    ),
  )
}

export function predictImage(model: number[][], frame: number[]) {
  const ranked = model
    .map((center, index) => ({
      index,
      distance:
        center.reduce((sum, v, i) => sum + (v - frame[i]) ** 2, 0) /
        frame.length,
    }))
    .sort((a, b) => a.distance - b.distance)
  const [best, next] = ranked
  const margin = (next.distance - best.distance) / Math.max(next.distance, 1e-8)
  return { index: best.index, margin }
}

export class DirectionFilter {
  private last = ''
  private sent = ''
  update(direction: string, margin: number) {
    if (margin < 0.08) {
      this.last = ''
      this.sent = ''
      return null
    }
    if (this.last !== direction) {
      this.last = direction
      this.sent = ''
      return null
    }
    if (this.sent === direction) return null
    this.sent = direction
    return direction
  }
}
