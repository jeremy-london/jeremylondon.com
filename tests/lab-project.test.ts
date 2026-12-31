import { expect, it, vi } from 'vitest'
import {
  createNetwork,
  predict,
  trainingSamples,
  trainStep,
} from '../src/utils/browser-model'
import {
  challenge,
  checkpoint,
  decode,
  encode,
  exercise,
  forecastSetup,
  glideSetup,
  projectFiles,
  rushSetup,
  sensorSetup,
  textSetup,
} from '../src/utils/lab-project'
import { workshops } from '../src/utils/workshops'

function fixture() {
  const model = createNetwork()
  const samples = trainingSamples('line', 64)
  trainStep(model, samples)
  return {
    dataset: 'line' as const,
    batch: 64,
    samples,
    model,
    epoch: 1,
    edited: false,
  }
}

it('restores a trained network exactly and resumes at the same update', () => {
  const original = fixture()
  const file = encode('train', original)
  const restored = checkpoint(decode('train', file))
  expect(restored).toEqual(original)
  for (const state of [restored, original])
    trainStep(state.model, state.samples)
  expect(predict(restored.model, 0.1, 0.6)).toEqual(
    predict(original.model, 0.1, 0.6),
  )
  expect(() => decode('dictionary', file)).toThrow()
})

it('rejects malformed files and invalid weights or coordinates', () => {
  const state = fixture()
  for (const bad of [
    null,
    {},
    { ...state, extra: 'invalid' },
    { ...state, epoch: -1 },
    { ...state, samples: [{ x: 1.1, y: 0, label: 1 }] },
    { ...state, model: { ...state.model, output: [NaN] } },
  ])
    expect(() => checkpoint(bad)).toThrow()
  expect(() => decode('train', '{')).toThrow()
  expect(() => decode('train', ' '.repeat(500000))).toThrow()
})

it.each(workshops)('replays $id from a saved setup', (lab) => {
  for (const draft of [
    { data: lab.data, query: lab.query, value: lab.value },
    {
      data: lab.data,
      query: lab.extraQuery ?? lab.query,
      value: lab.extraValue ?? lab.value,
    },
  ]) {
    const restored = exercise(decode(lab.id, encode(lab.id, draft)), lab)
    expect(restored).toEqual(draft)
    expect(() => exercise({ ...draft, value: lab.max + 1 }, lab)).toThrow()
    expect(() => exercise({ ...draft, data: 'z'.repeat(4001) }, lab)).toThrow()
  }
  expect(lab.run(lab.data, lab.query, lab.value).headline).toBeTruthy()
})

it.each(['line', 'rings', 'shutter', 'xor'] as const)(
  'has an attainable target on new %s points',
  (dataset) => {
    const samples = trainingSamples(dataset, 256)
    const model = createNetwork()
    expect(challenge(model, dataset).passed).toBe(false)
    for (let i = 0; i < 600; i++) trainStep(model, samples)
    expect(challenge(model, dataset).passed).toBe(true)
  },
)

import { rentalDays } from '../src/utils/classification'
import { fitPractice, practiceSets } from '../src/utils/sensor-practice'

it('round trips the rental, text and sensor lesson settings without permission or media', () => {
  const rush = {
    training: rentalDays().training.map(({ bookings, snow, rush }) => ({
      bookings,
      snow,
      rush,
    })),
    cutoff: 37,
    weather: true,
  }
  expect(
    rushSetup(decode('classification', encode('classification', rush))),
  ).toEqual(rush)
  expect(() => rushSetup({ ...rush, training: [] })).toThrow()
  const text = {
    batches: ['one', 'two'],
    labels: ['left', 'right'],
    message: 'Hello!',
    table: 'blink',
    adapt: 'adapter',
  }
  expect(textSetup(decode('text', encode('text', text)))).toEqual(text)
  expect(() => textSetup({ ...text, table: 'https://example.com' })).toThrow()
  for (const [id, set] of Object.entries(practiceSets)) {
    const sensor = { bank: set.rows.join('\n'), query: set.queries[0] }
    const restored = sensorSetup(decode(id, encode(id, sensor)))
    expect(restored).toEqual(sensor)
    expect(fitPractice(id, restored.bank).predict(restored.query)).toBeTruthy()
    expect(() => sensorSetup({ ...sensor, image: 'no' })).toThrow()
  }
})

it('never auto-saves, can reopen and delete, and keeps open work on invalid imports', async () => {
  const elements = new Map<
    string,
    { onclick?: () => void; textContent?: string }
  >()
  const panel = {
    dataset: {},
    addEventListener: vi.fn(),
    querySelector: (key: string) => {
      const el = {}
      elements.set(key, el)
      return el
    },
  }
  const root = { querySelector: () => panel } as unknown as HTMLElement
  const click = (name: string) =>
    elements.get(`[data-file-${name}]`)?.onclick?.()
  let stored: string | null = null
  const storage = {
    getItem: () => stored,
    setItem: (_: string, value: string) => {
      stored = value
    },
    removeItem: () => {
      stored = null
    },
  }
  const confirm = vi.fn(() => true)
  vi.stubGlobal('window', { addEventListener: vi.fn(), confirm })
  vi.stubGlobal('localStorage', storage)
  try {
    let state = { bank: 'one', query: 'two' }
    projectFiles(
      root,
      'pose',
      () => state,
      sensorSetup,
      (next) => {
        state = next
      },
    )
    expect(stored).toBeNull()
    click('save')
    expect(stored).toEqual(encode('pose', state))
    state.bank = 'unsaved'
    confirm.mockReturnValueOnce(false)
    await click('open')
    expect(state.bank).toEqual('unsaved')
    await click('open')
    expect(state.bank).toEqual('one')
    stored = encode('pose', { bank: 1 })
    await click('open')
    expect(state.bank).toEqual('one')
    expect(elements.get('output')?.textContent).toMatch(/does not fit/)
    click('remove')
    expect(stored).toBeNull()
    expect(state.bank).toEqual('one')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('restores the fitted history without importing test labels or undersized curves', () => {
  const history = { week: 9, weeks: 3, past: Array(21).fill(418) }
  expect(
    forecastSetup(decode('forecast', encode('forecast', history))),
  ).toEqual(history)
  expect(() =>
    forecastSetup({ ...history, past: Array(22).fill(100) }),
  ).toThrow()
  const curve = {
    speed: 25,
    index: 2,
    curve: true,
    measurements: [5, 15, 19],
    included: [true, true, true],
  }
  expect(
    glideSetup(decode('regression', encode('regression', curve)), 3),
  ).toEqual(curve)
  expect(() =>
    glideSetup({ ...curve, included: [false, true, true] }, 3),
  ).toThrow()
})
