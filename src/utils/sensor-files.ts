function valid(value: unknown): asserts value {
  if (!value)
    throw Error(
      'Check the labels and the examples. Use a file from this lesson with a different name for each class.',
    )
}
function schema(
  state: unknown,
  keys: string[],
): asserts state is Record<string, unknown> {
  valid(
    state &&
      typeof state === 'object' &&
      !Array.isArray(state) &&
      Object.keys(state).length === keys.length &&
      keys.every((key) => Object.hasOwn(state, key)),
  )
}
function array(value: unknown, min: number, max = min): unknown[] {
  valid(Array.isArray(value) && value.length >= min && value.length <= max)
  return value
}
function labels(value: unknown, count: number, length = 24) {
  const names = array(value, count).map((name) => {
    valid(
      typeof name === 'string' &&
        name.trim().length > 0 &&
        name.length <= length &&
        !/[\r\n]/.test(name),
    )
    return name.trim()
  })
  valid(new Set(names.map((name) => name.toLowerCase())).size === count)
  return names
}
function vector(value: unknown, width: number, min: number, max: number) {
  return array(value, width).map((n) => {
    valid(typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max)
    return n
  })
}
// The visual features include pixel grids. Store only the recipe for each
// built-in drawing, never an uploaded image, camera frame or learned centroid.
export function drawingSelection(
  samples: number[][][],
  ids: WeakMap<number[], number>,
  trained: boolean,
) {
  const groups = samples.map((group) =>
    group.flatMap((row) => ids.get(row) ?? []),
  )
  const personal = groups.some((group, i) => group.length !== samples[i].length)
  return { groups, trained: trained && !personal }
}
export function drawingSetup(state: unknown, id: string, defaults: string[]) {
  schema(state, ['names', 'groups', 'burst', 'trained'])
  const { burst, trained } = state
  valid(
    typeof burst === 'string' &&
      ['3', '8', '16', '24'].includes(burst) &&
      typeof trained === 'boolean',
  )
  const names = labels(state.names, defaults.length)
  valid(id === 'custom' || names.every((name, i) => name === defaults[i]))
  const used = new Set<number>()
  const groups = array(state.groups, names.length).map((group) =>
    array(group, trained ? 2 : 0, 100).map((index) => {
      valid(
        typeof index === 'number' &&
          Number.isInteger(index) &&
          index >= 0 &&
          index < 24 * names.length &&
          !used.has(index),
      )
      used.add(index)
      return index
    }),
  )
  return { names, groups, burst, trained }
}
export function poseSetup(state: unknown) {
  schema(state, ['mode', 'A', 'B'])
  const { mode } = state
  valid(mode === 'pose' || mode === 'image')
  const group = (rows: unknown) =>
    array(rows, 0, 50).map((row) => vector(row, 99, -1000, 1000))
  return { mode, A: group(state.A), B: group(state.B) }
}
export function soundSetup(state: unknown) {
  schema(state, ['names', 'groups', 'round', 'trained'])
  const { round, trained } = state
  valid(
    typeof trained === 'boolean' &&
      typeof round === 'string' &&
      ['1', '3', '5', '10'].includes(round),
  )
  const groups = array(state.groups, 3).map((rows) =>
    array(rows, trained ? 3 : 0, 60).map((row) => vector(row, 18, 0, 1.000001)),
  )
  return { names: labels(state.names, 3), groups, round, trained }
}
export function toneSetup(state: unknown) {
  schema(state, ['names', 'mode', 'clips', 'trained'])
  const { mode, trained } = state
  valid(typeof trained === 'boolean' && (mode === 'home' || mode === 'rig'))
  // Round only spectral summaries, keeping all 20 ten-second clips under 400 KB.
  const clips = array(state.clips, 2).map((group) =>
    array(group, trained ? 1 : 0, 10).map((clip) =>
      array(clip, 4, 22).map((row) =>
        vector(row, mode === 'rig' ? 81 : 80, 0, 13).map((n, i) => {
          valid(i === 80 || n <= 1.000001)
          return Number(n.toFixed(6))
        }),
      ),
    ),
  )
  return { names: labels(state.names, 2, 28), mode, clips, trained }
}
