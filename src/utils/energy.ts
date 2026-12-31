// Fit Δinside = leak × (outside − inside) + gain × heater by least squares.
export function learn() {
  let temp = 68
  const history = Array.from({ length: 216 }, (_, i) => {
    const gap = 36 + 13 * Math.sin((i * Math.PI) / 12) - temp
    const heating = Number(temp < 68)
    const delta = 0.042 * gap + 3.4 * heating + 0.11 * Math.sin(i * 8.2)
    temp += delta
    return { gap, heating, delta }
  })
  let a = 0,
    b = 0,
    c = 0,
    d = 0,
    e = 0
  for (const { gap: x, heating: y, delta: z } of history.slice(0, 168)) {
    a += x * x
    b += x * y
    c += y * y
    d += x * z
    e += y * z
  }
  const leak = (d * c - b * e) / (a * c - b * b),
    gain = (a * e - d * b) / (a * c - b * b)
  const error =
    history
      .slice(168)
      .reduce(
        (sum, r) => sum + Math.abs(r.delta - leak * r.gap - gain * r.heating),
        0,
      ) / 48
  return { leak, gain, error }
}
export function plan(
  target: number,
  outside: number,
  cheap: number,
  peak: number,
) {
  const { leak, gain } = learn()
  const rates = Array.from({ length: 12 }, (_, i) =>
    i >= 5 && i < 9 ? peak : cheap,
  )
  const weather = rates.map((_, i) => outside + 4 * Math.sin(i * 0.45))
  function simulate(mask: number) {
    let t = 68,
      cost = 0,
      penalty = 0
    const temps = [t],
      on: number[] = []
    for (let i = 0; i < 12; i++) {
      const heat = mask === -1 ? Number(t < target) : (mask >> i) & 1
      on.push(heat)
      cost += rates[i] * 3 * heat
      t += leak * (weather[i] - t) + gain * heat
      penalty += Math.max(0, Math.abs(t - target) - 2)
      temps.push(t)
    }
    return { temps, rates, weather, on, cost, penalty }
  }
  const base = simulate(-1)
  let best = base
  for (let mask = 0; mask < 4096; mask++) {
    const s = simulate(mask)
    if (
      s.penalty < best.penalty ||
      (s.penalty === best.penalty && s.cost < best.cost)
    )
      best = s
  }
  return { best, base }
}
