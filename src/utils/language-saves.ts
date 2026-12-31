// Saves can contain unfinished work. Enforce the same limits as the controls,
// then leave training-time checks (unique options, vocabulary, etc.) to Run.
function check(ok: unknown): asserts ok {
  if (!ok)
    throw Error(
      'These settings don’t fit this lesson. Check the file and try again.',
    )
}
type Check<T> = (value: unknown) => value is T
function settings<T extends object>(fields: { [K in keyof T]: Check<T[K]> }) {
  const keys = Object.keys(fields) as (keyof T)[]
  return (raw: unknown): T => {
    check(
      raw &&
        typeof raw === 'object' &&
        !Array.isArray(raw) &&
        Object.keys(raw).length === keys.length,
    )
    for (const key of keys)
      check(Object.hasOwn(raw, key) && fields[key]((raw as T)[key]))
    return raw as T
  }
}
const boolean: Check<boolean> = (v): v is boolean => typeof v === 'boolean'
const number =
  (min: number, max: number, step = 1): Check<number> =>
  (v): v is number => {
    if (typeof v !== 'number' || v < min || v > max) return false
    if (step === 1) return Number.isInteger(v)
    const steps = (v - min) / step
    return Math.abs(steps - Math.round(steps)) < 1e-8
  }
const oneOf =
  (values: number[]): Check<number> =>
  (v): v is number =>
    typeof v === 'number' && values.includes(v)
const text =
  (size: number, single = false): Check<string> =>
  (v): v is string =>
    typeof v === 'string' &&
    v.length <= size &&
    !v.includes('\r') &&
    (!single || !v.includes('\n'))
const trio =
  (size: number): Check<string[]> =>
  (v): v is string[] =>
    Array.isArray(v) && v.length === 3 && v.every(text(size))
export const agentSetup = settings({ request: text(240), banks: trio(24099) })
export function decisionSetup(counts: number[]) {
  const validate = settings({
    mode: number(0, counts.length - 1),
    preset: number(0, Math.max(...counts) - 1),
    state: text(240),
    question: text(100, true),
    options: text(360),
  })
  return (raw: unknown) => {
    const saved = validate(raw)
    check(
      saved.preset < counts[saved.mode] &&
        (saved.mode !== 1 || saved.options === 'Yes\nNo'),
    )
    return saved
  }
}
export const extractSetup = (count: number) =>
  settings({ note: text(20000), preset: number(0, count - 1) })
export const reviewSetup = settings({
  files: number(1, 100),
  added: number(0, 2000),
  removed: number(0, 2000),
  cut: number(1, 11),
  challenge: boolean,
  custom: boolean,
})
export const safetySetup = settings({
  threshold: number(0, 100),
  cost: number(1, 10),
  reveal: boolean,
  challenge: boolean,
  expanded: boolean,
})
export const searchSetup = settings({
  query: text(140, true),
  notes: text(4000),
  cut: number(0, 100),
})
export const signalsSetup = (count: number) =>
  settings({
    trees: oneOf([1, 8, 64]),
    threshold: number(40, 90),
    cutoff: number(0, 100),
    selected: number(0, count - 1),
    challenge: boolean,
    expanded: boolean,
  })
export const tokensSetup = settings({
  notes: text(2000),
  prompt: text(600),
  seed: text(600),
  count: number(0, 24),
  temperature: number(0.25, 2, 0.05),
  topK: oneOf([1, 3, 6, 10]),
  selected: number(-1, 5),
  trained: boolean,
})
export const zeroSetup = (count: number) =>
  settings({
    pack: number(0, count - 1),
    message: text(240),
    topics: trio(160),
  })
