// Simulated unique skier visits. Each seven-day block starts on Monday.
const base = [360, 430, 480, 530, 560, 650, 715, 790, 815, 690, 560, 480]
const weekday = [10, -45, -60, -35, 100, 370, 260]
export const skiers = base.flatMap((n, w) =>
  weekday.map((lift, d) => {
    const noise = Math.round(48 * Math.sin((w + 2) * (d + 5) * 1.34))
    return w === 9 && d === 5 ? 85 : n + lift + noise
  }),
)
export const mean = (values: number[]) =>
  values.reduce((a, b) => a + b, 0) / values.length
export const mae = (actual: number[], predicted: number[]) =>
  mean(actual.map((v, i) => Math.abs(v - predicted[i])))

export function forecast(series: number[], cutoff: number, weeks: number) {
  if (
    !Number.isInteger(cutoff) ||
    !Number.isInteger(weeks) ||
    weeks < 2 ||
    cutoff < weeks ||
    series.length < cutoff * 7
  )
    throw new RangeError('Use at least two complete weeks of history.')
  const history = series.slice((cutoff - weeks) * 7, cutoff * 7)
  const repeat = history.slice(-7)
  // On a complete balanced calendar, OLS with seven weekday intercepts has
  // the same week slope as OLS on the weekly means.
  const mid = (weeks - 1) / 2
  const offsets = Array.from({ length: weeks }, (_, i) => i - mid)
  const totals = offsets.map((_, i) => mean(history.slice(i * 7, i * 7 + 7)))
  const slope =
    offsets.reduce((sum, x, i) => sum + x * totals[i], 0) /
    offsets.reduce((sum, x) => sum + x * x, 0)
  const trend = repeat.map((_, day) => {
    const center = mean(history.filter((_, i) => i % 7 === day))
    return Math.max(0, Math.round(center + slope * (weeks - mid)))
  })
  return { trend, repeat, slope }
}
export function backtest(series: number[], weeks: number) {
  return Array.from({ length: 5 }, (_, i) => {
    const cutoff = 7 + i
    const actual = series.slice(cutoff * 7, (cutoff + 1) * 7)
    if (actual.length !== 7)
      throw new RangeError('Expected twelve complete weeks.')
    const { trend, repeat } = forecast(series, cutoff, weeks)
    return {
      week: cutoff + 1,
      trend: mae(actual, trend),
      repeat: mae(actual, repeat),
    }
  })
}
