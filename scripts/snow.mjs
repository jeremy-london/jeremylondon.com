// Run with Node 24. Write only the validated public snapshot to stdout.
import { mountains, readBoard, snowfall } from '../src/utils/snow.ts'

const params = new URLSearchParams({
  latitude: mountains.map(m => m[1]).join(','),
  longitude: mountains.map(m => m[2]).join(','),
  current: 'temperature_2m,cloud_cover,wind_speed_10m,weather_code',
  hourly: 'snowfall',
  past_hours: '24', forecast_hours: '1', timeformat: 'unixtime',
  temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch',
})
const res = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {signal: AbortSignal.timeout(15000)})
if (!res.ok) throw Error('Weather response ' + res.status)
const places = await res.json()
const time = places.find(p => p.current?.time)?.current.time
const rows = places.flatMap(p => {
  const id = p.location_id ?? 0
  const c = p.current
  if (!mountains[id] || c?.time !== time || p.hourly_units?.snowfall !== 'inch' ||
      Math.abs(p.latitude - mountains[id][1]) > .15 || Math.abs(p.longitude - mountains[id][2]) > .15) return []
  return [{id,temp:c.temperature_2m,wind:c.wind_speed_10m,cloud:c.cloud_cover,code:c.weather_code,snow:snowfall(p.hourly,time)}]
})
const board = readBoard({time,rows})
if (!board || time < Date.now()/1000 - 3600) throw Error('No fresh data')
console.log(JSON.stringify(board))
