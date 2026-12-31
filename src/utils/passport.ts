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
export function startPassport() {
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
    const message = document.querySelector('[data-pass-storage]')
    if (message && !local)
      message.textContent = 'Storage is blocked. Stamps only last on this page.'
  }
  function add(key: string) {
    if (!collect(book, key)) return
    try {
      localStorage.setItem(prefix + key, '1')
    } catch {
      local = false
    }
    paint()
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
