function range(value: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)))
}
function ease(t: number) {
  return t * t * (3 - 2 * t)
}

export function transition(progress: number) {
  const distance = range(progress, 0.055, 0.54)
  return {
    distance,
    rider:
      ease(range(distance, 0, 0.1)) * (1 - ease(range(distance, 0.82, 0.99))),
    zoom: ease(range(progress, 0.495, 0.87)),
  }
}

export function animateSummit() {
  const poster = document.querySelector<HTMLElement>('.summit .poster')
  const run = poster?.querySelector<HTMLElement>('.run')
  const path = run?.querySelector('path')
  const kid = run?.querySelector<SVGElement>('.snowkid')
  const surface = poster?.querySelector<HTMLCanvasElement>('.powder')
  const ctx = surface?.getContext('2d')
  if (!poster || !run || !path || !kid || !surface || !ctx) return
  const ramp = poster.parentElement
  if (!ramp) return
  const town = poster.querySelector<HTMLElement>('.village')
  const bill = poster.querySelector<HTMLElement>('.bill')
  const enter = poster.querySelector<HTMLElement>('.enter-town')
  const exits = poster.querySelector<HTMLElement>('.town-exits')
  const intro = poster.querySelector<HTMLElement>('.ski-bottom')
  const lift = poster.querySelector<HTMLElement>('.lift')
  if (!town || !enter || !exits || !intro || !lift) return
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    hour: 'numeric',
    minute: '2-digit',
  })
  const clocks = poster.querySelectorAll('time')
  const tick = () => {
    const now = format.format(new Date())
    for (const clock of clocks) clock.textContent = now
  }
  tick()
  setInterval(tick, 60000)
  const compact = matchMedia('(max-height: 515px)')
  const route = path.getTotalLength()
  let active = false,
    frame = 0,
    width = 0,
    height = 0,
    last = 0,
    wind = 0,
    prev = -1
  const flakes = Array.from({ length: 130 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random() ** 2,
  }))
  const carve = () => {
    const size = ramp.offsetHeight - poster.offsetHeight
    const travelling = ramp.classList.contains('travel')
    const progress = travelling
      ? range(-ramp.getBoundingClientRect().top, 0, Math.max(1, size))
      : 1
    if (prev === progress) return
    prev = progress
    const { distance, rider, zoom } = transition(progress)
    const runWidth = run.clientWidth
    const runHeight = run.clientHeight
    const open = zoom > 0.82
    if (town.hasAttribute('data-open') !== open)
      town.toggleAttribute('data-open', open)
    town.inert = exits.inert = !open
    if (bill) bill.inert = !open
    if (entering && open && travelling) focusShop()
    enter.hidden = open
    intro.inert = travelling && progress > 0.28
    lift.inert = travelling && progress > 0.17
    poster.style.setProperty('--zoom', String(zoom))
    poster.style.setProperty(
      '--type',
      String(travelling ? 1 - range(progress, 0, 0.12) : 1),
    )
    poster.style.setProperty(
      '--intro',
      String(travelling ? 1 - range(progress, 0.13, 0.28) : 1),
    )
    poster.style.setProperty(
      '--lift',
      String(travelling ? 1 - range(progress, 0, 0.17) : 1),
    )
    poster.style.setProperty('--labels', String(range(zoom, 0.65, 0.98)))
    run.style.opacity = String(
      Math.min(1, distance * 10) * (1 - range(progress, 0.48, 0.58)),
    )
    kid.style.opacity = String(rider)
    if (!travelling || (!rider && distance === 1)) return
    path.style.strokeDashoffset = String(1 - distance)
    const point = path.getPointAtLength(distance * route)
    const future = path.getPointAtLength(distance * route + 1)
    const angle = Math.atan2(future.x - point.x, future.y - point.y)
    kid.style.transform = `translate(${(point.x * runWidth) / 1000}px,${(point.y * runHeight) / 600}px) translate(-50%,-92%) rotate(${angle * 0.25}rad) scaleX(${angle < 0 ? -1 : 1})`
  }
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection
  const modest = connection?.saveData || navigator.hardwareConcurrency <= 4
  const render = (now: number) => {
    if (now - last >= (modest ? 48 : 32)) {
      const dt = Math.min(60, now - last) / 1000
      last = now
      ctx.clearRect(0, 0, width, height)
      const snowy = poster.hasAttribute('data-snow')
      const season = snowy ? 'winter' : document.documentElement.dataset.season
      const summer = season === 'summer'
      ctx.fillStyle = summer
        ? '#fff59b'
        : season === 'fall'
          ? '#ffbd33'
          : season === 'spring'
            ? '#ffdbdc'
            : '#fff'
      const count = Math.min(
        modest ? 55 : flakes.length,
        Math.round(width / (snowy ? 4 : 8)),
      )
      for (let i = 0; i < count; i++) {
        const flake = flakes[i]
        const z = flake.depth
        flake.x =
          (1 +
            flake.x +
            (0.008 +
              wind * 0.045 +
              Math.sin(now * 0.001 + flake.y * 6) * 0.018) *
              dt *
              (z + 0.4)) %
          1
        flake.y = (1 + flake.y + (summer ? -0.014 : 0.023 + 0.12 * z) * dt) % 1
        ctx.globalAlpha = 0.35 + 0.52 * z
        ctx.beginPath()
        const radius = 0.65 + z * 1.65
        ctx.ellipse(
          flake.x * width,
          flake.y * height,
          radius,
          radius * (season === 'fall' || season === 'spring' ? 2.5 : 1),
          now * 0.002 + z * 8,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    }
    frame = requestAnimationFrame(render)
  }
  const sync = () => {
    cancelAnimationFrame(frame)
    poster.classList.toggle('rest', !active)
    ramp.classList.toggle('travel', !compact.matches)
    prev = -1
    carve()
    if (active) frame = requestAnimationFrame(render)
  }
  new ResizeObserver(() => {
    width = surface.width = poster.clientWidth
    height = surface.height = poster.clientHeight
    prev = -1
    carve()
  }).observe(poster)
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    sync()
  }).observe(poster)
  poster.addEventListener('pointermove', (event) => {
    wind = (event.clientX / innerWidth) * 2 - 1
  })
  let entering = location.hash === '#village'
  for (const link of poster.querySelectorAll('a[href="#village"]')) {
    link.addEventListener('click', () => {
      entering = true
      if (!town.inert) focusShop()
    })
  }
  function focusShop() {
    entering = false
    town?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true })
  }
  window.addEventListener('scroll', carve, { passive: true })
  window.addEventListener('pageshow', carve)
  compact.onchange = sync
  sync()
}
