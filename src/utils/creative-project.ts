import { parsePattern } from './live-pattern'

function valid(ok: unknown): asserts ok {
  if (!ok)
    throw Error(
      'This project has invalid settings. Choose a file saved by this lesson.',
    )
}
function fields(
  value: unknown,
  keys: string[],
): asserts value is Record<string, unknown> {
  valid(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((k) => Object.hasOwn(value, k)),
  )
}
function text(value: unknown, limit: number) {
  valid(
    typeof value === 'string' && value.length <= limit && !value.includes('\r'),
  )
  return value
}
function number(value: unknown, min: number, max: number, integer = true) {
  valid(
    typeof value === 'number' &&
      value >= min &&
      value <= max &&
      (!integer || Number.isInteger(value)),
  )
  return value
}
function bool(value: unknown) {
  valid(typeof value === 'boolean')
  return value
}
function list(value: unknown, min: number, max = min): unknown[] {
  valid(Array.isArray(value) && value.length >= min && value.length <= max)
  return value
}
export function pitchSetup(value: unknown) {
  fields(value, ['frequency', 'notes'])
  let previous = 0
  const notes = list(value.notes, 0, 3000).map((n) => {
    fields(n, ['start', 'end', 'key'])
    const start = number(n.start, previous, 120000, false)
    const end = number(n.end, start, 120035, false)
    valid(end > start)
    previous = end
    return { start, end, key: number(n.key, 0, 127) }
  })
  return { frequency: number(value.frequency, 0, 24), notes }
}
export function tabsSetup(value: unknown) {
  fields(value, [
    'tab',
    'bpm',
    'division',
    'drill',
    'ratings',
    'challenge',
    'prior',
  ])
  let prior: {
    text: string
    tempo: string
    division: string
    index: number
  } | null = null
  if (value.prior !== null) {
    const original = value.prior
    fields(original, ['text', 'tempo', 'division', 'index'])
    const tempo = text(original.tempo, 24)
    valid(!tempo || Number.isFinite(Number(tempo)))
    const division = text(original.division, 1)
    valid(/^[1-4]$/.test(division))
    prior = {
      text: text(original.text, 8000),
      tempo,
      division,
      index: number(original.index, 0, 20),
    }
  }
  const ratings = list(value.ratings, 0, 100).map((row) => {
    const [span, shift, frets, rate, crossings, skipped, rating] = list(row, 7)
    return [
      number(span, 0, 23),
      number(shift, 0, 23),
      number(frets, 0, 6),
      number(rate, 0.5, 16, false),
      number(crossings, 0, 5),
      number(skipped, 0, 4),
      number(rating, 0, 2),
    ]
  })
  return {
    tab: text(value.tab, 8000),
    bpm: number(value.bpm, 30, 240),
    division: number(value.division, 1, 4),
    drill: number(value.drill, 0, 20),
    ratings,
    challenge: bool(value.challenge),
    prior,
  }
}
export function finderSetup(value: unknown) {
  fields(value, ['sky', 'season', 'zoom', 'pan', 'light', 'grid'])
  const season = text(value.season, 6)
  valid(['summer', 'winter', 'fall', 'spring'].includes(season))
  return {
    sky: number(value.sky, 0, 3),
    season,
    zoom: number(value.zoom, 100, 220),
    pan: number(value.pan, -100, 100),
    light: number(value.light, -100, 100),
    grid: bool(value.grid),
  }
}
export function wineSetup(value: unknown) {
  fields(value, ['note', 'label', 'budget', 'turn', 'tilt'])
  return {
    note: text(value.note, 240),
    label: text(value.label, 1600),
    budget: number(value.budget, 18, 46),
    turn: number(value.turn, -180, 180),
    tilt: number(value.tilt, -85, 85),
  }
}
export function photoSetup(value: unknown) {
  fields(value, ['mode', 'active', 'marks', 'ids', 'map'])
  const ids = list(value.ids, 0, 50).map((id) => {
    const digest = text(id, 64)
    valid(/^[a-f0-9]{64}$/.test(digest))
    return digest
  })
  valid(!ids.length || ids.length >= 8)
  const count = ids.length || 48
  const marks = list(value.marks, 2).map((group) =>
    list(group, count).map((label) => number(label, -1, 1)),
  )
  return {
    mode: number(value.mode, 0, 1),
    active: number(value.active, 0, count - 1),
    marks,
    ids,
    map: bool(value.map),
  }
}
export function guitarSetup(value: unknown) {
  fields(value, ['string', 'fret', 'loop'])
  const { loop } = value
  fields(loop, ['bpm', 'swing', 'volume', 'bank', 'muted', 'pattern', 'draft'])
  const pattern = text(loop.pattern, 600)
  parsePattern(pattern)
  const bank = number(loop.bank, 0, 8)
  valid(bank === 0 || bank === 8)
  return {
    string: number(value.string, 0, 5),
    fret: number(value.fret, 0, 12),
    loop: {
      bpm: number(loop.bpm, 50, 190),
      swing: number(loop.swing, 0, 40),
      volume: number(loop.volume, 0, 100),
      bank,
      muted: list(loop.muted, 4).map(bool),
      pattern,
      draft: text(loop.draft, 600),
    },
  }
}
export type LoopState = ReturnType<typeof guitarSetup>['loop']
