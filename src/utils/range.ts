// Coordinates along the ridge are measured in posts. Only the archive index
// wraps: the terrain continues past either end without a camera cut.
export const spacing = (width: number) => Math.min(164, Math.max(68, width / 9))
const { cos, sin, floor } = Math
function ridge(x: number) {
  return (
    0.35 +
    0.12 * sin(x * 1.62 - 1.1) +
    0.051 * cos(x * 3.7) +
    0.027 * sin(8 * x) +
    0.019 * sin(17 * x)
  )
}
function slope(x: number, z: number) {
  const u = x + 0.86 * z * sin(x * 2.1) + 0.42 * z
  return (
    0.32 +
    z * 0.61 +
    (ridge(u) - 0.32) * (1 - z) ** 2 +
    0.08 * sin(1.43 * x + z * 3.2) +
    0.032 * cos(x * 2.7 - z * 1.4)
  )
}
const depth = (x: number) =>
  0.52 + 0.123 * sin(x * 1.39 + 0.2) + 0.046 * cos(x * 2.9)
const scale = (z: number) => 1 / (1.33 - z * 0.62)
function point(x: number, position: number, width: number, height: number) {
  const z = depth(x)
  return {
    position: x,
    x: width / 2 + (x - position) * spacing(width),
    y: height * Math.max(0.36, Math.min(0.82, slope(x, z))),
  }
}
// Keep the camera in continuous world coordinates. Only article lookup wraps.
export function indexOfStop(stop: number, count: number) {
  return count ? ((stop % count) + count) % count : -1
}

export function trailNodes(
  position: number,
  numbers: readonly number[],
  width: number,
  height: number,
) {
  const count = numbers.length
  const n = Math.min(count, 2 * Math.ceil((width / spacing(width)) * 0.6) + 3)
  // With an even number of stops, switch ends between snap positions.
  // Fade the departing stop out completely before it returns on the other side.
  const phase = position + (n % 2 ? 0 : 0.25)
  const first = Math.round(phase - (n - 1) / 2)
  return Array.from({ length: n }, (_, i) => ({
    ...point(first + i, position, width, height),
    number: numbers[indexOfStop(first + i, count)],
    opacity: Math.min(
      1,
      Math.max(0, (n / 2 - Math.abs(first + i - phase)) * 4),
    ),
  }))
}

const palettes = {
  winter: [
    '#294867',
    '#456483',
    '#7196ba',
    '#a0c3de',
    '#d2e4ef',
    '#fff9eb',
    '#163748',
  ],
  spring: [
    '#2d4851',
    '#426866',
    '#669783',
    '#94b79b',
    '#d6e5cf',
    '#fff8ed',
    '#163d3d',
  ],
  summer: [
    '#163e49',
    '#275f5e',
    '#458074',
    '#77a67c',
    '#bfd793',
    '#fff4cf',
    '#143738',
  ],
  fall: [
    '#452f41',
    '#784249',
    '#b45f38',
    '#da8642',
    '#efb750',
    '#fff2c9',
    '#392c39',
  ],
  night: [
    '#0c172e',
    '#142644',
    '#253d66',
    '#3b5c88',
    '#6589b2',
    '#b8cfe4',
    '#071425',
  ],
}
type Palette = typeof palettes.winter
const random = (n: number) => {
  const t = sin(n * 42.132 + 18) * 47351
  return t - floor(t)
}
const bands = 14
const slices = 6
function column(i: number, colors: Palette, snow: number) {
  const x = i / slices
  return Array.from({ length: bands + 1 }, (_, j) => {
    const z = (j / bands) * 1.15
    const y = slope(x, z) + (random(i * 303 + j) - 0.5) * (0.054 - 0.023 * z)
    const gradient = (slope(x + 0.09, z) - slope(x - 0.09, z)) * 10
    const bright =
      gradient + 0.45 * random(i * 789 + j) + 0.4 * cos(j * 0.91 + i * 0.55)
    const ice = y < snow + 0.08 * sin(x * 6) + 0.025 * cos(x * 2)
    const shade = Math.max(
      0,
      Math.min(5, Math.round(2.1 + bright + (ice ? 1.55 : 0) - z * 1.15)),
    )
    return {
      y,
      scale: scale(z),
      tone: colors[shade],
      light: colors[Math.min(5, shade + 1)],
    }
  })
}
export function createRange(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return null
  const ctx = context
  let w = 0,
    h = 0,
    unit = 0
  let night = false
  let colors = palettes.winter
  let snow = 1
  const cache = new Map<number, ReturnType<typeof column>>()
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    unit = spacing(w)
    if (!w || !h) return
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(3000000 / (w * h)))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    const { theme, season } = document.documentElement.dataset
    night = theme === 'dark'
    const key =
      season === 'spring' || season === 'summer' || season === 'fall'
        ? season
        : 'winter'
    colors = night ? [...palettes.night] : palettes[key]
    if (night && key !== 'winter')
      colors[2] = { spring: '#33565e', summer: '#205262', fall: '#654053' }[key]
    snow = { winter: 0.86, spring: 0.51, summer: 0.23, fall: 0.32 }[key]
    cache.clear()
  }
  function facet(
    x: number,
    y: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    fill: string,
  ) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(bx, by)
    ctx.lineTo(cx, cy)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  function forest(position: number) {
    const center = position * unit
    const left = floor((center - w / 2) / 13)
    for (let i = left - 1; i < left + w / 13 + 3; i++) {
      const x = w / 2 + i * 13 - center
      const y = h * (0.985 + 0.038 * cos(i * 0.4) + 0.035 * random(i + 100))
      const size =
        h * (0.056 + 0.125 * random(i)) * (0.72 + 0.35 * sin(i * 0.22))
      ctx.fillStyle = colors[6]
      ctx.fillRect(x - 8, y - 4, 17, h - y + 6)
      for (let k = 0; k < 3; k++) {
        const a = size * (0.18 + k * 0.045),
          b = y - size * (1 - k * 0.24)
        facet(x, b, x - a, b + size * 0.58, x + a, b + size * 0.58, colors[6])
      }
    }
  }
  function draw(
    position: number,
    numbers: readonly number[],
    selected: number,
  ) {
    if (!w || !h) return []
    ctx.clearRect(0, 0, w, h)
    // Distant ridges move more slowly than the projected near slope.
    for (let k = 0; k < 2; k++) {
      ctx.fillStyle = colors[k + 1]
      ctx.globalAlpha = 0.36 + k * 0.29
      ctx.beginPath()
      ctx.moveTo(0, h)
      const step = unit * 0.069,
        offset = position * unit * (0.2 + k * 0.19)
      for (let i = floor(offset / step); i < (w + offset) / step + 1; i++) {
        const x = i * step - offset
        ctx.lineTo(
          x,
          h *
            (0.31 +
              0.1 * k +
              0.56 * (ridge(i * 0.056 + 11 * k) - 0.32) +
              0.04 * random(i)),
        )
      }
      ctx.lineTo(w, h)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const span = Math.ceil((w / unit) * slices * 0.7) + 2
    const start = floor(position * slices) - span
    const end = start + 2 * span
    for (const i of cache.keys()) if (i < start || i > end) cache.delete(i)
    const columns: ReturnType<typeof column>[] = []
    for (let i = start; i <= end; i++) {
      const col = cache.get(i) ?? column(i, colors, snow)
      columns.push(col)
      cache.set(i, col)
    }
    // A solid base prevents antialiasing hairlines exposing the sky.
    ctx.fillStyle = colors[2]
    ctx.beginPath()
    ctx.moveTo(-w, h)
    for (let i = start; i <= end; i++) {
      const v = columns[i - start][0]
      ctx.lineTo(w / 2 + (i / slices - position) * unit * v.scale, v.y * h)
    }
    ctx.lineTo(w * 2, h)
    ctx.fill()
    for (let j = 0; j < bands; j++) {
      for (let i = start; i < end; i++) {
        const a = columns[i - start],
          b = columns[i - start + 1]
        const l = (i / slices - position) * unit,
          r = l + unit / slices
        const x = w / 2 + l * a[j].scale,
          xx = w / 2 + r * a[j].scale
        if (xx < 0 || x > w) continue
        const nx = w / 2 + l * a[j + 1].scale,
          nxx = w / 2 + r * a[j + 1].scale
        const y = h * a[j].y,
          yy = h * b[j].y,
          ny = h * a[j + 1].y,
          nyy = h * b[j + 1].y
        facet(x, y, xx, yy, nx, ny, a[j].tone)
        facet(xx, yy, nxx, nyy, nx, ny, b[j + 1].light)
      }
    }
    forest(position)
    const nodes = trailNodes(position, numbers, w, h)
    if (numbers.length > 1) {
      ctx.beginPath()
      const first = floor(position - w / (2 * unit)) - 1
      const last = Math.ceil(position + w / (2 * unit)) + 1
      for (let x = first; x <= last; x += 0.0625) {
        const p = point(x, position, w, h)
        ctx.lineTo(p.x, p.y)
      }
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.lineWidth = 10
      ctx.strokeStyle = '#17213750'
      ctx.stroke()
      ctx.lineWidth = 7
      ctx.strokeStyle = '#fff7e6'
      ctx.stroke()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#f45617'
      ctx.stroke()
    }
    for (const node of nodes) {
      const { x, y } = node
      ctx.globalAlpha = node.opacity
      const active = node.position === selected
      if (active) {
        ctx.fillStyle = '#151827'
        ctx.fillRect(x - 2, y - 53, 4, 52)
        ctx.beginPath()
        ctx.moveTo(x, y - 54)
        ctx.lineTo(x + 37, y - 54)
        ctx.lineTo(x + 29, y - 44)
        ctx.lineTo(x + 37, y - 34)
        ctx.lineTo(x, y - 34)
        ctx.closePath()
        ctx.fillStyle = '#ff621c'
        ctx.fill()
        ctx.strokeStyle = '#191724'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#fff7df'
        for (const dx of [5, 12, 19]) ctx.fillRect(x + dx, y - 46, 4, 4)
      }
      ctx.beginPath()
      ctx.arc(x, y, active ? 17 : 12, 0, Math.PI * 2)
      ctx.fillStyle = active ? '#ff681e' : '#fff7e6'
      ctx.fill()
      ctx.strokeStyle = '#161725'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.fillStyle = '#151623'
      ctx.font = `bold ${active ? 13 : 11}px monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(node.number), x, y + 1)
    }
    ctx.globalAlpha = 1
    return nodes.filter((node) => node.opacity > 0.35)
  }
  return { draw, resize }
}
