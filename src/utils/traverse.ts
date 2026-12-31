import { createRange, indexOfStop, spacing } from './range'

export function closestStop(from: number, index: number, count: number) {
  return count ? index + count * Math.round((from - index) / count) : 0
}

// A deliberate jump across the archive should not race through every post.
export function approach(from: number, destination: number) {
  return destination + Math.max(-3, Math.min(3, from - destination))
}

export function swipeEnd(position: number, speed: number) {
  return Math.round(position + Math.max(-3, Math.min(3, speed * 90)))
}

type Stop = { x: number; y: number; position: number }
export function hitStop(stops: Stop[], x: number, y: number) {
  let closest: number | undefined
  let radius = 24
  for (const stop of stops) {
    const distance = Math.hypot(x - stop.x, y - stop.y)
    if (distance < radius) {
      closest = stop.position
      radius = distance
    }
  }
  return closest
}

export function mountRange() {
  const archive = document.querySelector('[data-blog-explorer]')
  const picker = document.querySelector<HTMLElement>('.atlas-picker')
  const canvas = document.querySelector<HTMLCanvasElement>('.atlas canvas')
  const feature = picker?.querySelector<HTMLAnchorElement>('[data-feature]')
  const label = picker?.querySelector('[data-coordinate]')
  if (!archive || !picker || !canvas || !feature || !label) return
  const terrain = createRange(canvas)
  if (terrain) {
    canvas.hidden = false
    document.getElementById('run-guide')?.removeAttribute('hidden')
  }
  const peek = document.querySelector<HTMLElement>('.atlas .peek')
  function hidePreview() {
    if (peek) peek.hidden = true
    canvas?.removeAttribute('data-over')
  }
  canvas.onpointerleave = hidePreview
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hidePreview()
  })
  const buttons = picker.querySelectorAll<HTMLButtonElement>('[data-step]')
  const total = archive.querySelectorAll('[data-blog-card]').length
  let articles: HTMLAnchorElement[] = []
  let numbers: number[] = []
  let position = 0,
    selected = 0
  let frame = 0,
    last = 0,
    visible = false,
    resize = true
  let stops: Stop[] = []
  let drag:
    | {
        id: number
        origin: number
        x: number
        time: number
        speed: number
        scale: number
        moved: boolean
      }
    | undefined

  const update = (stop: number) => {
    selected = stop
    const index = indexOfStop(selected, articles.length)
    const link = articles[index]
    const title =
      link?.textContent?.trim() ?? 'Try a shorter search or clear the filters.'
    const date = link
      ?.closest('article')
      ?.querySelector('time')
      ?.textContent?.trim()
    const number = numbers[index] ?? 0
    const matches =
      articles.length === 1
        ? '1 match'
        : articles.length < total
          ? `${index + 1} of ${articles.length} matches`
          : ''
    label.textContent = link
      ? [`Post ${number}`, date, matches].filter(Boolean).join(' - ')
      : '0 posts'
    if (link) feature.href = link.href
    else feature.removeAttribute('href')
    feature.textContent = title
    canvas.setAttribute('aria-valuenow', String(index + 1))
    canvas.setAttribute(
      'aria-valuetext',
      link
        ? [`Post ${number} of ${total}`, matches, title]
            .filter(Boolean)
            .join(', ')
        : 'No matching posts',
    )
  }
  const request = () => {
    if (terrain && visible && !frame) frame = requestAnimationFrame(draw)
  }
  function draw(time: number) {
    frame = 0
    if (!visible || !terrain) return
    if (resize) {
      terrain.resize()
      resize = false
    }
    if (drag) {
      const nearest = Math.round(position)
      if (drag.moved && nearest !== selected) update(nearest)
    } else {
      const elapsed = last ? Math.min(50, time - last) : 16
      position += (selected - position) * (1 - Math.exp(-elapsed / 85))
      if (Math.abs(selected - position) < 0.002) position = selected
    }
    stops = terrain.draw(position, numbers, selected)
    if (!drag && position !== selected) {
      last = time
      request()
    } else last = 0
  }
  const choose = (stop: number) => {
    drag = undefined
    hidePreview()
    delete canvas.dataset.dragging
    position = approach(position, stop)
    update(stop)
    request()
  }
  const sync = () => {
    articles = Array.from(
      archive.querySelectorAll<HTMLAnchorElement>(
        '[data-blog-card]:not([hidden]) h2 a',
      ),
    )
    numbers = articles.map((link) =>
      Number(link.closest<HTMLElement>('[data-blog-card]')?.dataset.postNumber),
    )
    picker.hidden = false
    for (const button of buttons) button.disabled = articles.length < 2
    canvas.tabIndex = terrain && articles.length ? 0 : -1
    canvas.setAttribute('aria-disabled', String(!articles.length))
    canvas.setAttribute('aria-valuemin', articles.length ? '1' : '0')
    canvas.setAttribute('aria-valuemax', String(articles.length))
    stops = []
    position = 0
    choose(0)
  }
  archive.addEventListener('archive-filter', sync)
  for (const button of buttons)
    button.onclick = () => {
      if (articles.length < 2) return
      const step = button.dataset.step
      if (step === 'random') {
        const offset = 1 + Math.floor(Math.random() * (articles.length - 1))
        choose(
          closestStop(
            selected,
            indexOfStop(selected + offset, articles.length),
            articles.length,
          ),
        )
      } else choose(selected + Number(step))
    }

  window.addEventListener('keydown', (e) => {
    if (
      !articles.length ||
      e.defaultPrevented ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      !(e.target instanceof Element)
    )
      return
    if (e.target === canvas && e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) feature.click()
      return
    }
    if (articles.length < 2) return
    if (e.target !== canvas && !picker.contains(e.target)) {
      if (!visible || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      if (
        e.target.closest(
          'a,button,input,select,textarea,summary,[contenteditable],[role=combobox],[role=slider],dialog',
        ) ||
        document.querySelector('dialog[open],[aria-expanded=true]')
      )
        return
      const { top, bottom, height } = canvas.getBoundingClientRect()
      if (
        Math.min(bottom, innerHeight) - Math.max(top, 0) <
        Math.min(height, innerHeight) * 0.5
      )
        return
    }
    const key = e.key
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
      ].includes(key)
    )
      return
    e.preventDefault()
    if (key === 'Home' || key === 'End')
      choose(
        closestStop(
          selected,
          key === 'Home' ? 0 : articles.length - 1,
          articles.length,
        ),
      )
    else choose(selected + (['ArrowLeft', 'ArrowUp'].includes(key) ? -1 : 1))
  })

  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || !articles.length) return
    hidePreview()
    drag = {
      id: e.pointerId,
      origin: position,
      x: e.clientX,
      time: e.timeStamp,
      speed: 0,
      scale: spacing(canvas.clientWidth),
      moved: false,
    }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag && peek && e.pointerType === 'mouse' && position === selected) {
      const stop = hitStop(stops, e.offsetX, e.offsetY)
      if (stop === undefined) {
        hidePreview()
        return
      }
      if (canvas.dataset.over === String(stop)) return
      const node = stops.find((item) => item.position === stop)
      const index = indexOfStop(stop, articles.length)
      const link = articles[index]
      if (!node || !link) return
      const margin = Math.min(144, canvas.clientWidth / 2)
      canvas.dataset.over = String(stop)
      peek.textContent = `#${numbers[index]} - ${link.textContent?.trim() ?? ''}`
      peek.style.left = `${Math.max(margin, Math.min(canvas.clientWidth - margin, node.x))}px`
      peek.style.top = `${node.y - 26}px`
      peek.hidden = false
      return
    }
    if (!drag || drag.id !== e.pointerId) return
    const delta = drag.x - e.clientX
    if (!drag.moved && Math.abs(delta) < 5) return
    if (articles.length < 2) {
      drag = undefined
      return
    }
    drag.moved = true
    canvas.dataset.dragging = ''
    const next = drag.origin + delta / drag.scale
    const elapsed = Math.max(1, e.timeStamp - drag.time)
    drag.speed +=
      ((next - position) / elapsed - drag.speed) * (1 - Math.exp(-elapsed / 36))
    drag.time = e.timeStamp
    position = next
    request()
  }
  canvas.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    if (drag.moved) {
      const speed = drag.speed * Math.exp(-(e.timeStamp - drag.time) / 50)
      choose(swipeEnd(position, speed))
    } else {
      const bounds = canvas.getBoundingClientRect()
      const hit = hitStop(
        stops,
        e.clientX - bounds.left,
        e.clientY - bounds.top,
      )
      if (hit === selected && position === selected) {
        drag = undefined
        feature.click()
      } else choose(hit ?? selected)
    }
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId)
      choose(drag.moved ? Math.round(position) : selected)
  }
  const invalidate = () => {
    hidePreview()
    resize = true
    request()
  }
  new ResizeObserver(invalidate).observe(canvas)
  new MutationObserver(invalidate).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-season'],
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) request()
    else {
      cancelAnimationFrame(frame)
      frame = last = 0
    }
  }).observe(canvas)
  sync()
}
