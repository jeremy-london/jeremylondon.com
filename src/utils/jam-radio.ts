import { guitarSetup, type LoopState } from './creative-project'
import { grooves, scale } from './jam'
import { parsePattern } from './live-pattern'
import { desks } from './loop-desks'

type Riff = { band: string; riff: (number | null)[] }
type Clip = Riff | { loop: LoopState }

export function readChannel(raw: string | null): Clip | null {
  if (raw === null) return null
  if (raw.length <= 10000) {
    const data = JSON.parse(raw)
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const size = Object.keys(data).length
      if (size === 1 && Object.hasOwn(data, 'loop')) {
        // The desk uses the guitar project's sequencer format, without a fret selection.
        return {
          loop: guitarSetup({ string: 0, fret: 0, loop: data.loop }).loop,
        }
      }
      if (
        size === 2 &&
        grooves.some((g) => g.name === data.band) &&
        Array.isArray(data.riff) &&
        data.riff.length === 16 &&
        data.riff.every(
          (n: unknown) =>
            n === null ||
            (typeof n === 'number' &&
              Number.isInteger(n) &&
              n >= 0 &&
              n < scale.length),
        )
      ) {
        return { band: data.band, riff: data.riff }
      }
    }
  }
  throw Error('Unreadable channel')
}
export function radio(
  gig: HTMLDialogElement,
  read: () => Riff,
  restore: (song: Riff) => void,
  stop: () => void,
) {
  function find<T extends HTMLElement>(root: HTMLElement, selector: string) {
    const match = root.querySelector<T>(selector)
    if (!match) throw Error('Missing Village Radio control')
    return match
  }
  const radio = find<HTMLElement>(gig, '.radio')
  const custom = find<HTMLDetailsElement>(gig, '.custom')
  const channel = Array.from(
    radio.querySelectorAll<HTMLButtonElement>('[data-channel]'),
  )
  const save = find<HTMLButtonElement>(radio, '[data-store]')
  const recall = find<HTMLButtonElement>(radio, '[data-recall]')
  const erase = find<HTMLButtonElement>(radio, '[data-remove]')
  const output = find<HTMLOutputElement>(radio, 'output')
  let index = 0
  const key = (i: number) => `jl:radio:v1:${i}`
  const title = () => channel[index].dataset.channel
  const unavailable =
    'Can’t use browser storage. Check site permissions and space, then try again.'
  function refresh() {
    try {
      channel.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index))
        const raw = localStorage.getItem(key(i))
        let clip: Clip | null = null
        let label = 'Empty'
        try {
          clip = readChannel(raw)
          if (clip) label = 'loop' in clip ? 'Desk' : clip.band
        } catch {
          label = 'Unreadable'
        }
        find(button, 'small').textContent = label
        if (i === index) {
          erase.disabled = raw === null
          recall.disabled = !clip
          output.textContent = clip
            ? `${'loop' in clip ? `Desk loop at ${clip.loop.bpm} BPM.` : `${clip.band} / ${clip.riff.filter((n) => n !== null).length} notes.`} Recall to load silently.`
            : raw === null
              ? 'Empty channel. Record a riff or edit the loop desk, then save.'
              : 'Unreadable channel. Erase it or save a new loop.'
        }
      })
    } catch {
      output.textContent = unavailable
      recall.disabled = erase.disabled = true
    }
  }
  channel.forEach((button, i) => {
    button.onclick = () => {
      index = i
      refresh()
    }
    button.onkeydown = (e) => {
      const delta = (
        { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<
          string,
          number
        >
      )[e.key]
      if (!delta) return
      e.preventDefault()
      const next = channel[(i + delta + channel.length) % channel.length]
      next.focus()
      next.click()
    }
  })
  function desk() {
    const controller = desks.get(find(gig, '.loops'))
    if (!controller) throw Error('No desk')
    return controller
  }
  const filled = (data: LoopState) =>
    data.draft !== data.pattern ||
    parsePattern(data.pattern).some((row) => row.some((n) => n !== null))
  save.onclick = () => {
    try {
      const clip: Clip = custom.open ? { loop: desk().read() } : read()
      if (
        'loop' in clip ? !filled(clip.loop) : clip.riff.every((n) => n === null)
      ) {
        output.textContent = custom.open
          ? 'Add a step in the desk below, then save.'
          : 'Tap Loop my notes, play a note, then tap Finish loop.'
        return
      }
      const raw = JSON.stringify(clip)
      readChannel(raw)
      if (
        localStorage.getItem(key(index)) !== null &&
        !confirm(`Replace the loop on ${title()}?`)
      )
        return
      localStorage.setItem(key(index), raw)
      refresh()
      output.textContent = `Saved to ${title()} in this browser.`
    } catch {
      output.textContent = unavailable
    }
  }
  recall.onclick = () => {
    try {
      const clip = readChannel(localStorage.getItem(key(index)))
      if (!clip) return refresh()
      const current = 'loop' in clip ? { loop: desk().read() } : read()
      const busy =
        'loop' in current
          ? filled(current.loop)
          : current.riff.some((n) => n !== null)
      if (
        busy &&
        JSON.stringify(readChannel(JSON.stringify(current))) !==
          JSON.stringify(clip) &&
        !confirm(
          `Replace your current loop with ${title()}? Unsaved edits will be lost.`,
        )
      )
        return
      stop()
      if ('loop' in clip) {
        desk().apply(clip.loop)
        custom.open = true
        output.textContent = `Loaded ${title()}. Press Play loop below when ready.`
      } else {
        restore(clip)
        output.textContent = `Loaded ${title()}. Press Start band when ready.`
      }
    } catch {
      refresh()
    }
  }
  erase.onclick = () => {
    if (!confirm(`Erase the save on ${title()} from this browser?`)) return
    try {
      localStorage.removeItem(key(index))
      refresh()
      output.textContent = `${title()} cleared. Your working loop is untouched.`
    } catch {
      output.textContent = unavailable
    }
  }
  window.addEventListener('storage', (e) => {
    if (gig.open && (!e.key || e.key.startsWith('jl:radio:'))) refresh()
  })
  save.disabled = false
  refresh()
  return refresh
}
