import { expect, it } from 'vitest'
import { LatentPosePredictor } from '../src/utils/pose-learning'

it('beats copying the last state on a repeating orbit and detects reversal', () => {
  const model = new LatentPosePredictor()
  const sample = (i: number, t: number) =>
    model.observe([Math.cos(i * 0.16), Math.sin(i * 0.16)], t * 80)
  sample(0, 0)
  for (let i = 1; i <= 256; i++) sample(i, i)
  const loss = sample(257, 257)
  if (loss === null || model.copyLoss === null) throw Error('Missing forecast')
  expect(loss).toBeLessThan(model.copyLoss * 0.25)
  expect(sample(256, 258)).toBeGreaterThan(loss)
  model.reset()
  expect(model.copyLoss).toBeNull()
})
