import { resumeAudio } from './playback'

// Interpolate FFT power between neighboring triangles spaced on the Mel scale.
export function mel(bins: Float32Array, rate: number) {
  const bands = Array<number>(40).fill(0)
  const scale = 41 / Math.log1p(10000 / 700)
  for (let i = 1; i < bins.length; i++) {
    const hz = (i * rate) / (bins.length * 2)
    if (hz < 55) continue
    if (hz >= 10000) break
    const position = Math.log1p(hz / 700) * scale
    const j = Math.floor(position)
    const power = 10 ** (bins[i] / 10)
    if (j > 0) bands[j - 1] += power * (1 + j - position)
    if (j < 40) bands[j] += power * (position - j)
  }
  const energy = bands.reduce((a, b) => a + b, 0)
  return energy > 1e-6
    ? bands.map((v) => Math.log1p((1000 * v) / energy) / Math.log(1001))
    : null
}

export function windowFeatures(rows: number[][]) {
  const mean = rows[0].map(
    (_, i) => rows.reduce((sum, row) => sum + row[i], 0) / rows.length,
  )
  return [
    ...mean,
    ...mean.map((m, i) =>
      Math.sqrt(
        rows.reduce((sum, row) => sum + (row[i] - m) ** 2, 0) / rows.length,
      ),
    ),
  ]
}

// First strong peak of normalized autocorrelation with parabolic refinement.
export function detectPitch(data: Float32Array, rate: number) {
  const stride = Math.max(1, Math.floor(rate / 12000))
  const sr = rate / stride
  const n = Math.floor(data.length / stride)
  const signal = new Float32Array(n)
  let energy = 0
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < stride; j++) signal[i] += data[i * stride + j] / stride
    energy += signal[i] ** 2
  }
  const level = Math.sqrt(energy / n)
  if (level < 0.006) return null
  const limit = Math.min(Math.ceil(sr / 70), Math.floor(n / 3))
  const corr = new Float32Array(limit + 1)
  for (let lag = Math.floor(sr / 1400) - 1; lag <= limit; lag++) {
    let product = 0,
      norm = 0
    for (let i = 0; i < n - limit; i++) {
      const a = signal[i],
        b = signal[i + lag]
      product += a * b
      norm += a * a + b * b
    }
    corr[lag] = (2 * product) / (norm || 1)
  }
  const threshold = Math.max(0.8, Math.max(...corr) * 0.92)
  for (let lag = Math.floor(sr / 1400); lag < limit; lag++) {
    const a = corr[lag - 1],
      b = corr[lag],
      c = corr[lag + 1]
    if (b < threshold || a > b || c >= b) continue
    const hz = sr / (lag + (0.5 * (a - c)) / (a - 2 * b + c))
    return { hz, level, midi: 69 + 12 * Math.log2(hz / 440) }
  }
  return null
}

type Note = { key: number; start: number; end: number }
export function track() {
  return {
    notes: [] as Note[],
    active: false,
    key: null as number | null,
    since: 0,
    level: 0,
  }
}
export function observe(
  state: ReturnType<typeof track>,
  key: number | null,
  level: number,
  time: number,
) {
  const last = state.notes.at(-1)
  if (state.key !== key) {
    state.key = key
    state.since = time
  }
  const attack =
    state.active &&
    key === last?.key &&
    state.level > 0 &&
    level > 2.2 * state.level &&
    time - last.start > 120
  state.level = level
  if (key === null) {
    if (time - state.since > 80) state.active = false
    return
  }
  if (
    !attack &&
    (!state.active || last?.key !== key) &&
    time - state.since < 30
  )
    return
  if (!state.active || last?.key !== key || attack) {
    const start = attack ? time : state.since
    if (last) last.end = Math.min(last.end, start)
    state.notes.push({ key, start, end: time + 35 })
    state.active = true
  } else last.end = time + 35
}

// Type 0, default 120 BPM and 500 ticks/beat give one tick per millisecond.
export function sequence(notes: Note[]) {
  const body: number[] = []
  function delta(ticks: number) {
    const bytes = [ticks & 127]
    while ((ticks >>>= 7) > 0) bytes.unshift((ticks & 127) | 128)
    body.push(...bytes)
  }
  let cursor = 0
  for (const note of notes) {
    const start = Math.max(cursor, Math.round(note.start))
    const end = Math.max(start + 1, Math.round(note.end))
    delta(start - cursor)
    body.push(144, note.key, 90)
    delta(end - start)
    body.push(128, note.key, 0)
    cursor = end
  }
  body.push(0, 255, 47, 0)
  const n = body.length
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    244,
    77,
    84,
    114,
    107,
    n >>> 24,
    n >>> 16,
    n >>> 8,
    n,
    ...body,
  ])
}

export function microphone() {
  let context: AudioContext | undefined,
    stream: MediaStream | undefined,
    generation = 0
  function stop() {
    generation++
    stream?.getTracks().forEach((t) => {
      t.stop()
    })
    stream = undefined
    void context?.close()
    context = undefined
  }
  async function open(size: number, onEnd: () => void) {
    stop()
    const id = generation
    const audio = new AudioContext()
    context = audio
    await resumeAudio(audio)
    if (id !== generation) return
    const input = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        autoGainControl: false,
        noiseSuppression: false,
      },
    })
    if (id !== generation) {
      input.getTracks().forEach((t) => {
        t.stop()
      })
      return
    }
    stream = input
    input.getAudioTracks()[0].addEventListener('ended', () => {
      if (id === generation) onEnd()
    })
    // The OS may change audio routes while permission is pending.
    await resumeAudio(audio)
    if (id !== generation) return
    audio.onstatechange = () => {
      if (id === generation && audio.state !== 'running') onEnd()
    }
    const analyser = audio.createAnalyser()
    analyser.fftSize = size
    analyser.smoothingTimeConstant = 0
    audio.createMediaStreamSource(input).connect(analyser)
    return analyser
  }
  return { open, stop }
}
