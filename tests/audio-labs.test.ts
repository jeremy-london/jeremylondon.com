import { expect, it, vi } from 'vitest'
import {
  detectPitch,
  mel,
  microphone,
  observe,
  sequence,
  track,
} from '../src/utils/audio-labs'
import { fitClusters, rankClusters } from '../src/utils/sample-clusters'

it('finds individual guitar tones and rejects silence', () => {
  for (const rate of [44100, 48000, 96000]) {
    for (const hz of [82.41, 110, 329.63, 440, 987.77]) {
      const wave = Float32Array.from(
        { length: 8192 },
        (_, i) => 0.2 * Math.sin((2 * Math.PI * hz * i) / rate),
      )
      expect(
        Math.abs((detectPitch(wave, rate)?.hz ?? 0) - hz) / hz,
      ).toBeLessThan(0.005)
    }
    expect(detectPitch(new Float32Array(8192), rate)).toBeNull()
  }
})
it('ignores spikes, closes rests and separates attacks at the same pitch', () => {
  const state = track()
  observe(state, 60, 0.05, 0)
  observe(state, null, 0, 40)
  expect(state.notes).toHaveLength(0)
  for (const t of [100, 140, 180, 220, 260, 300, 340, 380, 420])
    observe(state, 60, t === 340 ? 0.2 : 0.04, t)
  observe(state, null, 0, 460)
  observe(state, null, 0, 600)
  expect(state.notes).toHaveLength(2)
  expect(state.notes.map((n) => n.start)).toEqual([100, 340])
  const data = sequence(state.notes)
  expect(String.fromCharCode(...data.slice(0, 4))).toEqual('MThd')
  expect(new DataView(data.buffer).getUint32(18)).toBe(data.length - 22)
  // Initial 100 ms rest, 235 ms first duration (variable-length), 5 ms gap.
  expect([...data.slice(22, 32)]).toEqual([
    100, 144, 60, 90, 129, 107, 128, 60, 0, 5,
  ])
  expect([...data.slice(-3)]).toEqual([255, 47, 0])
})
it('distinguishes harmonic content despite a change in volume', () => {
  const example = (db: number, extra: boolean) => {
    const bins = new Float32Array(2048).fill(-Infinity)
    bins[20] = db
    if (extra) bins[160] = db - 5
    return mel(bins, 48000) ?? []
  }
  const model = fitClusters([[example(-20, false)], [example(-20, true)]])
  expect(rankClusters(model, example(-46, true))[0].index).toBe(1)
  expect(mel(new Float32Array(2048).fill(-Infinity), 48000)).toBeNull()
})

it('releases a microphone granted after cancelling a pending request', async () => {
  const stop = vi.fn(),
    close = vi.fn()
  const grant = Promise.withResolvers<{
    getTracks: () => { stop: typeof stop }[]
  }>()
  const request = vi.fn(() => grant.promise)
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'running'
      resume = async () => {}
      close = close
    },
  )
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: request } })
  try {
    const mic = microphone()
    const opening = mic.open(8192, vi.fn())
    await Promise.resolve()
    expect(request).toHaveBeenCalledOnce()
    mic.stop()
    grant.resolve({ getTracks: () => [{ stop }] })
    expect(await opening).toBeUndefined()
    expect(close).toHaveBeenCalledOnce()
    expect(stop).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})
