export type Landmark = { x: number; y: number; z: number }
export type PoseClass = 'A' | 'B'

/** Normalize pose geometry around the hips, independent of image position and size. */
export function poseFeatures(points: Landmark[]): number[] | null {
  if (points.length < 33) return null
  const leftHip = points[23],
    rightHip = points[24]
  const leftShoulder = points[11],
    rightShoulder = points[12]
  const x = (leftHip.x + rightHip.x) / 2
  const y = (leftHip.y + rightHip.y) / 2
  const z = (leftHip.z + rightHip.z) / 2
  const scale = Math.hypot(
    (leftShoulder.x + rightShoulder.x) / 2 - x,
    (leftShoulder.y + rightShoulder.y) / 2 - y,
  )
  if (scale < 0.03) return null
  return points.flatMap((p) => [
    (p.x - x) / scale,
    (p.y - y) / scale,
    (p.z - z) / scale,
  ])
}

export function classifyPose(
  features: number[],
  examples: Record<PoseClass, number[][]>,
): PoseClass | null {
  if (!examples.A.length || !examples.B.length) return null
  const distance = (rows: number[][]) => {
    const centroid = features.map(
      (_, i) => rows.reduce((sum, row) => sum + row[i], 0) / rows.length,
    )
    return (
      features.reduce((sum, value, i) => sum + (value - centroid[i]) ** 2, 0) /
      features.length
    )
  }
  return distance(examples.A) <= distance(examples.B) ? 'A' : 'B'
}

/** A short constant-velocity forecast in image coordinates, not a pretrained world model. */
export function forecastPose(
  previous: Landmark[],
  current: Landmark[],
  elapsed: number,
  horizon = 120,
): Landmark[] | null {
  if (
    previous.length !== current.length ||
    !current.length ||
    elapsed < 10 ||
    elapsed > 500
  )
    return null
  const ratio = Math.min(2, horizon / elapsed)
  const clamp = (v: number) => Math.max(-0.2, Math.min(1.2, v))
  return current.map((p, i) => ({
    x: clamp(p.x + (p.x - previous[i].x) * ratio),
    y: clamp(p.y + (p.y - previous[i].y) * ratio),
    z: p.z + (p.z - previous[i].z) * ratio,
  }))
}

/**
 * A small self-supervised latent predictor. A fixed random projection encodes
 * normalized pose features, and an online linear residual predicts the next
 * latent vector. This illustrates one idea from joint-embedding prediction;
 * it is not a pretrained JEPA encoder or a video foundation model.
 */
export class LatentPosePredictor {
  private previous: number[] | null = null
  private previousTime = 0
  private weights: number[][] = Array.from({ length: 12 }, () =>
    Array(13).fill(0),
  )
  private projection: number[][] | null = null
  copyLoss: number | null = null
  steps = 0

  reset() {
    this.previous = null
    this.previousTime = 0
    this.weights = Array.from({ length: 12 }, () => Array(13).fill(0))
    this.projection = null
    this.copyLoss = null
    this.steps = 0
  }

  private encode(features: number[]): number[] {
    if (!this.projection || this.projection[0].length !== features.length) {
      let state = 417
      const randomSign = () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0
        return state / 4294967296 < 0.5 ? -1 : 1
      }
      this.projection = Array.from({ length: 12 }, () =>
        Array.from(
          { length: features.length },
          () => randomSign() / Math.sqrt(features.length),
        ),
      )
    }
    return this.projection.map((row) =>
      row.reduce((sum, weight, i) => sum + weight * features[i], 0),
    )
  }

  /** Return the pre-update mean squared prediction error for the next observation. */
  observe(features: number[], time: number): number | null {
    if (!features.length || features.some((value) => !Number.isFinite(value)))
      return null
    const latent = this.encode(features)
    const previous = this.previous
    const elapsed = time - this.previousTime
    if (previous && elapsed < 40) return null
    this.previous = latent
    this.previousTime = time
    if (!previous || elapsed > 500 || previous.length !== latent.length)
      return null
    this.copyLoss =
      latent.reduce((sum, value, i) => sum + (value - previous[i]) ** 2, 0) /
      latent.length
    const input = [...previous, 1]
    let loss = 0
    for (let i = 0; i < latent.length; i++) {
      const weights = this.weights[i]
      const prediction =
        previous[i] +
        weights.reduce((sum, weight, j) => sum + weight * input[j], 0)
      const error = prediction - latent[i]
      loss += error * error
      for (let j = 0; j < weights.length; j++)
        weights[j] -= 0.025 * error * input[j]
    }
    this.steps++
    return loss / latent.length
  }
}
