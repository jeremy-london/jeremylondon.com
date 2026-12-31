import { afterEach, expect, it, vi } from 'vitest'
import { instrument, resumeAudio } from '../src/utils/playback'

const session = { type: 'auto' }
class Context {
  state = 'suspended'
  routingAtCreation = session.type
  onstatechange: (() => void) | null = null
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  close = vi.fn(async () => {
    this.state = 'closed'
  })
}
function setup() {
  vi.stubGlobal('navigator', { audioSession: session })
  vi.stubGlobal('AudioContext', Context)
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  session.type = 'auto'
})
it('selects media playback before the first render and releases it after both instruments stop', async () => {
  setup()
  const guitar = instrument(),
    loop = instrument()
  const pending = guitar.start()
  expect(session.type).toBe('playback')
  const ctx = (await pending) as unknown as Context
  expect(ctx.routingAtCreation).toBe('playback')
  expect(ctx.resume).toHaveBeenCalledOnce()
  await loop.start()
  guitar.stop()
  expect(session.type).toBe('playback')
  loop.stop()
  expect(session.type).toBe('auto')
})
it('recovers on the next gesture after an interruption, without restarting by itself', async () => {
  setup()
  const interrupted = vi.fn()
  const band = instrument(interrupted)
  const ctx = (await band.start()) as unknown as Context
  ctx.state = 'interrupted'
  ctx.onstatechange?.()
  expect(interrupted).toHaveBeenCalledOnce()
  expect(ctx.close).toHaveBeenCalledOnce()
  expect(session.type).toBe('auto')
  expect(await band.start()).not.toBe(ctx)
  band.stop()
})
it('works without the optional audio session API', async () => {
  setup()
  vi.stubGlobal('navigator', {})
  const guitar = instrument()
  expect((await guitar.start())?.state).toBe('running')
  guitar.stop()
})
it('bounds a stalled resume and does not claim a suspended context is playing', async () => {
  vi.useFakeTimers()
  const ctx = new Context()
  ctx.resume.mockImplementation(() => new Promise(() => {}))
  const pending = expect(
    resumeAudio(ctx as unknown as AudioContext),
  ).rejects.toThrow()
  await vi.advanceTimersByTimeAsync(4000)
  await pending
  ctx.resume.mockResolvedValue(undefined)
  await expect(resumeAudio(ctx as unknown as AudioContext)).rejects.toThrow()
})
it('does not start late after a stop', async () => {
  setup()
  const guitar = instrument()
  const opening = guitar.start()
  guitar.stop()
  expect(await opening).toBeUndefined()
  expect(session.type).toBe('auto')
})
