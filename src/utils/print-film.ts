// Approximate a stop in gamma-encoded RGB. Keep the grain monochrome and
// deterministic so moving the exposure slider doesn't animate the noise.
export function printPixels(
  data: Uint8ClampedArray,
  recipe: number,
  stops: number,
  grain: number,
) {
  const gain = 2 ** (stops / 2.2)
  let seed = 1729
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (recipe === 1) {
      r = (r - y) * 1.12 + y + 13
      g = (g - y) * 1.12 + y + 4
      b = (b - y) * 1.12 + y - 10
    } else if (recipe === 2) {
      r = g = b = (y - 128) * 1.28 + 128
    } else if (recipe === 3) {
      r = (r - y) * 0.74 + y - 10
      g = (g - y) * 0.74 + y + 2
      b = (b - y) * 0.74 + y + 12
    }
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = (seed / 4294967296 - 0.5) * grain
    data[i] = r * gain + noise
    data[i + 1] = g * gain + noise
    data[i + 2] = b * gain + noise
  }
}

export function makePrint(
  image: HTMLImageElement,
  frame: { sky?: string; position?: string },
  maxSize: number,
) {
  const canvas = document.createElement('canvas')
  const w = image.naturalWidth,
    h = image.naturalHeight
  if (!w || !h) throw Error('Missing source')
  const scale = Math.min(1, maxSize / Math.max(w, h))
  canvas.width = frame.sky ? maxSize : Math.max(1, Math.round(w * scale))
  canvas.height = frame.sky
    ? Math.round((maxSize * 2) / 3)
    : Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('No drawing context')
  const { width, height } = canvas
  if (frame.sky) {
    const sky = ctx.createLinearGradient(0, 0, 0, height)
    frame.sky.split(',').forEach((item, i, colors) => {
      const [color, stop] = item.trim().split(' ')
      sky.addColorStop(
        stop ? parseFloat(stop) / 100 : i / (colors.length - 1),
        color,
      )
    })
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#fff3cc'
    ctx.shadowBlur = width * 0.05
    ctx.shadowColor = '#fff2ae88'
    ctx.beginPath()
    ctx.arc(
      width * 0.755,
      height * 0.12 + width * 0.085,
      width * 0.085,
      0,
      2 * Math.PI,
    )
    ctx.fill()
    ctx.shadowBlur = 0
    const fit = Math.max(width / w, (0.78 * height) / h)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0.22 * height, width, height)
    ctx.clip()
    ctx.drawImage(
      image,
      ((width - w * fit) * parseFloat(frame.position ?? '50')) / 100,
      height - h * fit,
      w * fit,
      h * fit,
    )
    ctx.restore()
  } else ctx.drawImage(image, 0, 0, width, height)
  return canvas
}
