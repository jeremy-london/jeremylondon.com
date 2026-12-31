export function animateSummit() {
  const poster = document.querySelector<HTMLElement>('.summit .poster')
  const toggle = poster?.querySelector<HTMLButtonElement>('.lift-toggle')
  const run = poster?.querySelector<HTMLElement>('.run')
  const path = run?.querySelector('path')
  const kid = run?.querySelector<SVGElement>('.snowkid')
  const surface = poster?.querySelector<HTMLCanvasElement>('.powder')
  const ctx = surface?.getContext('2d')
  if (!poster || !toggle || !run || !path || !kid || !surface || !ctx) return
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const ramp = poster.parentElement
  if (!ramp) return
  const route = path.getTotalLength()
  let active = false,
    frozen = false,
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
    run.classList.toggle('still', size <= 0)
    if (size <= 0) {
      run.style.removeProperty('opacity')
      return
    }
    const progress = Math.min(
      1,
      Math.max(0, -ramp.getBoundingClientRect().top / Math.max(1, size)),
    )
    if (prev === progress) return
    prev = progress
    const distance = Math.max(0, (progress - 0.1) / 0.9)
    run.style.opacity = String(Math.min(1, distance * 10))
    path.style.strokeDashoffset = String(1 - distance)
    const point = path.getPointAtLength(distance * route)
    const future = path.getPointAtLength(distance * route + 1)
    const angle = Math.atan2(future.x - point.x, future.y - point.y)
    kid.style.transform = `translate(${(point.x * run.clientWidth) / 1000}px,${(point.y * run.clientHeight) / 600}px) translate(-50%,-92%) rotate(${angle * 0.25}rad) scaleX(${angle < 0 ? -1 : 1})`
  }
  const render = (now: number) => {
    carve()
    if (now - last >= 32) {
      const dt = Math.min(60, now - last) / 1000
      last = now
      ctx.clearRect(0, 0, width, height)
      const season = document.documentElement.dataset.season
      const summer = season === 'summer'
      ctx.fillStyle = summer
        ? '#fff59b'
        : season === 'fall'
          ? '#ffbd33'
          : season === 'spring'
            ? '#ffdbdc'
            : '#fff'
      for (const flake of flakes.slice(
        0,
        Math.min(130, Math.round(width / 8)),
      )) {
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
    poster.classList.toggle('paused', frozen)
    toggle.hidden = motion.matches
    if (motion.matches) {
      ctx.clearRect(0, 0, width, height)
      run.style.removeProperty('opacity')
      run.classList.add('still')
      prev = -1
    } else if (active && !frozen) frame = requestAnimationFrame(render)
  }
  new ResizeObserver(() => {
    width = surface.width = poster.clientWidth
    height = surface.height = poster.clientHeight
    prev = -1
  }).observe(poster)
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting
    sync()
  }).observe(poster)
  poster.addEventListener('pointermove', (event) => {
    wind = (event.clientX / innerWidth) * 2 - 1
  })
  toggle.onclick = () => {
    frozen = !frozen
    toggle.textContent = frozen ? '▶' : 'Ⅱ'
    toggle.setAttribute('aria-label', frozen ? 'Play motion' : 'Pause motion')
    sync()
  }
  motion.onchange = sync
  sync()
}
