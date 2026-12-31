import { expect, it } from 'vitest'
import {
  fitGlide,
  runs,
  validation,
  validationError,
} from '../src/utils/regression'

it('recovers a known quadratic beyond the training range', () => {
  const predict = fitGlide(
    [
      [5, 25],
      [10, 100],
      [15, 225],
      [20, 400],
    ],
    2,
  )
  expect(predict(30)).toBeCloseTo(900)
})
it('fits a line and evaluates absolute error on separate runs', () => {
  const predict = fitGlide(
    [
      [5, 12],
      [10, 22],
      [15, 32],
    ],
    1,
  )
  expect(predict(8)).toBeCloseTo(18)
  expect(
    validationError(predict, [
      [6, 15],
      [9, 17],
    ]),
  ).toBeCloseTo(2)
})
it('validates the curve on unseen speeds and exposes sensitivity to outliers', () => {
  expect(validation.every(([x]) => runs.every(([v]) => v !== x))).toBe(true)
  const score = validationError(fitGlide(runs, 2), validation)
  expect(score).toBeLessThan(validationError(fitGlide(runs, 1), validation))
  expect(
    validationError(fitGlide([...runs.slice(0, -1), [45, 8]], 2), validation),
  ).toBeGreaterThan(score)
})
it('starts with 20 or more unique runs in each split and keeps the fastest outlier available', () => {
  expect(new Set(runs.map(([x]) => x)).size).toBeGreaterThanOrEqual(20)
  expect(new Set(validation.map(([x]) => x)).size).toBeGreaterThanOrEqual(20)
  expect(runs.at(-1)).toEqual([45, 81])
})
