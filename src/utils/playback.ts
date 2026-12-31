// The guitar and its sequencer can play together. The audio session belongs
// to the page, so only the last instrument to stop restores the old route.
type Session = { type: string }
let active = 0
let previous: string | undefined

function route(type?: string) {
  try {
    const session = (navigator as Navigator & { audioSession?: Session })
      .audioSession
    if (!session) return
    if (type === 'playback') {
      previous = session.type
      session.type = type
    } else if (type && session.type === 'playback') {
      session.type = type
    }
  } catch {
    // Session selection is optional. Web Audio still works on its own.
  }
}

export async function resumeAudio(ctx: AudioContext) {
  if (ctx.state === 'running') return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    // Invoke resume in the gesture, before yielding to any other work.
    await Promise.race([
      ctx.resume(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Audio startup timed out')),
          3000,
        )
      }),
    ])
    if (String(ctx.state) !== 'running') throw new Error('Audio interrupted')
  } finally {
    clearTimeout(timer)
  }
}

export function instrument(onInterrupt?: () => void) {
  let current: AudioContext | undefined
  function stop() {
    const ctx = current
    if (!ctx) return
    current = undefined
    ctx.onstatechange = null
    if (ctx.state !== 'closed') void ctx.close().catch(() => {})
    if (--active === 0) {
      route(previous)
      previous = undefined
    }
  }
  async function start() {
    if (!current) {
      if (active === 0) route('playback')
      try {
        current = new AudioContext()
        active++
      } catch (error) {
        if (active === 0) route(previous)
        throw error
      }
    }
    const ctx = current
    try {
      await resumeAudio(ctx)
    } catch (error) {
      if (current !== ctx) return
      stop()
      throw error
    }
    if (current !== ctx) return
    ctx.onstatechange = () => {
      if (current !== ctx || ctx.state === 'running') return
      stop()
      onInterrupt?.()
    }
    return ctx
  }
  return {
    start,
    stop,
    get active() {
      return !!current
    },
  }
}
