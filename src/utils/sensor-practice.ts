import { mel, windowFeatures } from './audio-labs'
import { classifyPose } from './pose-learning'
import { fitClusters, rankClusters } from './sample-clusters'
import { extract, pulse } from './sound-learning'

const series = (fn: (i: number) => string) =>
  Array.from({ length: 24 }, (_, i) => fn(i))
export const practiceSets = {
  pose: {
    name: 'Hands up',
    lesson:
      'Measure each wrist above your shoulders in centimeters. Negative values are below shoulder height. Compare your pair with the average for each pose. The live camera lesson uses your entire skeleton.',
    units: 'Left and right wrist height (-100 to 100 cm)',
    labels: ['Raised', 'Lowered'],
    rows: series(
      (i) =>
        `${i % 2 ? 'Raised' : 'Lowered'} ${(i % 2 ? 1 : -1) * (15 + 2 * i)} ${(i % 2 ? 1 : -1) * (15 + ((i * 17) % 47))}`,
    ),
    queries: series((i) => `${(i - 12) * 5} ${(i - 8) * 4}`),
  },
  tone: {
    name: 'Clean or driven',
    lesson:
      'A pedal can add higher frequencies called harmonics. Try the same pitch with different amounts of the third and fifth harmonics. The model clusters the energy in 40 frequency bands.',
    units: 'Pitch (100 to 500 Hz) and harmonic strength (0 to 100%)',
    labels: ['Clean', 'Driven'],
    rows: series(
      (i) =>
        `${i % 2 ? 'Driven' : 'Clean'} ${112 + 30 * Math.floor(i / 2)} ${i % 2 ? 50 + i : 0}`,
    ),
    queries: series((i) => `${110 + 30 * Math.floor(i / 2)} ${i % 2 ? 65 : 1}`),
  },
  sound: {
    name: 'Bursts and whistles',
    lesson:
      'A whistle has a narrow peak that lasts. A clap spreads energy over a wider range. Group simulated spectra by bandwidth and duration, then try an unusually long clap.',
    units: 'Frequency spread (20 to 5000 Hz) and duration (20 to 600 ms)',
    labels: ['Whistle', 'Clap', 'Snap'],
    rows: series(
      (i) =>
        [
          `Whistle ${21 + i * 2} ${360 + i * 7}`,
          `Clap ${2800 + i * 69} ${110 + i * 4}`,
          `Snap ${700 + i * 39} ${25 + i * 2}`,
        ][i % 3],
    ),
    queries: series(
      (i) =>
        [
          `${22 + i} ${340 + i * 6}`,
          `${3200 + i * 47} ${100 + i * 5}`,
          `${780 + i * 35} ${28 + i * 2}`,
        ][i % 3],
    ),
  },
}

function features(id: string, pair: string[]) {
  const [x, y] = pair.map(Number)
  if (pair.length !== 2 || !Number.isFinite(x) || !Number.isFinite(y))
    throw Error('Use two numbers per reading.')
  if (id === 'pose') {
    if (Math.abs(x) > 100 || Math.abs(y) > 100)
      throw Error('Use heights from -100 to 100 cm.')
    return [x, y]
  }
  const bins = new Float32Array(2048).fill(-Infinity)
  const hz = 48000 / (2 * bins.length)
  if (id === 'tone') {
    if (x < 100 || x > 500 || y < 0 || y > 100)
      throw Error('Use 100 to 500 Hz and 0 to 100% harmonics.')
    bins[Math.round(x / hz)] = -18
    bins[Math.round((3 * x) / hz)] = -18 + 20 * Math.log10(y / 100)
    bins[Math.round((5 * x) / hz)] = -24 + 20 * Math.log10(y / 100)
    const row = mel(bins, 48000)
    if (!row) throw Error('Choose a stronger signal.')
    return windowFeatures(Array(10).fill(row))
  }
  if (x < 20 || x > 5000 || y < 20 || y > 600)
    throw Error('Use 20 to 5000 Hz and 20 to 600 ms.')
  const start = Math.round(1000 / hz)
  bins.fill(-42, start, start + Math.round(x / hz))
  const active = pulse(bins, 48000)
  const rest = pulse(bins.fill(-Infinity), 48000)
  const result = extract(
    Array.from({ length: 30 }, (_, i) => (i * 20 < y ? active : rest)),
    -85,
  )
  if (!result) throw Error('Use a longer sound.')
  return result
}

export function practice(id: string, text: string, query: string) {
  const { labels } = practiceSets[id as keyof typeof practiceSets]
  const groups = labels.map(() => [] as number[][])
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((s) => s.trim())
  if (lines.length > 100) throw Error('Keep up to 100 examples.')
  for (const line of lines) {
    const [name, ...pair] = line.trim().split(/\s+/)
    const index = labels.findIndex(
      (label) => label.toLowerCase() === name.toLowerCase(),
    )
    if (index < 0)
      throw Error(
        `Start each row with one of these labels. ${labels.join(', ')}`,
      )
    groups[index].push(features(id, pair))
  }
  if (groups.some((g) => !g.length))
    throw Error('Add at least one row for each label.')
  const probe = features(id, query.trim().split(/\s+/))
  if (id === 'pose') {
    return labels[
      classifyPose(probe, { A: groups[0], B: groups[1] }) === 'A' ? 0 : 1
    ]
  }
  const [a, b] = rankClusters(fitClusters(groups), probe)
  return a.distance < b.distance * 0.85 ? labels[a.index] : 'Too close to call'
}
