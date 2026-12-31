import { expect, it } from 'vitest'
import { DeskPreview } from '../src/utils/desk-preview'

const pose = Array.from({ length: 13 }, (_, i) => ({
  x: i === 11 ? 0.3 : i === 12 ? 0.7 : 0.5,
  y: i === 0 ? 0.2 : 0.5,
  visibility: 1,
}))
it('requires a visible reference and times out without new frames', () => {
  const desk = new DeskPreview()
  expect(desk.calibrate(0)).toBe(false)
  desk.observe(pose, 0)
  expect(desk.calibrate(10)).toBe(true)
  expect(desk.state(2999)).toBe('present')
  expect(desk.state(3000)).toBe('away')
  expect(desk.calibrate(3010)).toBe(false)
  desk.observe(pose, 3100)
  expect(desk.state(3100)).toBe('present')
  desk.reset()
  expect(desk.state(3200)).toBe('idle')
})
it('debounces brief position changes and drops weak detections', () => {
  const desk = new DeskPreview()
  desk.observe(pose, 0)
  desk.calibrate(0)
  const low = pose.map((pt, i) => (i ? pt : { ...pt, y: 0.4 }))
  desk.observe(low, 150)
  expect(desk.state(150)).toBe('present')
  for (let i = 250; i <= 1250; i += 100) desk.observe(low, i)
  expect(desk.state(1250)).toBe('shifted')
  desk.observe(
    low.map((p) => ({ ...p, visibility: 0.1 })),
    4000,
  )
  expect(desk.state(4250)).toBe('away')
})
