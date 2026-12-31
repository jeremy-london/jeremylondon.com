import { cabinCases, cameraSweep } from './model-challenges'

const speeds = new Set(cameraSweep)
export function motionState(value: unknown): number[] {
  if (
    !Array.isArray(value) ||
    value.length > 20000 ||
    !value.every((step) => speeds.has(step))
  )
    throw Error('Use a camera sequence of up to 20,000 frames.')
  return value
}
export const energyControls = [
  ['Target °F', 64, 74, 68],
  ['Outdoor baseline °F', 5, 50, 35],
  ['Standard ¢/kWh', 5, 40, 10],
  ['Peak ¢/kWh', 40, 90, 45],
] as const
export function energyState(value: unknown) {
  if (
    value &&
    typeof value === 'object' &&
    'values' in value &&
    'preset' in value
  ) {
    const { values, preset } = value
    if (
      Array.isArray(values) &&
      values.length === energyControls.length &&
      values.every(
        (v, i) =>
          Number.isInteger(v) &&
          v >= energyControls[i][1] &&
          v <= energyControls[i][2],
      ) &&
      typeof preset === 'string' &&
      cabinCases.some((item) => item.values.join(',') === preset)
    )
      return { values: values as number[], preset }
  }
  throw Error('Choose a cabin project with valid prices and temperatures.')
}
