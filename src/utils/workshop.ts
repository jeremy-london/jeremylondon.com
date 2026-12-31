export type Workshop = {
  samples?: string[]
  extraData?: string
  extraQuery?: string
  extraValue?: number
  extraName?: string
  id: string
  name: string
  title: string
  lesson: string
  dataLabel: string
  data: string
  queryLabel: string
  query: string
  knob: string
  min: number
  max: number
  step: number
  value: number
  action: string
  challenge: string
  run: (
    data: string,
    query: string,
    value: number,
  ) => {
    headline: string
    detail: string
    items: { label: string; score: number }[]
    trace: string[]
  }
}

// Keep intentional repetitions in the original corpus while making the action repeatable.
export function extendLines(current: string, extra: string, limit = 4000) {
  const rows = current.split(/\r?\n/).filter((line) => line.trim())
  const seen = new Set(rows.map((line) => line.trim()))
  for (const line of extra.split(/\r?\n/)) {
    if (!line.trim() || seen.has(line.trim())) continue
    rows.push(line)
    seen.add(line.trim())
  }
  const next = rows.join('\n')
  if (rows.length > 100 || next.length > limit)
    throw Error('Make space for more examples by removing some rows first.')
  return next
}
