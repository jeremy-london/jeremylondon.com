type Fret = { string: number; fret: number }
type Attack = { block: number; column: number; notes: Fret[] }
export function parseTab(text: string) {
  if (text.length > 8000)
    throw Error('Use a shorter passage, up to 8,000 characters.')
  const lines = text
    .replaceAll('\r', '')
    .split('\n')
    .filter((line) => line.trim())
  if (!lines.length || lines.length % 6)
    throw Error('Enter six lines per block, high e down to low E.')
  const attacks: Attack[] = []
  for (let i = 0; i < lines.length; i += 6) {
    const rows = lines.slice(i, i + 6).map((line, j) => {
      const match = line.trim().match(/^([a-zA-Z]?)\s*\|([\d |-]+?)\|?$/)
      if (!match || (match[1] && match[1].toUpperCase() !== 'EBGDAE'[j]))
        throw Error(
          `Check line ${i + j + 1}. Use e B G D A E and only digits, spaces, dashes and bar lines.`,
        )
      return match[2]
    })
    const bars = rows[0].replace(/[^|]/g, '-')
    if (rows.some((row) => row.replace(/[^|]/g, '-') !== bars))
      throw Error(
        `Align the bars and use equal-width lines in block ${i / 6 + 1}.`,
      )
    const events = new Map<number, Fret[]>()
    rows.forEach((row, j) => {
      for (const m of row.matchAll(/\d+/g)) {
        if (m[0].length > 2 || Number(m[0]) > 24)
          throw Error('Use frets 0-24. Separate consecutive notes with a dash.')
        const col = m.index ?? 0
        const notes = events.get(col) ?? []
        notes.push({ string: j + 1, fret: Number(m[0]) })
        events.set(col, notes)
      }
    })
    for (const [column, notes] of [...events].sort(([a], [b]) => a - b))
      attacks.push({ block: i / 6 + 1, column: column + 1, notes })
  }
  if (!attacks.length) throw Error('Add at least one fret number.')
  return attacks
}

// Hand-rated movement profiles: fret span, position shift, fretted notes,
// attack rate (Hz), consecutive string crossings, and ordinal effort label.
const basicMoves = [
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 4, 0, 0],
  [1, 1, 2, 2, 0, 0],
  [0, 2, 1, 3, 0, 0],
  [2, 0, 3, 1, 0, 0],
  [0, 0, 1, 2, 2, 0],
  [0, 0, 0, 5, 0, 0],
  [3, 2, 3, 3, 0, 1],
  [0, 5, 1, 3, 0, 1],
  [0, 1, 1, 7, 0, 1],
  [1, 1, 2, 5, 0, 1],
  [0, 1, 1, 5, 3, 1],
  [4, 0, 2, 1, 0, 1],
  [1, 0, 5, 2, 0, 1],
  [5, 2, 3, 4, 0, 2],
  [0, 7, 1, 7, 0, 2],
  [0, 2, 1, 10, 3, 2],
  [0, 0, 1, 13, 0, 2],
  [3, 4, 5, 6, 0, 2],
  [6, 0, 2, 1, 0, 2],
  [0, 12, 1, 4, 0, 2],
]
// An adjacent crossing can be part of a sweep. Skipping over a string
// is a separate picking motion, even if the fret stays the same.
const profiles = [
  ...basicMoves.map((row) => [...row.slice(0, 5), 0, row[5]]),
  ...[2, 4, 6].flatMap((rate) =>
    [1, 2, 3, 4].map((skip) => [
      0,
      0,
      1,
      rate,
      0,
      skip,
      skip + rate / 2 >= 5 ? 2 : skip + rate / 2 >= 3 ? 1 : 0,
    ]),
  ),
]
export const movementCount = profiles.length
function inputs([span, shift, fingers, rate, crossings, skipped]: number[]) {
  return [
    1,
    Math.min(span / 4, 2),
    Math.min(shift / 6, 2),
    fingers / 5,
    rate / 8,
    Math.min(crossings / 3, 1),
    skipped / 4,
  ]
}
function probabilities(weights: number[][], x: number[]) {
  const z = weights.map((row) => row.reduce((s, w, i) => s + w * x[i], 0))
  const peak = Math.max(...z)
  const p = z.map((v) => Math.exp(v - peak))
  const total = p.reduce((a, b) => a + b)
  return p.map((v) => v / total)
}
export function fitEffort(extra: number[][] = []) {
  const data = [...profiles, ...extra].map((row) => ({
    x: inputs(row),
    label: row[6],
  }))
  const weights = Array.from({ length: 3 }, () => Array<number>(7).fill(0))
  for (let epoch = 0; epoch < 450; epoch++) {
    const grad = weights.map((row) => row.map(() => 0))
    for (const { x, label } of data) {
      const p = probabilities(weights, x)
      grad.forEach((row, k) => {
        x.forEach((v, j) => {
          row[j] += (p[k] - Number(k === label)) * v
        })
      })
    }
    weights.forEach((row, k) => {
      row.forEach((w, j) => {
        row[j] = w - (0.65 * grad[k][j]) / data.length
      })
    })
  }
  return weights
}

export function estimate(
  tab: Attack[],
  bpm: number,
  subdivision: number,
  weights = fitEffort(),
) {
  const rate = (bpm * subdivision) / 60
  let anchor = 0,
    previous = 0,
    direction = 0,
    crossings = 0
  const steps = tab.map((attack) => {
    const frets = attack.notes.map((n) => n.fret).filter(Boolean)
    const low = frets.length ? Math.min(...frets) : anchor
    const span = frets.length ? Math.max(...frets) - low : 0
    const shift = anchor ? Math.abs(low - anchor) : 0
    anchor = low
    const current = attack.notes.length === 1 ? attack.notes[0].string : 0
    const delta = previous && current ? current - previous : 0
    crossings =
      Math.abs(delta) === 1 ? (direction === delta ? crossings + 1 : 1) : 0
    direction = delta
    previous = current
    const flags: string[] = []
    if (span >= 4) flags.push('Wide reach')
    if (shift >= 5) flags.push('Position jump')
    if (crossings >= 2) flags.push('Possible sweep')
    if (rate >= 7) flags.push('Fast tempo')
    const skipped = Math.max(0, Math.abs(delta) - 1)
    if (skipped >= 2) flags.push('Wide string skip')
    const features = [span, shift, frets.length, rate, crossings, skipped]
    const p = probabilities(weights, inputs(features))
    const score = Math.round(50 * p[1] + 100 * p[2])
    return { ...attack, span, shift, skipped, flags, features, score }
  })
  const peak = steps.reduce(
    (best, s, i) => (s.score > steps[best].score ? i : best),
    0,
  )
  return { score: steps[peak].score, peak, steps }
}

// Simulated player feedback. Vary position changes at three picking speeds.
export const shiftRatings = [2, 3.2, 5].flatMap((rate) =>
  [0, 1, 2, 3, 4, 5, 6].map((shift, i) => {
    const crossings = (i + Math.round(rate)) % 5
    return [
      0,
      shift,
      1,
      rate,
      crossings,
      0,
      shift >= 4 ? 2 : shift >= 2 || rate > 4 ? 1 : 0,
    ]
  }),
)
