// Synthetic paired observations [entry speed in km/h, distance in m].
export type Run = [number, number]
export const runs: Run[] = [
  [5, 2],
  [10, 4],
  [15, 11],
  [20, 15],
  [25, 26],
  [30, 37],
  [35, 47],
  [40, 66],
  [45, 81],
]
export const validation: Run[] = [
  [12, 6],
  [22, 20],
  [32, 39],
  [42, 72],
]

const mean = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length
const dot = (xs: number[], ys: number[]) =>
  xs.reduce((sum, x, i) => sum + x * ys[i], 0)

// Center speed and remove the linear component from its square. The three
// orthogonal columns can then be fit with independent least-squares projections.
export function fitGlide(data: Run[], degree: 1 | 2) {
  const center = mean(data.map(([x]) => x))
  const x = data.map(([speed]) => speed - center)
  const y = data.map(([, distance]) => distance)
  const intercept = mean(y)
  const norm = dot(x, x)
  if (!norm) throw new Error('Use distinct speeds to fit a line.')
  const slope = dot(x, y) / norm
  const squares = x.map((v) => v * v)
  const offset = mean(squares)
  const tilt = dot(squares, x) / norm
  const square = (v: number) => v * v - offset - tilt * v
  const q = x.map(square)
  if (degree === 2 && !dot(q, q))
    throw new Error('Use three distinct speeds for a curve.')
  const curve = degree === 2 ? dot(q, y) / dot(q, q) : 0
  return (speed: number) =>
    intercept + slope * (speed - center) + curve * square(speed - center)
}
export function validationError(
  predict: (speed: number) => number,
  data: Run[],
) {
  return mean(
    data.map(([speed, distance]) => Math.abs(distance - predict(speed))),
  )
}
