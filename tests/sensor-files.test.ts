import { expect, it } from 'vitest'
import { decode, encode } from '../src/utils/lab-project'
import {
  drawingSelection,
  drawingSetup,
  poseSetup,
  soundSetup,
  toneSetup,
} from '../src/utils/sensor-files'

const names = ['Mug', 'Book']
const drawing = {
  names,
  burst: '8',
  groups: [
    [24, 1],
    [0, 25],
  ],
  trained: true,
}
it.each(['banana', 'custom', 'tilt', 'gaze', 'finger', 'paper'])(
  'keeps %s drawing IDs and class order',
  (id) => {
    const n = ['paper', 'finger'].includes(id)
      ? 4
      : ['banana', 'tilt'].includes(id)
        ? 3
        : 2
    const defaults = ['A', 'B', 'C', 'D'].slice(0, n)
    const state = {
      ...drawing,
      names: id === 'custom' ? names : defaults,
      groups: [
        ...drawing.groups,
        ...defaults.slice(2).map((_, i) => [48 + i * 2, 49 + i * 2]),
      ],
    }
    const text = encode(id, state)
    expect(drawingSetup(decode(id, text), id, defaults)).toEqual(state)
    expect(() => decode(`${id}-other`, text)).toThrow()
  },
)
it('rejects duplicate or fabricated drawing IDs, unsafe settings and embedded image data', () => {
  for (const item of [
    {
      groups: [
        [0, 1],
        [2, 0],
      ],
    },
    {
      groups: [
        [0, 1],
        [2, 48],
      ],
    },
    { groups: [[1], [2]] },
    { names: ['a', 'A'] },
    { burst: '1000' },
    { pixels: [] },
  ]) {
    expect(() =>
      drawingSetup({ ...drawing, ...item }, 'custom', names),
    ).toThrow()
  }
})
it('accepts only bounded pose vectors', () => {
  const state = { mode: 'pose', A: [Array(99).fill(0.5)], B: [] }
  expect(poseSetup(state)).toEqual(state)
  expect(() => poseSetup({ ...state, A: [[1, 2]] })).toThrow()
  expect(() => poseSetup({ ...state, B: Array(51).fill(state.A[0]) })).toThrow()
})
it('validates sound summaries and requires enough examples to restore a trained project', () => {
  const group = Array(3).fill(Array(18).fill(0.2))
  const state = {
    names: ['a', 'b', 'c'],
    groups: [group, group, group],
    round: '3',
    trained: true,
  }
  expect(soundSetup(state)).toEqual(state)
  expect(() => soundSetup({ ...state, groups: [group, [], group] })).toThrow()
  expect(() =>
    soundSetup({
      ...state,
      groups: [group, group, [...group, Array(18).fill(Infinity)]],
    }),
  ).toThrow()
})
it.each(['rig', 'home'])(
  'fits a full %s tone project inside the file limit',
  (mode) => {
    const row = Array(mode === 'rig' ? 81 : 80).fill(0.54321098765)
    const group = Array(10).fill(Array(21).fill(row))
    const project = { names, mode, clips: [group, group], trained: true }
    const validated = toneSetup(project)
    expect(encode('tone', validated).length).toBeLessThan(400000)
    expect(validated.clips[0][0][0][0]).toBeCloseTo(row[0], 5)
    expect(() => toneSetup({ ...project, mode: 'unknown' })).toThrow()
    expect(() => toneSetup({ ...project, clips: [group, []] })).toThrow()
  },
)

it('omits camera pixels, disables mixed refits and preserves moved drawing IDs', () => {
  const a = [0.1],
    b = [0.2],
    personal = [0.75]
  const ids = new WeakMap<number[], number>([
    [a, 0],
    [b, 24],
  ])
  expect(drawingSelection([[b], [a]], ids, true)).toEqual({
    groups: [[24], [0]],
    trained: true,
  })
  expect(drawingSelection([[personal, b], [a]], ids, true)).toEqual({
    groups: [[24], [0]],
    trained: false,
  })
  expect(drawingSelection([[personal], []], ids, false)).toEqual({
    groups: [[], []],
    trained: false,
  })
})
