import { expect, it } from 'vitest'
import {
  finderSetup,
  guitarSetup,
  photoSetup,
  pitchSetup,
  tabsSetup,
  wineSetup,
} from '../src/utils/creative-project'
import { decode, encode } from '../src/utils/lab-project'
import { emptyPattern, formatPattern } from '../src/utils/live-pattern'

const loop = {
  bpm: 104,
  swing: 40,
  volume: 100,
  bank: 8,
  muted: [true, false, true, false],
  pattern: formatPattern(emptyPattern()),
  draft: 'work in progress',
}
const guitar = { string: 3, fret: 10, loop }
const pitch = { frequency: 5, notes: [{ key: 64, start: 0, end: 321 }] }
const tabs = {
  tab: 'draft',
  bpm: 96,
  division: 2,
  drill: 20,
  ratings: [[4, 3, 1, 3.2, 0, 0, 1]],
  challenge: true,
  prior: { text: 'earlier draft', tempo: '87', division: '3', index: 4 },
}
const finder = {
  sky: 3,
  season: 'winter',
  zoom: 110,
  pan: -25,
  light: 5,
  grid: true,
}
const wine = {
  note: 'plum',
  label: 'Cabernet',
  budget: 24,
  turn: -34,
  tilt: 45,
}
const photos = {
  mode: 0,
  active: 23,
  marks: [Array(48).fill(0), Array(48).fill(-1)],
  ids: [],
  map: false,
}
for (const [id, check, state, invalid] of [
  ['pitch', pitchSetup, pitch, { notes: [{ key: 256, start: 0, end: 5 }] }],
  ['tabs', tabsSetup, tabs, { ratings: [[4, 3, 1, 3.2, 0, 0, 7]] }],
  ['viewfinder', finderSetup, finder, { season: '../../' }],
  ['wine', wineSetup, wine, { note: 'x'.repeat(241) }],
  ['guitar', guitarSetup, guitar, { loop: { ...loop, pattern: 'malformed' } }],
  ['photos', photoSetup, photos, { active: 48 }],
] as const) {
  it(`${id} round trips and rejects malformed fields`, () => {
    expect(check(decode(id, encode(id, state)))).toEqual(state)
    expect(() => check({ ...state, ...invalid })).toThrow()
    expect(() => check({ ...state, media: 'not allowed' })).toThrow()
  })
}
it('rejects impossible MIDI timing and out-of-bounds loops', () => {
  expect(() =>
    pitchSetup({ ...pitch, notes: [...pitch.notes, ...pitch.notes] }),
  ).toThrow()
  expect(() =>
    guitarSetup({ ...guitar, loop: { ...loop, volume: 200 } }),
  ).toThrow()
})

it('keeps the exercise behind a practice drill without accepting arbitrary extra fields', () => {
  expect(tabsSetup({ ...tabs, prior: null }).prior).toBeNull()
  expect(() =>
    tabsSetup({ ...tabs, prior: { ...tabs.prior, path: 'unexpected' } }),
  ).toThrow()
})
it('validates the number and identity format of personal photos', () => {
  const group = Array(8).fill(-1)
  const roll = {
    ...photos,
    active: 7,
    marks: [group, group],
    ids: Array(8).fill('a'.repeat(64)),
  }
  expect(photoSetup(roll)).toEqual(roll)
  expect(() =>
    photoSetup({ ...roll, ids: Array(8).fill('name.jpg') }),
  ).toThrow()
  expect(() =>
    photoSetup({ ...roll, ids: Array(9).fill('a'.repeat(64)) }),
  ).toThrow()
})
