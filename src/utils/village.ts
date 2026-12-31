import { mountains } from './snow'
export function powder(snow: number | null) {
  return !snow ? 0 : snow >= 6 ? 3 : snow >= 3 ? 2 : 1
}
export function visitor(season: string, hour: number, snow: number) {
  if (snow >= 3) return 'yeti'
  if (hour >= 20 || hour < 6) return 'owl'
  if (season === 'spring') return 'bunny'
  if (season === 'summer') return 'bear'
  if (season === 'fall') return 'fox'
  return 'penguin'
}

export type Memory = { date: string; id: number; snow: number }
export function memory(
  data: { time: number; rows: { id: number; snow: number | null }[] },
  now = Date.now() / 1000,
): Memory | null {
  if (now - data.time >= 7200 || data.time - now > 900) return null
  const best = data.rows
    .filter(
      (row): row is { id: number; snow: number } =>
        row.snow !== null && row.snow >= 3,
    )
    .sort((a, b) => b.snow - a.snow)[0]
  if (!best) return null
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Denver',
  }).format(new Date(data.time * 1000))
  return { date, id: best.id, snow: best.snow }
}
const key = 'jl:powder-days'
export function memories(): Memory[] {
  const data = JSON.parse(localStorage.getItem(key) || '[]')
  if (!Array.isArray(data)) return []
  return data.filter(
    (m) =>
      m &&
      typeof m.date === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(m.date) &&
      Number.isInteger(m.id) &&
      mountains[m.id] &&
      Number.isFinite(m.snow) &&
      m.snow >= 3,
  )
}
export function saveDay(day: Memory) {
  const days = memories()
  if (days.some((m) => m.date === day.date)) return false
  localStorage.setItem(key, JSON.stringify([day, ...days]))
  return true
}
