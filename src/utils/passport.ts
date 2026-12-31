import { marks } from '../data/stamps'

const seasons = ['winter', 'spring', 'summer', 'fall']
const single = ['gig', 'model', 'photo', 'trail', 'wine']
export function collect(book: Set<string>, item: string) {
  if (typeof item !== 'string' || book.has(item)) return false
  if (item.startsWith('article:')) {
    if (item.length < 9 || articles(book) >= 3) return false
  } else if (!single.includes(item) && !seasons.includes(item)) return false
  book.add(item)
  return true
}
function articles(book: Set<string>) {
  return [...book].filter((key) => key.startsWith('article:')).length
}
export function progressOf(book: Set<string>) {
  const stamps = single.filter((id) => book.has(id))
  if (articles(book) >= 3) stamps.push('reader')
  if (seasons.every((key) => book.has(key))) stamps.push('seasons')
  return stamps
}
export function newStamp(book: Set<string>, key: string) {
  const before = progressOf(book)
  if (!collect(book, key)) return
  return progressOf(book).find((id) => !before.includes(id))
}

function notices() {
  function element<T extends Element = HTMLElement>(selector: string) {
    const el = document.querySelector<T>(selector)
    if (!el) throw Error(`Missing passport element: ${selector}`)
    return el
  }
  const card = element('[data-award]')
  const message = element('[data-award-message]')
  const queue: Array<{ id: string; count: number }> = []
  let timer = 0
  function dismiss() {
    clearTimeout(timer)
    if (card.contains(document.activeElement))
      document
        .querySelector<HTMLElement>('.pass-link')
        ?.focus({ preventScroll: true })
    card.hidden = true
    message.textContent = ''
    if (queue.length) requestAnimationFrame(next)
  }
  function later() {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (!card.matches(':focus-within')) dismiss()
    }, 6000)
  }
  function next() {
    if (
      !queue.length ||
      !card.hidden ||
      document.hidden ||
      document.querySelector('dialog[open]')
    )
      return
    const award = queue.shift()
    if (!award) return
    const { id, count } = award
    const mark = marks.find(([key]) => key === id)
    if (!mark) return
    const [, name, , , color, path] = mark
    const seal = element<SVGElement>('[data-award] .seal')
    seal.style.color = color
    seal.querySelector('path')?.setAttribute('d', path)
    element('[data-award] b').textContent = name
    element('[data-award] [data-count]').textContent =
      count === marks.length
        ? 'Passport complete!'
        : `New stamp - ${count} / ${marks.length}`
    card.hidden = false
    message.textContent = `New passport stamp, ${name}. ${count} of ${marks.length} collected.`
    later()
  }
  element('[data-award] button').onclick = dismiss
  card.onpointerenter = () => clearTimeout(timer)
  card.onpointerleave = later
  card.addEventListener('focusin', () => clearTimeout(timer))
  card.addEventListener('focusout', later)
  card.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      dismiss()
    }
  }
  document.addEventListener('close', next, true)
  document.addEventListener('visibilitychange', next)
  window.addEventListener('pagehide', () => {
    clearTimeout(timer)
    card.hidden = true
    queue.length = 0
  })
  return (id: string, count: number) => {
    queue.push({ id, count })
    next()
  }
}
export function startPassport() {
  const announce = notices()
  const prefix = 'jl:pass:'
  const book = new Set<string>()
  let local = true
  const refresh = () => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith(prefix)) collect(book, key.slice(prefix.length))
      }
    } catch {
      local = false
    }
    paint()
  }
  function paint() {
    const earned = progressOf(book)
    for (const item of document.querySelectorAll<HTMLElement>('[data-stamp]')) {
      const id = item.dataset.stamp || ''
      const done = earned.includes(id)
      item.toggleAttribute('data-earned', done)
      const label = item.querySelector('small')
      if (label)
        label.textContent = done
          ? 'Stamped'
          : id === 'reader'
            ? `${articles(book)} / 3 read`
            : id === 'seasons'
              ? `${seasons.filter((key) => book.has(key)).length} / 4 visited`
              : 'Open'
    }
    for (const counter of document.querySelectorAll('[data-pass-count]'))
      counter.textContent = `${earned.length} / 7`
    for (const badge of document.querySelectorAll('[data-pass-badge]')) {
      badge.textContent = earned.length ? String(earned.length) : ''
      badge.parentElement?.setAttribute(
        'aria-label',
        `Village passport, ${earned.length} of ${marks.length} stamps`,
      )
    }
    const message = document.querySelector('[data-pass-storage]')
    if (message && !local)
      message.textContent = 'Storage is blocked. Stamps only last on this page.'
  }
  function add(key: string) {
    if (book.has(key)) return
    const id = newStamp(book, key)
    if (!book.has(key)) return
    try {
      localStorage.setItem(prefix + key, '1')
    } catch {
      local = false
    }
    paint()
    if (id) announce(id, progressOf(book).length)
  }
  refresh()
  const season = () => add(document.documentElement.dataset.season || '')
  season()
  window.addEventListener('season-change', season)
  window.addEventListener('storage', refresh)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh()
  })
  if (location.pathname === '/')
    window.addEventListener('instrument-note', () => add('gig'), { once: true })
  window.addEventListener('village-stamp', (e) =>
    add((e as CustomEvent).detail),
  )
  if (location.pathname.replace(/\/$/, '') === '/lab/wine') add('wine')
}
