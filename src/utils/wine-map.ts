export function aromaCoordinates(v: Float32Array, axes: Float32Array[]) {
  return axes.map((axis) => axis.reduce((sum, x, i) => sum + x * v[i], 0))
}
export function rotatePoint([x, y, z]: number[], yaw: number, pitch: number) {
  const a = (yaw * Math.PI) / 180,
    b = (pitch * Math.PI) / 180
  const depth = x * Math.sin(a) + z * Math.cos(a)
  return [
    x * Math.cos(a) - z * Math.sin(a),
    y * Math.cos(b) - depth * Math.sin(b),
    y * Math.sin(b) + depth * Math.cos(b),
  ]
}

// Prefer explicit captions. Leave ambiguous or unfamiliar fields for review.
export function parseLabel(raw: string) {
  const text = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .join('\n')
  const producer =
    text.match(
      /^(?:produced (?:and bottled )?by|producer|winery)\b[ :\u2013\u2014-]+(.+)$/im,
    )?.[1] ??
    text.match(/^.{2,75} (?:winery|vineyards?|cellars|estate)$/im)?.[0] ??
    null
  const region =
    text.match(/^(?:appellation|region|ava)\b[ :\u2013\u2014-]+(.+)$/im)?.[1] ??
    text.match(
      /\b(Grand Valley|West Elks|Napa Valley|Sonoma Coast|Willamette Valley|Columbia Valley|Bordeaux|Burgundy|Champagne|Tuscany|Rioja|Mosel|Marlborough)\b/i,
    )?.[0] ??
    null
  const years =
    text
      .split('\n')
      .filter(
        (line) =>
          !/\b(?:est|established|founded|since|bottled|copyright)\b/i.test(
            line,
          ),
      )
      .join('\n')
      .match(/\b(?:19|20)\d{2}\b/g) ?? []
  const vintage =
    text.match(/\bvintage[ :\u2013\u2014-]+((?:19|20)\d{2})\b/i)?.[1] ??
    (years.length === 1 ? years[0] : null)
  return { producer, region, vintage }
}

export const labelCases = [
  {
    name: 'Founding date',
    text: 'Pine Light Cellars\nVintage 2021\nRegion: Grand Valley\nEstablished 1982',
  },
  {
    name: 'Two harvests',
    text: 'Produced by Canyon Bench\n2018 and 2019 blend\nAVA: West Elks',
  },
  {
    name: 'No vintage',
    text: 'River Walk Estate\nBottled 2024\nWillamette Valley',
  },
  {
    name: 'Bottling date',
    text: 'Founded 1924\nVintage: 2020\nWinery: Snow Bridge\nBottled 2022\nAppellation: Columbia Valley',
  },
]
