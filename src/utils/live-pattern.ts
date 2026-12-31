export const tracks = ['lead', 'bass', 'kick', 'hat']
const pitches = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]
export const noteName = (key: number) =>
  pitches[key % 12] + (Math.floor(key / 12) - 1)
export const emptyPattern = () =>
  tracks.map(() => Array<number | null>(16).fill(null))
export const stepSeconds = (bpm: number, swing: number, index: number) =>
  (15 / bpm) * (1 + (index % 2 ? -swing : swing))
export function formatPattern(grid: ReturnType<typeof emptyPattern>) {
  return grid
    .map(
      (row, t) =>
        `${tracks[t]}: ${row.map((v) => (v === null ? '.' : t > 1 ? 'x' : noteName(v))).join(' ')}`,
    )
    .join('\n')
}
export function parsePattern(text: string) {
  if (text.length > 600) throw Error('Keep the pattern under 600 characters.')
  const grid = emptyPattern()
  const seen = new Set<number>()
  for (const line of text.trim().split('\n')) {
    if (!line.trim()) continue
    const parts = line.trim().split(':')
    const t = tracks.indexOf(parts[0].trim().toLowerCase())
    if (t < 0 || parts.length !== 2 || seen.has(t))
      throw Error('Use one line per track with its name followed by a colon.')
    seen.add(t)
    const tokens = parts[1]
      .trim()
      .split(/\s+/)
      .flatMap((token) => {
        const repeat = token.match(/^([^*]+)\*([1-9]|1[0-6])$/)
        return repeat
          ? Array<string>(Number(repeat[2])).fill(repeat[1])
          : [token]
      })
    if (tokens.length > 16) throw Error(`${tracks[t]} has more than 16 steps.`)
    tokens.forEach((token, i) => {
      if (token === '.') return
      if (t > 1 && token.toLowerCase() === 'x') {
        grid[t][i] = 1
        return
      }
      if (t < 2 && /^[A-G]#?[1-6]$/i.test(token)) {
        const key = pitches.indexOf(token.slice(0, -1).toUpperCase())
        if (key >= 0) {
          grid[t][i] = key + 12 * (1 + Number(token.at(-1)))
          return
        }
      }
      throw Error(
        `Check ${tracks[t]} step ${i + 1}. ${t < 2 ? 'Use a note like C#4 or a dot.' : 'Use x or a dot.'}`,
      )
    })
  }
  return grid
}

export function voice(
  ctx: AudioContext,
  bus: GainNode,
  t: number,
  key: number,
  at: number,
) {
  const env = ctx.createGain()
  const duration = [0.36, 0.26, 0.25, 0.075][t]
  env.connect(bus)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime([0.105, 0.14, 0.24, 0.07][t], at + 0.004)
  env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  if (t === 3) {
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    )
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 6500
    noise.connect(filter).connect(env)
    noise.onended = () => {
      filter.disconnect()
      env.disconnect()
    }
    noise.start(at)
    return
  }
  const osc = ctx.createOscillator()
  osc.type = t === 0 ? 'triangle' : 'sine'
  osc.frequency.setValueAtTime(t === 2 ? 152 : 440 * 2 ** ((key - 69) / 12), at)
  if (t === 2) osc.frequency.exponentialRampToValueAtTime(43, at + 0.085)
  osc.connect(env)
  osc.onended = () => {
    osc.disconnect()
    env.disconnect()
  }
  osc.start(at)
  osc.stop(at + duration)
}
