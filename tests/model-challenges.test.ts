import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { encoder } from '../src/utils/blink'
import {
  createNetwork,
  evaluateNetwork,
  makeSamples,
  trainStep,
} from '../src/utils/browser-model'
import { fitRush, rentalDays, scoreRush } from '../src/utils/classification'
import { plan } from '../src/utils/energy'
import { forecast, skiers } from '../src/utils/forecast'
import { homeLabs } from '../src/utils/home-lab'
import {
  cabinCases,
  cameraSweep,
  drySpell,
  holidayHistory,
  shakyFrames,
  slushRuns,
  withCameraShake,
} from '../src/utils/model-challenges'
import { LatentPosePredictor } from '../src/utils/pose-learning'
import {
  fitGlide,
  runs,
  validation,
  validationError,
} from '../src/utils/regression'
import {
  estimate,
  fitEffort,
  parseTab,
  shiftRatings,
} from '../src/utils/tab-effort'
import { labelCases, parseLabel } from '../src/utils/wine-map'
import { extendLines } from '../src/utils/workshop'

it('learns a useful shutter boundary from shaky training shots', () => {
  const model = createNetwork(),
    training = shakyFrames()
  for (let i = 0; i < 600; i++) trainStep(model, training)
  expect(
    evaluateNetwork(model, makeSamples('shutter', 256, 991)).accuracy,
  ).toBeGreaterThan(0.85)
})
it('tests dry mornings on independent days and exposes the wet snow shift', () => {
  const recent = drySpell()
  const model = fitRush(recent, true)
  expect(recent.length).toBeGreaterThan(20)
  for (const day of rentalDays().validation) {
    expect(scoreRush(model, day)).toBeGreaterThan(0)
    expect(recent.some((r) => r.id === day.id)).toBe(false)
  }
  const wet = fitGlide(slushRuns(), 2)
  expect(validationError(wet, validation)).toBeGreaterThan(
    validationError(fitGlide(runs, 2), validation),
  )
})
it('changes only past traffic and fits a new trend at each cutoff', () => {
  for (let c = 7; c <= 11; c++) {
    const training = holidayHistory(skiers, c)
    expect(training.slice(7 * c)).toEqual(skiers.slice(7 * c))
    for (const n of [3, 5, 7])
      expect(forecast(training, c, n).trend).not.toEqual(
        forecast(skiers, c, n).trend,
      )
  }
})
it('compares cold, mild and flat-price forecasts without sacrificing comfort', () => {
  const runs = cabinCases.map(({ values: [a, b, c, d] }) => plan(a, b, c, d))
  for (const { best, base } of runs)
    expect(best.penalty).toBeLessThanOrEqual(base.penalty)
  expect(runs[0].best.penalty).toBeGreaterThan(0)
  expect(runs[1].best.penalty).toBe(0)
})
it('detects a moving camera that changes its direction', () => {
  const model = new LatentPosePredictor()
  model.observe([1, 0], 0)
  let angle = 0
  const errors = cameraSweep.map((step, i) => {
    angle += (step * 2 * Math.PI) / 40
    return model.observe([Math.cos(angle), Math.sin(angle)], (i + 1) * 80) ?? 0
  })
  expect(Math.max(...errors.slice(48))).toBeGreaterThan(errors[39])
})
it('runs all six expanded homes and reloading leaves the data unchanged', () => {
  for (const lab of homeLabs) {
    if (!lab.extraData || !lab.extraQuery) throw Error(lab.id)
    const data = extendLines(lab.data, lab.extraData)
    expect(data).not.toEqual(lab.data)
    expect(extendLines(data, lab.extraData)).toEqual(data)
    const result = lab.run(data, lab.extraQuery, lab.extraValue ?? lab.value)
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.items.every((i) => i.score >= 0 && i.score <= 1)).toBe(true)
    if (lab.id === 'laundry') expect(result.headline).toEqual('Done')
    if (lab.id === 'leak') expect(result.headline).toMatch(/^Alert/)
  }
})
it('changes the assessment of a five fret shift after learning player ratings', () => {
  const tab = parseTab(
    'e|--2-----7-----|\nB|--------------|\nG|--------------|\nD|--------------|\nA|-----2-----7--|\nE|--------------|',
  )
  expect(estimate(tab, 96, 2, fitEffort(shiftRatings)).score).toBeGreaterThan(
    estimate(tab, 96, 2).score,
  )
})
it('checks four bottle labels and demonstrates the real encoder’s negation limitation', () => {
  expect(labelCases.map((l) => parseLabel(l.text).vintage)).toEqual([
    '2021',
    null,
    null,
    '2020',
  ])
  const embed = encoder(
    readFileSync('public/ml/blink/vocab.txt', 'utf8'),
    readFileSync('public/ml/blink/model.safetensors'),
  )
  const a = embed('Pepper, no fruit'),
    b = embed('Fruit, no pepper')
  expect(a.reduce((total, x, i) => total + x * b[i], 0)).toBeCloseTo(1, 5)
})

it('pairs each unseen shutter example with the same scene under camera shake', () => {
  const steady = makeSamples('shutter', 256, 991)
  const changed = withCameraShake(steady, 512)
  const train = new Set(shakyFrames().map((p) => p.x))
  expect(changed).toHaveLength(256)
  expect(changed.some((p, i) => p.label !== steady[i].label)).toBe(true)
  changed.forEach(({ x, y, label }, i) => {
    expect(train.has(x)).toBe(false)
    expect([x, y]).toEqual([steady[i].x, steady[i].y])
    expect(label).toBeLessThanOrEqual(steady[i].label)
  })
  expect(steady).toEqual(makeSamples('shutter', 256, 991))
})
