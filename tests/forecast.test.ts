import { describe, expect, it } from 'vitest'
import { backtest, forecast, mae, skiers } from '../src/utils/forecast'

describe('lift traffic forecasts', () => {
  it('learns a shared weekly trend with weekday effects', () => {
    const season = Array.from(
      { length: 35 },
      (_, i) => 100 + Math.floor(i / 7) * 35 + (i % 7),
    )
    const result = forecast(season, 4, 3)
    expect(result.trend).toEqual(season.slice(28))
    expect(result.repeat).toEqual(season.slice(21, 28))
    expect(result.slope).toBeCloseTo(35)
  })
  it('does not use any future visitor counts or excluded early data', () => {
    const altered = skiers.map((value, i) => (i < 35 || i >= 56 ? 9000 : value))
    expect(forecast(altered, 8, 3)).toEqual(forecast(skiers, 8, 3))
  })
  it('scores five consecutive held-out weeks in a rolling backtest', () => {
    const scores = backtest(skiers, 5)
    expect(scores).toHaveLength(5)
    expect(scores[0].repeat).toBe(
      mae(skiers.slice(49, 56), skiers.slice(42, 49)),
    )
    expect(scores.at(-1)?.trend).toBe(
      mae(skiers.slice(77), forecast(skiers, 11, 5).trend),
    )
    expect(mae([1, 3], [2, 1])).toBe(1.5)
  })
})
it('lets a changed Saturday influence later forecasts only', () => {
  const series = skiers.slice()
  const before = forecast(series, 8, 3)
  series[8 * 7 + 5] = 0
  expect(forecast(series, 8, 3)).toEqual(before)
  expect(forecast(series, 9, 3).repeat[5]).toBe(0)
  expect(forecast(series, 9, 3).trend).not.toEqual(forecast(skiers, 9, 3).trend)
})
