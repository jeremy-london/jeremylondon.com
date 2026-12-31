import { arrange, grooves, quantize, scale } from './jam'
import { voice } from './live-pattern'
import { instrument } from './playback'

export function setupJam(gig: HTMLDialogElement) {
  const find = <T extends HTMLElement = HTMLButtonElement>(
    selector: string,
  ) => {
    const node = gig.querySelector<T>(selector)
    if (!node) throw new Error(`Missing jam control ${selector}`)
    return node
  }
  const pads = Array.from(gig.querySelectorAll<HTMLButtonElement>('.string'))
  const lamps = gig.querySelectorAll('.spot')
  const styles = gig.querySelectorAll<HTMLButtonElement>('[data-style]')
  const steps = gig.querySelectorAll<HTMLElement>('.bar i')
  const status = find<HTMLElement>('[role=status]')
  const band = find('[data-band]'),
    record = find('[data-record]'),
    clear = find('[data-erase]')
  const desk = find<HTMLDetailsElement>('.custom')
  const volume = find<HTMLInputElement>('[data-mix]')
  const riff = Array<number | null>(16).fill(null)
  let ctx: AudioContext | undefined, bus: GainNode | undefined
  let groove = grooves[0],
    next = 0,
    origin = 0,
    position = 0,
    taps = 0,
    intensity = 0
  let bar = 0,
    recording = false,
    running = false,
    frame = 0,
    timer = 0
  let snare: AudioBuffer | undefined
  const player = instrument(() => {
    stop()
    status.textContent = 'Sound interrupted. Tap a note to restart.'
  })
  const duration = () => 15 / groove.bpm
  function flash(i: number) {
    const options = { duration: 330, easing: 'ease-out' }
    lamps[i].animate([{ opacity: 1 }, { opacity: 0.14 }], options)
    pads[i].animate(
      [
        { backgroundColor: '#fff6d9', transform: 'translateY(3px)' },
        { transform: 'none' },
      ],
      options,
    )
    find('.axe').animate(
      [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(0deg)' }],
      options,
    )
  }
  function display() {
    if (!ctx || !running) return
    const tick = Math.max(
      0,
      Math.floor((ctx.currentTime - origin) / duration()),
    )
    if (bar !== tick) {
      bar = tick
      const index = tick % 16
      steps.forEach((el, i) => void el.toggleAttribute('data-now', index === i))
      if (index % 4 === 0)
        find('.solo').animate(
          [{ transform: 'translateY(-3px)' }, { transform: 'none' }],
          { duration: 260, easing: 'steps(3)' },
        )
      const note = riff[index]
      if (note !== null) flash(note)
    }
    frame = requestAnimationFrame(display)
  }
  function lead(i: number, at: number) {
    if (!ctx || !bus) return
    const pluck = ctx.createOscillator(),
      gain = ctx.createGain()
    pluck.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(8),
        new Float32Array([0, 1, 0.55, 0.34, 0.2, 0.12, 0.08, 0.04]),
      ),
    )
    const hz = 440 * 2 ** ((scale[i] - 69) / 12)
    pluck.frequency.setValueAtTime(hz * 1.014, at)
    pluck.frequency.exponentialRampToValueAtTime(hz, at + 0.036)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(0.19, at + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.25)
    pluck.connect(gain).connect(bus)
    pluck.onended = () => gain.disconnect()
    pluck.start(at)
    pluck.stop(at + 1.26)
  }
  function schedule() {
    if (!ctx || !bus || !running) return
    if (next < ctx.currentTime) {
      position = Math.ceil((ctx.currentTime - origin) / duration())
      next = origin + position * duration()
    }
    while (next < ctx.currentTime + 0.075) {
      const i = position % 16
      if (i === 0 && position > 0) {
        intensity = taps
        taps = 0
        gig.toggleAttribute('data-loud', intensity >= 4)
      }
      const beat = arrange(groove, i, intensity)
      if (beat.kick) voice(ctx, bus, 2, 1, next)
      if (beat.hat) voice(ctx, bus, 3, 1, next)
      if (beat.bass !== null) voice(ctx, bus, 1, beat.bass, next)
      if (beat.snare && snare) {
        const source = ctx.createBufferSource()
        source.buffer = snare
        source.connect(bus)
        source.start(next)
      }
      const note = riff[i]
      if (note !== null) lead(note, next)
      position++
      next = origin + position * duration()
    }
  }
  function disarm() {
    recording = false
    record.setAttribute('aria-pressed', 'false')
    record.textContent = 'Loop my notes'
  }
  function stop() {
    running = false
    clearInterval(timer)
    cancelAnimationFrame(frame)
    steps.forEach((step) => void step.removeAttribute('data-now'))
    gig.removeAttribute('data-playing')
    gig.removeAttribute('data-loud')
    disarm()
    band.textContent = 'Start band'
    player.stop()
    ctx = bus = snare = undefined
    status.textContent = 'Ready when you are.'
  }
  async function begin() {
    try {
      const audio = await player.start()
      if (!audio) return false
      if (!gig.open || document.hidden) {
        stop()
        return false
      }
      if (!ctx) {
        ctx = audio
        bus = audio.createGain()
        bus.gain.value = volume.valueAsNumber / 100
        bus.connect(audio.createDynamicsCompressor()).connect(audio.destination)
        snare = audio.createBuffer(
          1,
          Math.floor(audio.sampleRate * 0.18),
          audio.sampleRate,
        )
        const data = snare.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
          const t = i / audio.sampleRate
          data[i] =
            (0.17 * (Math.random() * 2 - 1) + 0.07 * Math.sin(t * 1150)) *
            Math.exp(-t * 28)
        }
      }
      if (!running && !desk.open) {
        running = true
        gig.dataset.playing = ''
        position = taps = intensity = 0
        bar = -1
        next = origin = ctx.currentTime + 0.025
        band.textContent = 'Stop band'
        status.textContent = 'Play four notes in a bar to kick up the drums.'
        schedule()
        timer = window.setInterval(schedule, 25)
        display()
      }
      return true
    } catch {
      stop()
      status.textContent = 'Audio unavailable. Tap again to retry.'
      return false
    }
  }
  async function play(i: number) {
    if (!gig.open || document.hidden || !(await begin()) || !ctx) return
    flash(i)
    lead(i, ctx.currentTime)
    window.dispatchEvent(
      new CustomEvent('instrument-note', { detail: scale[i] }),
    )
    taps++
    if (recording) {
      const index = quantize(ctx.currentTime - origin, duration())
      riff[index] = i
      steps[index].style.setProperty(
        '--note',
        pads[i].style.getPropertyValue('--light'),
      )
      clear.disabled = false
    }
  }
  function leaveDesk() {
    if (!desk.open) return
    desk.open = false
    gig.dispatchEvent(new Event('stop-loop'))
  }
  band.onclick = () => {
    leaveDesk()
    if (running) stop()
    else void begin()
  }
  record.onclick = async () => {
    leaveDesk()
    if (recording) {
      disarm()
      status.textContent = 'Solo over your loop. Tap Loop my notes to add more.'
      return
    }
    if (!(await begin())) return
    recording = true
    record.setAttribute('aria-pressed', 'true')
    record.textContent = 'Finish loop'
    status.textContent =
      'Recording. Notes repeat every four beats. Tap Finish loop to solo.'
  }
  clear.onclick = () => {
    riff.fill(null)
    steps.forEach((el) => void el.style.removeProperty('--note'))
    clear.disabled = true
    disarm()
    status.textContent = 'Loop cleared. Start a fresh riff.'
  }
  styles.forEach((button, i) => {
    button.onclick = () => {
      leaveDesk()
      if (groove === grooves[i] && running) return
      stop()
      groove = grooves[i]
      styles.forEach(
        (el) => void el.setAttribute('aria-pressed', String(el === button)),
      )
      void begin()
    }
  })
  volume.oninput = () => {
    if (ctx && bus)
      bus.gain.setTargetAtTime(
        volume.valueAsNumber / 100,
        ctx.currentTime,
        0.015,
      )
  }
  pads.forEach((button, i) => {
    button.onclick = () => play(i)
  })
  gig.onkeydown = (e) => {
    if (
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (e.target as HTMLElement).closest('.custom,input')
    )
      return
    if (/^[1-6]$/.test(e.key) && !e.repeat) {
      e.preventDefault()
      play(Number(e.key) - 1)
      return
    }
    const i = pads.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    const choices: Record<string, number> = {
      ArrowLeft: (i + 5) % 6,
      ArrowRight: (i + 1) % 6,
      Home: 0,
      End: 5,
    }
    if (Object.hasOwn(choices, e.key)) {
      e.preventDefault()
      pads[choices[e.key]].focus()
    }
  }
  desk.ontoggle = () => {
    if (desk.open) stop()
    else gig.dispatchEvent(new Event('stop-loop'))
  }
  gig.addEventListener('live-hit', () =>
    find('.solo').animate(
      [{ transform: 'translateY(-2px)' }, { transform: 'none' }],
      { duration: 130 },
    ),
  )
  const tuner = find<HTMLDetailsElement>('.radio')
  let refreshRadio: (() => void) | undefined
  tuner.ontoggle = async () => {
    if (!tuner.open) return
    if (refreshRadio) return refreshRadio()
    try {
      const { radio } = await import('./jam-radio')
      if (!refreshRadio)
        refreshRadio = radio(
          gig,
          () => ({ band: groove.name, riff: [...riff] }),
          (song) => {
            leaveDesk()
            groove = grooves.find((g) => g.name === song.band) ?? grooves[0]
            styles.forEach(
              (el, i) =>
                void el.setAttribute(
                  'aria-pressed',
                  String(grooves[i] === groove),
                ),
            )
            riff.splice(0, riff.length, ...song.riff)
            steps.forEach((step, i) => {
              const note = riff[i]
              if (note === null) step.style.removeProperty('--note')
              else
                step.style.setProperty(
                  '--note',
                  pads[note].style.getPropertyValue('--light'),
                )
            })
            clear.disabled = riff.every((note) => note === null)
            status.textContent = 'Riff ready. Press Start band to play.'
          },
          stop,
        )
    } catch {
      find('.radio output').textContent =
        'Couldn’t load Village Radio. Reopen it to retry.'
    }
  }
  const night = () => document.documentElement.dataset.theme === 'dark'
  window.addEventListener('play-stage', () => {
    if (!night() || gig.open) return
    gig.showModal()
    refreshRadio?.()
    find('.set').scrollTop = 0
  })
  gig.onclose = () => {
    stop()
    desk.open = false
    gig.dispatchEvent(new Event('stop-loop'))
  }
  new MutationObserver(() => {
    if (!night() && gig.open) gig.close()
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  window.addEventListener('pagehide', () => gig.close())
}
