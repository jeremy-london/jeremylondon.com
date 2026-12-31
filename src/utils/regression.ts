// Synthetic paired observations [entry speed in km/h, distance in m].
export type Run = [number, number]
export const runs: Run[] = [
  [5, 2],
  [7, 3],
  [9, 4],
  [10, 4],
  [13, 8],
  [15, 11],
  [17, 10],
  [19, 14],
  [20, 15],
  [23, 20],
  [25, 26],
  [27, 30],
  [29, 36],
  [30, 37],
  [33, 42],
  [35, 47],
  [37, 56],
  [39, 59],
  [40, 66],
  [43, 75],
  [45, 81],
]
export const validation: Run[] = [
  [6, 1],
  [8, 2],
  [11, 5],
  [12, 6],
  [14, 9],
  [16, 9],
  [18, 14],
  [21, 18],
  [22, 20],
  [24, 22],
  [26, 28],
  [28, 33],
  [31, 37],
  [32, 39],
  [34, 47],
  [36, 51],
  [38, 59],
  [41, 65],
  [42, 72],
  [44, 76],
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
