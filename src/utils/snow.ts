export const mountains = [
  ['Winter Park', 39.876, -105.776],
  ['Steamboat', 40.451, -106.768],
  ['Copper Mountain', 39.48, -106.157],
  ['Arapahoe Basin', 39.635, -105.871],
  ['Breckenridge', 39.474, -106.101],
  ['Vail', 39.607, -106.355],
  ['Aspen Mountain', 39.162, -106.819],
  ['Telluride', 37.916, -107.838],
] as const

const between = (n: number, lo: number, hi: number) =>
  Number.isFinite(n) && n >= lo && n <= hi
// Open-Meteo timestamps each snowfall amount at the end of its hour.
export function snowfall(
  hourly: { time: number[]; snowfall: number[] },
  time: number,
) {
  let sum = 0
  for (let i = 0; i < 24; i++) {
    const index = hourly?.time?.indexOf((Math.floor(time / 3600) - i) * 3600)
    const value = hourly?.snowfall?.[index]
    if (!between(value, 0, 100)) return null
    sum += value
  }
  return Math.round(sum * 1000) / 1000
}

export function sky(code: number) {
  if (code >= 95) return 'Storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow'
  if ([56, 57, 66, 67].includes(code)) return 'Ice'
  if (code >= 51) return 'Rain'
  if (code >= 45) return 'Fog'
  return ['Clear', 'Fair', 'Partly cloudy', 'Cloudy'][code] ?? 'Unknown'
}

export type Reading = {
  id: number
  temp: number
  wind: number
  cloud: number
  code: number
  snow: number | null
}
export function readBoard(data: unknown, now = Date.now() / 1000) {
  const board = data as { time: number; rows: Reading[] }
  if (
    !between(board?.time, now - 86400, now + 900) ||
    !Array.isArray(board.rows)
  )
    return null
  const seen = new Set<number>()
  const rows = board.rows.filter((r) => {
    if (
      !r ||
      !Number.isInteger(r.id) ||
      !mountains[r.id] ||
      seen.has(r.id) ||
      !between(r.temp, -120, 150) ||
      !between(r.wind, 0, 300) ||
      !between(r.cloud, 0, 100) ||
      !Number.isInteger(r.code) ||
      !between(r.code, 0, 99) ||
      !(r.snow === null || between(r.snow, 0, 500))
    )
      return false
    seen.add(r.id)
    return true
  })
  return rows.length ? { time: board.time, rows } : null
}
