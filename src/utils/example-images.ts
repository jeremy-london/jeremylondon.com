import { visionFeatures } from './vision-studio'

// Every class gets the same set of lighting, scale and framing variations.
// Indices 24+ use different noise and occasionally stretch the training range.
export function sampleFrame(lesson: string, label: number, view: number) {
  const pixels = new Uint8ClampedArray(32 * 32 * 4)
  let seed = (view + 1) * 14713
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const hard = view >= 24 && view % 4 === 0
  const offset = (random() - 0.5) * (hard ? 6 : 2.5)
  const vertical = (random() - 0.5) * (hard ? 4 : 2)
  const zoom = 0.89 + random() * 0.2
  const angle =
    (random() - 0.5) * (hard ? 0.65 : 0.24) +
    (lesson === 'tilt'
      ? (label - 1) * 0.55
      : ['finger', 'paper'].includes(lesson)
        ? (label * Math.PI) / 2
        : 0)
  const light = (random() - 0.5) * (hard ? 80 : 35)
  const cos = Math.cos(angle) / zoom,
    sin = Math.sin(angle) / zoom
  for (let i = 0; i < 1024; i++) {
    const dx = (i % 32) - 15.5 - offset,
      dy = Math.floor(i / 32) - 15.5 - vertical
    const x = cos * dx + sin * dy,
      y = cos * dy - sin * dx
    const ink = 0x281d2d,
      paper = 0xfff3da
    let color = paper
    const speck = random()
    if (lesson === 'banana') {
      color = 0x383545
      if (Math.abs(x) < 13 && y > 3 - x * x * 0.046 && y < 10 - x * x * 0.088) {
        color =
          label === 0
            ? 0x94ca47
            : label === 1
              ? 0xffdf43
              : speck < 0.26
                ? 0x693319
                : 0xdda639
      }
      if (x > 11 && x < 14 && y < -3 && y > -7) color = 0x90521b
    } else if (lesson === 'custom') {
      const body = view % 2 ? 0x3d896f : 0xc25124
      if (label === 0) {
        const d = Math.hypot(x - 6, y)
        if ((x > -10 && x < 6 && y >= -8 && y < 9) || (d > 4 && d < 7 && x > 5))
          color = body
        if (x > -10 && x < 6 && y >= -8 && y < -6) color = ink
      } else {
        if (Math.abs(x) < 10 && Math.abs(y) < 13) color = body
        if (x < -6 && x > -9 && Math.abs(y) < 13) color = ink
        if (Math.abs(x - 1) < 5 && Math.abs(y + 6) < 2) color = paper
      }
    } else if (lesson === 'paper') {
      if (
        (y <= 0 && y > -13 && Math.abs(x) < y + 13) ||
        (Math.abs(x) < 3 && y >= 0 && y < 12)
      )
        color = ink
    } else if (lesson === 'finger') {
      color = 0x42374f
      const tip = Math.abs(x) < 2.3 && y > -13 && y < 4
      const palm = Math.abs(x) < 6 && y >= 0 && y < 10
      const thumb = x >= 6 && x < 9 && y > 3 && y < 7
      if (tip || palm || thumb || (Math.abs(x) < 4 && y >= 10))
        color = view % 2 ? 0xe4ae83 : 0xac725c
    } else if (lesson === 'gaze') {
      const eye = Math.abs(x) - 8
      color = 0xcc9171
      if ((eye / 7) ** 2 + (y / 8) ** 2 < 1) color = paper
      if (
        ((eye * Math.sign(x) - (label ? 3 : -3)) / 2.6) ** 2 + (y / 7) ** 2 <
        1
      )
        color = ink
      if (Math.abs(eye) < 6 && y > -12 && y < -10) color = ink
    } else {
      if ((x / 10) ** 2 + (y / 13) ** 2 < 1) color = y < -7 ? ink : 0xe6ad7e
      if (
        (Math.abs(Math.abs(x) - 4) < 1.6 && Math.abs(y + 2) < 2) ||
        (Math.abs(x) < 4 && Math.abs(y - 5) < 1)
      )
        color = ink
    }
    const bias = light + dx * 0.55 + (random() - 0.5) * (hard ? 44 : 14)
    for (let c = 0; c < 3; c++)
      pixels[4 * i + c] = ((color >> ((2 - c) * 8)) & 255) + bias
    pixels[4 * i + 3] = 255
  }
  return pixels
}

export function sampleVector(id: string, pixels: Uint8ClampedArray) {
  const vector = visionFeatures(pixels, id === 'banana' || id === 'custom')
  if (id !== 'banana') return vector
  // Count saturated hues independently of framing and exposure. Keep RGB
  // first for the thumbnail and spatial cues (e.g. the pattern of spots).
  const bins = Array<number>(12).fill(0)
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    const chroma = Math.max(r, g, b) - Math.min(r, g, b)
    if (chroma < 32) continue
    const hue = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b)
    const bin = ((hue / (2 * Math.PI) + 1) * bins.length) % bins.length
    const k = Math.floor(bin)
    bins[k] += chroma * (1 - (bin - k))
    bins[(k + 1) % bins.length] += chroma * (bin - k)
    total += chroma
  }
  // Weight by the square root of pixel count to balance squared distances.
  return vector.concat(bins.map((n) => (32 * n) / Math.max(total, 1)))
}
