export type Workshop = {
  samples?: string[]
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
