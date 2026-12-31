type HistoryItem = { id: string; position: number }
export type Shelf = { bookmarks: string[]; history: HistoryItem[] }
export const readingKey = 'jl:reading:v1'
const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9-]{1,200}$/.test(value)
export function readShelf(
  storage: Pick<Storage, 'getItem'> = localStorage,
): Shelf {
  const source = storage.getItem(readingKey)
  const shelf: Shelf = { bookmarks: [], history: [] }
  if (!source || source.length > 250000) return shelf
  let raw: Partial<Shelf> | null
  try {
    raw = JSON.parse(source)
  } catch {
    return shelf
  }
  if (Array.isArray(raw?.bookmarks)) {
    shelf.bookmarks = Array.from(new Set<string>(raw.bookmarks.filter(validId)))
  }
  const seen = new Set<string>()
  if (Array.isArray(raw?.history)) {
    for (const item of raw.history) {
      if (
        !validId(item?.id) ||
        seen.has(item.id) ||
        !Number.isInteger(item.position) ||
        item.position < 0 ||
        item.position > 100
      )
        continue
      shelf.history.push({ id: item.id, position: item.position })
      seen.add(item.id)
    }
  }
  return shelf
}
export function addVisit(shelf: Shelf, id: string, position: number) {
  const old = shelf.history.find((row) => row.id === id)
  shelf.history = shelf.history.filter((row) => row.id !== id)
  shelf.history.unshift({
    id,
    position: Math.max(position, old?.position ?? 0),
  })
}
export function writeShelf(
  shelf: Shelf,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(readingKey, JSON.stringify(shelf))
}
export function trailIndex(ids: string[], shelf: Shelf) {
  return ids.findIndex(
    (id) => !shelf.history.some((row) => row.id === id && row.position === 100),
  )
}
export function followReader(
  id: string,
  reader: HTMLElement,
  content: HTMLElement,
) {
  const toggle = reader.querySelector<HTMLButtonElement>('[data-bookmark]')
  const label = reader.querySelector<HTMLElement>('[data-bookmark-status]')
  const resume = reader.querySelector<HTMLButtonElement>('[data-resume]')
  if (!toggle || !label || !resume) return () => {}
  let previous = 0
  let latest = 0
  let pending = 0
  let enabled = true
  const unavailable = () => {
    enabled = false
    toggle.disabled = true
    label.textContent =
      'Browser storage is unavailable. Bookmarks and progress are off.'
  }
  const current = (shelf: Shelf) =>
    shelf.history.find((item) => item.id === id)?.position ?? 0
  const paint = (shelf: Shelf) => {
    const saved = shelf.bookmarks.includes(id)
    toggle.setAttribute('aria-pressed', String(saved))
    toggle.title = saved ? 'Remove bookmark' : 'Bookmark this article'
    previous = current(shelf)
    resume.hidden = !previous || previous === 100
    resume.textContent = `Resume at ${previous}%`
  }
  try {
    const shelf = readShelf()
    addVisit(shelf, id, 0)
    writeShelf(shelf)
    paint(shelf)
    toggle.hidden = false
  } catch {
    unavailable()
  }
  toggle.onclick = () => {
    try {
      const shelf = readShelf()
      const saved = shelf.bookmarks.includes(id)
      shelf.bookmarks = saved
        ? shelf.bookmarks.filter((item) => item !== id)
        : [id, ...shelf.bookmarks]
      writeShelf(shelf)
      paint(shelf)
      label.textContent = saved ? 'Bookmark removed.' : 'Saved in this browser.'
    } catch {
      unavailable()
    }
  }
  function flush() {
    clearTimeout(pending)
    pending = 0
    if (!enabled || latest <= previous) return
    try {
      const shelf = readShelf()
      // A removal in another tab must survive an idle tab being closed.
      if (!shelf.history.some((item) => item.id === id)) return
      addVisit(shelf, id, latest)
      writeShelf(shelf)
      previous = current(shelf)
      if (resume) resume.hidden = true
    } catch {
      unavailable()
    }
  }
  function refresh() {
    try {
      paint(readShelf())
    } catch {
      unavailable()
    }
  }
  window.addEventListener('storage', (e) => {
    if (e.key === readingKey || e.key === null) refresh()
  })
  window.addEventListener('pagehide', flush)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
  const jump = () => {
    resume.hidden = true
    const start = reader.getBoundingClientRect().top
    const distance = Math.max(
      1,
      content.getBoundingClientRect().bottom - start - 0.85 * innerHeight,
    )
    window.scrollTo({
      top: window.scrollY + start + (distance * previous) / 100,
      behavior: 'instant',
    })
    content.focus({ preventScroll: true })
  }
  resume.onclick = jump
  if (location.hash === '#continue' && !resume.hidden) {
    // Wait for code block controls, fonts and the reading toolbar to settle.
    const go = () => {
      if (location.hash === '#continue' && window.scrollY === 0) jump()
    }
    if (document.readyState === 'complete') requestAnimationFrame(go)
    else window.addEventListener('load', go, { once: true })
  }
  return (position: number) => {
    if (!enabled || position <= latest) return
    latest = position
    if (latest === 100) flush()
    else if (!pending) pending = window.setTimeout(flush, 400)
  }
}
