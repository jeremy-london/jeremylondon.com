import { makeSamples, pixelTravel, type Sample } from './browser-model'
import { rentalDays } from './classification'
import { type Run, runs } from './regression'

// A burst shot can pick up camera shake as well as subject movement.
export function shakyFrames() {
  return withCameraShake(makeSamples('shutter', 512, 1707))
}

export function withCameraShake(
  frames: readonly Sample[],
  offset = 0,
): Sample[] {
  return frames.map((p, index) => {
    const i = index + offset
    const shake = i % 9 === 0 ? 0.85 : 0.12 * Math.abs(Math.sin(i))
    return {
      ...p,
      label: pixelTravel(p.x, p.y) + shake <= 1 ? (1 as const) : (0 as const),
    }
  })
}

// Sample only quiet weeks with little snowfall. Preserve both evaluation splits.
export function drySpell() {
  return rentalDays().training.filter((d) => d.snow <= 6)
}

// Later runs drift as the snow softens. Keep the original validation surface.
export function slushRuns(): Run[] {
  return runs.map(([speed, distance], i) => [
    speed,
    Math.max(
      1,
      Math.round(
        distance * (1 - (0.26 * i) / (runs.length - 1)) + 1.5 * Math.sin(i),
      ),
    ),
  ])
}

export function holidayHistory(series: number[], cutoff: number) {
  const result = series.slice()
  const lift = [1.6, 1.48, 1.5, 1.42, 1.2, 0.95, 0.86]
  lift.forEach((factor, i) => {
    const index = (cutoff - 1) * 7 + i
    result[index] = Math.min(1500, Math.round(series[index] * factor))
  })
  return result
}

export const cabinCases = [
  { label: 'Cold snap', values: [73, 5, 16, 88] },
  { label: 'Mild afternoon', values: [67, 48, 9, 84] },
  { label: 'Flat rate', values: [69, 29, 40, 40] },
]

export const cameraSweep = [
  ...Array<number>(40).fill(1),
  1.4,
  1.6,
  2,
  1.3,
  0.6,
  0.2,
  0,
  0,
  -0.4,
  -0.8,
  -1.6,
  -2,
  -1.8,
  -1.4,
  -1,
]
